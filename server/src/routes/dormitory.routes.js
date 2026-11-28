import { Router } from 'express';
import { getDb } from '../db/connection.js';
import { requireAuth } from '../middleware/auth.js';
import { requireRole } from '../middleware/rbac.js';

const router = Router();
router.use(requireAuth, requireRole('dormitory_officer', 'residence_supervisor'));

function requireSupervisor(req, res, next) {
  if (req.user.role !== 'residence_supervisor') {
    return res.status(403).json({
      error: 'Forbidden: Requires Residence Supervisor authority'
    });
  }
  next();
}

function logDormAudit(db, user, actionType, targetType, targetId, reason, referenceNumber = null) {
  db.prepare(`
    INSERT INTO audit_events (actor_user_id, actor_role, action_type, target_type, target_id, reason, reference_number)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `).run(user.id, user.role, actionType, targetType, targetId, reason || null, referenceNumber);
}

router.get('/overview', (req, res) => {
  const db = getDb();
  const { residence } = req.query;

  let queue = db.prepare(`
    SELECT t.id as task_id, t.status, t.student_response, t.action_needed, t.decided_at,
           cc.reference_number, cc.submitted_at,
           s.id as student_id, s.student_id_number, s.full_name, s.department,
           da.residence_block, da.room_number, da.key_code, da.key_returned, da.property_returned, da.inspection_status
    FROM clearance_office_tasks t
    JOIN clearance_cases cc ON cc.id = t.clearance_case_id
    JOIN students s ON s.id = cc.student_id
    LEFT JOIN dormitory_allocations da ON da.student_id = s.id
    WHERE t.office_code = 'DORM'
    ORDER BY cc.submitted_at DESC, t.id DESC
  `).all();

  if (residence) {
    queue = queue.filter((q) => q.residence_block === residence);
  }

  const newRequests = queue.filter((q) => q.status === 'Pending' && !q.student_response).length;
  const pendingInspections = queue.filter((q) => q.status !== 'Approved' && q.inspection_status !== 'Passed').length;
  const keysAwaitingReturn = queue.filter((q) => q.key_code && !q.key_returned).length;
  const actionRequiredCases = queue.filter((q) => q.status === 'Query').length;
  const completedClearances = queue.filter((q) => q.status === 'Approved').length;

  const recentDecisions = db.prepare(`
    SELECT t.id as task_id, t.status, t.decided_at, t.staff_notes,
           cc.reference_number, s.student_id_number, s.full_name, u.username as decided_by_username
    FROM clearance_office_tasks t
    JOIN clearance_cases cc ON cc.id = t.clearance_case_id
    JOIN students s ON s.id = cc.student_id
    LEFT JOIN users u ON u.id = t.decided_by
    WHERE t.office_code = 'DORM' AND t.decided_at IS NOT NULL
    ORDER BY t.decided_at DESC
    LIMIT 6
  `).all();

  const overdueTasks = db.prepare(`
    SELECT t.id as task_id, cc.reference_number, cc.submitted_at,
           s.student_id_number, s.full_name
    FROM clearance_office_tasks t
    JOIN clearance_cases cc ON cc.id = t.clearance_case_id
    JOIN students s ON s.id = cc.student_id
    WHERE t.office_code = 'DORM' AND t.status IN ('Pending', 'Query')
      AND datetime(cc.submitted_at) <= datetime('now', '-48 hours')
    ORDER BY cc.submitted_at ASC
  `).all();

  const residences = db.prepare(
    'SELECT DISTINCT residence_block FROM dormitory_allocations ORDER BY residence_block ASC'
  ).all().map((r) => r.residence_block);

  res.json({
    cards: {
      newRequests,
      pendingInspections,
      keysAwaitingReturn,
      actionRequiredCases,
      completedClearances
    },
    queue,
    recentDecisions,
    overdueTasks,
    residences
  });
});

router.get('/tasks', (req, res) => {
  const db = getDb();
  const { status, residence, search } = req.query;

  let rows = db.prepare(`
    SELECT t.id as task_id, t.status, t.office_query, t.student_response,
           t.evidence_original_name, t.action_needed, t.decided_at, t.staff_notes,
           cc.reference_number, cc.reason, cc.submitted_at,
           s.id as student_id, s.student_id_number, s.full_name, s.department,
           da.residence_block, da.room_number, da.bed_number, da.key_code,
           da.key_returned, da.property_returned, da.inspection_status
    FROM clearance_office_tasks t
    JOIN clearance_cases cc ON cc.id = t.clearance_case_id
    JOIN students s ON s.id = cc.student_id
    LEFT JOIN dormitory_allocations da ON da.student_id = s.id
    WHERE t.office_code = 'DORM'
    ORDER BY cc.submitted_at DESC, t.id DESC
  `).all();

  if (status) rows = rows.filter((r) => r.status === status);
  if (residence) rows = rows.filter((r) => r.residence_block === residence);
  if (search) {
    const q = String(search).toLowerCase();
    rows = rows.filter(
      (r) =>
        r.full_name.toLowerCase().includes(q) ||
        r.student_id_number.toLowerCase().includes(q) ||
        r.reference_number.toLowerCase().includes(q)
    );
  }

  res.json({ tasks: rows });
});

router.get('/tasks/:taskId', (req, res) => {
  const db = getDb();
  const taskId = Number(req.params.taskId);

  const task = db.prepare(`
    SELECT t.id as task_id, t.status, t.office_code, t.office_query, t.student_response,
           t.evidence_original_name, t.action_needed, t.decided_at, t.staff_notes,
           cc.reference_number, cc.reason, cc.submitted_at,
           s.id as student_id, s.student_id_number, s.full_name, s.department
    FROM clearance_office_tasks t
    JOIN clearance_cases cc ON cc.id = t.clearance_case_id
    JOIN students s ON s.id = cc.student_id
    WHERE t.id = ?
  `).get(taskId);

  if (!task) return res.status(404).json({ error: 'Dormitory clearance task not found' });
  if (task.office_code !== 'DORM') {
    return res.status(403).json({ error: 'Forbidden: Dormitory staff can only access Dormitory clearance tasks' });
  }

  const allocation = db.prepare('SELECT * FROM dormitory_allocations WHERE student_id = ?').get(task.student_id) || null;
  res.json({ task, allocation });
});

router.post('/tasks/:taskId/checklist', (req, res) => {
  const db = getDb();
  const taskId = Number(req.params.taskId);
  const { keyReturned, propertyReturned, inspectionStatus, inspectionNotes } = req.body || {};

  if (!['Pending', 'Passed', 'Issue Flagged'].includes(inspectionStatus)) {
    return res.status(400).json({ error: 'Invalid inspectionStatus' });
  }

  const task = db.prepare(`
    SELECT t.*, cc.student_id, cc.reference_number
    FROM clearance_office_tasks t
    JOIN clearance_cases cc ON cc.id = t.clearance_case_id
    WHERE t.id = ?
  `).get(taskId);

  if (!task) return res.status(404).json({ error: 'Task not found' });
  if (task.office_code !== 'DORM') {
    return res.status(403).json({ error: 'Forbidden: Cannot inspect non-dormitory tasks' });
  }

  const alloc = db.prepare('SELECT * FROM dormitory_allocations WHERE student_id = ?').get(task.student_id);
  if (!alloc) {
    return res.status(404).json({ error: 'No dormitory room allocation found for this student' });
  }

  db.prepare(`
    UPDATE dormitory_allocations
    SET key_returned = ?,
        property_returned = ?,
        inspection_status = ?,
        inspection_notes = ?,
        inspected_by = ?,
        inspected_at = datetime('now'),
        updated_at = datetime('now')
    WHERE id = ?
  `).run(
    keyReturned ? 1 : 0,
    propertyReturned ? 1 : 0,
    inspectionStatus,
    inspectionNotes ? String(inspectionNotes).trim() : null,
    req.user.id,
    alloc.id
  );

  logDormAudit(db, req.user, 'dormitory_inspection', 'dormitory_allocation', alloc.id, `${inspectionStatus}: ${inspectionNotes || 'Checklist updated'}`, task.reference_number);

  const updated = db.prepare('SELECT * FROM dormitory_allocations WHERE id = ?').get(alloc.id);
  res.json({ allocation: updated });
});

router.post('/tasks/:taskId/decide', (req, res) => {
  const db = getDb();
  const taskId = Number(req.params.taskId);
  const { decision, notes } = req.body || {};
  const allowed = ['Approved', 'Query', 'Referred'];

  if (!allowed.includes(decision)) {
    return res.status(400).json({ error: `Decision must be one of: ${allowed.join(', ')}` });
  }

  const task = db.prepare(`
    SELECT t.*, cc.student_id, cc.reference_number, s.user_id as student_user_id
    FROM clearance_office_tasks t
    JOIN clearance_cases cc ON cc.id = t.clearance_case_id
    JOIN students s ON s.id = cc.student_id
    WHERE t.id = ?
  `).get(taskId);

  if (!task) return res.status(404).json({ error: 'Task not found' });
  if (task.office_code !== 'DORM') {
    return res.status(403).json({ error: 'Forbidden: Dormitory decision affects only the dormitory task' });
  }

  if (decision === 'Approved') {
    const alloc = db.prepare('SELECT * FROM dormitory_allocations WHERE student_id = ?').get(task.student_id);
    if (alloc && (!alloc.key_returned || alloc.inspection_status !== 'Passed')) {
      return res.status(400).json({
        error: 'Cannot approve dormitory clearance: key return and Passed room inspection checklist are required first.'
      });
    }
  }

  if (['Query', 'Referred'].includes(decision) && (!notes || !String(notes).trim())) {
    return res.status(400).json({ error: 'Explanation is required when requesting corrective action or referring to supervisor' });
  }

  const actionNeeded =
    decision === 'Approved'
      ? 'Cleared by Dormitory Office'
      : decision === 'Query'
      ? 'Complete dormitory handover / return key'
      : 'Referred to Residence Supervisor';

  // Dormitory decision updates ONLY the DORM task (never marks the entire clearance case Approved)
  db.prepare(`
    UPDATE clearance_office_tasks
    SET status = ?,
        office_query = CASE WHEN ? = 'Query' THEN ? ELSE office_query END,
        action_needed = ?,
        staff_notes = ?,
        decided_by = ?,
        decided_at = datetime('now'),
        updated_at = datetime('now')
    WHERE id = ?
  `).run(
    decision,
    decision,
    notes ? String(notes).trim() : null,
    actionNeeded,
    notes ? String(notes).trim() : null,
    req.user.id,
    taskId
  );

  logDormAudit(db, req.user, `dormitory_${decision.toLowerCase()}`, 'clearance_task', taskId, notes || decision, task.reference_number);

  db.prepare(`
    INSERT INTO activity_logs (student_id, actor_user_id, action_type, description, reference_number)
    VALUES (?, ?, 'dormitory_clearance', ?, ?)
  `).run(task.student_id, req.user.id, `Dormitory Office marked task ${decision}`, task.reference_number);

  db.prepare(`
    INSERT INTO notifications (user_id, title, message, category, link)
    VALUES (?, ?, ?, 'clearance', '/clearance')
  `).run(
    task.student_user_id,
    `Dormitory Clearance: ${decision}`,
    decision === 'Approved'
      ? `Your dormitory clearance for ${task.reference_number} has been approved.`
      : `Dormitory Office update for ${task.reference_number}: ${notes}`
  );

  const updated = db.prepare('SELECT * FROM clearance_office_tasks WHERE id = ?').get(taskId);
  res.json({ task: updated });
});

router.get('/records', (req, res) => {
  const db = getDb();
  const { residence, search } = req.query;

  let rows = db.prepare(`
    SELECT da.*, s.student_id_number, s.full_name, s.department
    FROM dormitory_allocations da
    JOIN students s ON s.id = da.student_id
    ORDER BY da.residence_block ASC, da.room_number ASC
  `).all();

  if (residence) rows = rows.filter((r) => r.residence_block === residence);
  if (search) {
    const q = String(search).toLowerCase();
    rows = rows.filter(
      (r) =>
        r.full_name.toLowerCase().includes(q) ||
        r.student_id_number.toLowerCase().includes(q) ||
        r.room_number.toLowerCase().includes(q)
    );
  }
  res.json({ allocations: rows });
});

router.get('/reports', (_req, res) => {
  const db = getDb();
  const byStatus = db.prepare(`
    SELECT status, COUNT(*) as count
    FROM clearance_office_tasks
    WHERE office_code = 'DORM'
    GROUP BY status
  `).all();

  const byResidence = db.prepare(`
    SELECT residence_block,
           COUNT(*) as total_allocated,
           SUM(CASE WHEN key_returned = 1 THEN 1 ELSE 0 END) as keys_returned,
           SUM(CASE WHEN inspection_status = 'Passed' THEN 1 ELSE 0 END) as inspections_passed
    FROM dormitory_allocations
    GROUP BY residence_block
  `).all();

  res.json({ byStatus, byResidence });
});

router.get('/assignments', requireSupervisor, (_req, res) => {
  const db = getDb();
  const staff = db.prepare(`
    SELECT id, username, email, role
    FROM users
    WHERE role IN ('dormitory_officer', 'residence_supervisor') AND is_active = 1
    ORDER BY username ASC
  `).all();

  const tasks = db.prepare(`
    SELECT t.id as task_id, t.status, t.assigned_staff_id, cc.reference_number,
           s.student_id_number, s.full_name, u.username as assigned_staff_username
    FROM clearance_office_tasks t
    JOIN clearance_cases cc ON cc.id = t.clearance_case_id
    JOIN students s ON s.id = cc.student_id
    LEFT JOIN users u ON u.id = t.assigned_staff_id
    WHERE t.office_code = 'DORM'
    ORDER BY cc.submitted_at DESC
  `).all();

  res.json({ staff, tasks });
});

router.post('/assignments', requireSupervisor, (req, res) => {
  const db = getDb();
  const { taskId, staffUserId } = req.body || {};
  if (!taskId || !staffUserId) {
    return res.status(400).json({ error: 'taskId and staffUserId are required' });
  }
  db.prepare(`UPDATE clearance_office_tasks SET assigned_staff_id = ? WHERE id = ? AND office_code = 'DORM'`).run(
    Number(staffUserId),
    Number(taskId)
  );
  res.json({ success: true });
});

export default router;

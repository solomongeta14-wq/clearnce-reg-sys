import { Router } from 'express';
import { getDb } from '../db/connection.js';
import { requireAuth } from '../middleware/auth.js';
import { requireRole } from '../middleware/rbac.js';

const router = Router();
router.use(requireAuth, requireRole('library_officer', 'library_supervisor'));

function requireSupervisor(req, res, next) {
  if (req.user.role !== 'library_supervisor') {
    return res.status(403).json({
      error: 'Forbidden: Requires Library Supervisor authority'
    });
  }
  next();
}

function logLibraryAudit(db, user, actionType, targetType, targetId, reason, referenceNumber = null) {
  db.prepare(`
    INSERT INTO audit_events (actor_user_id, actor_role, action_type, target_type, target_id, reason, reference_number)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `).run(user.id, user.role, actionType, targetType, targetId, reason || null, referenceNumber);
}

router.get('/overview', (_req, res) => {
  const db = getDb();

  // Minimum necessary fields only for library clearance
  const tasks = db.prepare(`
    SELECT t.id as task_id, t.status, t.office_query, t.student_response, t.evidence_original_name,
           t.action_needed, t.decided_at, t.updated_at,
           cc.id as case_id, cc.reference_number, cc.reason, cc.submitted_at,
           s.id as student_id, s.student_id_number, s.full_name, s.department, s.program,
           (SELECT COUNT(*) FROM library_obligations lo WHERE lo.student_id = s.id AND lo.status = 'Outstanding') as outstanding_count
    FROM clearance_office_tasks t
    JOIN clearance_cases cc ON cc.id = t.clearance_case_id
    JOIN students s ON s.id = cc.student_id
    WHERE t.office_code = 'LIB'
    ORDER BY cc.submitted_at DESC, t.id DESC
  `).all();

  const newRequests = tasks.filter((t) => t.status === 'Pending' && !t.student_response).length;
  const pendingVerification = tasks.filter((t) => t.status === 'Pending').length;
  const actionRequiredCases = tasks.filter((t) => t.status === 'Query').length;
  const clearedThisPeriod = tasks.filter((t) => t.status === 'Approved').length;
  const studentsWithOutstandingItems = db.prepare(
    `SELECT COUNT(DISTINCT student_id) as count FROM library_obligations WHERE status = 'Outstanding'`
  ).get().count;

  const recentDecisions = db.prepare(`
    SELECT t.id as task_id, t.status, t.decided_at, t.staff_notes,
           cc.reference_number, s.student_id_number, s.full_name, u.username as decided_by_username
    FROM clearance_office_tasks t
    JOIN clearance_cases cc ON cc.id = t.clearance_case_id
    JOIN students s ON s.id = cc.student_id
    LEFT JOIN users u ON u.id = t.decided_by
    WHERE t.office_code = 'LIB' AND t.decided_at IS NOT NULL
    ORDER BY t.decided_at DESC
    LIMIT 6
  `).all();

  const overdueTasks = db.prepare(`
    SELECT t.id as task_id, cc.reference_number, cc.submitted_at,
           s.student_id_number, s.full_name
    FROM clearance_office_tasks t
    JOIN clearance_cases cc ON cc.id = t.clearance_case_id
    JOIN students s ON s.id = cc.student_id
    WHERE t.office_code = 'LIB' AND t.status IN ('Pending', 'Query')
      AND datetime(cc.submitted_at) <= datetime('now', '-48 hours')
    ORDER BY cc.submitted_at ASC
  `).all();

  const avgRow = db.prepare(`
    SELECT AVG((julianday(t.decided_at) - julianday(cc.submitted_at)) * 24.0) as avg_hours
    FROM clearance_office_tasks t
    JOIN clearance_cases cc ON cc.id = t.clearance_case_id
    WHERE t.office_code = 'LIB' AND t.decided_at IS NOT NULL
  `).get();

  res.json({
    cards: {
      newRequests,
      pendingVerification,
      studentsWithOutstandingItems,
      actionRequiredCases,
      clearedThisPeriod
    },
    taskQueue: tasks,
    recentDecisions,
    overdueTasks,
    averageProcessingHours: avgRow?.avg_hours ? Number(avgRow.avg_hours.toFixed(1)) : null
  });
});

router.get('/tasks', (req, res) => {
  const db = getDb();
  const { status, search } = req.query;

  let rows = db.prepare(`
    SELECT t.id as task_id, t.status, t.office_query, t.student_response,
           t.evidence_original_name, t.action_needed, t.assigned_staff_id,
           t.decided_by, t.decided_at, t.staff_notes, t.updated_at,
           cc.id as case_id, cc.reference_number, cc.reason, cc.submitted_at,
           s.id as student_id, s.student_id_number, s.full_name, s.department, s.program,
           u.username as assigned_staff_username,
           (SELECT COUNT(*) FROM library_obligations lo WHERE lo.student_id = s.id AND lo.status = 'Outstanding') as outstanding_count
    FROM clearance_office_tasks t
    JOIN clearance_cases cc ON cc.id = t.clearance_case_id
    JOIN students s ON s.id = cc.student_id
    LEFT JOIN users u ON u.id = t.assigned_staff_id
    WHERE t.office_code = 'LIB'
    ORDER BY cc.submitted_at DESC, t.id DESC
  `).all();

  if (status) rows = rows.filter((r) => r.status === status);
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
           t.evidence_file, t.evidence_original_name, t.action_needed,
           t.decided_by, t.decided_at, t.staff_notes, t.updated_at,
           cc.id as case_id, cc.reference_number, cc.reason, cc.submitted_at,
           s.id as student_id, s.student_id_number, s.full_name, s.department, s.program
    FROM clearance_office_tasks t
    JOIN clearance_cases cc ON cc.id = t.clearance_case_id
    JOIN students s ON s.id = cc.student_id
    WHERE t.id = ?
  `).get(taskId);

  if (!task) return res.status(404).json({ error: 'Clearance task not found' });
  if (task.office_code !== 'LIB') {
    return res.status(403).json({ error: 'Forbidden: Library staff can only access Library clearance tasks' });
  }

  const obligations = db.prepare(
    'SELECT * FROM library_obligations WHERE student_id = ? ORDER BY created_at DESC'
  ).all(task.student_id);

  res.json({ task, obligations });
});

router.post('/tasks/:taskId/decide', (req, res) => {
  const db = getDb();
  const taskId = Number(req.params.taskId);
  const { decision, notes } = req.body || {};
  const allowed = ['Approved', 'Query', 'Not Applicable', 'Referred'];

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
  if (task.office_code !== 'LIB') {
    return res.status(403).json({ error: 'Forbidden: Cannot decide non-library clearance tasks' });
  }

  if (decision === 'Approved') {
    const outstanding = db.prepare(
      `SELECT COUNT(*) as count FROM library_obligations WHERE student_id = ? AND status = 'Outstanding'`
    ).get(task.student_id).count;
    if (outstanding > 0) {
      return res.status(400).json({
        error: `Cannot mark Cleared: student still has ${outstanding} verified Outstanding library obligation(s). Settle/return items first.`
      });
    }
  }

  if (['Query', 'Referred'].includes(decision) && (!notes || !String(notes).trim())) {
    return res.status(400).json({ error: 'Explanation / next step is required when requesting action or referring' });
  }

  const actionNeededMap = {
    Approved: 'Cleared by Library',
    Query: 'Return outstanding library items / settle fine',
    'Not Applicable': 'Marked Not Applicable by Library',
    Referred: 'Referred to Library Supervisor'
  };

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
    actionNeededMap[decision],
    notes ? String(notes).trim() : null,
    req.user.id,
    taskId
  );

  if (decision === 'Query') {
    db.prepare(`UPDATE clearance_cases SET status = 'Action Required' WHERE id = ?`).run(task.clearance_case_id);
  }

  logLibraryAudit(db, req.user, `library_${decision.toLowerCase().replace(/\s+/g, '_')}`, 'clearance_task', taskId, notes || decision, task.reference_number);

  db.prepare(`
    INSERT INTO activity_logs (student_id, actor_user_id, action_type, description, reference_number)
    VALUES (?, ?, 'library_clearance', ?, ?)
  `).run(
    task.student_id,
    req.user.id,
    `Library marked clearance ${decision}${notes ? `: ${notes}` : ''}`,
    task.reference_number
  );

  db.prepare(`
    INSERT INTO notifications (user_id, title, message, category, link)
    VALUES (?, ?, ?, 'clearance', '/clearance')
  `).run(
    task.student_user_id,
    `Library Clearance: ${decision}`,
    decision === 'Approved'
      ? `Your library clearance for ${task.reference_number} has been cleared.`
      : `Library update for ${task.reference_number}: ${notes}`
  );

  const updated = db.prepare('SELECT * FROM clearance_office_tasks WHERE id = ?').get(taskId);
  res.json({ task: updated });
});

router.post('/tasks/:taskId/reopen', requireSupervisor, (req, res) => {
  const db = getDb();
  const taskId = Number(req.params.taskId);
  const { reason } = req.body || {};
  if (!reason || !String(reason).trim()) {
    return res.status(400).json({ error: 'Authorized reason is required to re-open a cleared library task' });
  }

  const task = db.prepare(`
    SELECT t.*, cc.reference_number
    FROM clearance_office_tasks t
    JOIN clearance_cases cc ON cc.id = t.clearance_case_id
    WHERE t.id = ?
  `).get(taskId);
  if (!task) return res.status(404).json({ error: 'Task not found' });
  if (task.office_code !== 'LIB') return res.status(403).json({ error: 'Forbidden' });

  db.prepare(`
    UPDATE clearance_office_tasks
    SET status = 'Pending', action_needed = 'Re-opened by Library Supervisor', staff_notes = ?, updated_at = datetime('now')
    WHERE id = ?
  `).run(String(reason).trim(), taskId);

  logLibraryAudit(db, req.user, 'library_reopen', 'clearance_task', taskId, String(reason).trim(), task.reference_number);
  const updated = db.prepare('SELECT * FROM clearance_office_tasks WHERE id = ?').get(taskId);
  res.json({ task: updated });
});

router.get('/obligations', (req, res) => {
  const db = getDb();
  const { status, search } = req.query;

  let rows = db.prepare(`
    SELECT lo.*, s.student_id_number, s.full_name, s.department
    FROM library_obligations lo
    JOIN students s ON s.id = lo.student_id
    ORDER BY lo.created_at DESC
  `).all();

  if (status) rows = rows.filter((r) => r.status === status);
  if (search) {
    const q = String(search).toLowerCase();
    rows = rows.filter(
      (r) =>
        r.full_name.toLowerCase().includes(q) ||
        r.student_id_number.toLowerCase().includes(q) ||
        r.item_code.toLowerCase().includes(q)
    );
  }

  res.json({ obligations: rows });
});

router.post('/obligations/:id/settle', (req, res) => {
  const db = getDb();
  const id = Number(req.params.id);
  const { resolution = 'Returned' } = req.body || {};
  if (!['Returned', 'Settled'].includes(resolution)) {
    return res.status(400).json({ error: 'Resolution must be "Returned" or "Settled"' });
  }

  const ob = db.prepare('SELECT * FROM library_obligations WHERE id = ?').get(id);
  if (!ob) return res.status(404).json({ error: 'Obligation not found' });

  db.prepare(`
    UPDATE library_obligations
    SET status = ?, verified_by = ?, verified_at = datetime('now')
    WHERE id = ?
  `).run(resolution, req.user.id, id);

  logLibraryAudit(db, req.user, 'library_obligation_settled', 'library_obligation', id, `Marked ${resolution}: ${ob.item_code}`);
  const updated = db.prepare('SELECT * FROM library_obligations WHERE id = ?').get(id);
  res.json({ obligation: updated });
});

router.get('/reports', (_req, res) => {
  const db = getDb();
  const byStatus = db.prepare(`
    SELECT status, COUNT(*) as count
    FROM clearance_office_tasks
    WHERE office_code = 'LIB'
    GROUP BY status
  `).all();

  res.json({ byStatus });
});

router.get('/assignments', requireSupervisor, (_req, res) => {
  const db = getDb();
  const staff = db.prepare(`
    SELECT id, username, email, role
    FROM users
    WHERE role IN ('library_officer', 'library_supervisor') AND is_active = 1
    ORDER BY username ASC
  `).all();

  const tasks = db.prepare(`
    SELECT t.id as task_id, t.status, t.assigned_staff_id, cc.reference_number,
           s.student_id_number, s.full_name, u.username as assigned_staff_username
    FROM clearance_office_tasks t
    JOIN clearance_cases cc ON cc.id = t.clearance_case_id
    JOIN students s ON s.id = cc.student_id
    LEFT JOIN users u ON u.id = t.assigned_staff_id
    WHERE t.office_code = 'LIB'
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

  db.prepare('UPDATE clearance_office_tasks SET assigned_staff_id = ? WHERE id = ? AND office_code = ?').run(
    Number(staffUserId),
    Number(taskId),
    'LIB'
  );
  res.json({ success: true });
});

export default router;

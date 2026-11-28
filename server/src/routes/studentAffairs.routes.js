import { Router } from 'express';
import { getDb } from '../db/connection.js';
import { requireAuth } from '../middleware/auth.js';
import { requireRole } from '../middleware/rbac.js';

const router = Router();
router.use(requireAuth, requireRole('student_affairs_officer', 'student_affairs_supervisor'));

function logSaAudit(db, user, actionType, targetType, targetId, reason, referenceNumber = null) {
  db.prepare(`
    INSERT INTO audit_events (actor_user_id, actor_role, action_type, target_type, target_id, reason, reference_number)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `).run(user.id, user.role, actionType, targetType, targetId, reason || null, referenceNumber);
}

router.get('/overview', (_req, res) => {
  const db = getDb();

  const queue = db.prepare(`
    SELECT t.id as task_id, t.status, t.student_response, t.action_needed, t.decided_at,
           cc.reference_number, cc.submitted_at, at.clearance_end as due_date,
           s.id as student_id, s.student_id_number, s.full_name, s.department
    FROM clearance_office_tasks t
    JOIN clearance_cases cc ON cc.id = t.clearance_case_id
    JOIN academic_terms at ON at.id = cc.term_id
    JOIN students s ON s.id = cc.student_id
    WHERE t.office_code = 'SA'
    ORDER BY cc.submitted_at DESC, t.id DESC
  `).all();

  const newRequests = queue.filter((q) => q.status === 'Pending' && !q.student_response).length;
  const pendingReview = queue.filter((q) => q.status === 'Pending').length;
  const awaitingStudentAction = queue.filter((q) => q.status === 'Query').length;
  const referredCases = queue.filter((q) => q.status === 'Referred').length;
  const completedTasks = queue.filter((q) => ['Approved', 'Not Applicable'].includes(q.status)).length;

  const referrals = queue.filter((q) => q.status === 'Referred');

  const recentDecisions = db.prepare(`
    SELECT t.id as task_id, t.status, t.decided_at,
           cc.reference_number, s.student_id_number, s.full_name, u.username as decided_by_username
    FROM clearance_office_tasks t
    JOIN clearance_cases cc ON cc.id = t.clearance_case_id
    JOIN students s ON s.id = cc.student_id
    LEFT JOIN users u ON u.id = t.decided_by
    WHERE t.office_code = 'SA' AND t.decided_at IS NOT NULL
    ORDER BY t.decided_at DESC
    LIMIT 6
  `).all();

  res.json({
    cards: {
      newRequests,
      pendingReview,
      awaitingStudentAction,
      referredCases,
      completedTasks
    },
    queue,
    referrals,
    recentDecisions
  });
});

router.get('/tasks', (req, res) => {
  const db = getDb();
  const { status, search } = req.query;

  let rows = db.prepare(`
    SELECT t.id as task_id, t.status, t.office_query, t.student_response,
           t.evidence_original_name, t.action_needed, t.decided_at,
           cc.reference_number, cc.reason, cc.submitted_at, at.clearance_end as due_date,
           s.id as student_id, s.student_id_number, s.full_name, s.department
    FROM clearance_office_tasks t
    JOIN clearance_cases cc ON cc.id = t.clearance_case_id
    JOIN academic_terms at ON at.id = cc.term_id
    JOIN students s ON s.id = cc.student_id
    WHERE t.office_code = 'SA'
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
           t.evidence_original_name, t.action_needed, t.decided_at, t.staff_notes,
           cc.reference_number, cc.reason, cc.submitted_at,
           s.id as student_id, s.student_id_number, s.full_name, s.department
    FROM clearance_office_tasks t
    JOIN clearance_cases cc ON cc.id = t.clearance_case_id
    JOIN students s ON s.id = cc.student_id
    WHERE t.id = ?
  `).get(taskId);

  if (!task) return res.status(404).json({ error: 'Student Affairs task not found' });
  if (task.office_code !== 'SA') {
    return res.status(403).json({ error: 'Forbidden: Student Affairs staff can only access SA clearance tasks' });
  }

  const serviceRecord =
    db.prepare('SELECT * FROM student_affairs_records WHERE student_id = ? ORDER BY id DESC LIMIT 1').get(task.student_id) ||
    null;

  res.json({ task, serviceRecord });
});

router.post('/tasks/:taskId/checklist', (req, res) => {
  const db = getDb();
  const taskId = Number(req.params.taskId);
  const { idCardReturned, clubHandoverDone, confidentialNotes, summary } = req.body || {};

  const task = db.prepare(`
    SELECT t.*, cc.student_id, cc.reference_number
    FROM clearance_office_tasks t
    JOIN clearance_cases cc ON cc.id = t.clearance_case_id
    WHERE t.id = ?
  `).get(taskId);

  if (!task) return res.status(404).json({ error: 'Task not found' });
  if (task.office_code !== 'SA') return res.status(403).json({ error: 'Forbidden' });

  const existing = db.prepare('SELECT * FROM student_affairs_records WHERE student_id = ?').get(task.student_id);
  if (existing) {
    db.prepare(`
      UPDATE student_affairs_records
      SET id_card_returned = ?,
          club_handover_done = ?,
          confidential_notes = COALESCE(?, confidential_notes),
          summary = COALESCE(?, summary),
          updated_by = ?,
          updated_at = datetime('now')
      WHERE id = ?
    `).run(
      idCardReturned ? 1 : 0,
      clubHandoverDone ? 1 : 0,
      confidentialNotes !== undefined ? String(confidentialNotes).trim() : null,
      summary ? String(summary).trim() : null,
      req.user.id,
      existing.id
    );
  } else {
    db.prepare(`
      INSERT INTO student_affairs_records (student_id, service_category, summary, confidential_notes, id_card_returned, club_handover_done, updated_by)
      VALUES (?, 'ID Card & Union', ?, ?, ?, ?, ?)
    `).run(
      task.student_id,
      summary || 'Student Affairs clearance checklist',
      confidentialNotes || null,
      idCardReturned ? 1 : 0,
      clubHandoverDone ? 1 : 0,
      req.user.id
    );
  }

  logSaAudit(db, req.user, 'sa_checklist_updated', 'clearance_task', taskId, 'Updated Student Affairs checklist', task.reference_number);
  const updated = db.prepare('SELECT * FROM student_affairs_records WHERE student_id = ?').get(task.student_id);
  res.json({ serviceRecord: updated });
});

router.post('/tasks/:taskId/decide', (req, res) => {
  const db = getDb();
  const taskId = Number(req.params.taskId);
  const { decision, studentMessage, confidentialNotes } = req.body || {};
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
  if (task.office_code !== 'SA') {
    return res.status(403).json({ error: 'Forbidden: Student Affairs decision affects only SA tasks' });
  }

  if (['Query', 'Referred'].includes(decision) && (!studentMessage || !String(studentMessage).trim())) {
    return res.status(400).json({ error: 'A clear student-visible status message is required' });
  }

  if (confidentialNotes && String(confidentialNotes).trim()) {
    const rec = db.prepare('SELECT id FROM student_affairs_records WHERE student_id = ?').get(task.student_id);
    if (rec) {
      db.prepare(`UPDATE student_affairs_records SET confidential_notes = ?, updated_by = ?, updated_at = datetime('now') WHERE id = ?`)
        .run(String(confidentialNotes).trim(), req.user.id, rec.id);
    }
  }

  const actionNeededMap = {
    Approved: 'Cleared by Student Affairs',
    Query: 'Respond to Student Affairs request',
    'Not Applicable': 'Marked Not Applicable by Student Affairs',
    Referred: 'Escalated to Student Affairs Supervisor'
  };

  // Confidential notes are NEVER written to office_query, activity_logs, or notifications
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
    studentMessage ? String(studentMessage).trim() : null,
    actionNeededMap[decision],
    studentMessage ? String(studentMessage).trim() : null,
    req.user.id,
    taskId
  );

  logSaAudit(db, req.user, `sa_${decision.toLowerCase().replace(/\s+/g, '_')}`, 'clearance_task', taskId, studentMessage || decision, task.reference_number);

  db.prepare(`
    INSERT INTO activity_logs (student_id, actor_user_id, action_type, description, reference_number)
    VALUES (?, ?, 'student_affairs_clearance', ?, ?)
  `).run(task.student_id, req.user.id, `Student Affairs marked clearance ${decision}`, task.reference_number);

  db.prepare(`
    INSERT INTO notifications (user_id, title, message, category, link)
    VALUES (?, ?, ?, 'clearance', '/clearance')
  `).run(
    task.student_user_id,
    `Student Affairs Clearance: ${decision}`,
    decision === 'Approved'
      ? `Your Student Affairs clearance for ${task.reference_number} is complete.`
      : `Student Affairs update for ${task.reference_number}: ${studentMessage}`
  );

  const updated = db.prepare('SELECT * FROM clearance_office_tasks WHERE id = ?').get(taskId);
  res.json({ task: updated });
});

router.get('/records', (req, res) => {
  const db = getDb();
  const { search } = req.query;

  let rows = db.prepare(`
    SELECT sar.*, s.student_id_number, s.full_name, s.department
    FROM student_affairs_records sar
    JOIN students s ON s.id = sar.student_id
    ORDER BY sar.updated_at DESC
  `).all();

  if (search) {
    const q = String(search).toLowerCase();
    rows = rows.filter(
      (r) => r.full_name.toLowerCase().includes(q) || r.student_id_number.toLowerCase().includes(q)
    );
  }
  res.json({ records: rows });
});

router.get('/referrals', (_req, res) => {
  const db = getDb();
  const referrals = db.prepare(`
    SELECT t.id as task_id, t.status, t.staff_notes, t.decided_at,
           cc.reference_number, s.student_id_number, s.full_name, s.department
    FROM clearance_office_tasks t
    JOIN clearance_cases cc ON cc.id = t.clearance_case_id
    JOIN students s ON s.id = cc.student_id
    WHERE t.office_code = 'SA' AND t.status = 'Referred'
    ORDER BY t.decided_at DESC
  `).all();
  res.json({ referrals });
});

router.get('/reports', (_req, res) => {
  const db = getDb();
  const byStatus = db.prepare(`
    SELECT status, COUNT(*) as count
    FROM clearance_office_tasks
    WHERE office_code = 'SA'
    GROUP BY status
  `).all();
  res.json({ byStatus });
});

export default router;

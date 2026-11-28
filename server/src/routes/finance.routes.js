import { Router } from 'express';
import { getDb } from '../db/connection.js';
import { requireAuth } from '../middleware/auth.js';
import { requireRole } from '../middleware/rbac.js';

const router = Router();
router.use(requireAuth, requireRole('finance_officer', 'finance_supervisor'));

function logFinanceAudit(db, user, actionType, targetType, targetId, reason, referenceNumber = null) {
  db.prepare(`
    INSERT INTO audit_events (actor_user_id, actor_role, action_type, target_type, target_id, reason, reference_number)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `).run(user.id, user.role, actionType, targetType, targetId, reason || null, referenceNumber);
}

router.get('/overview', (_req, res) => {
  const db = getDb();

  const queue = db.prepare(`
    SELECT t.id as task_id, t.status, t.student_response, t.action_needed, t.decided_at,
           cc.reference_number, cc.submitted_at,
           s.id as student_id, s.student_id_number, s.full_name, s.department,
           COALESCE(fa.total_outstanding, 0) as total_outstanding,
           COALESCE(fa.account_status, 'Cleared') as account_status
    FROM clearance_office_tasks t
    JOIN clearance_cases cc ON cc.id = t.clearance_case_id
    JOIN students s ON s.id = cc.student_id
    LEFT JOIN financial_accounts fa ON fa.student_id = s.id
    WHERE t.office_code = 'FIN'
    ORDER BY cc.submitted_at DESC, t.id DESC
  `).all();

  const newRequests = queue.filter((q) => q.status === 'Pending' && !q.student_response).length;
  const awaitingPaymentVerification = db.prepare(
    `SELECT COUNT(*) as count FROM financial_transactions WHERE verification_status = 'Pending'`
  ).get().count;
  const casesWithOutstandingBalance = queue.filter((q) => q.total_outstanding > 0 && q.status !== 'Approved').length;
  const actionRequiredFromStudent = queue.filter((q) => q.status === 'Query').length;
  const financialClearancesCompleted = queue.filter((q) => q.status === 'Approved').length;

  const recentDecisions = db.prepare(`
    SELECT t.id as task_id, t.status, t.decided_at, t.staff_notes,
           cc.reference_number, s.student_id_number, s.full_name, u.username as decided_by_username
    FROM clearance_office_tasks t
    JOIN clearance_cases cc ON cc.id = t.clearance_case_id
    JOIN students s ON s.id = cc.student_id
    LEFT JOIN users u ON u.id = t.decided_by
    WHERE t.office_code = 'FIN' AND t.decided_at IS NOT NULL
    ORDER BY t.decided_at DESC
    LIMIT 6
  `).all();

  res.json({
    cards: {
      newRequests,
      awaitingPaymentVerification,
      casesWithOutstandingBalance,
      actionRequiredFromStudent,
      financialClearancesCompleted
    },
    queue,
    recentDecisions
  });
});

router.get('/tasks', (req, res) => {
  const db = getDb();
  const { status, search } = req.query;

  let rows = db.prepare(`
    SELECT t.id as task_id, t.status, t.office_query, t.student_response,
           t.evidence_original_name, t.action_needed, t.decided_at, t.staff_notes,
           cc.reference_number, cc.reason, cc.submitted_at,
           s.id as student_id, s.student_id_number, s.full_name, s.department, s.program,
           COALESCE(fa.total_outstanding, 0) as total_outstanding,
           COALESCE(fa.account_status, 'Cleared') as account_status
    FROM clearance_office_tasks t
    JOIN clearance_cases cc ON cc.id = t.clearance_case_id
    JOIN students s ON s.id = cc.student_id
    LEFT JOIN financial_accounts fa ON fa.student_id = s.id
    WHERE t.office_code = 'FIN'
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
           s.id as student_id, s.student_id_number, s.full_name, s.department, s.program
    FROM clearance_office_tasks t
    JOIN clearance_cases cc ON cc.id = t.clearance_case_id
    JOIN students s ON s.id = cc.student_id
    WHERE t.id = ?
  `).get(taskId);

  if (!task) return res.status(404).json({ error: 'Financial clearance task not found' });
  if (task.office_code !== 'FIN') {
    return res.status(403).json({ error: 'Forbidden: Finance staff can only access Finance clearance tasks' });
  }

  const account = db.prepare('SELECT * FROM financial_accounts WHERE student_id = ?').get(task.student_id) || {
    student_id: task.student_id,
    accounting_period: 'FY 2026/2027',
    tuition_balance: 0,
    cost_sharing_balance: 0,
    other_fees_balance: 0,
    total_outstanding: 0,
    account_status: 'Cleared'
  };

  const transactions = db.prepare(
    'SELECT * FROM financial_transactions WHERE student_id = ? ORDER BY created_at DESC'
  ).all(task.student_id);

  res.json({ task, account, transactions });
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
  if (task.office_code !== 'FIN') {
    return res.status(403).json({ error: 'Forbidden: Cannot decide non-finance clearance tasks' });
  }

  if (decision === 'Approved') {
    const account = db.prepare('SELECT total_outstanding FROM financial_accounts WHERE student_id = ?').get(task.student_id);
    if (account && account.total_outstanding > 0) {
      return res.status(400).json({
        error: `Cannot mark Cleared: student still has a verified outstanding balance of ${account.total_outstanding} ETB. Verify payment first.`
      });
    }
  }

  if (['Query', 'Referred'].includes(decision) && (!notes || !String(notes).trim())) {
    return res.status(400).json({ error: 'Explanation is required when requesting student follow-up or referring' });
  }

  const actionNeeded =
    decision === 'Approved'
      ? 'Cleared by Finance Office'
      : decision === 'Query'
      ? 'Settle verified financial obligation / contact Finance Office'
      : 'Referred to Finance Supervisor';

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

  if (decision === 'Query') {
    db.prepare(`UPDATE clearance_cases SET status = 'Action Required' WHERE id = ?`).run(task.clearance_case_id);
  }

  logFinanceAudit(db, req.user, `finance_${decision.toLowerCase()}`, 'clearance_task', taskId, notes || decision, task.reference_number);

  db.prepare(`
    INSERT INTO activity_logs (student_id, actor_user_id, action_type, description, reference_number)
    VALUES (?, ?, 'finance_clearance', ?, ?)
  `).run(task.student_id, req.user.id, `Finance Office marked clearance ${decision}`, task.reference_number);

  // Send clear action message without exposing unnecessary raw ledger details
  db.prepare(`
    INSERT INTO notifications (user_id, title, message, category, link)
    VALUES (?, ?, ?, 'clearance', '/clearance')
  `).run(
    task.student_user_id,
    `Finance Clearance: ${decision}`,
    decision === 'Approved'
      ? `Your financial clearance for ${task.reference_number} has been approved.`
      : `Finance Office requires follow-up for ${task.reference_number}: ${notes}`
  );

  const updated = db.prepare('SELECT * FROM clearance_office_tasks WHERE id = ?').get(taskId);
  res.json({ task: updated });
});

router.get('/balances', (req, res) => {
  const db = getDb();
  const { search } = req.query;
  let rows = db.prepare(`
    SELECT fa.*, s.student_id_number, s.full_name, s.department
    FROM financial_accounts fa
    JOIN students s ON s.id = fa.student_id
    ORDER BY fa.total_outstanding DESC, s.student_id_number ASC
  `).all();

  if (search) {
    const q = String(search).toLowerCase();
    rows = rows.filter(
      (r) => r.full_name.toLowerCase().includes(q) || r.student_id_number.toLowerCase().includes(q)
    );
  }
  res.json({ accounts: rows });
});

router.get('/payments', (req, res) => {
  const db = getDb();
  const { status } = req.query;
  let rows = db.prepare(`
    SELECT ft.*, s.student_id_number, s.full_name, u.username as verified_by_username
    FROM financial_transactions ft
    JOIN students s ON s.id = ft.student_id
    LEFT JOIN users u ON u.id = ft.verified_by
    ORDER BY ft.created_at DESC
  `).all();

  if (status) rows = rows.filter((r) => r.verification_status === status);
  res.json({ transactions: rows });
});

router.post('/payments/:id/verify', (req, res) => {
  const db = getDb();
  const txnId = Number(req.params.id);
  const { decision, notes } = req.body || {};

  if (!['Verified', 'Rejected'].includes(decision)) {
    return res.status(400).json({ error: 'Decision must be "Verified" or "Rejected"' });
  }
  if (!notes || !String(notes).trim()) {
    return res.status(400).json({ error: 'Supporting note / reference is required for payment verification' });
  }

  const txn = db.prepare('SELECT * FROM financial_transactions WHERE id = ?').get(txnId);
  if (!txn) return res.status(404).json({ error: 'Transaction not found' });
  if (txn.verification_status !== 'Pending') {
    return res.status(400).json({ error: `Transaction is already ${txn.verification_status}` });
  }

  db.prepare(`
    UPDATE financial_transactions
    SET verification_status = ?, verified_by = ?, verified_at = datetime('now'), notes = ?
    WHERE id = ?
  `).run(decision, req.user.id, String(notes).trim(), txnId);

  if (decision === 'Verified') {
    const acc = db.prepare('SELECT * FROM financial_accounts WHERE student_id = ?').get(txn.student_id);
    if (acc) {
      const remaining = Math.max(0, acc.total_outstanding - txn.amount);
      db.prepare(`
        UPDATE financial_accounts
        SET total_outstanding = ?,
            cost_sharing_balance = CASE WHEN ? = 0 THEN 0 ELSE cost_sharing_balance END,
            account_status = ?,
            last_verified_by = ?,
            last_verified_at = datetime('now')
        WHERE id = ?
      `).run(remaining, remaining, remaining === 0 ? 'Cleared' : 'Balance Due', req.user.id, acc.id);
    }
  }

  logFinanceAudit(db, req.user, `payment_${decision.toLowerCase()}`, 'financial_transaction', txnId, String(notes).trim(), txn.transaction_reference);
  const updated = db.prepare('SELECT * FROM financial_transactions WHERE id = ?').get(txnId);
  res.json({ transaction: updated });
});

router.get('/reports', (_req, res) => {
  const db = getDb();
  const byStatus = db.prepare(`
    SELECT status, COUNT(*) as count
    FROM clearance_office_tasks
    WHERE office_code = 'FIN'
    GROUP BY status
  `).all();
  res.json({ byStatus });
});

router.get('/reports/export', (_req, res) => {
  const db = getDb();
  const rows = db.prepare(`
    SELECT s.student_id_number, s.full_name, cc.reference_number, t.status,
           COALESCE(fa.total_outstanding, 0) as total_outstanding,
           COALESCE(fa.account_status, 'Cleared') as account_status
    FROM clearance_office_tasks t
    JOIN clearance_cases cc ON cc.id = t.clearance_case_id
    JOIN students s ON s.id = cc.student_id
    LEFT JOIN financial_accounts fa ON fa.student_id = s.id
    WHERE t.office_code = 'FIN'
    ORDER BY cc.submitted_at DESC
  `).all();

  const header = 'Student ID,Full Name,Clearance Ref,Clearance Status,Outstanding Balance,Account Status';
  const lines = rows.map((r) =>
    [r.student_id_number, `"${r.full_name}"`, r.reference_number, r.status, r.total_outstanding, r.account_status].join(',')
  );
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="finance_clearance_report.csv"');
  res.send([header, ...lines].join('\n'));
});

router.get('/audit', (_req, res) => {
  const db = getDb();
  const events = db.prepare(`
    SELECT ae.*, u.username as actor_username
    FROM audit_events ae
    JOIN users u ON u.id = ae.actor_user_id
    WHERE ae.actor_role IN ('finance_officer', 'finance_supervisor')
    ORDER BY ae.created_at DESC, ae.id DESC
    LIMIT 100
  `).all();
  res.json({ events });
});

// Explicitly block finance staff from altering grades
router.patch('/academic-records/:id', (_req, res) => {
  res.status(403).json({ error: 'Forbidden: Finance staff cannot alter academic grades' });
});

export default router;

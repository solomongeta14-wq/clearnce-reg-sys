import { Router } from 'express';
import { getDb } from '../db/connection.js';
import { requireAuth } from '../middleware/auth.js';
import { requireRole } from '../middleware/rbac.js';

const router = Router();
router.use(requireAuth, requireRole('property_officer'));

function logPropertyAudit(db, user, actionType, targetType, targetId, reason, referenceNumber = null) {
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
           (SELECT COUNT(*) FROM property_assets pa
            WHERE pa.student_id = s.id AND pa.return_status NOT IN ('Returned', 'Not Assigned', 'Waived')) as unresolved_count
    FROM clearance_office_tasks t
    JOIN clearance_cases cc ON cc.id = t.clearance_case_id
    JOIN students s ON s.id = cc.student_id
    WHERE t.office_code = 'LAB'
    ORDER BY cc.submitted_at DESC, t.id DESC
  `).all();

  const newRequests = queue.filter((q) => q.status === 'Pending' && !q.student_response).length;
  const completedClearances = queue.filter((q) => q.status === 'Approved').length;

  const itemsAwaitingVerification = db.prepare(
    `SELECT COUNT(*) as count FROM property_assets WHERE return_status = 'Assigned'`
  ).get().count;
  const itemsConfirmedReturned = db.prepare(
    `SELECT COUNT(*) as count FROM property_assets WHERE return_status = 'Returned'`
  ).get().count;
  const unresolvedItemRecords = db.prepare(
    `SELECT COUNT(*) as count FROM property_assets WHERE return_status IN ('Assigned', 'Missing', 'Damaged', 'Action Required')`
  ).get().count;

  // Explicitly omit unit_cost and procurement_vendor
  const discrepancies = db.prepare(`
    SELECT pa.id, pa.student_id, pa.asset_tag, pa.item_description, pa.category,
           pa.issue_date, pa.return_status, pa.condition_notes, pa.updated_at,
           s.student_id_number, s.full_name
    FROM property_assets pa
    JOIN students s ON s.id = pa.student_id
    WHERE pa.return_status IN ('Missing', 'Damaged', 'Action Required')
    ORDER BY pa.updated_at DESC
  `).all();

  const recentApprovals = db.prepare(`
    SELECT t.id as task_id, t.status, t.decided_at, t.staff_notes,
           cc.reference_number, s.student_id_number, s.full_name, u.username as decided_by_username
    FROM clearance_office_tasks t
    JOIN clearance_cases cc ON cc.id = t.clearance_case_id
    JOIN students s ON s.id = cc.student_id
    LEFT JOIN users u ON u.id = t.decided_by
    WHERE t.office_code = 'LAB' AND t.decided_at IS NOT NULL
    ORDER BY t.decided_at DESC
    LIMIT 6
  `).all();

  res.json({
    cards: {
      newRequests,
      itemsAwaitingVerification,
      itemsConfirmedReturned,
      unresolvedItemRecords,
      completedClearances
    },
    queue,
    discrepancies,
    recentApprovals
  });
});

router.get('/tasks', (req, res) => {
  const db = getDb();
  const { status, search } = req.query;

  let rows = db.prepare(`
    SELECT t.id as task_id, t.status, t.office_query, t.student_response,
           t.evidence_original_name, t.action_needed, t.decided_at, t.staff_notes,
           cc.reference_number, cc.reason, cc.submitted_at,
           s.id as student_id, s.student_id_number, s.full_name, s.department,
           (SELECT COUNT(*) FROM property_assets pa
            WHERE pa.student_id = s.id AND pa.return_status NOT IN ('Returned', 'Not Assigned', 'Waived')) as unresolved_count
    FROM clearance_office_tasks t
    JOIN clearance_cases cc ON cc.id = t.clearance_case_id
    JOIN students s ON s.id = cc.student_id
    WHERE t.office_code = 'LAB'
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

  if (!task) return res.status(404).json({ error: 'Property clearance task not found' });
  if (task.office_code !== 'LAB') {
    return res.status(403).json({ error: 'Forbidden: Property officers can only access Property/Lab tasks' });
  }

  // Strictly omit unit_cost and procurement_vendor
  const assets = db.prepare(`
    SELECT id, student_id, asset_tag, item_description, category, issue_date,
           return_status, condition_notes, verified_by, verified_at, updated_at
    FROM property_assets
    WHERE student_id = ?
    ORDER BY issue_date DESC
  `).all(task.student_id);

  res.json({ task, assets });
});

router.get('/assets', (req, res) => {
  const db = getDb();
  const { status, search } = req.query;

  // Strictly omit unit_cost and procurement_vendor
  let rows = db.prepare(`
    SELECT pa.id, pa.student_id, pa.asset_tag, pa.item_description, pa.category,
           pa.issue_date, pa.return_status, pa.condition_notes, pa.verified_at,
           s.student_id_number, s.full_name, s.department, u.username as verified_by_username
    FROM property_assets pa
    JOIN students s ON s.id = pa.student_id
    LEFT JOIN users u ON u.id = pa.verified_by
    ORDER BY pa.updated_at DESC
  `).all();

  if (status) rows = rows.filter((r) => r.return_status === status);
  if (search) {
    const q = String(search).toLowerCase();
    rows = rows.filter(
      (r) =>
        r.asset_tag.toLowerCase().includes(q) ||
        r.student_id_number.toLowerCase().includes(q) ||
        r.full_name.toLowerCase().includes(q) ||
        r.item_description.toLowerCase().includes(q)
    );
  }

  res.json({ assets: rows });
});

router.post('/assets/:assetId/verify', (req, res) => {
  const db = getDb();
  const assetId = Number(req.params.assetId);
  const { returnStatus, conditionNotes } = req.body || {};
  const allowed = ['Returned', 'Not Assigned', 'Damaged', 'Missing', 'Action Required', 'Waived'];

  if (!allowed.includes(returnStatus)) {
    return res.status(400).json({ error: `returnStatus must be one of: ${allowed.join(', ')}` });
  }
  if (['Damaged', 'Missing', 'Action Required', 'Waived'].includes(returnStatus) && (!conditionNotes || !String(conditionNotes).trim())) {
    return res.status(400).json({ error: 'Condition notes / reason are required for unresolved or waived items' });
  }

  const existing = db.prepare('SELECT * FROM property_assets WHERE id = ?').get(assetId);
  if (!existing) return res.status(404).json({ error: 'Asset record not found' });

  db.prepare(`
    UPDATE property_assets
    SET return_status = ?,
        condition_notes = ?,
        verified_by = ?,
        verified_at = datetime('now'),
        updated_at = datetime('now')
    WHERE id = ?
  `).run(returnStatus, conditionNotes ? String(conditionNotes).trim() : null, req.user.id, assetId);

  logPropertyAudit(db, req.user, `asset_${returnStatus.toLowerCase().replace(/\s+/g, '_')}`, 'property_asset', assetId, conditionNotes || returnStatus, existing.asset_tag);

  const updated = db.prepare(`
    SELECT id, student_id, asset_tag, item_description, category, issue_date,
           return_status, condition_notes, verified_by, verified_at, updated_at
    FROM property_assets WHERE id = ?
  `).get(assetId);
  res.json({ asset: updated });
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
  if (task.office_code !== 'LAB') {
    return res.status(403).json({ error: 'Forbidden: Property officers can only decide Property/Lab tasks' });
  }

  if (decision === 'Approved') {
    const unresolved = db.prepare(`
      SELECT COUNT(*) as count FROM property_assets
      WHERE student_id = ? AND return_status NOT IN ('Returned', 'Not Assigned', 'Waived')
    `).get(task.student_id).count;

    if (unresolved > 0) {
      return res.status(400).json({
        error: `Cannot confirm property clearance: ${unresolved} assigned item(s) remain unresolved.`
      });
    }
  }

  if (['Query', 'Referred'].includes(decision) && (!notes || !String(notes).trim())) {
    return res.status(400).json({ error: 'Reason is required when requesting action or referring' });
  }

  const actionNeeded =
    decision === 'Approved'
      ? 'Cleared by Property & Store'
      : decision === 'Query'
      ? 'Return assigned university property / resolve discrepancy'
      : 'Referred to Property Supervisor';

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

  logPropertyAudit(db, req.user, `property_${decision.toLowerCase()}`, 'clearance_task', taskId, notes || decision, task.reference_number);

  db.prepare(`
    INSERT INTO activity_logs (student_id, actor_user_id, action_type, description, reference_number)
    VALUES (?, ?, 'property_clearance', ?, ?)
  `).run(task.student_id, req.user.id, `Property & Store marked clearance ${decision}`, task.reference_number);

  db.prepare(`
    INSERT INTO notifications (user_id, title, message, category, link)
    VALUES (?, ?, ?, 'clearance', '/clearance')
  `).run(
    task.student_user_id,
    `Property Clearance: ${decision}`,
    decision === 'Approved'
      ? `Your property & lab clearance for ${task.reference_number} is approved.`
      : `Property & Store update for ${task.reference_number}: ${notes}`
  );

  const updated = db.prepare('SELECT * FROM clearance_office_tasks WHERE id = ?').get(taskId);
  res.json({ task: updated });
});

router.get('/inventory-status', (_req, res) => {
  const db = getDb();
  const totalAssets = db.prepare('SELECT COUNT(*) as count FROM property_assets').get().count;
  const byReturnStatus = db.prepare(
    'SELECT return_status, COUNT(*) as count FROM property_assets GROUP BY return_status'
  ).all();
  res.json({
    integrationMode: 'Approved University Asset Register',
    totalAssets,
    byReturnStatus
  });
});

router.get('/reports', (_req, res) => {
  const db = getDb();
  const byClearanceStatus = db.prepare(`
    SELECT status, COUNT(*) as count FROM clearance_office_tasks WHERE office_code = 'LAB' GROUP BY status
  `).all();
  const byAssetStatus = db.prepare(`
    SELECT return_status, COUNT(*) as count FROM property_assets GROUP BY return_status
  `).all();
  res.json({ byClearanceStatus, byAssetStatus });
});

export default router;

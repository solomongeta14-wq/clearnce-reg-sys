import { Router } from 'express';
import multer from 'multer';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { getDb } from '../db/connection.js';
import { requireAuth } from '../middleware/auth.js';
import { requireRole } from '../middleware/rbac.js';
import { generateReference } from '../utils/reference.js';
import { universityConfig } from '../config/university.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const uploadDir = path.resolve(__dirname, '../../uploads/clearance');
fs.mkdirSync(uploadDir, { recursive: true });

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, uploadDir),
  filename: (_req, file, cb) => {
    const safeName = file.originalname.replace(/[^a-zA-Z0-9._-]/g, '_');
    cb(null, `${Date.now()}-${safeName}`);
  }
});

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 }
});

const router = Router();
router.use(requireAuth, requireRole('student'));

router.get('/', (req, res) => {
  const db = getDb();
  const term = db.prepare('SELECT * FROM academic_terms WHERE is_current = 1 LIMIT 1').get();
  const clearanceCase = term
    ? db.prepare('SELECT * FROM clearance_cases WHERE student_id = ? AND term_id = ? ORDER BY id DESC LIMIT 1').get(req.student.id, term.id)
    : null;

  const tasks = clearanceCase
    ? db.prepare('SELECT * FROM clearance_office_tasks WHERE clearance_case_id = ? ORDER BY step_order ASC').all(clearanceCase.id)
    : [];

  res.json({
    eligible: Boolean(req.student.is_clearance_eligible),
    ineligibleReason: req.student.clearance_ineligible_reason,
    clearanceCase,
    tasks
  });
});

router.post('/start', (req, res) => {
  const db = getDb();
  if (!req.student.is_clearance_eligible) {
    return res.status(403).json({
      error: req.student.clearance_ineligible_reason || 'You are not currently eligible to initiate clearance.'
    });
  }

  const term = db.prepare('SELECT * FROM academic_terms WHERE is_current = 1 LIMIT 1').get();
  if (!term) return res.status(400).json({ error: 'No active term configured.' });

  const existing = db.prepare('SELECT * FROM clearance_cases WHERE student_id = ? AND term_id = ?').get(req.student.id, term.id);
  if (existing) {
    return res.status(400).json({ error: `Clearance case ${existing.reference_number} already exists for this term.` });
  }

  const { reason } = req.body || {};
  const caseReason = (reason && String(reason).trim()) || 'Graduation Clearance';
  const ref = generateReference('CLR');

  const caseId = db.prepare(`
    INSERT INTO clearance_cases (reference_number, student_id, term_id, reason, status)
    VALUES (?, ?, ?, ?, 'In Progress')
  `).run(ref, req.student.id, term.id, caseReason).lastInsertRowid;

  const insertTask = db.prepare(`
    INSERT INTO clearance_office_tasks (clearance_case_id, office_code, office_name, office_name_am, step_order, status, action_needed)
    VALUES (?, ?, ?, ?, ?, 'Pending', 'Awaiting office review')
  `);
  for (const office of universityConfig.clearanceOffices) {
    insertTask.run(caseId, office.code, office.name, office.nameAm, office.order);
  }

  db.prepare(`
    INSERT INTO activity_logs (student_id, actor_user_id, action_type, description, reference_number)
    VALUES (?, ?, 'clearance_started', ?, ?)
  `).run(req.student.id, req.user.id, `Initiated clearance case: ${caseReason}`, ref);

  const created = db.prepare('SELECT * FROM clearance_cases WHERE id = ?').get(caseId);
  const tasks = db.prepare('SELECT * FROM clearance_office_tasks WHERE clearance_case_id = ? ORDER BY step_order ASC').all(caseId);
  res.status(201).json({ clearanceCase: created, tasks });
});

router.post('/tasks/:taskId/respond', upload.single('evidence'), (req, res) => {
  const db = getDb();
  const task = db.prepare(`
    SELECT t.*, c.student_id, c.reference_number
    FROM clearance_office_tasks t
    JOIN clearance_cases c ON c.id = t.clearance_case_id
    WHERE t.id = ?
  `).get(Number(req.params.taskId));

  if (!task) return res.status(404).json({ error: 'Clearance office task not found' });
  if (task.student_id !== req.student.id) {
    return res.status(403).json({ error: 'Forbidden: You can only respond to your own clearance tasks' });
  }
  if (task.status === 'Approved') {
    return res.status(400).json({ error: 'This office task is already cleared.' });
  }

  const responseText = (req.body?.response || '').trim();
  if (!responseText && !req.file) {
    return res.status(400).json({ error: 'Provide a response message or upload an evidence file.' });
  }

  db.prepare(`
    UPDATE clearance_office_tasks
    SET student_response = COALESCE(?, student_response),
        evidence_file = COALESCE(?, evidence_file),
        evidence_original_name = COALESCE(?, evidence_original_name),
        status = 'Pending',
        action_needed = 'Response submitted — awaiting office re-review',
        updated_at = datetime('now')
    WHERE id = ?
  `).run(
    responseText || null,
    req.file ? req.file.filename : null,
    req.file ? req.file.originalname : null,
    task.id
  );

  // Re-evaluate parent case status
  const remainingQueries = db.prepare(
    `SELECT COUNT(*) as count FROM clearance_office_tasks WHERE clearance_case_id = ? AND status = 'Query'`
  ).get(task.clearance_case_id).count;

  if (remainingQueries === 0) {
    db.prepare(`UPDATE clearance_cases SET status = 'In Progress' WHERE id = ?`).run(task.clearance_case_id);
  }

  db.prepare(`
    INSERT INTO activity_logs (student_id, actor_user_id, action_type, description, reference_number)
    VALUES (?, ?, 'clearance_response', ?, ?)
  `).run(req.student.id, req.user.id, `Submitted response/evidence to ${task.office_name}`, task.reference_number);

  const updated = db.prepare('SELECT * FROM clearance_office_tasks WHERE id = ?').get(task.id);
  res.json({ task: updated });
});

// Explicitly block students from marking themselves cleared/approved
router.post('/tasks/:taskId/approve', (_req, res) => {
  res.status(403).json({ error: 'Forbidden: Students cannot approve their own clearance tasks or mark themselves cleared' });
});

export default router;

import { Router } from 'express';
import { getDb } from '../db/connection.js';
import { requireAuth } from '../middleware/auth.js';
import { requireRole } from '../middleware/rbac.js';
import { generateReference } from '../utils/reference.js';

const router = Router();
router.use(requireAuth, requireRole('student'));

router.get('/tickets', (req, res) => {
  const db = getDb();
  const tickets = db.prepare(
    'SELECT * FROM support_tickets WHERE student_id = ? ORDER BY created_at DESC, id DESC'
  ).all(req.student.id);
  res.json({ tickets });
});

router.post('/tickets', (req, res) => {
  const { category, subject, message } = req.body || {};
  if (!category || !subject || !message) {
    return res.status(400).json({ error: 'Category, subject, and message are required' });
  }

  const db = getDb();
  const ref = generateReference('SUP');
  const result = db.prepare(`
    INSERT INTO support_tickets (reference_number, student_id, category, subject, message)
    VALUES (?, ?, ?, ?, ?)
  `).run(ref, req.student.id, String(category).trim(), String(subject).trim(), String(message).trim());

  db.prepare(`
    INSERT INTO activity_logs (student_id, actor_user_id, action_type, description, reference_number)
    VALUES (?, ?, 'support_ticket', ?, ?)
  `).run(req.student.id, req.user.id, `Submitted support request: ${subject}`, ref);

  const created = db.prepare('SELECT * FROM support_tickets WHERE id = ?').get(result.lastInsertRowid);
  res.status(201).json({ ticket: created });
});

export default router;

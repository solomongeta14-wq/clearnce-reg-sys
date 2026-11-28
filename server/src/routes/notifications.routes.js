import { Router } from 'express';
import { getDb } from '../db/connection.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();
router.use(requireAuth);

router.get('/', (req, res) => {
  const db = getDb();
  const notifications = db.prepare(
    'SELECT * FROM notifications WHERE user_id = ? ORDER BY created_at DESC, id DESC'
  ).all(req.user.id);
  const unreadCount = notifications.filter((n) => !n.is_read).length;
  res.json({ notifications, unreadCount });
});

router.patch('/:id/read', (req, res) => {
  const db = getDb();
  const notif = db.prepare('SELECT * FROM notifications WHERE id = ?').get(Number(req.params.id));
  if (!notif) return res.status(404).json({ error: 'Notification not found' });
  if (notif.user_id !== req.user.id) return res.status(403).json({ error: 'Forbidden' });

  db.prepare('UPDATE notifications SET is_read = 1 WHERE id = ?').run(notif.id);
  res.json({ success: true });
});

router.post('/read-all', (req, res) => {
  const db = getDb();
  db.prepare('UPDATE notifications SET is_read = 1 WHERE user_id = ?').run(req.user.id);
  res.json({ success: true });
});

export default router;

import { Router } from 'express';
import { getDb } from '../db/connection.js';
import { verifyPassword, signToken } from '../utils/crypto.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

router.post('/login', (req, res) => {
  const { username, password } = req.body || {};
  if (!username || !password) {
    return res.status(400).json({ error: 'Username and password are required' });
  }

  const db = getDb();
  const user = db.prepare(
    'SELECT id, username, email, password_hash, role, department, campus, language_pref, is_active FROM users WHERE username = ? OR email = ?'
  ).get(username.trim(), username.trim());

  if (!user || !user.is_active || !verifyPassword(password, user.password_hash)) {
    return res.status(401).json({ error: 'Invalid username or password' });
  }

  let student = null;
  if (user.role === 'student') {
    student = db.prepare('SELECT * FROM students WHERE user_id = ?').get(user.id);
  }

  const token = signToken({ sub: user.id, role: user.role });

  res.json({
    token,
    user: {
      id: user.id,
      username: user.username,
      email: user.email,
      role: user.role,
      department: user.department,
      campus: user.campus,
      languagePref: user.language_pref
    },
    student
  });
});

router.get('/me', requireAuth, (req, res) => {
  res.json({
    user: {
      id: req.user.id,
      username: req.user.username,
      email: req.user.email,
      role: req.user.role,
      department: req.user.department,
      campus: req.user.campus,
      languagePref: req.user.language_pref
    },
    student: req.student || null
  });
});

router.patch('/language', requireAuth, (req, res) => {
  const { language } = req.body || {};
  if (!['en', 'am'].includes(language)) {
    return res.status(400).json({ error: 'Unsupported language. Supported: en, am' });
  }
  const db = getDb();
  db.prepare('UPDATE users SET language_pref = ? WHERE id = ?').run(language, req.user.id);
  res.json({ languagePref: language });
});

router.post('/logout', requireAuth, (_req, res) => {
  res.json({ success: true, message: 'Logged out securely' });
});

export default router;

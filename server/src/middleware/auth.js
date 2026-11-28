import { verifyToken } from '../utils/crypto.js';
import { getDb } from '../db/connection.js';

/**
 * Authenticates incoming requests via Bearer JWT token (or ?token= query for file downloads).
 * Attaches req.user and, for student users, req.student.
 */
export function requireAuth(req, res, next) {
  const authHeader = req.headers.authorization || '';
  const bearerToken = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : null;
  const token = bearerToken || (typeof req.query.token === 'string' ? req.query.token : null);

  if (!token) {
    return res.status(401).json({ error: 'Authentication required' });
  }

  const payload = verifyToken(token);
  if (!payload || !payload.sub) {
    return res.status(401).json({ error: 'Invalid or expired session token' });
  }

  const db = getDb();
  const user = db.prepare(
    'SELECT id, username, email, role, department, campus, language_pref, is_active FROM users WHERE id = ?'
  ).get(payload.sub);

  if (!user || !user.is_active) {
    return res.status(401).json({ error: 'Account is inactive or not found' });
  }

  req.user = user;

  if (user.role === 'student') {
    const student = db.prepare('SELECT * FROM students WHERE user_id = ?').get(user.id);
    if (!student) {
      return res.status(403).json({ error: 'Student profile not linked to account' });
    }
    req.student = student;
  }

  next();
}

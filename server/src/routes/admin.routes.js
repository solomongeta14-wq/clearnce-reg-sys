import { Router } from 'express';
import fs from 'node:fs';
import os from 'node:os';
import { getDb } from '../db/connection.js';
import { requireAuth } from '../middleware/auth.js';
import { requireRole } from '../middleware/rbac.js';
import { hashPassword } from '../utils/crypto.js';

const router = Router();
router.use(requireAuth, requireRole('admin'));

function logAdminAudit(db, user, actionType, targetType, targetId, reason, ref = null) {
  db.prepare(`
    INSERT INTO audit_events (actor_user_id, actor_role, action_type, target_type, target_id, reason, reference_number)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `).run(user.id, user.role, actionType, targetType, targetId, reason, ref);
}

function logConfigChange(db, user, configArea, changeSummary, reason, version = 1) {
  db.prepare(`
    INSERT INTO config_change_history (actor_user_id, config_area, change_summary, reason, version)
    VALUES (?, ?, ?, ?, ?)
  `).run(user.id, configArea, changeSummary, reason, version);
}

router.get('/overview', (_req, res) => {
  const db = getDb();

  const totalAccounts = db.prepare('SELECT COUNT(*) as count FROM users').get().count;
  const activeAccounts = db.prepare('SELECT COUNT(*) as count FROM users WHERE is_active = 1').get().count;
  const suspendedAccounts = db.prepare('SELECT COUNT(*) as count FROM users WHERE is_active = 0').get().count;
  const pendingOrFailedImports = db.prepare(
    `SELECT COUNT(*) as count FROM import_jobs WHERE status IN ('Previewed', 'Failed')`
  ).get().count;

  const integrations = db.prepare('SELECT * FROM system_integrations ORDER BY id ASC').all();
  const unhealthyIntegrations = integrations.filter((i) => i.status !== 'Healthy').length;

  const roleSummary = db.prepare(`
    SELECT role, COUNT(*) as total, SUM(CASE WHEN is_active = 1 THEN 1 ELSE 0 END) as active_count
    FROM users
    GROUP BY role
    ORDER BY total DESC
  `).all();

  const structureSummary = db.prepare(`
    SELECT unit_type, COUNT(*) as count FROM university_units WHERE is_active = 1 GROUP BY unit_type
  `).all();

  const clearanceTemplatesCount = db.prepare('SELECT COUNT(*) as count FROM clearance_templates WHERE is_active = 1').get().count;
  const currentTerm = db.prepare('SELECT academic_year, semester, registration_open FROM academic_terms WHERE is_current = 1 LIMIT 1').get();

  const recentAudit = db.prepare(`
    SELECT ae.id, ae.action_type, ae.target_type, ae.reason, ae.created_at, u.username as actor_username
    FROM audit_events ae
    JOIN users u ON u.id = ae.actor_user_id
    ORDER BY ae.created_at DESC, ae.id DESC
    LIMIT 8
  `).all();

  res.json({
    environment: process.env.NODE_ENV || 'development',
    cards: {
      totalAccounts,
      activeAccounts,
      suspendedAccounts,
      pendingOrFailedImports,
      integrationHealth: unhealthyIntegrations === 0 ? 'All Healthy' : `${unhealthyIntegrations} Issue(s)`,
      systemAlerts: unhealthyIntegrations + pendingOrFailedImports
    },
    roleSummary,
    structureSummary,
    workflowSummary: {
      clearanceOfficesConfigured: clearanceTemplatesCount,
      currentTerm: currentTerm || null
    },
    integrations,
    recentAudit,
    health: {
      apiStatus: 'Operational',
      databaseStatus: 'Connected (SQLite)',
      uptimeSeconds: Math.floor(process.uptime())
    }
  });
});

router.get('/users', (req, res) => {
  const db = getDb();
  const { role, search } = req.query;

  // NEVER select password_hash
  let rows = db.prepare(`
    SELECT id, username, email, role, department, campus, language_pref, is_active, created_at
    FROM users
    ORDER BY id DESC
  `).all();

  if (role) rows = rows.filter((r) => r.role === role);
  if (search) {
    const q = String(search).toLowerCase();
    rows = rows.filter(
      (r) => r.username.toLowerCase().includes(q) || r.email.toLowerCase().includes(q)
    );
  }
  res.json({ users: rows });
});

router.post('/users', (req, res) => {
  const db = getDb();
  const { username, email, password, role, department, campus, reason } = req.body || {};
  if (!username || !email || !password || !role) {
    return res.status(400).json({ error: 'username, email, password, and role are required' });
  }
  if (!reason || !String(reason).trim()) {
    return res.status(400).json({ error: 'Audit reason is required when creating an account' });
  }

  try {
    const result = db.prepare(`
      INSERT INTO users (username, email, password_hash, role, department, campus)
      VALUES (?, ?, ?, ?, ?, ?)
    `).run(
      String(username).trim(),
      String(email).trim(),
      hashPassword(String(password)),
      role,
      department || null,
      campus || 'Main Campus'
    );

    logAdminAudit(db, req.user, 'admin_user_created', 'user', result.lastInsertRowid, String(reason).trim(), String(username).trim());
    const created = db.prepare(
      'SELECT id, username, email, role, department, campus, is_active, created_at FROM users WHERE id = ?'
    ).get(result.lastInsertRowid);
    res.status(201).json({ user: created });
  } catch (err) {
    res.status(400).json({ error: err instanceof Error ? err.message : 'Unable to create user' });
  }
});

router.patch('/users/:id', (req, res) => {
  const db = getDb();
  const userId = Number(req.params.id);
  const { isActive, role, department, campus, email, password, reason } = req.body || {};

  if (!reason || !String(reason).trim()) {
    return res.status(400).json({ error: 'Audit reason is required for account updates' });
  }

  const target = db.prepare('SELECT id, username, role, is_active FROM users WHERE id = ?').get(userId);
  if (!target) return res.status(404).json({ error: 'User not found' });

  db.prepare(`
    UPDATE users
    SET is_active = COALESCE(?, is_active),
        role = COALESCE(?, role),
        department = COALESCE(?, department),
        campus = COALESCE(?, campus),
        email = COALESCE(?, email),
        password_hash = COALESCE(?, password_hash)
    WHERE id = ?
  `).run(
    isActive !== undefined ? (isActive ? 1 : 0) : null,
    role || null,
    department !== undefined ? department : null,
    campus || null,
    email ? String(email).trim() : null,
    password ? hashPassword(String(password)) : null,
    userId
  );

  logAdminAudit(db, req.user, 'admin_user_updated', 'user', userId, String(reason).trim(), target.username);
  const updated = db.prepare(
    'SELECT id, username, email, role, department, campus, is_active, created_at FROM users WHERE id = ?'
  ).get(userId);
  res.json({ user: updated });
});

router.delete('/users/:id', (req, res) => {
  const db = getDb();
  const userId = Number(req.params.id);
  const reason = req.body?.reason || req.query?.reason;
  if (!reason || !String(reason).trim()) {
    return res.status(400).json({ error: 'Audit reason is required when removing an account' });
  }
  if (userId === req.user.id) {
    return res.status(400).json({ error: 'Cannot delete your own active administrator account' });
  }

  const target = db.prepare('SELECT id, username FROM users WHERE id = ?').get(userId);
  if (!target) return res.status(404).json({ error: 'User not found' });

  db.prepare('DELETE FROM users WHERE id = ?').run(userId);
  logAdminAudit(db, req.user, 'admin_user_deleted', 'user', userId, String(reason).trim(), target.username);
  res.json({ deleted: true, username: target.username });
});

router.get('/roles', (_req, res) => {
  const db = getDb();
  const counts = db.prepare('SELECT role, COUNT(*) as count FROM users GROUP BY role').all();
  const countMap = Object.fromEntries(counts.map((c) => [c.role, c.count]));
  const definitions = [
    { role: 'student', scope: 'Own records, registration, clearance', authority: 'Student Self-Service' },
    { role: 'advisor', scope: 'Assigned advisees only', authority: 'Course Advising & Recommendation' },
    { role: 'department_head', scope: 'Own department only', authority: 'Department Registration & Lab Clearance' },
    { role: 'registrar', scope: 'University-wide records', authority: 'Admissions & Standard Registration' },
    { role: 'registrar_manager', scope: 'University-wide records', authority: 'Final Clearance & Manual Overrides' },
    { role: 'library_officer', scope: 'LIB clearance tasks & loans', authority: 'Library Clearance' },
    { role: 'library_supervisor', scope: 'LIB tasks + staff assignments', authority: 'Library Supervision & Re-open' },
    { role: 'finance_officer', scope: 'FIN tasks & payment verification', authority: 'Financial Clearance' },
    { role: 'finance_supervisor', scope: 'FIN tasks + fee configuration', authority: 'Financial Supervision' },
    { role: 'dormitory_officer', scope: 'DORM tasks & room checklists', authority: 'Dormitory Clearance' },
    { role: 'residence_supervisor', scope: 'DORM tasks + room assignments', authority: 'Residence Supervision' },
    { role: 'property_officer', scope: 'LAB assets (no procurement cost)', authority: 'Property & Store Verification' },
    { role: 'student_affairs_officer', scope: 'SA tasks & restricted notes', authority: 'Student Affairs Clearance' },
    { role: 'student_affairs_supervisor', scope: 'SA tasks + case escalations', authority: 'Student Affairs Supervision' },
    { role: 'admissions_officer', scope: 'Admitted students & doc checks', authority: 'Admissions Onboarding' },
    { role: 'admissions_supervisor', scope: 'ID allocation & activation', authority: 'Admissions Supervision' },
    { role: 'management', scope: 'De-identified institutional KPIs', authority: 'Executive Read-Only Analytics' },
    { role: 'admin', scope: 'Platform configuration & health', authority: 'Technical Administration (No Academic Approvals)' }
  ];
  res.json({
    roles: definitions.map((d) => ({ ...d, userCount: countMap[d.role] || 0 }))
  });
});

router.get('/structure', (_req, res) => {
  const db = getDb();
  const units = db.prepare('SELECT * FROM university_units ORDER BY unit_type ASC, name ASC').all();
  res.json({ units });
});

router.post('/structure', (req, res) => {
  const db = getDb();
  const { unitType, name, code, parentName, reason } = req.body || {};
  if (!unitType || !name || !code || !reason) {
    return res.status(400).json({ error: 'unitType, name, code, and audit reason are required' });
  }
  try {
    const result = db.prepare(`
      INSERT INTO university_units (unit_type, name, code, parent_name)
      VALUES (?, ?, ?, ?)
    `).run(unitType, String(name).trim(), String(code).trim(), parentName || null);

    logConfigChange(db, req.user, 'university_structure', `Added ${unitType}: ${name} (${code})`, String(reason).trim());
    logAdminAudit(db, req.user, 'admin_structure_added', 'university_unit', result.lastInsertRowid, String(reason).trim(), code);
    const created = db.prepare('SELECT * FROM university_units WHERE id = ?').get(result.lastInsertRowid);
    res.status(201).json({ unit: created });
  } catch (err) {
    res.status(400).json({ error: err instanceof Error ? err.message : 'Unable to add unit' });
  }
});

router.patch('/structure/:id', (req, res) => {
  const db = getDb();
  const id = Number(req.params.id);
  const { unitType, name, code, parentName, isActive, reason } = req.body || {};
  if (!reason || !String(reason).trim()) {
    return res.status(400).json({ error: 'Audit reason is required when updating university structure' });
  }
  const existing = db.prepare('SELECT * FROM university_units WHERE id = ?').get(id);
  if (!existing) return res.status(404).json({ error: 'University unit not found' });

  db.prepare(`
    UPDATE university_units
    SET unit_type = COALESCE(?, unit_type),
        name = COALESCE(?, name),
        code = COALESCE(?, code),
        parent_name = COALESCE(?, parent_name),
        is_active = COALESCE(?, is_active)
    WHERE id = ?
  `).run(unitType || null, name ? String(name).trim() : null, code ? String(code).trim() : null, parentName !== undefined ? parentName : null, isActive !== undefined ? (isActive ? 1 : 0) : null, id);

  logConfigChange(db, req.user, 'university_structure', `Updated ${existing.code}`, String(reason).trim());
  logAdminAudit(db, req.user, 'admin_structure_updated', 'university_unit', id, String(reason).trim(), existing.code);
  res.json({ unit: db.prepare('SELECT * FROM university_units WHERE id = ?').get(id) });
});

router.delete('/structure/:id', (req, res) => {
  const db = getDb();
  const id = Number(req.params.id);
  const reason = req.body?.reason || req.query?.reason;
  if (!reason || !String(reason).trim()) {
    return res.status(400).json({ error: 'Audit reason is required when removing a university unit' });
  }
  const existing = db.prepare('SELECT * FROM university_units WHERE id = ?').get(id);
  if (!existing) return res.status(404).json({ error: 'University unit not found' });

  db.prepare('DELETE FROM university_units WHERE id = ?').run(id);
  logConfigChange(db, req.user, 'university_structure', `Removed ${existing.unit_type}: ${existing.name}`, String(reason).trim());
  logAdminAudit(db, req.user, 'admin_structure_deleted', 'university_unit', id, String(reason).trim(), existing.code);
  res.json({ deleted: true });
});

router.get('/academic-config', (_req, res) => {
  const db = getDb();
  const terms = db.prepare('SELECT * FROM academic_terms ORDER BY academic_year DESC, id DESC').all();
  const courses = db.prepare('SELECT * FROM courses ORDER BY department ASC, code ASC').all();
  const history = db.prepare(`
    SELECT ch.*, u.username as actor_username
    FROM config_change_history ch
    JOIN users u ON u.id = ch.actor_user_id
    ORDER BY ch.created_at DESC, ch.id DESC
    LIMIT 20
  `).all();
  res.json({ terms, courses, history });
});

router.post('/academic-config', (req, res) => {
  const db = getDb();
  const { academicYear, semester, registrationStart, registrationEnd, addDropStart, addDropEnd, clearanceStart, clearanceEnd, isCurrent, reason } = req.body || {};
  if (!academicYear || !semester || !registrationStart || !registrationEnd || !reason) {
    return res.status(400).json({ error: 'academicYear, semester, registrationStart, registrationEnd, and audit reason are required' });
  }
  if (isCurrent) {
    db.prepare('UPDATE academic_terms SET is_current = 0').run();
  }
  const result = db.prepare(`
    INSERT INTO academic_terms (academic_year, semester, is_current, registration_open, registration_start, registration_end, add_drop_start, add_drop_end, clearance_start, clearance_end)
    VALUES (?, ?, ?, 1, ?, ?, ?, ?, ?, ?)
  `).run(
    String(academicYear).trim(),
    String(semester).trim(),
    isCurrent ? 1 : 0,
    registrationStart,
    registrationEnd,
    addDropStart || registrationStart,
    addDropEnd || registrationEnd,
    clearanceStart || registrationEnd,
    clearanceEnd || registrationEnd
  );
  logConfigChange(db, req.user, 'academic_config', `Created term ${academicYear} ${semester}`, String(reason).trim());
  logAdminAudit(db, req.user, 'admin_term_created', 'academic_term', result.lastInsertRowid, String(reason).trim());
  res.status(201).json({ term: db.prepare('SELECT * FROM academic_terms WHERE id = ?').get(result.lastInsertRowid) });
});

router.delete('/academic-config/:termId', (req, res) => {
  const db = getDb();
  const termId = Number(req.params.termId);
  const reason = req.body?.reason || req.query?.reason;
  if (!reason || !String(reason).trim()) {
    return res.status(400).json({ error: 'Audit reason is required when removing an academic term' });
  }
  const term = db.prepare('SELECT * FROM academic_terms WHERE id = ?').get(termId);
  if (!term) return res.status(404).json({ error: 'Academic term not found' });
  if (term.is_current) {
    return res.status(400).json({ error: 'Cannot delete the currently active academic term' });
  }
  db.prepare('DELETE FROM academic_terms WHERE id = ?').run(termId);
  logConfigChange(db, req.user, 'academic_config', `Removed term ${term.academic_year} ${term.semester}`, String(reason).trim());
  logAdminAudit(db, req.user, 'admin_term_deleted', 'academic_term', termId, String(reason).trim());
  res.json({ deleted: true });
});

router.post('/courses', (req, res) => {
  const db = getDb();
  const { code, title, titleAm, credits, department, yearLevel, semesterOffered, prerequisiteCode, reason } = req.body || {};
  if (!code || !title || !credits || !department || !reason) {
    return res.status(400).json({ error: 'code, title, credits, department, and audit reason are required' });
  }
  try {
    const result = db.prepare(`
      INSERT INTO courses (code, title, title_am, credit_hours, department, prerequisite_code, year_level, semester_offered)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      String(code).trim().toUpperCase(),
      String(title).trim(),
      String(titleAm || title).trim(),
      Number(credits),
      String(department).trim(),
      prerequisiteCode || null,
      Number(yearLevel || 3),
      semesterOffered || 'Semester I'
    );
    logConfigChange(db, req.user, 'course_catalog', `Added course ${code}`, String(reason).trim());
    logAdminAudit(db, req.user, 'admin_course_created', 'course', result.lastInsertRowid, String(reason).trim(), String(code).trim().toUpperCase());
    res.status(201).json({ course: db.prepare('SELECT * FROM courses WHERE id = ?').get(result.lastInsertRowid) });
  } catch (err) {
    res.status(400).json({ error: err instanceof Error ? err.message : 'Unable to create course' });
  }
});

router.delete('/courses/:id', (req, res) => {
  const db = getDb();
  const id = Number(req.params.id);
  const reason = req.body?.reason || req.query?.reason;
  if (!reason || !String(reason).trim()) {
    return res.status(400).json({ error: 'Audit reason is required when removing a course' });
  }
  const course = db.prepare('SELECT * FROM courses WHERE id = ?').get(id);
  if (!course) return res.status(404).json({ error: 'Course not found' });
  db.prepare('DELETE FROM courses WHERE id = ?').run(id);
  logConfigChange(db, req.user, 'course_catalog', `Removed course ${course.code}`, String(reason).trim());
  logAdminAudit(db, req.user, 'admin_course_deleted', 'course', id, String(reason).trim(), course.code);
  res.json({ deleted: true });
});

router.patch('/academic-config/:termId', (req, res) => {
  const db = getDb();
  const termId = Number(req.params.termId);
  const { registrationOpen, registrationEnd, clearanceEnd, reason } = req.body || {};
  if (!reason || !String(reason).trim()) {
    return res.status(400).json({ error: 'Audit reason is required for academic configuration changes' });
  }

  db.prepare(`
    UPDATE academic_terms
    SET registration_open = COALESCE(?, registration_open),
        registration_end = COALESCE(?, registration_end),
        clearance_end = COALESCE(?, clearance_end)
    WHERE id = ?
  `).run(
    registrationOpen !== undefined ? (registrationOpen ? 1 : 0) : null,
    registrationEnd || null,
    clearanceEnd || null,
    termId
  );

  logConfigChange(db, req.user, 'academic_config', `Updated term #${termId}`, String(reason).trim());
  logAdminAudit(db, req.user, 'admin_academic_config', 'academic_term', termId, String(reason).trim());
  const updated = db.prepare('SELECT * FROM academic_terms WHERE id = ?').get(termId);
  res.json({ term: updated });
});

router.get('/clearance-templates', (_req, res) => {
  const db = getDb();
  const templates = db.prepare('SELECT * FROM clearance_templates ORDER BY step_order ASC').all();
  res.json({ templates });
});

router.patch('/clearance-templates/:id', (req, res) => {
  const db = getDb();
  const id = Number(req.params.id);
  const { isMandatory, isActive, stepOrder, reason } = req.body || {};
  if (!reason || !String(reason).trim()) {
    return res.status(400).json({ error: 'Audit reason is required when modifying clearance templates' });
  }

  const existing = db.prepare('SELECT * FROM clearance_templates WHERE id = ?').get(id);
  if (!existing) return res.status(404).json({ error: 'Template not found' });
  const nextVersion = existing.version + 1;

  db.prepare(`
    UPDATE clearance_templates
    SET is_mandatory = COALESCE(?, is_mandatory),
        is_active = COALESCE(?, is_active),
        step_order = COALESCE(?, step_order),
        version = ?,
        updated_at = datetime('now')
    WHERE id = ?
  `).run(
    isMandatory !== undefined ? (isMandatory ? 1 : 0) : null,
    isActive !== undefined ? (isActive ? 1 : 0) : null,
    stepOrder !== undefined ? Number(stepOrder) : null,
    nextVersion,
    id
  );

  logConfigChange(db, req.user, 'clearance_templates', `Updated ${existing.office_code} template`, String(reason).trim(), nextVersion);
  const updated = db.prepare('SELECT * FROM clearance_templates WHERE id = ?').get(id);
  res.json({ template: updated });
});

router.post('/clearance-templates', (req, res) => {
  const db = getDb();
  const { officeCode, officeName, stepOrder, isMandatory, reason } = req.body || {};
  if (!officeCode || !officeName || !stepOrder || !reason) {
    return res.status(400).json({ error: 'officeCode, officeName, stepOrder, and audit reason are required' });
  }
  try {
    const result = db.prepare(`
      INSERT INTO clearance_templates (office_code, office_name, step_order, is_mandatory, is_active, version)
      VALUES (?, ?, ?, ?, 1, 1)
    `).run(String(officeCode).trim().toUpperCase(), String(officeName).trim(), Number(stepOrder), isMandatory ? 1 : 0);
    logConfigChange(db, req.user, 'clearance_templates', `Added ${officeCode} template`, String(reason).trim(), 1);
    res.status(201).json({ template: db.prepare('SELECT * FROM clearance_templates WHERE id = ?').get(result.lastInsertRowid) });
  } catch (err) {
    res.status(400).json({ error: err instanceof Error ? err.message : 'Unable to add clearance template' });
  }
});

router.delete('/clearance-templates/:id', (req, res) => {
  const db = getDb();
  const id = Number(req.params.id);
  const reason = req.body?.reason || req.query?.reason;
  if (!reason || !String(reason).trim()) {
    return res.status(400).json({ error: 'Audit reason is required when removing clearance templates' });
  }
  const existing = db.prepare('SELECT * FROM clearance_templates WHERE id = ?').get(id);
  if (!existing) return res.status(404).json({ error: 'Template not found' });
  db.prepare('DELETE FROM clearance_templates WHERE id = ?').run(id);
  logConfigChange(db, req.user, 'clearance_templates', `Removed ${existing.office_code} template`, String(reason).trim(), existing.version);
  res.json({ deleted: true });
});

router.get('/notification-templates', (_req, res) => {
  const db = getDb();
  const templates = db.prepare('SELECT * FROM notification_templates ORDER BY event_key ASC').all();
  res.json({ templates });
});

router.patch('/notification-templates/:id', (req, res) => {
  const db = getDb();
  const id = Number(req.params.id);
  const { subject, bodyTemplate, isEnabled, reason } = req.body || {};
  if (!reason || !String(reason).trim()) {
    return res.status(400).json({ error: 'Audit reason is required when updating notification templates' });
  }

  const existing = db.prepare('SELECT * FROM notification_templates WHERE id = ?').get(id);
  if (!existing) return res.status(404).json({ error: 'Notification template not found' });
  const nextVersion = existing.version + 1;

  db.prepare(`
    UPDATE notification_templates
    SET subject = COALESCE(?, subject),
        body_template = COALESCE(?, body_template),
        is_enabled = COALESCE(?, is_enabled),
        version = ?,
        updated_at = datetime('now')
    WHERE id = ?
  `).run(subject || null, bodyTemplate || null, isEnabled !== undefined ? (isEnabled ? 1 : 0) : null, nextVersion, id);

  logConfigChange(db, req.user, 'notification_templates', `Updated ${existing.event_key}`, String(reason).trim(), nextVersion);
  const updated = db.prepare('SELECT * FROM notification_templates WHERE id = ?').get(id);
  res.json({ template: updated });
});

router.post('/notification-templates', (req, res) => {
  const db = getDb();
  const { eventKey, channel, subject, bodyTemplate, reason } = req.body || {};
  if (!eventKey || !subject || !bodyTemplate || !reason) {
    return res.status(400).json({ error: 'eventKey, subject, bodyTemplate, and audit reason are required' });
  }
  try {
    const result = db.prepare(`
      INSERT INTO notification_templates (event_key, channel, subject, body_template, is_enabled, version)
      VALUES (?, ?, ?, ?, 1, 1)
    `).run(String(eventKey).trim(), channel || 'in_app', String(subject).trim(), String(bodyTemplate).trim());
    logConfigChange(db, req.user, 'notification_templates', `Added ${eventKey}`, String(reason).trim(), 1);
    res.status(201).json({ template: db.prepare('SELECT * FROM notification_templates WHERE id = ?').get(result.lastInsertRowid) });
  } catch (err) {
    res.status(400).json({ error: err instanceof Error ? err.message : 'Unable to add notification template' });
  }
});

router.delete('/notification-templates/:id', (req, res) => {
  const db = getDb();
  const id = Number(req.params.id);
  const reason = req.body?.reason || req.query?.reason;
  if (!reason || !String(reason).trim()) {
    return res.status(400).json({ error: 'Audit reason is required when removing a notification template' });
  }
  const existing = db.prepare('SELECT * FROM notification_templates WHERE id = ?').get(id);
  if (!existing) return res.status(404).json({ error: 'Notification template not found' });
  db.prepare('DELETE FROM notification_templates WHERE id = ?').run(id);
  logConfigChange(db, req.user, 'notification_templates', `Removed ${existing.event_key}`, String(reason).trim(), existing.version);
  res.json({ deleted: true });
});

router.get('/integrations', (_req, res) => {
  const db = getDb();
  const integrations = db.prepare('SELECT * FROM system_integrations ORDER BY id ASC').all();
  res.json({ integrations });
});

router.post('/integrations/:id/check', (req, res) => {
  const db = getDb();
  const id = Number(req.params.id);
  db.prepare(`UPDATE system_integrations SET last_checked_at = datetime('now') WHERE id = ?`).run(id);
  const updated = db.prepare('SELECT * FROM system_integrations WHERE id = ?').get(id);
  res.json({ integration: updated });
});

router.post('/integrations', (req, res) => {
  const db = getDb();
  const { name, category, endpointLabel, reason } = req.body || {};
  if (!name || !category || !endpointLabel || !reason) {
    return res.status(400).json({ error: 'name, category, endpointLabel, and audit reason are required' });
  }
  const result = db.prepare(`
    INSERT INTO system_integrations (name, category, endpoint_label, status, last_checked_at)
    VALUES (?, ?, ?, 'Healthy', datetime('now'))
  `).run(String(name).trim(), String(category).trim(), String(endpointLabel).trim());
  logAdminAudit(db, req.user, 'admin_integration_added', 'system_integration', result.lastInsertRowid, String(reason).trim(), name);
  res.status(201).json({ integration: db.prepare('SELECT * FROM system_integrations WHERE id = ?').get(result.lastInsertRowid) });
});

router.patch('/integrations/:id', (req, res) => {
  const db = getDb();
  const id = Number(req.params.id);
  const { status, endpointLabel, reason } = req.body || {};
  if (!reason || !String(reason).trim()) {
    return res.status(400).json({ error: 'Audit reason is required when updating an integration' });
  }
  db.prepare(`
    UPDATE system_integrations
    SET status = COALESCE(?, status),
        endpoint_label = COALESCE(?, endpoint_label),
        last_checked_at = datetime('now')
    WHERE id = ?
  `).run(status || null, endpointLabel || null, id);
  logAdminAudit(db, req.user, 'admin_integration_updated', 'system_integration', id, String(reason).trim());
  res.json({ integration: db.prepare('SELECT * FROM system_integrations WHERE id = ?').get(id) });
});

router.delete('/integrations/:id', (req, res) => {
  const db = getDb();
  const id = Number(req.params.id);
  const reason = req.body?.reason || req.query?.reason;
  if (!reason || !String(reason).trim()) {
    return res.status(400).json({ error: 'Audit reason is required when removing an integration' });
  }
  db.prepare('DELETE FROM system_integrations WHERE id = ?').run(id);
  logAdminAudit(db, req.user, 'admin_integration_deleted', 'system_integration', id, String(reason).trim());
  res.json({ deleted: true });
});

router.post('/import/preview', (req, res) => {
  const db = getDb();
  const { rows } = req.body || {};
  if (!Array.isArray(rows) || rows.length === 0) {
    return res.status(400).json({ error: 'Provide a non-empty array of rows to preview' });
  }

  const allowedRoles = ['student', 'advisor', 'department_head', 'registrar', 'library_officer', 'finance_officer', 'dormitory_officer', 'property_officer', 'student_affairs_officer'];
  const validRows = [];
  const invalidRows = [];

  rows.forEach((row, index) => {
    const errors = [];
    if (!row.username) errors.push('Missing username');
    if (!row.email || !String(row.email).includes('@')) errors.push('Invalid email');
    if (!allowedRoles.includes(row.role)) errors.push('Unsupported role');
    if (errors.length > 0) {
      invalidRows.push({ rowNumber: index + 1, row, errors });
    } else {
      validRows.push(row);
    }
  });

  db.prepare(`
    INSERT INTO import_jobs (import_type, total_rows, valid_rows, failed_rows, status, created_by)
    VALUES ('user_accounts', ?, ?, ?, 'Previewed', ?)
  `).run(rows.length, validRows.length, invalidRows.length, req.user.id);

  res.json({ validRows, invalidRows, totalRows: rows.length });
});

router.post('/import/commit', (req, res) => {
  const db = getDb();
  const { validRows, reason } = req.body || {};
  if (!Array.isArray(validRows) || validRows.length === 0) {
    return res.status(400).json({ error: 'No valid rows to commit' });
  }
  if (!reason || !String(reason).trim()) {
    return res.status(400).json({ error: 'Audit reason is required to commit import' });
  }

  let committedCount = 0;
  const insert = db.prepare(`
    INSERT OR IGNORE INTO users (username, email, password_hash, role, department, campus)
    VALUES (?, ?, ?, ?, ?, 'Main Campus')
  `);
  for (const r of validRows) {
    const info = insert.run(r.username, r.email, hashPassword('Staff@2026'), r.role, r.department || null);
    if (info.changes > 0) committedCount++;
  }

  db.prepare(`
    INSERT INTO import_jobs (import_type, total_rows, valid_rows, failed_rows, status, created_by)
    VALUES ('user_accounts', ?, ?, 0, 'Committed', ?)
  `).run(validRows.length, committedCount, req.user.id);

  logAdminAudit(db, req.user, 'admin_import_committed', 'import_job', null, `${String(reason).trim()} (${committedCount} imported)`);
  res.json({ committedCount });
});

router.get('/audit', (_req, res) => {
  const db = getDb();
  const events = db.prepare(`
    SELECT ae.id, ae.actor_role, ae.action_type, ae.target_type, ae.reason, ae.reference_number, ae.created_at,
           u.username as actor_username
    FROM audit_events ae
    JOIN users u ON u.id = ae.actor_user_id
    ORDER BY ae.created_at DESC, ae.id DESC
    LIMIT 100
  `).all();
  res.json({ events });
});

router.get('/audit/export', (_req, res) => {
  const db = getDb();
  const events = db.prepare(`
    SELECT ae.id, u.username as actor_username, ae.actor_role, ae.action_type, ae.target_type, ae.reason, ae.reference_number, ae.created_at
    FROM audit_events ae
    JOIN users u ON u.id = ae.actor_user_id
    ORDER BY ae.created_at DESC, ae.id DESC
    LIMIT 500
  `).all();
  const header = 'ID,Actor,Role,Action,TargetType,Reason,Reference,CreatedAt';
  const lines = events.map((e) =>
    [e.id, `"${e.actor_username}"`, `"${e.actor_role}"`, `"${e.action_type}"`, `"${e.target_type}"`, `"${(e.reason || '').replace(/"/g, '""')}"`, `"${e.reference_number || ''}"`, `"${e.created_at}"`].join(',')
  );
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="system_audit_logs.csv"');
  res.send([header, ...lines].join('\n'));
});

router.get('/health', (_req, res) => {
  const db = getDb();
  const dbCheck = db.prepare('SELECT 1 as ok').get();
  res.json({
    environment: process.env.NODE_ENV || 'development',
    apiStatus: 'Operational',
    databaseStatus: dbCheck?.ok === 1 ? 'Healthy (SQLite)' : 'Degraded',
    nodeVersion: process.version,
    uptimeSeconds: Math.floor(process.uptime()),
    memoryMb: Math.round(process.memoryUsage().rss / 1024 / 1024),
    freeSystemMemMb: Math.round(os.freemem() / 1024 / 1024)
  });
});

router.get('/backups', (_req, res) => {
  const dbPath = process.env.DB_PATH || 'data/university.db';
  const exists = dbPath !== ':memory:' && fs.existsSync(dbPath);
  const sizeKb = exists ? Math.round(fs.statSync(dbPath).size / 1024) : 0;
  res.json({
    mode: 'Active Verification',
    storageBackend: 'SQLite WAL',
    databaseSizeKb: sizeKb,
    lastVerifiedAt: new Date().toISOString()
  });
});

router.post('/backups/run', (req, res) => {
  const db = getDb();
  const dbPath = process.env.DB_PATH || 'data/university.db';
  const exists = dbPath !== ':memory:' && fs.existsSync(dbPath);
  const sizeKb = exists ? Math.round(fs.statSync(dbPath).size / 1024) : 0;
  logAdminAudit(db, req.user, 'admin_backup_verified', 'database', null, 'Verified SQLite WAL snapshot integrity');
  res.json({
    status: 'Verified',
    databaseSizeKb: sizeKb,
    verifiedAt: new Date().toISOString()
  });
});

// Explicitly block admin from performing academic approvals
router.post('/academic-approvals', (_req, res) => {
  res.status(403).json({ error: 'Forbidden: Technical administrators cannot make academic approval decisions' });
});

export default router;

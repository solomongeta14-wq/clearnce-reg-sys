import { Router } from 'express';
import { getDb } from '../db/connection.js';
import { requireAuth } from '../middleware/auth.js';
import { requireRole } from '../middleware/rbac.js';
import { generateReference } from '../utils/reference.js';
import { hashPassword } from '../utils/crypto.js';

const router = Router();
router.use(requireAuth, requireRole('registrar', 'registrar_manager'));

function requireManagerAuthority(req, res, next) {
  if (req.user.role !== 'registrar_manager') {
    return res.status(403).json({
      error: 'Forbidden: Requires Registrar Manager (final-certification) authority'
    });
  }
  next();
}

function resolveTermId(db, queryTermId) {
  if (queryTermId) return Number(queryTermId);
  const current = db.prepare('SELECT id FROM academic_terms WHERE is_current = 1 LIMIT 1').get();
  return current ? current.id : null;
}

function logAudit(db, user, actionType, targetType, targetId, reason, referenceNumber = null) {
  db.prepare(`
    INSERT INTO audit_events (actor_user_id, actor_role, action_type, target_type, target_id, reason, reference_number)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `).run(user.id, user.role, actionType, targetType, targetId, reason || null, referenceNumber);
}

router.get('/overview', (req, res) => {
  const db = getDb();
  const termId = resolveTermId(db, req.query.termId);

  const totalActiveStudents = db.prepare('SELECT COUNT(*) as count FROM students').get().count;
  const pendingOnboarding = db.prepare(
    `SELECT COUNT(*) as count FROM admissions_onboarding WHERE verification_status = 'Pending'`
  ).get().count;

  const registeredCount = db.prepare(
    `SELECT COUNT(*) as count FROM semester_registrations WHERE term_id = ? AND status = 'Approved'`
  ).get(termId).count;

  const pendingApprovals = db.prepare(
    `SELECT COUNT(*) as count FROM semester_registrations WHERE term_id = ? AND status IN ('Department Approved', 'Advisor Recommended', 'Awaiting Approval', 'Submitted')`
  ).get(termId).count;

  const graduationReviewCount = db.prepare(
    `SELECT COUNT(*) as count FROM students WHERE graduation_status = 'Eligible for Review'`
  ).get().count;

  const clearanceAwaitingRegistrar = db.prepare(`
    SELECT COUNT(*) as count
    FROM clearance_cases cc
    JOIN clearance_office_tasks t ON t.clearance_case_id = cc.id AND t.office_code = 'REG'
    WHERE cc.term_id = ? AND cc.status != 'Approved' AND t.status != 'Approved'
  `).get(termId).count;

  const registrationProgress = db.prepare(`
    SELECT s.faculty, s.department, s.program,
           COUNT(s.id) as total_students,
           SUM(CASE WHEN sr.status = 'Approved' THEN 1 ELSE 0 END) as approved_count,
           SUM(CASE WHEN sr.status IN ('Department Approved', 'Advisor Recommended', 'Awaiting Approval') THEN 1 ELSE 0 END) as pending_count
    FROM students s
    LEFT JOIN semester_registrations sr ON sr.student_id = s.id AND sr.term_id = ?
    GROUP BY s.faculty, s.department, s.program
    ORDER BY s.faculty ASC, s.department ASC
  `).all(termId);

  const pendingQueue = db.prepare(`
    SELECT sr.id, sr.reference_number, sr.status, sr.dept_decision, sr.submitted_at,
           s.student_id_number, s.full_name, s.department, s.program
    FROM semester_registrations sr
    JOIN students s ON s.id = sr.student_id
    WHERE sr.term_id = ? AND sr.status IN ('Department Approved', 'Advisor Recommended', 'Awaiting Approval')
    ORDER BY sr.submitted_at DESC
    LIMIT 8
  `).all(termId);

  const admissionsSummary = db.prepare(`
    SELECT verification_status, COUNT(*) as count
    FROM admissions_onboarding
    GROUP BY verification_status
  `).all();

  const clearanceByOffice = db.prepare(`
    SELECT office_code, office_name,
           SUM(CASE WHEN status = 'Approved' THEN 1 ELSE 0 END) as approved_count,
           SUM(CASE WHEN status = 'Pending' THEN 1 ELSE 0 END) as pending_count,
           SUM(CASE WHEN status = 'Query' THEN 1 ELSE 0 END) as query_count
    FROM clearance_office_tasks
    GROUP BY office_code, office_name
    ORDER BY MIN(step_order) ASC
  `).all();

  const graduationQueue = db.prepare(`
    SELECT id, student_id_number, full_name, department, program, cgpa, total_credits_earned, graduation_status
    FROM students
    WHERE graduation_status IN ('Eligible for Review', 'Approved for Graduation')
    ORDER BY full_name ASC
  `).all();

  const recentEvents = db.prepare(`
    SELECT ae.*, u.username as actor_username
    FROM audit_events ae
    JOIN users u ON u.id = ae.actor_user_id
    ORDER BY ae.created_at DESC, ae.id DESC
    LIMIT 8
  `).all();

  res.json({
    cards: {
      totalActiveStudents,
      pendingOnboarding,
      registeredThisSemester: registeredCount,
      pendingRegistrationApprovals: pendingApprovals,
      eligibleForGraduationReview: graduationReviewCount,
      clearanceAwaitingRegistrar
    },
    registrationProgress,
    pendingQueue,
    admissionsSummary,
    clearanceByOffice,
    graduationQueue,
    recentEvents
  });
});

router.get('/students', (req, res) => {
  const db = getDb();
  const { search, department, status } = req.query;
  let rows = db.prepare(`
    SELECT s.*, u.username, u.email as university_email
    FROM students s
    JOIN users u ON u.id = s.user_id
    ORDER BY s.student_id_number ASC
  `).all();

  if (department) rows = rows.filter((r) => r.department === department);
  if (status) rows = rows.filter((r) => r.academic_status === status);
  if (search) {
    const q = String(search).toLowerCase();
    rows = rows.filter(
      (r) => r.full_name.toLowerCase().includes(q) || r.student_id_number.toLowerCase().includes(q)
    );
  }

  res.json({ students: rows });
});

router.patch('/students/:id/status', (req, res) => {
  const db = getDb();
  const studentId = Number(req.params.id);
  const { academicStatus, holdReason, reason } = req.body || {};
  const allowed = ['Good Standing', 'Active', 'Probation', 'Academic Hold', 'Graduating'];

  if (!allowed.includes(academicStatus)) {
    return res.status(400).json({ error: 'Invalid academic status transition' });
  }
  if (!reason || !String(reason).trim()) {
    return res.status(400).json({ error: 'Mandatory reason is required for status transitions' });
  }

  const student = db.prepare('SELECT * FROM students WHERE id = ?').get(studentId);
  if (!student) return res.status(404).json({ error: 'Student not found' });

  db.prepare(`
    UPDATE students
    SET academic_status = ?, hold_reason = ?, updated_at = datetime('now')
    WHERE id = ?
  `).run(
    academicStatus,
    academicStatus === 'Academic Hold' ? (holdReason || reason) : null,
    studentId
  );

  logAudit(db, req.user, 'student_status_transition', 'student', studentId, `${student.academic_status} -> ${academicStatus}: ${reason}`, student.student_id_number);

  const updated = db.prepare('SELECT * FROM students WHERE id = ?').get(studentId);
  res.json({ student: updated });
});

// Explicitly forbid silent grade edits or approval history erasure
router.patch('/academic-records/:id', (_req, res) => {
  res.status(403).json({ error: 'Forbidden: Registrar users cannot silently edit grades' });
});

router.delete('/audit', (_req, res) => {
  res.status(403).json({ error: 'Forbidden: Audit and approval history cannot be erased' });
});

router.get('/admissions', (_req, res) => {
  const db = getDb();
  const admissions = db.prepare('SELECT * FROM admissions_onboarding ORDER BY created_at DESC, id DESC').all();
  res.json({ admissions });
});

router.post('/admissions/:id/verify', (req, res) => {
  const db = getDb();
  const admId = Number(req.params.id);
  const { decision, notes } = req.body || {};

  if (!['verify', 'reject'].includes(decision)) {
    return res.status(400).json({ error: 'Decision must be "verify" or "reject"' });
  }

  const adm = db.prepare('SELECT * FROM admissions_onboarding WHERE id = ?').get(admId);
  if (!adm) return res.status(404).json({ error: 'Admission record not found' });
  if (adm.verification_status !== 'Pending') {
    return res.status(400).json({ error: `Admission record is already ${adm.verification_status}` });
  }

  const nextStatus = decision === 'verify' ? 'Verified' : 'Rejected';
  db.prepare(`
    UPDATE admissions_onboarding
    SET verification_status = ?, verified_by = ?, verified_at = datetime('now'), notes = ?
    WHERE id = ?
  `).run(nextStatus, req.user.id, notes ? String(notes).trim() : null, admId);

  if (decision === 'verify') {
    const username = adm.email.split('@')[0];
    const studentIdNum = `ETS-${Math.floor(1000 + Math.random() * 8999)}/19`;
    const newUserId = db.prepare(`
      INSERT INTO users (username, email, password_hash, role, department, campus)
      VALUES (?, ?, ?, 'student', ?, 'Main Campus')
    `).run(username, adm.email, hashPassword('Student@2026'), adm.department).lastInsertRowid;

    db.prepare(`
      INSERT INTO students (
        user_id, student_id_number, full_name, full_name_am, department, faculty, program,
        admission_type, year_of_study, student_type, academic_status, is_clearance_eligible
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1, 'current', 'Good Standing', 0)
    `).run(newUserId, studentIdNum, adm.full_name, adm.full_name_am, adm.department, adm.faculty, adm.program, adm.admission_type);
  }

  logAudit(db, req.user, `admission_${decision}`, 'admissions_onboarding', admId, notes || nextStatus, adm.reference_number);
  const updated = db.prepare('SELECT * FROM admissions_onboarding WHERE id = ?').get(admId);
  res.json({ admission: updated });
});

router.get('/approvals', (req, res) => {
  const db = getDb();
  const termId = resolveTermId(db, req.query.termId);
  const { status } = req.query;

  let rows = db.prepare(`
    SELECT sr.*, s.student_id_number, s.full_name, s.department, s.program, s.year_of_study,
           (SELECT COALESCE(SUM(c.credit_hours), 0)
            FROM registration_courses rc JOIN courses c ON c.id = rc.course_id
            WHERE rc.registration_id = sr.id AND rc.status = 'Enrolled') as total_credits
    FROM semester_registrations sr
    JOIN students s ON s.id = sr.student_id
    WHERE sr.term_id = ?
    ORDER BY sr.submitted_at DESC, sr.id DESC
  `).all(termId);

  if (status) rows = rows.filter((r) => r.status === status);
  res.json({ approvals: rows });
});

router.post('/approvals/:registrationId/decide', (req, res) => {
  const db = getDb();
  const regId = Number(req.params.registrationId);
  const { decision, comment } = req.body || {};

  if (!['approve', 'return'].includes(decision)) {
    return res.status(400).json({ error: 'Decision must be "approve" or "return"' });
  }
  if (decision === 'return' && (!comment || !String(comment).trim())) {
    return res.status(400).json({ error: 'Reason is required when returning a registration' });
  }

  const reg = db.prepare(`
    SELECT sr.*, s.user_id as student_user_id, s.full_name
    FROM semester_registrations sr
    JOIN students s ON s.id = sr.student_id
    WHERE sr.id = ?
  `).get(regId);

  if (!reg) return res.status(404).json({ error: 'Registration not found' });
  if (decision === 'approve' && reg.status !== 'Department Approved') {
    return res.status(400).json({
      error: `Standard registrar approval requires "Department Approved" status (currently ${reg.status}). Use manual override if authorized.`
    });
  }

  const nextStatus = decision === 'approve' ? 'Approved' : 'Rejected';
  db.prepare(`
    UPDATE semester_registrations
    SET status = ?,
        registrar_approved_by = ?,
        registrar_approved_at = datetime('now'),
        approved_at = CASE WHEN ? = 'Approved' THEN datetime('now') ELSE approved_at END,
        updated_at = datetime('now')
    WHERE id = ?
  `).run(nextStatus, req.user.id, nextStatus, reg.id);

  if (decision === 'approve') {
    const docRef = generateReference('DOC');
    db.prepare(`
      INSERT INTO documents (reference_number, student_id, doc_type, title, term_id, related_id)
      VALUES (?, ?, 'registration_slip', 'Official Semester Registration Slip', ?, ?)
    `).run(docRef, reg.student_id, reg.term_id, reg.id);
  }

  logAudit(db, req.user, `registrar_${decision}`, 'semester_registration', reg.id, comment || nextStatus, reg.reference_number);

  db.prepare(`
    INSERT INTO notifications (user_id, title, message, category, link)
    VALUES (?, ?, ?, 'registration', '/documents')
  `).run(
    reg.student_user_id,
    decision === 'approve' ? 'Registration Approved by Registrar' : 'Registration Returned by Registrar',
    decision === 'approve'
      ? `Your registration ${reg.reference_number} is officially approved. Your registration slip is ready.`
      : `Your registration ${reg.reference_number} was returned: ${comment}`
  );

  const updated = db.prepare('SELECT * FROM semester_registrations WHERE id = ?').get(reg.id);
  res.json({ registration: updated });
});

router.post('/approvals/:registrationId/manual-override', requireManagerAuthority, (req, res) => {
  const db = getDb();
  const regId = Number(req.params.registrationId);
  const { reason } = req.body || {};
  if (!reason || !String(reason).trim()) {
    return res.status(400).json({ error: 'Mandatory reason is required for manual registration override' });
  }

  const reg = db.prepare('SELECT * FROM semester_registrations WHERE id = ?').get(regId);
  if (!reg) return res.status(404).json({ error: 'Registration not found' });

  db.prepare(`
    UPDATE semester_registrations
    SET status = 'Approved',
        registrar_approved_by = ?,
        registrar_approved_at = datetime('now'),
        approved_at = datetime('now'),
        manual_override_reason = ?,
        updated_at = datetime('now')
    WHERE id = ?
  `).run(req.user.id, String(reason).trim(), reg.id);

  const docRef = generateReference('DOC');
  db.prepare(`
    INSERT INTO documents (reference_number, student_id, doc_type, title, term_id, related_id)
    VALUES (?, ?, 'registration_slip', 'Official Semester Registration Slip (Manual Override)', ?, ?)
  `).run(docRef, reg.student_id, reg.term_id, reg.id);

  logAudit(db, req.user, 'manual_registration_override', 'semester_registration', reg.id, String(reason).trim(), reg.reference_number);

  const updated = db.prepare('SELECT * FROM semester_registrations WHERE id = ?').get(reg.id);
  res.json({ registration: updated });
});

router.patch('/calendar/:termId', (req, res) => {
  const db = getDb();
  const termId = Number(req.params.termId);
  const { registrationOpen, registrationEnd, addDropEnd, clearanceEnd } = req.body || {};

  const term = db.prepare('SELECT * FROM academic_terms WHERE id = ?').get(termId);
  if (!term) return res.status(404).json({ error: 'Academic term not found' });

  db.prepare(`
    UPDATE academic_terms
    SET registration_open = COALESCE(?, registration_open),
        registration_end = COALESCE(?, registration_end),
        add_drop_end = COALESCE(?, add_drop_end),
        clearance_end = COALESCE(?, clearance_end)
    WHERE id = ?
  `).run(
    registrationOpen !== undefined ? (registrationOpen ? 1 : 0) : null,
    registrationEnd || null,
    addDropEnd || null,
    clearanceEnd || null,
    termId
  );

  logAudit(db, req.user, 'calendar_updated', 'academic_term', termId, 'Updated academic calendar dates/status');
  const updated = db.prepare('SELECT * FROM academic_terms WHERE id = ?').get(termId);
  res.json({ term: updated });
});

router.get('/clearance', (req, res) => {
  const db = getDb();
  const termId = resolveTermId(db, req.query.termId);

  const cases = db.prepare(`
    SELECT cc.*, s.student_id_number, s.full_name, s.department, s.program
    FROM clearance_cases cc
    JOIN students s ON s.id = cc.student_id
    WHERE cc.term_id = ?
    ORDER BY cc.submitted_at DESC
  `).all(termId);

  const enriched = cases.map((c) => {
    const tasks = db.prepare(
      'SELECT * FROM clearance_office_tasks WHERE clearance_case_id = ? ORDER BY step_order ASC'
    ).all(c.id);
    const incompleteNonReg = tasks.filter((t) => t.office_code !== 'REG' && t.status !== 'Approved');
    return {
      ...c,
      tasks,
      readyForFinalCertification: incompleteNonReg.length === 0 && c.status !== 'Approved'
    };
  });

  res.json({ clearanceCases: enriched });
});

router.post('/clearance/:caseId/certify', requireManagerAuthority, (req, res) => {
  const db = getDb();
  const caseId = Number(req.params.caseId);

  const clr = db.prepare(`
    SELECT cc.*, s.user_id as student_user_id, s.full_name
    FROM clearance_cases cc
    JOIN students s ON s.id = cc.student_id
    WHERE cc.id = ?
  `).get(caseId);

  if (!clr) return res.status(404).json({ error: 'Clearance case not found' });

  const tasks = db.prepare('SELECT * FROM clearance_office_tasks WHERE clearance_case_id = ?').all(caseId);
  const incomplete = tasks.filter((t) => t.office_code !== 'REG' && t.status !== 'Approved');

  if (incomplete.length > 0) {
    return res.status(400).json({
      error: `Cannot issue final clearance: mandatory office tasks remain incomplete (${incomplete.map((t) => t.office_name).join(', ')})`
    });
  }

  db.prepare(`
    UPDATE clearance_office_tasks
    SET status = 'Approved', action_needed = 'Final Registrar Certification Issued', updated_at = datetime('now')
    WHERE clearance_case_id = ? AND office_code = 'REG'
  `).run(caseId);

  db.prepare(`
    UPDATE clearance_cases
    SET status = 'Approved', completed_at = datetime('now')
    WHERE id = ?
  `).run(caseId);

  const docRef = generateReference('DOC');
  db.prepare(`
    INSERT INTO documents (reference_number, student_id, doc_type, title, term_id, related_id)
    VALUES (?, ?, 'clearance_certificate', 'Official University Clearance Certificate', ?, ?)
  `).run(docRef, clr.student_id, clr.term_id, clr.id);

  logAudit(db, req.user, 'final_clearance_certified', 'clearance_case', clr.id, 'All mandatory offices verified; issued final clearance certificate', clr.reference_number);

  db.prepare(`
    INSERT INTO notifications (user_id, title, message, category, link)
    VALUES (?, 'Clearance Certificate Issued', ?, 'document', '/documents')
  `).run(clr.student_user_id, `Your final clearance certificate (${docRef}) is ready for download.`);

  res.json({ success: true, certificateReference: docRef });
});

router.get('/graduation', (_req, res) => {
  const db = getDb();
  const candidates = db.prepare(`
    SELECT id, student_id_number, full_name, department, program, cgpa, total_credits_earned, academic_status, graduation_status
    FROM students
    WHERE student_type = 'graduating' OR graduation_status != 'Not Eligible'
    ORDER BY full_name ASC
  `).all();
  res.json({ candidates });
});

router.post('/graduation/:studentId/decide', requireManagerAuthority, (req, res) => {
  const db = getDb();
  const studentId = Number(req.params.studentId);
  const { graduationStatus, reason } = req.body || {};

  if (!['Approved for Graduation', 'Deferred'].includes(graduationStatus)) {
    return res.status(400).json({ error: 'Invalid graduation decision' });
  }

  const student = db.prepare('SELECT * FROM students WHERE id = ?').get(studentId);
  if (!student) return res.status(404).json({ error: 'Student not found' });

  db.prepare(`UPDATE students SET graduation_status = ?, updated_at = datetime('now') WHERE id = ?`).run(
    graduationStatus,
    studentId
  );

  logAudit(db, req.user, 'graduation_decision', 'student', studentId, reason || graduationStatus, student.student_id_number);
  res.json({ success: true, graduationStatus });
});

router.get('/documents', (_req, res) => {
  const db = getDb();
  const documents = db.prepare(`
    SELECT d.*, s.student_id_number, s.full_name, s.department
    FROM documents d
    JOIN students s ON s.id = d.student_id
    ORDER BY d.issued_at DESC, d.id DESC
  `).all();
  res.json({ documents });
});

router.get('/reports', (req, res) => {
  const db = getDb();
  const termId = resolveTermId(db, req.query.termId);

  const byDepartment = db.prepare(`
    SELECT s.department,
           COUNT(s.id) as total_students,
           SUM(CASE WHEN sr.status = 'Approved' THEN 1 ELSE 0 END) as registered_count,
           SUM(CASE WHEN sr.status = 'Department Approved' THEN 1 ELSE 0 END) as awaiting_registrar_count
    FROM students s
    LEFT JOIN semester_registrations sr ON sr.student_id = s.id AND sr.term_id = ?
    GROUP BY s.department
    ORDER BY s.department ASC
  `).all(termId);

  res.json({ byDepartment });
});

router.get('/reports/export', (req, res) => {
  const db = getDb();
  const termId = resolveTermId(db, req.query.termId);
  const rows = db.prepare(`
    SELECT s.student_id_number, s.full_name, s.department, s.program, s.academic_status,
           COALESCE(sr.status, 'Not Started') as registration_status
    FROM students s
    LEFT JOIN semester_registrations sr ON sr.student_id = s.id AND sr.term_id = ?
    ORDER BY s.department ASC, s.student_id_number ASC
  `).all(termId);

  const header = 'Student ID,Full Name,Department,Program,Academic Status,Registration Status';
  const lines = rows.map((r) =>
    [r.student_id_number, `"${r.full_name}"`, `"${r.department}"`, `"${r.program}"`, r.academic_status, r.registration_status].join(',')
  );
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="university_registrar_report.csv"');
  res.send([header, ...lines].join('\n'));
});

router.get('/audit', (_req, res) => {
  const db = getDb();
  const events = db.prepare(`
    SELECT ae.*, u.username as actor_username
    FROM audit_events ae
    JOIN users u ON u.id = ae.actor_user_id
    ORDER BY ae.created_at DESC, ae.id DESC
    LIMIT 100
  `).all();
  res.json({ events });
});

export default router;

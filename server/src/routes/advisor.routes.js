import { Router } from 'express';
import { getDb } from '../db/connection.js';
import { requireAuth } from '../middleware/auth.js';
import { requireRole } from '../middleware/rbac.js';
import { universityConfig } from '../config/university.js';

const router = Router();
router.use(requireAuth, requireRole('advisor'));

function resolveTermId(db, queryTermId) {
  if (queryTermId) return Number(queryTermId);
  const current = db.prepare('SELECT id FROM academic_terms WHERE is_current = 1 LIMIT 1').get();
  return current ? current.id : null;
}

function isAssignedAdvisee(db, advisorUserId, studentId) {
  const row = db.prepare(
    'SELECT 1 FROM advisor_assignments WHERE advisor_user_id = ? AND student_id = ?'
  ).get(advisorUserId, Number(studentId));
  return Boolean(row);
}

function evaluateProposedCourses(db, studentId, registrationId) {
  if (!registrationId) {
    return { courses: [], totalCredits: 0, timetableWarnings: [], prerequisiteWarnings: [] };
  }

  const courses = db.prepare(`
    SELECT rc.id, rc.course_id, c.code, c.title, c.title_am, c.credit_hours, c.prerequisite_code,
           cs.section_name, cs.instructor_name, cs.day_of_week, cs.start_time, cs.end_time, cs.room
    FROM registration_courses rc
    JOIN courses c ON c.id = rc.course_id
    JOIN course_sections cs ON cs.id = rc.section_id
    WHERE rc.registration_id = ? AND rc.status = 'Enrolled'
    ORDER BY c.code ASC
  `).all(registrationId);

  const completedCodes = new Set(
    db.prepare(`SELECT course_code FROM academic_records WHERE student_id = ? AND grade NOT IN ('F', 'NG')`)
      .all(studentId)
      .map((r) => r.course_code)
  );

  const prerequisiteWarnings = [];
  const enrichedCourses = courses.map((c) => {
    const prerequisiteMet = !c.prerequisite_code || completedCodes.has(c.prerequisite_code);
    if (!prerequisiteMet) {
      prerequisiteWarnings.push(`${c.code} requires prerequisite ${c.prerequisite_code}`);
    }
    return { ...c, prerequisiteMet };
  });

  const timetableWarnings = [];
  for (let i = 0; i < enrichedCourses.length; i++) {
    for (let j = i + 1; j < enrichedCourses.length; j++) {
      const a = enrichedCourses[i];
      const b = enrichedCourses[j];
      if (a.day_of_week === b.day_of_week && a.start_time < b.end_time && b.start_time < a.end_time) {
        timetableWarnings.push(`Time conflict between ${a.code} and ${b.code} (${a.day_of_week} ${a.start_time}-${a.end_time})`);
      }
    }
  }

  const totalCredits = enrichedCourses.reduce((sum, c) => sum + c.credit_hours, 0);
  if (totalCredits > 0 && totalCredits < universityConfig.minCreditHours) {
    timetableWarnings.push(`Below minimum load: ${totalCredits} credits (minimum ${universityConfig.minCreditHours})`);
  }

  return { courses: enrichedCourses, totalCredits, timetableWarnings, prerequisiteWarnings };
}

router.get('/overview', (req, res) => {
  const db = getDb();
  const termId = resolveTermId(db, req.query.termId);

  const advisees = db.prepare(`
    SELECT s.id, s.student_id_number, s.full_name, s.full_name_am, s.program, s.department,
           s.year_of_study, s.academic_status, s.cgpa,
           sr.id as registration_id, sr.reference_number, sr.status as registration_status, sr.submitted_at
    FROM advisor_assignments aa
    JOIN students s ON s.id = aa.student_id
    LEFT JOIN semester_registrations sr ON sr.student_id = s.id AND sr.term_id = ?
    WHERE aa.advisor_user_id = ?
    ORDER BY s.full_name ASC
  `).all(termId, req.user.id);

  const pendingQueue = advisees.filter((a) => ['Awaiting Approval', 'Submitted'].includes(a.registration_status));
  const awaitingAdvising = advisees.filter((a) => !a.registration_status || ['Draft', 'Rejected'].includes(a.registration_status));
  const approvedThisSemester = advisees.filter((a) => ['Advisor Recommended', 'Approved'].includes(a.registration_status));
  const returnedCount = advisees.filter((a) => a.registration_status === 'Rejected').length;

  const recentActivity = db.prepare(`
    SELECT al.*, s.full_name, s.student_id_number
    FROM activity_logs al
    JOIN advisor_assignments aa ON aa.student_id = al.student_id
    JOIN students s ON s.id = al.student_id
    WHERE aa.advisor_user_id = ?
    ORDER BY al.created_at DESC, al.id DESC
    LIMIT 8
  `).all(req.user.id);

  const term = termId ? db.prepare('SELECT * FROM academic_terms WHERE id = ?').get(termId) : null;
  const deadlines = term
    ? [
        { id: 'reg', task: 'Semester Registration Close', endDate: term.registration_end },
        { id: 'add_drop', task: 'Add / Drop Deadline', endDate: term.add_drop_end }
      ]
    : [];

  res.json({
    cards: {
      assignedAdvisees: advisees.length,
      studentsAwaitingAdvising: awaitingAdvising.length,
      pendingCourseApprovals: pendingQueue.length,
      approvedThisSemester: approvedThisSemester.length,
      returnedRegistrations: returnedCount
    },
    pendingQueue,
    advisees,
    recentActivity,
    deadlines
  });
});

router.get('/advisees', (req, res) => {
  const db = getDb();
  const termId = resolveTermId(db, req.query.termId);
  const { program, status, search } = req.query;

  let rows = db.prepare(`
    SELECT s.id, s.student_id_number, s.full_name, s.full_name_am, s.program, s.department,
           s.year_of_study, s.academic_status, s.cgpa, s.total_credits_earned, s.hold_reason,
           sr.id as registration_id, sr.reference_number, sr.status as registration_status, sr.submitted_at
    FROM advisor_assignments aa
    JOIN students s ON s.id = aa.student_id
    LEFT JOIN semester_registrations sr ON sr.student_id = s.id AND sr.term_id = ?
    WHERE aa.advisor_user_id = ?
    ORDER BY s.full_name ASC
  `).all(termId, req.user.id);

  if (program) rows = rows.filter((r) => r.program === program);
  if (status) rows = rows.filter((r) => (r.registration_status || 'Not Started') === status);
  if (search) {
    const q = String(search).toLowerCase();
    rows = rows.filter(
      (r) =>
        r.full_name.toLowerCase().includes(q) ||
        r.student_id_number.toLowerCase().includes(q)
    );
  }

  res.json({ advisees: rows });
});

router.get('/advisees/:studentId/snapshot', (req, res) => {
  const db = getDb();
  const studentId = Number(req.params.studentId);
  if (!isAssignedAdvisee(db, req.user.id, studentId)) {
    return res.status(403).json({ error: 'Forbidden: Student is not within your assigned advising scope' });
  }

  const termId = resolveTermId(db, req.query.termId);
  const student = db.prepare('SELECT * FROM students WHERE id = ?').get(studentId);
  if (!student) return res.status(404).json({ error: 'Student not found' });

  const academicRecords = db.prepare(`
    SELECT * FROM academic_records WHERE student_id = ? ORDER BY academic_year DESC, semester DESC, course_code ASC
  `).all(studentId);

  const curriculum = db.prepare(`
    SELECT * FROM courses WHERE department = ? ORDER BY year_level ASC, code ASC
  `).all(student.department);

  const registration = termId
    ? db.prepare('SELECT * FROM semester_registrations WHERE student_id = ? AND term_id = ?').get(studentId, termId)
    : null;

  const courseReview = evaluateProposedCourses(db, studentId, registration?.id);

  const notes = db.prepare(`
    SELECT * FROM advising_notes
    WHERE advisor_user_id = ? AND student_id = ?
    ORDER BY created_at DESC, id DESC
  `).all(req.user.id, studentId);

  res.json({
    student,
    academicRecords,
    curriculum,
    registration,
    courseReview,
    notes
  });
});

router.get('/approvals', (req, res) => {
  const db = getDb();
  const termId = resolveTermId(db, req.query.termId);
  const { program, status, submittedFrom, submittedTo } = req.query;

  let rows = db.prepare(`
    SELECT sr.*, t.academic_year, t.semester,
           s.student_id_number, s.full_name, s.program, s.department, s.year_of_study, s.academic_status,
           (SELECT COALESCE(SUM(c.credit_hours), 0)
            FROM registration_courses rc JOIN courses c ON c.id = rc.course_id
            WHERE rc.registration_id = sr.id AND rc.status = 'Enrolled') as total_credits
    FROM semester_registrations sr
    JOIN advisor_assignments aa ON aa.student_id = sr.student_id
    JOIN students s ON s.id = sr.student_id
    JOIN academic_terms t ON t.id = sr.term_id
    WHERE aa.advisor_user_id = ? AND sr.term_id = ?
    ORDER BY sr.submitted_at DESC, sr.id DESC
  `).all(req.user.id, termId);

  if (program) rows = rows.filter((r) => r.program === program);
  if (status) rows = rows.filter((r) => r.status === status);
  if (submittedFrom) rows = rows.filter((r) => r.submitted_at && r.submitted_at >= String(submittedFrom));
  if (submittedTo) rows = rows.filter((r) => r.submitted_at && r.submitted_at <= `${submittedTo} 23:59:59`);

  res.json({ approvals: rows });
});

router.post('/approvals/:registrationId/decide', (req, res) => {
  const db = getDb();
  const regId = Number(req.params.registrationId);
  const { decision, comment } = req.body || {};

  if (!['recommend', 'return'].includes(decision)) {
    return res.status(400).json({ error: 'Decision must be "recommend" or "return"' });
  }
  if (decision === 'return' && (!comment || !String(comment).trim())) {
    return res.status(400).json({ error: 'A clear reason is required when returning a registration for changes' });
  }

  const reg = db.prepare(`
    SELECT sr.*, s.user_id as student_user_id, s.full_name
    FROM semester_registrations sr
    JOIN students s ON s.id = sr.student_id
    WHERE sr.id = ?
  `).get(regId);

  if (!reg) return res.status(404).json({ error: 'Registration not found' });
  if (!isAssignedAdvisee(db, req.user.id, reg.student_id)) {
    return res.status(403).json({ error: 'Forbidden: Registration belongs to an unassigned student' });
  }
  if (!['Awaiting Approval', 'Submitted'].includes(reg.status)) {
    return res.status(400).json({ error: `Cannot process registration in "${reg.status}" status` });
  }

  const nextStatus = decision === 'recommend' ? 'Advisor Recommended' : 'Rejected';
  const advisorDecision = decision === 'recommend' ? 'Recommended' : 'Returned';
  const finalComment =
    (comment && String(comment).trim()) ||
    'Course selection reviewed and recommended by academic advisor for registrar approval.';

  db.prepare(`
    UPDATE semester_registrations
    SET status = ?,
        advisor_decision = ?,
        advisor_decided_by = ?,
        advisor_decided_at = datetime('now'),
        advisor_comment = ?,
        updated_at = datetime('now')
    WHERE id = ?
  `).run(nextStatus, advisorDecision, req.user.id, finalComment, reg.id);

  db.prepare(`
    INSERT INTO activity_logs (student_id, actor_user_id, action_type, description, reference_number)
    VALUES (?, ?, ?, ?, ?)
  `).run(
    reg.student_id,
    req.user.id,
    decision === 'recommend' ? 'advisor_recommended' : 'advisor_returned',
    decision === 'recommend'
      ? `Advisor recommended registration (${reg.reference_number}) for registrar approval`
      : `Advisor returned registration (${reg.reference_number}): ${finalComment}`,
    reg.reference_number
  );

  db.prepare(`
    INSERT INTO notifications (user_id, title, message, category, link)
    VALUES (?, ?, ?, 'registration', '/registration/courses')
  `).run(
    reg.student_user_id,
    decision === 'recommend' ? 'Advisor Recommended Registration' : 'Registration Returned for Changes',
    decision === 'recommend'
      ? `Your registration ${reg.reference_number} was recommended by your advisor and forwarded to the Registrar.`
      : `Your registration ${reg.reference_number} was returned: ${finalComment}`
  );

  const updated = db.prepare('SELECT * FROM semester_registrations WHERE id = ?').get(reg.id);
  res.json({ registration: updated });
});

router.get('/notes', (req, res) => {
  const db = getDb();
  const studentId = req.query.studentId ? Number(req.query.studentId) : null;
  if (studentId && !isAssignedAdvisee(db, req.user.id, studentId)) {
    return res.status(403).json({ error: 'Forbidden: Student is not within your assigned advising scope' });
  }

  const notes = studentId
    ? db.prepare(`
        SELECT n.*, s.full_name, s.student_id_number
        FROM advising_notes n
        JOIN students s ON s.id = n.student_id
        WHERE n.advisor_user_id = ? AND n.student_id = ?
        ORDER BY n.created_at DESC, n.id DESC
      `).all(req.user.id, studentId)
    : db.prepare(`
        SELECT n.*, s.full_name, s.student_id_number
        FROM advising_notes n
        JOIN students s ON s.id = n.student_id
        WHERE n.advisor_user_id = ?
        ORDER BY n.created_at DESC, n.id DESC
      `).all(req.user.id);

  res.json({ notes });
});

router.post('/notes', (req, res) => {
  const db = getDb();
  const { studentId, noteType = 'general', visibility = 'advisor_only', content } = req.body || {};

  if (!studentId || !content || !String(content).trim()) {
    return res.status(400).json({ error: 'studentId and note content are required' });
  }
  if (!isAssignedAdvisee(db, req.user.id, Number(studentId))) {
    return res.status(403).json({ error: 'Forbidden: Cannot add advising note for unassigned student' });
  }
  if (!['advisor_only', 'department_staff'].includes(visibility)) {
    return res.status(400).json({ error: 'Invalid visibility setting' });
  }

  const termId = resolveTermId(db, null);
  const result = db.prepare(`
    INSERT INTO advising_notes (advisor_user_id, student_id, term_id, note_type, visibility, content)
    VALUES (?, ?, ?, ?, ?, ?)
  `).run(req.user.id, Number(studentId), termId, noteType, visibility, String(content).trim());

  const created = db.prepare(`
    SELECT n.*, s.full_name, s.student_id_number
    FROM advising_notes n
    JOIN students s ON s.id = n.student_id
    WHERE n.id = ?
  `).get(result.lastInsertRowid);

  res.status(201).json({ note: created });
});

router.get('/history', (req, res) => {
  const db = getDb();
  const termId = resolveTermId(db, req.query.termId);

  const history = db.prepare(`
    SELECT sr.id, sr.reference_number, sr.status, sr.advisor_decision, sr.advisor_comment,
           sr.advisor_decided_at, sr.submitted_at, sr.approved_at,
           s.student_id_number, s.full_name, s.program, t.academic_year, t.semester
    FROM semester_registrations sr
    JOIN advisor_assignments aa ON aa.student_id = sr.student_id
    JOIN students s ON s.id = sr.student_id
    JOIN academic_terms t ON t.id = sr.term_id
    WHERE aa.advisor_user_id = ? AND sr.term_id = ?
    ORDER BY COALESCE(sr.advisor_decided_at, sr.updated_at) DESC
  `).all(req.user.id, termId);

  res.json({ history });
});

router.get('/reports', (req, res) => {
  const db = getDb();
  const termId = resolveTermId(db, req.query.termId);

  const byProgram = db.prepare(`
    SELECT s.program,
           COUNT(DISTINCT s.id) as total_advisees,
           SUM(CASE WHEN sr.status IN ('Awaiting Approval', 'Submitted') THEN 1 ELSE 0 END) as pending_count,
           SUM(CASE WHEN sr.status IN ('Advisor Recommended', 'Approved') THEN 1 ELSE 0 END) as approved_count,
           SUM(CASE WHEN sr.status = 'Rejected' THEN 1 ELSE 0 END) as returned_count
    FROM advisor_assignments aa
    JOIN students s ON s.id = aa.student_id
    LEFT JOIN semester_registrations sr ON sr.student_id = s.id AND sr.term_id = ?
    WHERE aa.advisor_user_id = ?
    GROUP BY s.program
    ORDER BY s.program ASC
  `).all(termId, req.user.id);

  res.json({ byProgram });
});

export default router;

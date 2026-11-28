import { Router } from 'express';
import { getDb } from '../db/connection.js';
import { requireAuth } from '../middleware/auth.js';
import { requireRole } from '../middleware/rbac.js';

const router = Router();
router.use(requireAuth, requireRole('department_head'));

function requireDepartmentScope(req, res, next) {
  if (!req.user.department) {
    return res.status(403).json({ error: 'Forbidden: No department assigned to your account' });
  }
  next();
}

router.use(requireDepartmentScope);

function resolveTermId(db, queryTermId) {
  if (queryTermId) return Number(queryTermId);
  const current = db.prepare('SELECT id FROM academic_terms WHERE is_current = 1 LIMIT 1').get();
  return current ? current.id : null;
}

router.get('/overview', (req, res) => {
  const db = getDb();
  const dept = req.user.department;
  const termId = resolveTermId(db, req.query.termId);

  const students = db.prepare(`
    SELECT s.id, s.student_id_number, s.full_name, s.program, s.year_of_study,
           s.student_type, s.academic_status,
           sr.id as registration_id, sr.reference_number, sr.status as registration_status,
           sr.advisor_decision, sr.submitted_at,
           (SELECT COALESCE(SUM(c.credit_hours), 0)
            FROM registration_courses rc JOIN courses c ON c.id = rc.course_id
            WHERE rc.registration_id = sr.id AND rc.status = 'Enrolled') as credit_load
    FROM students s
    LEFT JOIN semester_registrations sr ON sr.student_id = s.id AND sr.term_id = ?
    WHERE s.department = ?
    ORDER BY s.full_name ASC
  `).all(termId, dept);

  const registeredCount = students.filter((s) =>
    ['Department Approved', 'Approved'].includes(s.registration_status)
  ).length;
  const notYetRegisteredCount = students.filter(
    (s) => !s.registration_status || s.registration_status === 'Draft'
  ).length;
  const approvalQueue = students.filter((s) => s.registration_status === 'Advisor Recommended');

  const openClearances = db.prepare(`
    SELECT cc.id, cc.reference_number, cc.reason, cc.status as case_status, cc.submitted_at,
           s.id as student_id, s.student_id_number, s.full_name, s.program, s.student_type,
           t.id as task_id, t.status as lab_status, t.action_needed
    FROM clearance_cases cc
    JOIN students s ON s.id = cc.student_id
    LEFT JOIN clearance_office_tasks t ON t.clearance_case_id = cc.id AND t.office_code = 'LAB'
    WHERE s.department = ? AND cc.term_id = ? AND cc.status IN ('In Progress', 'Action Required')
    ORDER BY cc.submitted_at DESC
  `).all(dept, termId);

  const graduatingOpenClearance = openClearances.filter((c) => c.student_type === 'graduating').length;

  const offerings = db.prepare(`
    SELECT cs.id as section_id, cs.section_name, cs.instructor_name, cs.day_of_week,
           cs.start_time, cs.end_time, cs.room, cs.capacity, cs.enrolled_count,
           c.code, c.title, c.credit_hours, c.year_level
    FROM course_sections cs
    JOIN courses c ON c.id = cs.course_id
    WHERE c.department = ? AND cs.term_id = ?
    ORDER BY c.code ASC, cs.section_name ASC
  `).all(dept, termId);

  const distribution = db.prepare(`
    SELECT program, year_of_study, academic_status, COUNT(*) as count
    FROM students
    WHERE department = ?
    GROUP BY program, year_of_study, academic_status
    ORDER BY program ASC, year_of_study ASC
  `).all(dept);

  const recentDecisions = db.prepare(`
    SELECT sr.reference_number, sr.status, sr.dept_decision, sr.dept_decided_at, sr.dept_comment,
           s.full_name, s.student_id_number
    FROM semester_registrations sr
    JOIN students s ON s.id = sr.student_id
    WHERE s.department = ? AND sr.dept_decided_at IS NOT NULL
    ORDER BY sr.dept_decided_at DESC
    LIMIT 5
  `).all(dept);

  const term = termId ? db.prepare('SELECT * FROM academic_terms WHERE id = ?').get(termId) : null;
  const deadlines = term
    ? [
        { id: 'reg', task: 'Semester Registration', endDate: term.registration_end },
        { id: 'add_drop', task: 'Add / Drop Period', endDate: term.add_drop_end },
        { id: 'clearance', task: 'Clearance Window', endDate: term.clearance_end }
      ]
    : [];

  const announcements = db.prepare(`
    SELECT * FROM announcements
    WHERE department IS NULL OR department = ?
    ORDER BY published_at DESC, id DESC LIMIT 4
  `).all(dept);

  res.json({
    department: dept,
    campus: req.user.campus || 'Main Campus',
    cards: {
      totalActiveStudents: students.length,
      registeredThisSemester: registeredCount,
      notYetRegistered: notYetRegisteredCount,
      awaitingDepartmentAction: approvalQueue.length,
      graduatingOpenClearance
    },
    approvalQueue,
    distribution,
    offerings,
    clearanceReviews: openClearances,
    recentDecisions,
    deadlines,
    announcements
  });
});

router.get('/students', (req, res) => {
  const db = getDb();
  const dept = req.user.department;
  const termId = resolveTermId(db, req.query.termId);
  const { program, year, status, search } = req.query;

  // Minimum necessary fields only (omits personal_email, emergency contacts, address)
  let rows = db.prepare(`
    SELECT s.id, s.student_id_number, s.full_name, s.program, s.year_of_study,
           s.student_type, s.academic_status, s.cgpa, s.total_credits_earned,
           sr.status as registration_status, sr.reference_number
    FROM students s
    LEFT JOIN semester_registrations sr ON sr.student_id = s.id AND sr.term_id = ?
    WHERE s.department = ?
    ORDER BY s.full_name ASC
  `).all(termId, dept);

  if (program) rows = rows.filter((r) => r.program === program);
  if (year) rows = rows.filter((r) => String(r.year_of_study) === String(year));
  if (status) rows = rows.filter((r) => r.academic_status === status);
  if (search) {
    const q = String(search).toLowerCase();
    rows = rows.filter(
      (r) => r.full_name.toLowerCase().includes(q) || r.student_id_number.toLowerCase().includes(q)
    );
  }

  res.json({ students: rows });
});

router.get('/approvals', (req, res) => {
  const db = getDb();
  const dept = req.user.department;
  const termId = resolveTermId(db, req.query.termId);
  const { status } = req.query;

  let rows = db.prepare(`
    SELECT sr.id, sr.reference_number, sr.status, sr.advisor_decision, sr.advisor_comment,
           sr.dept_decision, sr.dept_comment, sr.dept_decided_at, sr.submitted_at,
           s.id as student_id, s.student_id_number, s.full_name, s.program, s.year_of_study, s.academic_status,
           (SELECT COALESCE(SUM(c.credit_hours), 0)
            FROM registration_courses rc JOIN courses c ON c.id = rc.course_id
            WHERE rc.registration_id = sr.id AND rc.status = 'Enrolled') as total_credits
    FROM semester_registrations sr
    JOIN students s ON s.id = sr.student_id
    WHERE s.department = ? AND sr.term_id = ?
    ORDER BY sr.submitted_at DESC, sr.id DESC
  `).all(dept, termId);

  if (status) rows = rows.filter((r) => r.status === status);

  const enriched = rows.map((r) => {
    const courses = db.prepare(`
      SELECT c.code, c.title, c.credit_hours, c.prerequisite_code, cs.section_name
      FROM registration_courses rc
      JOIN courses c ON c.id = rc.course_id
      JOIN course_sections cs ON cs.id = rc.section_id
      WHERE rc.registration_id = ? AND rc.status = 'Enrolled'
      ORDER BY c.code ASC
    `).all(r.id);
    return { ...r, courses };
  });

  res.json({ approvals: enriched });
});

router.post('/approvals/:registrationId/decide', (req, res) => {
  const db = getDb();
  const regId = Number(req.params.registrationId);
  const { decision, comment } = req.body || {};

  if (!['approve', 'return'].includes(decision)) {
    return res.status(400).json({ error: 'Decision must be "approve" or "return"' });
  }
  if (decision === 'return' && (!comment || !String(comment).trim())) {
    return res.status(400).json({ error: 'A clear reason is required when returning a registration' });
  }

  const reg = db.prepare(`
    SELECT sr.*, s.department, s.user_id as student_user_id, s.full_name
    FROM semester_registrations sr
    JOIN students s ON s.id = sr.student_id
    WHERE sr.id = ?
  `).get(regId);

  if (!reg) return res.status(404).json({ error: 'Registration not found' });
  if (reg.department !== req.user.department) {
    return res.status(403).json({ error: 'Forbidden: Registration belongs to another department' });
  }
  if (!['Advisor Recommended', 'Awaiting Approval', 'Submitted'].includes(reg.status)) {
    return res.status(400).json({ error: `Cannot process registration in "${reg.status}" status` });
  }

  const nextStatus = decision === 'approve' ? 'Department Approved' : 'Rejected';
  const deptDecision = decision === 'approve' ? 'Approved' : 'Returned';
  const finalComment =
    (comment && String(comment).trim()) ||
    'Approved at department level and forwarded to the Office of the Registrar.';

  db.prepare(`
    UPDATE semester_registrations
    SET status = ?,
        dept_decision = ?,
        dept_decided_by = ?,
        dept_decided_at = datetime('now'),
        dept_comment = ?,
        updated_at = datetime('now')
    WHERE id = ?
  `).run(nextStatus, deptDecision, req.user.id, finalComment, reg.id);

  db.prepare(`
    INSERT INTO activity_logs (student_id, actor_user_id, action_type, description, reference_number)
    VALUES (?, ?, ?, ?, ?)
  `).run(
    reg.student_id,
    req.user.id,
    decision === 'approve' ? 'department_approved' : 'department_returned',
    decision === 'approve'
      ? `Department Head approved registration (${reg.reference_number})`
      : `Department Head returned registration (${reg.reference_number}): ${finalComment}`,
    reg.reference_number
  );

  db.prepare(`
    INSERT INTO notifications (user_id, title, message, category, link)
    VALUES (?, ?, ?, 'registration', '/registration/courses')
  `).run(
    reg.student_user_id,
    decision === 'approve' ? 'Department Approved Registration' : 'Registration Returned by Department',
    decision === 'approve'
      ? `Your registration ${reg.reference_number} has been approved by your department.`
      : `Your registration ${reg.reference_number} was returned by Department Head: ${finalComment}`
  );

  const updated = db.prepare('SELECT * FROM semester_registrations WHERE id = ?').get(reg.id);
  res.json({ registration: updated });
});

router.get('/offerings', (req, res) => {
  const db = getDb();
  const termId = resolveTermId(db, req.query.termId);

  const offerings = db.prepare(`
    SELECT cs.id as section_id, cs.section_name, cs.instructor_name, cs.day_of_week,
           cs.start_time, cs.end_time, cs.room, cs.capacity, cs.enrolled_count,
           c.id as course_id, c.code, c.title, c.credit_hours, c.year_level, c.department
    FROM course_sections cs
    JOIN courses c ON c.id = cs.course_id
    WHERE c.department = ? AND cs.term_id = ?
    ORDER BY c.year_level ASC, c.code ASC, cs.section_name ASC
  `).all(req.user.department, termId);

  res.json({ offerings });
});

router.patch('/offerings/:sectionId', (req, res) => {
  const db = getDb();
  const sectionId = Number(req.params.sectionId);
  const { capacity, instructorName, room } = req.body || {};

  const existing = db.prepare(`
    SELECT cs.*, c.department
    FROM course_sections cs
    JOIN courses c ON c.id = cs.course_id
    WHERE cs.id = ?
  `).get(sectionId);

  if (!existing) return res.status(404).json({ error: 'Course section not found' });
  if (existing.department !== req.user.department) {
    return res.status(403).json({ error: 'Forbidden: Cannot modify course offerings outside your department' });
  }

  const nextCapacity = capacity !== undefined ? Number(capacity) : existing.capacity;
  if (Number.isNaN(nextCapacity) || nextCapacity < existing.enrolled_count) {
    return res.status(400).json({
      error: `Capacity cannot be less than currently enrolled students (${existing.enrolled_count}).`
    });
  }

  db.prepare(`
    UPDATE course_sections
    SET capacity = ?, instructor_name = ?, room = ?
    WHERE id = ?
  `).run(
    nextCapacity,
    instructorName ? String(instructorName).trim() : existing.instructor_name,
    room ? String(room).trim() : existing.room,
    sectionId
  );

  const updated = db.prepare('SELECT * FROM course_sections WHERE id = ?').get(sectionId);
  res.json({ section: updated });
});

router.get('/clearance', (req, res) => {
  const db = getDb();
  const termId = resolveTermId(db, req.query.termId);

  const cases = db.prepare(`
    SELECT cc.id, cc.reference_number, cc.reason, cc.status as case_status, cc.submitted_at,
           s.id as student_id, s.student_id_number, s.full_name, s.program, s.student_type,
           t.id as task_id, t.office_code, t.office_name, t.status as lab_status, t.office_query, t.action_needed
    FROM clearance_cases cc
    JOIN students s ON s.id = cc.student_id
    JOIN clearance_office_tasks t ON t.clearance_case_id = cc.id AND t.office_code = 'LAB'
    WHERE s.department = ? AND cc.term_id = ?
    ORDER BY cc.submitted_at DESC
  `).all(req.user.department, termId);

  res.json({ clearanceCases: cases });
});

router.post('/clearance/tasks/:taskId/verify', (req, res) => {
  const db = getDb();
  const taskId = Number(req.params.taskId);
  const { decision, query } = req.body || {};

  if (!['approve', 'query'].includes(decision)) {
    return res.status(400).json({ error: 'Decision must be "approve" or "query"' });
  }
  if (decision === 'query' && (!query || !String(query).trim())) {
    return res.status(400).json({ error: 'Query details are required when flagging a clearance obligation' });
  }

  const task = db.prepare(`
    SELECT t.*, cc.student_id, cc.reference_number, s.department, s.user_id as student_user_id
    FROM clearance_office_tasks t
    JOIN clearance_cases cc ON cc.id = t.clearance_case_id
    JOIN students s ON s.id = cc.student_id
    WHERE t.id = ?
  `).get(taskId);

  if (!task) return res.status(404).json({ error: 'Clearance task not found' });
  if (task.department !== req.user.department) {
    return res.status(403).json({ error: 'Forbidden: Clearance task belongs to another department' });
  }
  if (task.office_code !== 'LAB') {
    return res.status(403).json({ error: 'Forbidden: Department Head can only verify Department Laboratory & Property clearance' });
  }

  const nextStatus = decision === 'approve' ? 'Approved' : 'Query';
  const actionNeeded = decision === 'approve' ? 'Cleared by Department' : 'Respond to department query';

  db.prepare(`
    UPDATE clearance_office_tasks
    SET status = ?, office_query = ?, action_needed = ?, updated_at = datetime('now')
    WHERE id = ?
  `).run(nextStatus, decision === 'query' ? String(query).trim() : null, actionNeeded, taskId);

  if (decision === 'query') {
    db.prepare(`UPDATE clearance_cases SET status = 'Action Required' WHERE id = ?`).run(task.clearance_case_id);
  }

  db.prepare(`
    INSERT INTO activity_logs (student_id, actor_user_id, action_type, description, reference_number)
    VALUES (?, ?, 'department_clearance', ?, ?)
  `).run(
    task.student_id,
    req.user.id,
    decision === 'approve'
      ? `Department verified laboratory & property clearance (${task.reference_number})`
      : `Department flagged clearance query (${task.reference_number}): ${query}`,
    task.reference_number
  );

  const updated = db.prepare('SELECT * FROM clearance_office_tasks WHERE id = ?').get(taskId);
  res.json({ task: updated });
});

router.get('/assignments', (req, res) => {
  const db = getDb();
  const dept = req.user.department;

  const advisors = db.prepare(`
    SELECT u.id, u.username, u.email,
           COUNT(aa.id) as assigned_count
    FROM users u
    LEFT JOIN advisor_assignments aa ON aa.advisor_user_id = u.id
    WHERE u.role = 'advisor' AND u.department = ? AND u.is_active = 1
    GROUP BY u.id
    ORDER BY u.username ASC
  `).all(dept);

  const students = db.prepare(`
    SELECT s.id, s.student_id_number, s.full_name, s.program, s.year_of_study,
           aa.advisor_user_id, u.username as advisor_username
    FROM students s
    LEFT JOIN advisor_assignments aa ON aa.student_id = s.id
    LEFT JOIN users u ON u.id = aa.advisor_user_id
    WHERE s.department = ?
    ORDER BY s.full_name ASC
  `).all(dept);

  res.json({ advisors, students });
});

router.post('/assignments', (req, res) => {
  const db = getDb();
  const { studentId, advisorUserId } = req.body || {};
  if (!studentId || !advisorUserId) {
    return res.status(400).json({ error: 'studentId and advisorUserId are required' });
  }

  const student = db.prepare('SELECT * FROM students WHERE id = ?').get(Number(studentId));
  if (!student) return res.status(404).json({ error: 'Student not found' });
  if (student.department !== req.user.department) {
    return res.status(403).json({ error: 'Forbidden: Cannot assign advisor to student outside your department' });
  }

  const advisor = db.prepare(`SELECT * FROM users WHERE id = ? AND role = 'advisor'`).get(Number(advisorUserId));
  if (!advisor) return res.status(404).json({ error: 'Advisor not found' });
  if (advisor.department !== req.user.department) {
    return res.status(403).json({ error: 'Forbidden: Advisor belongs to another department' });
  }

  db.prepare('DELETE FROM advisor_assignments WHERE student_id = ?').run(student.id);
  db.prepare(`
    INSERT INTO advisor_assignments (advisor_user_id, student_id, program)
    VALUES (?, ?, ?)
  `).run(advisor.id, student.id, student.program);

  res.json({ success: true, message: `Assigned ${advisor.username} to ${student.full_name}` });
});

router.get('/reports', (req, res) => {
  const db = getDb();
  const dept = req.user.department;
  const termId = resolveTermId(db, req.query.termId);

  const summary = db.prepare(`
    SELECT s.program, s.year_of_study,
           COUNT(s.id) as total_students,
           SUM(CASE WHEN sr.status IN ('Department Approved', 'Approved') THEN 1 ELSE 0 END) as registered_count,
           SUM(CASE WHEN sr.status = 'Advisor Recommended' THEN 1 ELSE 0 END) as awaiting_dept_count,
           SUM(CASE WHEN sr.status = 'Rejected' THEN 1 ELSE 0 END) as returned_count
    FROM students s
    LEFT JOIN semester_registrations sr ON sr.student_id = s.id AND sr.term_id = ?
    WHERE s.department = ?
    GROUP BY s.program, s.year_of_study
    ORDER BY s.program ASC, s.year_of_study ASC
  `).all(termId, dept);

  res.json({ department: dept, summary });
});

router.get('/reports/export', (req, res) => {
  const db = getDb();
  const dept = req.user.department;
  const termId = resolveTermId(db, req.query.termId);

  const rows = db.prepare(`
    SELECT s.student_id_number, s.full_name, s.program, s.year_of_study, s.academic_status,
           COALESCE(sr.status, 'Not Started') as registration_status,
           COALESCE(sr.reference_number, '') as reference_number
    FROM students s
    LEFT JOIN semester_registrations sr ON sr.student_id = s.id AND sr.term_id = ?
    WHERE s.department = ?
    ORDER BY s.student_id_number ASC
  `).all(termId, dept);

  const header = 'Student ID,Full Name,Program,Year,Academic Status,Registration Status,Reference';
  const lines = rows.map((r) =>
    [r.student_id_number, `"${r.full_name}"`, `"${r.program}"`, r.year_of_study, r.academic_status, r.registration_status, r.reference_number].join(',')
  );
  const csv = [header, ...lines].join('\n');

  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="${dept.replace(/\s+/g, '_')}_report.csv"`);
  res.send(csv);
});

export default router;

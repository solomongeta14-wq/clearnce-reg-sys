import { Router } from 'express';
import { getDb } from '../db/connection.js';
import { requireAuth } from '../middleware/auth.js';
import { requireRole } from '../middleware/rbac.js';
import { generateReference } from '../utils/reference.js';
import { universityConfig } from '../config/university.js';

const router = Router();
router.use(requireAuth, requireRole('student'));

function getEligibility(student, term) {
  if (!term) {
    return { eligible: false, reason: 'No active academic term is currently configured.' };
  }
  if (!term.registration_open) {
    return { eligible: false, reason: `Registration is currently closed for ${term.academic_year} ${term.semester}.` };
  }
  if (student.academic_status === 'Academic Hold') {
    return {
      eligible: false,
      reason: `Academic Hold active: ${student.hold_reason || 'Contact the Registrar Office to resolve your hold.'}`
    };
  }
  return { eligible: true, reason: null };
}

router.get('/status', (req, res) => {
  const db = getDb();
  const term = db.prepare('SELECT * FROM academic_terms WHERE is_current = 1 LIMIT 1').get();
  const eligibility = getEligibility(req.student, term);

  const registration = term
    ? db.prepare('SELECT * FROM semester_registrations WHERE student_id = ? AND term_id = ?').get(req.student.id, term.id)
    : null;

  const selectedCourses = registration
    ? db.prepare(`
        SELECT rc.id as registration_course_id, rc.section_id, rc.course_id, rc.status,
               c.code, c.title, c.title_am, c.credit_hours, c.prerequisite_code,
               cs.section_name, cs.instructor_name, cs.day_of_week, cs.start_time, cs.end_time, cs.room
        FROM registration_courses rc
        JOIN courses c ON c.id = rc.course_id
        JOIN course_sections cs ON cs.id = rc.section_id
        WHERE rc.registration_id = ? AND rc.status = 'Enrolled'
        ORDER BY c.code ASC
      `).all(registration.id)
    : [];

  const totalCredits = selectedCourses.reduce((sum, c) => sum + c.credit_hours, 0);

  res.json({
    term,
    eligibility,
    registration,
    selectedCourses,
    totalCredits,
    creditLimits: {
      min: universityConfig.minCreditHours,
      max: universityConfig.maxCreditHours
    }
  });
});

router.post('/start', (req, res) => {
  const db = getDb();
  const term = db.prepare('SELECT * FROM academic_terms WHERE is_current = 1 LIMIT 1').get();
  const eligibility = getEligibility(req.student, term);
  if (!eligibility.eligible) {
    return res.status(403).json({ error: eligibility.reason });
  }

  const existing = db.prepare('SELECT * FROM semester_registrations WHERE student_id = ? AND term_id = ?').get(req.student.id, term.id);
  if (existing) {
    return res.json({ registration: existing });
  }

  const ref = generateReference('REG');
  const result = db.prepare(`
    INSERT INTO semester_registrations (reference_number, student_id, term_id, status)
    VALUES (?, ?, ?, 'Draft')
  `).run(ref, req.student.id, term.id);

  db.prepare(`
    INSERT INTO activity_logs (student_id, actor_user_id, action_type, description, reference_number)
    VALUES (?, ?, 'registration_started', ?, ?)
  `).run(req.student.id, req.user.id, `Started ${term.academic_year} ${term.semester} registration`, ref);

  const created = db.prepare('SELECT * FROM semester_registrations WHERE id = ?').get(result.lastInsertRowid);
  res.status(201).json({ registration: created });
});

router.get('/catalog', (req, res) => {
  const db = getDb();
  const term = db.prepare('SELECT * FROM academic_terms WHERE is_current = 1 LIMIT 1').get();
  if (!term) return res.json({ courses: [] });

  const sections = db.prepare(`
    SELECT cs.id as section_id, cs.section_name, cs.instructor_name, cs.day_of_week,
           cs.start_time, cs.end_time, cs.room, cs.capacity, cs.enrolled_count,
           c.id as course_id, c.code, c.title, c.title_am, c.credit_hours,
           c.department, c.prerequisite_code, c.year_level
    FROM course_sections cs
    JOIN courses c ON c.id = cs.course_id
    WHERE cs.term_id = ?
    ORDER BY c.department ASC, c.year_level ASC, c.code ASC
  `).all(term.id);

  const completedCodes = new Set(
    db.prepare(`SELECT course_code FROM academic_records WHERE student_id = ? AND grade NOT IN ('F', 'NG')`)
      .all(req.student.id)
      .map((r) => r.course_code)
  );

  const enriched = sections.map((s) => ({
    ...s,
    prerequisiteMet: !s.prerequisite_code || completedCodes.has(s.prerequisite_code),
    seatsRemaining: Math.max(0, s.capacity - s.enrolled_count)
  }));

  res.json({ courses: enriched });
});

router.post('/courses', (req, res) => {
  const { sectionId } = req.body || {};
  if (!sectionId) return res.status(400).json({ error: 'sectionId is required' });

  const db = getDb();
  const term = db.prepare('SELECT * FROM academic_terms WHERE is_current = 1 LIMIT 1').get();
  const eligibility = getEligibility(req.student, term);
  if (!eligibility.eligible) return res.status(403).json({ error: eligibility.reason });

  const reg = db.prepare('SELECT * FROM semester_registrations WHERE student_id = ? AND term_id = ?').get(req.student.id, term.id);
  if (!reg) return res.status(400).json({ error: 'Start semester registration before adding courses.' });
  if (!['Draft', 'Rejected'].includes(reg.status)) {
    return res.status(400).json({ error: `Cannot modify courses while registration is ${reg.status}.` });
  }

  const section = db.prepare(`
    SELECT cs.*, c.code, c.title, c.credit_hours, c.prerequisite_code
    FROM course_sections cs
    JOIN courses c ON c.id = cs.course_id
    WHERE cs.id = ? AND cs.term_id = ?
  `).get(Number(sectionId), term.id);

  if (!section) return res.status(404).json({ error: 'Course section not found for current term.' });
  if (section.enrolled_count >= section.capacity) {
    return res.status(400).json({ error: `Section ${section.section_name} of ${section.code} is full.` });
  }

  if (section.prerequisite_code) {
    const passed = db.prepare(
      `SELECT 1 FROM academic_records WHERE student_id = ? AND course_code = ? AND grade NOT IN ('F', 'NG')`
    ).get(req.student.id, section.prerequisite_code);
    if (!passed) {
      return res.status(400).json({
        error: `Prerequisite not met: ${section.code} requires ${section.prerequisite_code}.`
      });
    }
  }

  const currentCourses = db.prepare(`
    SELECT rc.*, c.code, c.credit_hours, cs.day_of_week, cs.start_time, cs.end_time
    FROM registration_courses rc
    JOIN courses c ON c.id = rc.course_id
    JOIN course_sections cs ON cs.id = rc.section_id
    WHERE rc.registration_id = ? AND rc.status = 'Enrolled'
  `).all(reg.id);

  if (currentCourses.some((c) => c.course_id === section.course_id)) {
    return res.status(400).json({ error: `${section.code} is already in your course list.` });
  }

  const newTotalCredits = currentCourses.reduce((sum, c) => sum + c.credit_hours, 0) + section.credit_hours;
  if (newTotalCredits > universityConfig.maxCreditHours) {
    return res.status(400).json({
      error: `Credit limit exceeded: adding ${section.code} (${section.credit_hours} cr) would bring total to ${newTotalCredits} (max ${universityConfig.maxCreditHours}).`
    });
  }

  const conflict = currentCourses.find(
    (c) => c.day_of_week === section.day_of_week && c.start_time < section.end_time && section.start_time < c.end_time
  );
  if (conflict) {
    return res.status(400).json({
      error: `Schedule conflict with ${conflict.code} (${conflict.day_of_week} ${conflict.start_time}-${conflict.end_time}).`
    });
  }

  db.prepare(`
    INSERT INTO registration_courses (registration_id, section_id, course_id, status)
    VALUES (?, ?, ?, 'Enrolled')
    ON CONFLICT(registration_id, course_id) DO UPDATE SET section_id = excluded.section_id, status = 'Enrolled'
  `).run(reg.id, section.id, section.course_id);

  db.prepare('UPDATE course_sections SET enrolled_count = enrolled_count + 1 WHERE id = ?').run(section.id);
  db.prepare(`UPDATE semester_registrations SET updated_at = datetime('now') WHERE id = ?`).run(reg.id);

  res.status(201).json({ message: `Added ${section.code} (${section.section_name})` });
});

router.delete('/courses/:courseId', (req, res) => {
  const db = getDb();
  const term = db.prepare('SELECT * FROM academic_terms WHERE is_current = 1 LIMIT 1').get();
  if (!term) return res.status(400).json({ error: 'No active term' });

  const reg = db.prepare('SELECT * FROM semester_registrations WHERE student_id = ? AND term_id = ?').get(req.student.id, term.id);
  if (!reg) return res.status(404).json({ error: 'Registration not found' });
  if (!['Draft', 'Rejected'].includes(reg.status)) {
    return res.status(400).json({ error: `Cannot drop courses while registration is ${reg.status}.` });
  }

  const existing = db.prepare(
    `SELECT * FROM registration_courses WHERE registration_id = ? AND course_id = ? AND status = 'Enrolled'`
  ).get(reg.id, Number(req.params.courseId));

  if (!existing) return res.status(404).json({ error: 'Course not found in registration' });

  db.prepare('DELETE FROM registration_courses WHERE id = ?').run(existing.id);
  db.prepare('UPDATE course_sections SET enrolled_count = MAX(0, enrolled_count - 1) WHERE id = ?').run(existing.section_id);
  db.prepare(`UPDATE semester_registrations SET updated_at = datetime('now') WHERE id = ?`).run(reg.id);

  res.json({ message: 'Course removed from registration' });
});

router.post('/submit', (req, res) => {
  const db = getDb();
  const term = db.prepare('SELECT * FROM academic_terms WHERE is_current = 1 LIMIT 1').get();
  const eligibility = getEligibility(req.student, term);
  if (!eligibility.eligible) return res.status(403).json({ error: eligibility.reason });

  const reg = db.prepare('SELECT * FROM semester_registrations WHERE student_id = ? AND term_id = ?').get(req.student.id, term.id);
  if (!reg) return res.status(400).json({ error: 'No registration draft found.' });
  if (!['Draft', 'Rejected'].includes(reg.status)) {
    return res.status(400).json({ error: `Registration is already ${reg.status}.` });
  }

  const courses = db.prepare(`
    SELECT c.credit_hours FROM registration_courses rc
    JOIN courses c ON c.id = rc.course_id
    WHERE rc.registration_id = ? AND rc.status = 'Enrolled'
  `).all(reg.id);

  const totalCredits = courses.reduce((sum, c) => sum + c.credit_hours, 0);
  if (totalCredits < universityConfig.minCreditHours) {
    return res.status(400).json({
      error: `Minimum ${universityConfig.minCreditHours} credit hours required to submit (currently ${totalCredits}).`
    });
  }

  db.prepare(`
    UPDATE semester_registrations
    SET status = 'Awaiting Approval', submitted_at = datetime('now'), updated_at = datetime('now')
    WHERE id = ?
  `).run(reg.id);

  db.prepare(`
    INSERT INTO activity_logs (student_id, actor_user_id, action_type, description, reference_number)
    VALUES (?, ?, 'registration_submitted', ?, ?)
  `).run(req.student.id, req.user.id, `Submitted ${totalCredits} credit hours for advisor approval`, reg.reference_number);

  db.prepare(`
    INSERT INTO notifications (user_id, title, message, category, link)
    VALUES (?, 'Registration Submitted', ?, 'registration', '/registration/semester')
  `).run(req.user.id, `Your registration ${reg.reference_number} (${totalCredits} credits) is awaiting advisor approval.`);

  const updated = db.prepare('SELECT * FROM semester_registrations WHERE id = ?').get(reg.id);
  res.json({ registration: updated });
});

// Explicitly block students from approving their own registration
router.post('/approve', (_req, res) => {
  res.status(403).json({ error: 'Forbidden: Students cannot approve their own registration' });
});

export default router;

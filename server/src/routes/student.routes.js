import { Router } from 'express';
import { getDb } from '../db/connection.js';
import { requireAuth } from '../middleware/auth.js';
import { requireRole } from '../middleware/rbac.js';
import { generateReference } from '../utils/reference.js';
import { universityConfig } from '../config/university.js';

const router = Router();
router.use(requireAuth, requireRole('student'));

/**
 * GET /api/student/overview
 * Computes all 6 dashboard overview cards & 6 main sections from real database records.
 */
router.get('/overview', (req, res) => {
  const db = getDb();
  const student = req.student;
  const term = db.prepare('SELECT * FROM academic_terms WHERE is_current = 1 LIMIT 1').get();

  const registration = term
    ? db.prepare('SELECT * FROM semester_registrations WHERE student_id = ? AND term_id = ?').get(student.id, term.id)
    : null;

  const enrolledCourses = registration
    ? db.prepare(`
        SELECT rc.id, rc.status as enrollment_status, c.code, c.title, c.title_am, c.credit_hours,
               cs.section_name, cs.instructor_name, cs.day_of_week, cs.start_time, cs.end_time, cs.room
        FROM registration_courses rc
        JOIN courses c ON c.id = rc.course_id
        JOIN course_sections cs ON cs.id = rc.section_id
        WHERE rc.registration_id = ? AND rc.status = 'Enrolled'
        ORDER BY c.code ASC
      `).all(registration.id)
    : [];

  const registeredCredits = enrolledCourses.reduce((sum, c) => sum + c.credit_hours, 0);

  const clearanceCase = term
    ? db.prepare('SELECT * FROM clearance_cases WHERE student_id = ? AND term_id = ? ORDER BY id DESC LIMIT 1').get(student.id, term.id)
    : null;

  const clearanceTasks = clearanceCase
    ? db.prepare('SELECT * FROM clearance_office_tasks WHERE clearance_case_id = ? ORDER BY step_order ASC').all(clearanceCase.id)
    : [];

  const unreadNotifications = db.prepare(
    'SELECT COUNT(*) as count FROM notifications WHERE user_id = ? AND is_read = 0'
  ).get(req.user.id).count;

  // Compute real outstanding registration actions
  const outstandingActions = [];
  if (student.academic_status === 'Academic Hold') {
    outstandingActions.push({
      code: 'ACADEMIC_HOLD',
      title: 'Resolve Academic Hold',
      detail: student.hold_reason || 'Contact the Registrar Office to clear your hold.',
      link: '/profile'
    });
  } else if (!registration) {
    outstandingActions.push({
      code: 'START_REGISTRATION',
      title: 'Start Semester Registration',
      detail: 'You have not started registration for the current semester.',
      link: '/registration/semester'
    });
  } else if (registration.status === 'Draft') {
    if (registeredCredits < universityConfig.minCreditHours) {
      outstandingActions.push({
        code: 'MIN_CREDITS',
        title: `Select at least ${universityConfig.minCreditHours} credit hours`,
        detail: `Currently selected: ${registeredCredits} credits. Add courses before submitting.`,
        link: '/registration/courses'
      });
    } else {
      outstandingActions.push({
        code: 'SUBMIT_REGISTRATION',
        title: 'Submit Draft Registration',
        detail: 'Your course selection meets credit requirements and is ready for advisor approval.',
        link: '/registration/courses'
      });
    }
  } else if (registration.status === 'Rejected') {
    outstandingActions.push({
      code: 'RESUBMIT_REGISTRATION',
      title: 'Revise & Resubmit Registration',
      detail: registration.advisor_comment || 'Your registration was returned for revision.',
      link: '/registration/courses'
    });
  }

  const queryTasks = clearanceTasks.filter((t) => t.status === 'Query');
  if (queryTasks.length > 0) {
    outstandingActions.push({
      code: 'CLEARANCE_QUERY',
      title: `Respond to ${queryTasks.length} Clearance Office Query`,
      detail: `${queryTasks[0].office_name}: ${queryTasks[0].office_query || 'Evidence requested'}`,
      link: '/clearance'
    });
  }

  const approvedClearanceCount = clearanceTasks.filter((t) => t.status === 'Approved').length;
  const clearanceProgress = clearanceCase
    ? {
        exists: true,
        referenceNumber: clearanceCase.reference_number,
        status: clearanceCase.status,
        completedOffices: approvedClearanceCount,
        totalOffices: clearanceTasks.length,
        percentage: clearanceTasks.length ? Math.round((approvedClearanceCount / clearanceTasks.length) * 100) : 0
      }
    : { exists: false };

  const recentActivity = db.prepare(
    'SELECT * FROM activity_logs WHERE student_id = ? ORDER BY created_at DESC, id DESC LIMIT 6'
  ).all(student.id);

  const announcements = db.prepare(`
    SELECT * FROM announcements
    WHERE department IS NULL OR department = ?
    ORDER BY published_at DESC, id DESC LIMIT 4
  `).all(student.department);

  const deadlines = term
    ? [
        { id: 'reg', task: 'Semester Registration', endDate: term.registration_end, isOpen: Boolean(term.registration_open) },
        { id: 'add_drop', task: 'Add / Drop Period', endDate: term.add_drop_end, isOpen: true },
        { id: 'clearance', task: 'Clearance Deadline', endDate: term.clearance_end, isOpen: true }
      ]
    : [];

  res.json({
    cards: {
      academicStatus: student.academic_status,
      holdReason: student.hold_reason,
      registrationStatus: registration ? registration.status : 'Not Started',
      registrationReference: registration?.reference_number || null,
      registeredCreditHours: registeredCredits,
      outstandingActionsCount: outstandingActions.length,
      clearanceProgress,
      unreadNotifications
    },
    outstandingActions,
    registrationPanel: {
      status: registration ? registration.status : 'Not Started',
      referenceNumber: registration?.reference_number || null,
      advisorComment: registration?.advisor_comment || null,
      submittedAt: registration?.submitted_at || null,
      approvedAt: registration?.approved_at || null,
      termOpen: Boolean(term?.registration_open),
      canContinue: student.academic_status !== 'Academic Hold' && Boolean(term?.registration_open)
    },
    deadlines,
    coursesPreview: enrolledCourses,
    clearanceTracker: clearanceTasks,
    recentActivity,
    announcements
  });
});

router.get('/profile', (req, res) => {
  const db = getDb();
  const correctionRequests = db.prepare(
    'SELECT * FROM profile_correction_requests WHERE student_id = ? ORDER BY created_at DESC, id DESC'
  ).all(req.student.id);

  res.json({
    student: req.student,
    user: {
      username: req.user.username,
      email: req.user.email,
      role: req.user.role
    },
    correctionRequests
  });
});

router.patch('/profile/contact', (req, res) => {
  const { phone, personalEmail, emergencyContactName, emergencyContactPhone, address } = req.body || {};
  if (!phone || !emergencyContactName || !emergencyContactPhone || !address) {
    return res.status(400).json({ error: 'Phone, address, and emergency contact details are required' });
  }

  const db = getDb();
  db.prepare(`
    UPDATE students
    SET phone = ?, personal_email = ?, emergency_contact_name = ?, emergency_contact_phone = ?, address = ?, updated_at = datetime('now')
    WHERE id = ?
  `).run(
    String(phone).trim(),
    personalEmail ? String(personalEmail).trim() : null,
    String(emergencyContactName).trim(),
    String(emergencyContactPhone).trim(),
    String(address).trim(),
    req.student.id
  );

  db.prepare(`
    INSERT INTO activity_logs (student_id, actor_user_id, action_type, description)
    VALUES (?, ?, 'profile_updated', 'Updated permitted contact and emergency details')
  `).run(req.student.id, req.user.id);

  const updated = db.prepare('SELECT * FROM students WHERE id = ?').get(req.student.id);
  res.json({ student: updated, message: 'Contact details updated successfully' });
});

router.post('/profile/correction-requests', (req, res) => {
  const { fieldName, requestedValue, reason } = req.body || {};
  const allowedFields = ['full_name', 'full_name_am', 'department', 'program', 'year_of_study', 'admission_type'];
  if (!allowedFields.includes(fieldName)) {
    return res.status(400).json({ error: 'Invalid or non-restricted field for correction request' });
  }
  if (!requestedValue || !reason) {
    return res.status(400).json({ error: 'Requested value and reason are required' });
  }

  const db = getDb();
  const currentValue = String(req.student[fieldName] ?? '');
  const ref = generateReference('PRF');

  const result = db.prepare(`
    INSERT INTO profile_correction_requests (reference_number, student_id, field_name, current_value, requested_value, reason)
    VALUES (?, ?, ?, ?, ?, ?)
  `).run(ref, req.student.id, fieldName, currentValue, String(requestedValue).trim(), String(reason).trim());

  db.prepare(`
    INSERT INTO activity_logs (student_id, actor_user_id, action_type, description, reference_number)
    VALUES (?, ?, 'profile_correction', ?, ?)
  `).run(req.student.id, req.user.id, `Submitted profile correction request for ${fieldName}`, ref);

  const created = db.prepare('SELECT * FROM profile_correction_requests WHERE id = ?').get(result.lastInsertRowid);
  res.status(201).json({ correctionRequest: created });
});

router.get('/academic-records', (req, res) => {
  const db = getDb();
  const records = db.prepare(`
    SELECT * FROM academic_records
    WHERE student_id = ?
    ORDER BY academic_year DESC, semester DESC, course_code ASC
  `).all(req.student.id);

  res.json({
    cgpa: req.student.cgpa,
    totalCreditsEarned: req.student.total_credits_earned,
    academicStatus: req.student.academic_status,
    records
  });
});

// Explicitly block students from altering grades
router.patch('/academic-records/:id', (_req, res) => {
  res.status(403).json({ error: 'Forbidden: Students cannot modify academic records or grades' });
});

router.get('/timetable', (req, res) => {
  const db = getDb();
  const term = db.prepare('SELECT * FROM academic_terms WHERE is_current = 1 LIMIT 1').get();
  if (!term) return res.json({ slots: [], registrationStatus: 'Not Started' });

  const reg = db.prepare('SELECT * FROM semester_registrations WHERE student_id = ? AND term_id = ?').get(req.student.id, term.id);
  if (!reg) return res.json({ slots: [], registrationStatus: 'Not Started' });

  const slots = db.prepare(`
    SELECT c.code, c.title, c.title_am, c.credit_hours,
           cs.section_name, cs.instructor_name, cs.day_of_week, cs.start_time, cs.end_time, cs.room
    FROM registration_courses rc
    JOIN courses c ON c.id = rc.course_id
    JOIN course_sections cs ON cs.id = rc.section_id
    WHERE rc.registration_id = ? AND rc.status = 'Enrolled'
    ORDER BY cs.start_time ASC
  `).all(reg.id);

  res.json({ slots, registrationStatus: reg.status, term });
});

export default router;

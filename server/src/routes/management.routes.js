import { Router } from 'express';
import { getDb } from '../db/connection.js';
import { requireAuth } from '../middleware/auth.js';
import { requireRole } from '../middleware/rbac.js';

const router = Router();
router.use(requireAuth, requireRole('management'));

function resolveTermId(db, queryTermId) {
  if (queryTermId) return Number(queryTermId);
  const current = db.prepare('SELECT id FROM academic_terms WHERE is_current = 1 LIMIT 1').get();
  return current ? current.id : null;
}

function buildScopeFilter(query, alias = 's') {
  const clauses = [];
  const params = [];
  if (query.faculty) {
    clauses.push(`${alias}.faculty = ?`);
    params.push(String(query.faculty));
  }
  if (query.department) {
    clauses.push(`${alias}.department = ?`);
    params.push(String(query.department));
  }
  return {
    whereSql: clauses.length > 0 ? `WHERE ${clauses.join(' AND ')}` : '',
    andSql: clauses.length > 0 ? `AND ${clauses.join(' AND ')}` : '',
    params
  };
}

router.get('/overview', (req, res) => {
  const db = getDb();
  const termId = resolveTermId(db, req.query.termId);
  const term = termId ? db.prepare('SELECT * FROM academic_terms WHERE id = ?').get(termId) : null;
  const scope = buildScopeFilter(req.query, 's');

  const totalActiveStudents = db.prepare(
    `SELECT COUNT(*) as count FROM students s ${scope.whereSql}`
  ).get(...scope.params).count;

  const registeredCount = db.prepare(`
    SELECT COUNT(*) as count
    FROM semester_registrations sr
    JOIN students s ON s.id = sr.student_id
    WHERE sr.term_id = ? AND sr.status = 'Approved' ${scope.andSql}
  `).get(termId, ...scope.params).count;

  const notYetRegistered = db.prepare(`
    SELECT COUNT(*) as count
    FROM students s
    LEFT JOIN semester_registrations sr ON sr.student_id = s.id AND sr.term_id = ?
    WHERE (sr.id IS NULL OR sr.status = 'Draft') ${scope.andSql}
  `).get(termId, ...scope.params).count;

  const completionRate = totalActiveStudents > 0
    ? Number(((registeredCount / totalActiveStudents) * 100).toFixed(1))
    : 0;

  const openClearanceCases = db.prepare(`
    SELECT COUNT(*) as count
    FROM clearance_cases cc
    JOIN students s ON s.id = cc.student_id
    WHERE cc.term_id = ? AND cc.status IN ('In Progress', 'Action Required') ${scope.andSql}
  `).get(termId, ...scope.params).count;

  const completedClearances = db.prepare(`
    SELECT COUNT(*) as count
    FROM clearance_cases cc
    JOIN students s ON s.id = cc.student_id
    WHERE cc.term_id = ? AND cc.status = 'Approved' ${scope.andSql}
  `).get(termId, ...scope.params).count;

  const avgClearanceRow = db.prepare(`
    SELECT AVG((julianday(cc.completed_at) - julianday(cc.submitted_at)) * 24.0) as avg_hours
    FROM clearance_cases cc
    JOIN students s ON s.id = cc.student_id
    WHERE cc.term_id = ? AND cc.completed_at IS NOT NULL ${scope.andSql}
  `).get(termId, ...scope.params);

  const registrationProgress = db.prepare(`
    SELECT s.faculty, s.department, s.program, s.admission_type,
           COUNT(s.id) as total_students,
           SUM(CASE WHEN sr.status = 'Approved' THEN 1 ELSE 0 END) as approved_count,
           SUM(CASE WHEN sr.status IN ('Awaiting Approval', 'Advisor Recommended', 'Department Approved') THEN 1 ELSE 0 END) as in_review_count
    FROM students s
    LEFT JOIN semester_registrations sr ON sr.student_id = s.id AND sr.term_id = ?
    ${scope.whereSql}
    GROUP BY s.faculty, s.department, s.program, s.admission_type
    ORDER BY s.faculty ASC, s.department ASC
  `).all(termId, ...scope.params);

  const clearanceByOffice = db.prepare(`
    SELECT t.office_code, t.office_name,
           SUM(CASE WHEN t.status = 'Approved' THEN 1 ELSE 0 END) as approved_count,
           SUM(CASE WHEN t.status = 'Pending' THEN 1 ELSE 0 END) as pending_count,
           SUM(CASE WHEN t.status = 'Query' THEN 1 ELSE 0 END) as query_count,
           SUM(CASE WHEN t.status = 'Referred' THEN 1 ELSE 0 END) as referred_count
    FROM clearance_office_tasks t
    JOIN clearance_cases cc ON cc.id = t.clearance_case_id
    JOIN students s ON s.id = cc.student_id
    WHERE cc.term_id = ? ${scope.andSql}
    GROUP BY t.office_code, t.office_name
    ORDER BY MIN(t.step_order) ASC
  `).all(termId, ...scope.params);

  const graduationPipeline = db.prepare(`
    SELECT s.graduation_status, COUNT(*) as count
    FROM students s
    WHERE (s.student_type = 'graduating' OR s.graduation_status != 'Not Eligible') ${scope.andSql}
    GROUP BY s.graduation_status
  `).all(...scope.params);

  const finalCertificatesIssued = db.prepare(`
    SELECT COUNT(*) as count
    FROM documents d
    JOIN students s ON s.id = d.student_id
    WHERE d.doc_type = 'clearance_certificate' AND d.term_id = ? ${scope.andSql}
  `).get(termId, ...scope.params).count;

  const bottlenecks = db.prepare(`
    SELECT t.office_name, COUNT(*) as stalled_count
    FROM clearance_office_tasks t
    JOIN clearance_cases cc ON cc.id = t.clearance_case_id
    JOIN students s ON s.id = cc.student_id
    WHERE cc.term_id = ? AND t.status IN ('Pending', 'Query', 'Referred') ${scope.andSql}
    GROUP BY t.office_name
    HAVING stalled_count > 0
    ORDER BY stalled_count DESC
  `).all(termId, ...scope.params);

  const faculties = db.prepare('SELECT DISTINCT faculty FROM students ORDER BY faculty ASC').all().map((r) => r.faculty);
  const departments = db.prepare('SELECT DISTINCT department FROM students ORDER BY department ASC').all().map((r) => r.department);

  res.json({
    reportingPeriod: term ? `${term.academic_year} • ${term.semester}` : 'All Terms',
    lastUpdatedAt: new Date().toISOString(),
    metricDefinitions: {
      registrationCompletionRate: 'Percentage of active students in scope with final Registrar Approved registration.',
      avgClearanceProcessingHours: 'Mean hours from clearance submission to final Registrar certification for completed cases.'
    },
    cards: {
      totalActiveStudents,
      registrationCompletionRate: completionRate,
      studentsNotYetRegistered: notYetRegistered,
      openClearanceCases,
      completedClearances,
      avgClearanceProcessingHours: avgClearanceRow?.avg_hours ? Number(avgClearanceRow.avg_hours.toFixed(1)) : null
    },
    registrationProgress,
    clearanceByOffice,
    graduationPipeline,
    finalCertificatesIssued,
    bottlenecks,
    filterOptions: { faculties, departments }
  });
});

router.get('/registration-analytics', (req, res) => {
  const db = getDb();
  const termId = resolveTermId(db, req.query.termId);
  const scope = buildScopeFilter(req.query, 's');

  const byStatus = db.prepare(`
    SELECT COALESCE(sr.status, 'Not Started') as status, COUNT(*) as count
    FROM students s
    LEFT JOIN semester_registrations sr ON sr.student_id = s.id AND sr.term_id = ?
    ${scope.whereSql}
    GROUP BY COALESCE(sr.status, 'Not Started')
  `).all(termId, ...scope.params);

  const byModality = db.prepare(`
    SELECT s.admission_type,
           COUNT(s.id) as total,
           SUM(CASE WHEN sr.status = 'Approved' THEN 1 ELSE 0 END) as approved
    FROM students s
    LEFT JOIN semester_registrations sr ON sr.student_id = s.id AND sr.term_id = ?
    ${scope.whereSql}
    GROUP BY s.admission_type
  `).all(termId, ...scope.params);

  res.json({ byStatus, byModality, lastUpdatedAt: new Date().toISOString() });
});

router.get('/clearance-analytics', (req, res) => {
  const db = getDb();
  const termId = resolveTermId(db, req.query.termId);
  const scope = buildScopeFilter(req.query, 's');

  const byCaseStatus = db.prepare(`
    SELECT cc.status, COUNT(*) as count
    FROM clearance_cases cc
    JOIN students s ON s.id = cc.student_id
    WHERE cc.term_id = ? ${scope.andSql}
    GROUP BY cc.status
  `).all(termId, ...scope.params);

  res.json({ byCaseStatus, lastUpdatedAt: new Date().toISOString() });
});

router.get('/population', (req, res) => {
  const db = getDb();
  const scope = buildScopeFilter(req.query, 's');

  const summary = db.prepare(`
    SELECT s.faculty, s.department, s.year_of_study, s.student_type, s.academic_status, COUNT(*) as count
    FROM students s
    ${scope.whereSql}
    GROUP BY s.faculty, s.department, s.year_of_study, s.student_type, s.academic_status
    ORDER BY s.faculty ASC, s.department ASC, s.year_of_study ASC
  `).all(...scope.params);

  res.json({ population: summary });
});

router.get('/comparison', (req, res) => {
  const db = getDb();
  const termId = resolveTermId(db, req.query.termId);

  const departments = db.prepare(`
    SELECT s.faculty, s.department,
           COUNT(s.id) as total_students,
           SUM(CASE WHEN sr.status = 'Approved' THEN 1 ELSE 0 END) as registered_students,
           SUM(CASE WHEN s.academic_status = 'Academic Hold' THEN 1 ELSE 0 END) as holds_count
    FROM students s
    LEFT JOIN semester_registrations sr ON sr.student_id = s.id AND sr.term_id = ?
    GROUP BY s.faculty, s.department
    ORDER BY s.faculty ASC, s.department ASC
  `).all(termId);

  res.json({ departments });
});

router.get('/performance', (req, res) => {
  const db = getDb();
  const termId = resolveTermId(db, req.query.termId);

  const offices = db.prepare(`
    SELECT t.office_code, t.office_name,
           COUNT(*) as total_tasks,
           SUM(CASE WHEN t.status = 'Approved' THEN 1 ELSE 0 END) as completed_tasks,
           SUM(CASE WHEN t.status IN ('Pending', 'Query', 'Referred') THEN 1 ELSE 0 END) as open_tasks,
           AVG(CASE WHEN t.decided_at IS NOT NULL THEN (julianday(t.decided_at) - julianday(cc.submitted_at)) * 24.0 END) as avg_hours
    FROM clearance_office_tasks t
    JOIN clearance_cases cc ON cc.id = t.clearance_case_id
    WHERE cc.term_id = ?
    GROUP BY t.office_code, t.office_name
    ORDER BY MIN(t.step_order) ASC
  `).all(termId);

  res.json({ offices });
});

router.get('/reports/export', (req, res) => {
  const db = getDb();
  const termId = resolveTermId(db, req.query.termId);
  const scope = buildScopeFilter(req.query, 's');

  // Strictly aggregated and de-identified CSV export (no student IDs or names)
  const rows = db.prepare(`
    SELECT s.faculty, s.department, s.program,
           COUNT(s.id) as total_students,
           SUM(CASE WHEN sr.status = 'Approved' THEN 1 ELSE 0 END) as registered_students
    FROM students s
    LEFT JOIN semester_registrations sr ON sr.student_id = s.id AND sr.term_id = ?
    ${scope.whereSql}
    GROUP BY s.faculty, s.department, s.program
    ORDER BY s.faculty ASC, s.department ASC
  `).all(termId, ...scope.params);

  const header = 'Faculty,Department,Program,Total Active Students,Registered Students';
  const lines = rows.map((r) =>
    [`"${r.faculty}"`, `"${r.department}"`, `"${r.program}"`, r.total_students, r.registered_students].join(',')
  );

  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="university_executive_summary.csv"');
  res.send([header, ...lines].join('\n'));
});

router.get('/announcements', (_req, res) => {
  const db = getDb();
  const announcements = db.prepare('SELECT * FROM announcements ORDER BY published_at DESC, id DESC').all();
  res.json({ announcements });
});

router.post('/announcements', (req, res) => {
  const db = getDb();
  const { title, body, department, priority = 'normal' } = req.body || {};
  if (!title || !body) {
    return res.status(400).json({ error: 'Title and body are required' });
  }
  const result = db.prepare(`
    INSERT INTO announcements (title, body, department, priority)
    VALUES (?, ?, ?, ?)
  `).run(String(title).trim(), String(body).trim(), department || null, priority);

  const created = db.prepare('SELECT * FROM announcements WHERE id = ?').get(result.lastInsertRowid);
  res.status(201).json({ announcement: created });
});

// Explicitly block management from operational academic approvals
router.post('/operational-approve', (_req, res) => {
  res.status(403).json({ error: 'Forbidden: Management users are read-only for operational academic decisions' });
});

export default router;

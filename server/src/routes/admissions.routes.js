import { Router } from 'express';
import { getDb } from '../db/connection.js';
import { requireAuth } from '../middleware/auth.js';
import { requireRole } from '../middleware/rbac.js';
import { hashPassword } from '../utils/crypto.js';

const router = Router();

router.use(requireAuth, requireRole('admissions_officer', 'admissions_supervisor'));

function logAdmissionsAudit(db, user, actionType, targetType, targetId, reason, referenceNumber = null) {
  db.prepare(`
    INSERT INTO audit_events (actor_user_id, actor_role, action_type, target_type, target_id, reason, reference_number)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `).run(user.id, user.role, actionType, targetType, targetId, reason, referenceNumber);
}

router.get('/overview', (req, res) => {
  const db = getDb();
  const intakeYear = req.query.intakeYear ? String(req.query.intakeYear) : '';
  const whereIntake = intakeYear ? 'WHERE intake_year = ?' : '';
  const intakeParams = intakeYear ? [intakeYear] : [];

  const totalAdmittedRecords = db
    .prepare(`SELECT COUNT(*) as count FROM admissions_onboarding ${whereIntake}`)
    .get(...intakeParams).count;

  const invitationsSent = db
    .prepare(`SELECT COUNT(*) as count FROM admissions_onboarding WHERE invitation_sent_at IS NOT NULL ${intakeYear ? 'AND intake_year = ?' : ''}`)
    .get(...intakeParams).count;

  const onboardingInProgress = db
    .prepare(`SELECT COUNT(*) as count FROM admissions_onboarding WHERE onboarding_status IN ('Invited', 'In Progress', 'Submitted', 'Correction Required', 'Ready for Activation') ${intakeYear ? 'AND intake_year = ?' : ''}`)
    .get(...intakeParams).count;

  const documentsAwaitingVerification = db
    .prepare(`SELECT COUNT(*) as count FROM admissions_onboarding WHERE document_status = 'Submitted' ${intakeYear ? 'AND intake_year = ?' : ''}`)
    .get(...intakeParams).count;

  const correctionRequestsOpen = db
    .prepare(`
      SELECT COUNT(*) as count
      FROM admission_correction_requests acr
      JOIN admissions_onboarding ao ON ao.id = acr.admission_id
      WHERE acr.status IN ('Open', 'Resubmitted') ${intakeYear ? 'AND ao.intake_year = ?' : ''}
    `)
    .get(...intakeParams).count;

  const studentsActivated = db
    .prepare(`SELECT COUNT(*) as count FROM admissions_onboarding WHERE onboarding_status = 'Activated' ${intakeYear ? 'AND intake_year = ?' : ''}`)
    .get(...intakeParams).count;

  const batchSummary = db
    .prepare(`SELECT * FROM admission_batches ${intakeYear ? 'WHERE intake_year = ?' : ''} ORDER BY created_at DESC, id DESC LIMIT 10`)
    .all(...intakeParams);

  const onboardingByProgram = db
    .prepare(`
      SELECT program, intake_year, admission_type,
             COUNT(*) as total,
             SUM(CASE WHEN onboarding_status = 'Activated' THEN 1 ELSE 0 END) as activated,
             SUM(CASE WHEN onboarding_status IN ('Invited', 'In Progress', 'Submitted', 'Correction Required', 'Ready for Activation') THEN 1 ELSE 0 END) as in_progress
      FROM admissions_onboarding
      ${whereIntake}
      GROUP BY program, intake_year, admission_type
      ORDER BY program ASC
    `)
    .all(...intakeParams);

  const documentQueue = db
    .prepare(`
      SELECT id, reference_number, full_name, program, admission_type, document_status, onboarding_status, created_at
      FROM admissions_onboarding
      WHERE document_status IN ('Submitted', 'Correction Requested') ${intakeYear ? 'AND intake_year = ?' : ''}
      ORDER BY created_at DESC
    `)
    .all(...intakeParams);

  const duplicateWarnings = db
    .prepare(`
      SELECT id, reference_number, full_name, email, program, notes, created_at
      FROM admissions_onboarding
      WHERE duplicate_flag = 1 ${intakeYear ? 'AND intake_year = ?' : ''}
      ORDER BY created_at DESC
    `)
    .all(...intakeParams);

  const correctionRequests = db
    .prepare(`
      SELECT acr.*, ao.reference_number, ao.full_name, ao.program
      FROM admission_correction_requests acr
      JOIN admissions_onboarding ao ON ao.id = acr.admission_id
      WHERE acr.status IN ('Open', 'Resubmitted') ${intakeYear ? 'AND ao.intake_year = ?' : ''}
      ORDER BY acr.created_at DESC
    `)
    .all(...intakeParams);

  const recentlyActivated = db
    .prepare(`
      SELECT id, reference_number, full_name, program, allocated_student_id, activated_at
      FROM admissions_onboarding
      WHERE onboarding_status = 'Activated' ${intakeYear ? 'AND intake_year = ?' : ''}
      ORDER BY activated_at DESC
      LIMIT 5
    `)
    .all(...intakeParams);

  const incompleteCases = db
    .prepare(`
      SELECT id, reference_number, full_name, program, onboarding_status, document_status
      FROM admissions_onboarding
      WHERE onboarding_status != 'Activated' ${intakeYear ? 'AND intake_year = ?' : ''}
      ORDER BY created_at DESC
      LIMIT 5
    `)
    .all(...intakeParams);

  const intakeYears = db
    .prepare('SELECT DISTINCT intake_year FROM admissions_onboarding ORDER BY intake_year DESC')
    .all()
    .map((r) => r.intake_year);

  res.json({
    cards: {
      totalAdmittedRecords,
      invitationsSent,
      onboardingInProgress,
      documentsAwaitingVerification,
      correctionRequestsOpen,
      studentsActivated,
    },
    batchSummary,
    onboardingByProgram,
    documentQueue,
    duplicateWarnings,
    correctionRequests,
    recentlyActivated,
    incompleteCases,
    intakeYears,
  });
});

router.get('/batches', (req, res) => {
  const db = getDb();
  const intakeYear = req.query.intakeYear ? String(req.query.intakeYear) : '';
  const batches = db
    .prepare(`SELECT * FROM admission_batches ${intakeYear ? 'WHERE intake_year = ?' : ''} ORDER BY created_at DESC, id DESC`)
    .all(...(intakeYear ? [intakeYear] : []));
  res.json({ batches });
});

router.get('/batches/:id/rows', (req, res) => {
  const db = getDb();
  const batchId = Number(req.params.id);
  const batch = db.prepare('SELECT * FROM admission_batches WHERE id = ?').get(batchId);
  if (!batch) return res.status(404).json({ error: 'Admission batch not found' });
  const rows = db.prepare('SELECT * FROM admission_batch_rows WHERE batch_id = ? ORDER BY row_number ASC').all(batchId);
  res.json({ batch, rows });
});

router.post('/batches/preview', (req, res) => {
  const db = getDb();
  const { intakeYear, program, sourceSystem, rows } = req.body || {};
  if (!intakeYear || !program || !Array.isArray(rows) || rows.length === 0) {
    return res.status(400).json({ error: 'intakeYear, program, and non-empty rows array are required' });
  }

  const batchCode = `BATCH-${Date.now()}`;
  let validCount = 0;
  let errorCount = 0;
  const seenRefs = new Set();

  const evaluated = rows.map((row, idx) => {
    const errors = [];
    const ref = String(row.reference_number || '').trim();
    const fullName = String(row.full_name || '').trim();
    const email = String(row.email || '').trim();
    const department = String(row.department || '').trim();
    const faculty = String(row.faculty || '').trim();
    const rowProgram = String(row.program || program).trim();

    if (!ref) errors.push('Missing reference_number');
    if (!fullName) errors.push('Missing full_name');
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) errors.push('Invalid email address');
    if (!department) errors.push('Missing department');
    if (!faculty) errors.push('Missing faculty');

    let status = 'Valid';
    if (errors.length > 0) {
      status = 'Error';
      errorCount += 1;
    } else {
      const existing = db
        .prepare('SELECT id FROM admissions_onboarding WHERE reference_number = ? OR email = ?')
        .get(ref, email);
      if (existing || seenRefs.has(ref)) {
        status = 'Duplicate';
        errors.push('Matches existing admitted record or duplicate in batch');
      } else {
        validCount += 1;
      }
    }
    if (ref) seenRefs.add(ref);

    return {
      row_number: idx + 1,
      reference_number: ref || `MISSING-${idx + 1}`,
      full_name: fullName || 'Unknown',
      full_name_am: String(row.full_name_am || '').trim(),
      email: email || '',
      department: department || '',
      faculty: faculty || '',
      program: rowProgram,
      admission_type: String(row.admission_type || 'Regular').trim(),
      validation_status: status,
      validation_errors: errors.length ? errors.join('; ') : null,
    };
  });

  const batchId = db
    .prepare(`
      INSERT INTO admission_batches (batch_code, intake_year, program, source_system, total_rows, valid_rows, error_rows, status, uploaded_by)
      VALUES (?, ?, ?, ?, ?, ?, ?, 'Previewed', ?)
    `)
    .run(batchCode, intakeYear, program, sourceSystem || 'CSV Import', evaluated.length, validCount, errorCount, req.user.id).lastInsertRowid;

  const insertRow = db.prepare(`
    INSERT INTO admission_batch_rows (batch_id, row_number, reference_number, full_name, full_name_am, email, department, faculty, program, admission_type, validation_status, validation_errors, committed)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0)
  `);
  for (const r of evaluated) {
    insertRow.run(batchId, r.row_number, r.reference_number, r.full_name, r.full_name_am, r.email, r.department, r.faculty, r.program, r.admission_type, r.validation_status, r.validation_errors);
  }

  logAdmissionsAudit(db, req.user, 'batch_preview', 'admission_batches', batchId, `Previewed ${evaluated.length} rows (${validCount} valid, ${errorCount} errors)`, batchCode);
  const batch = db.prepare('SELECT * FROM admission_batches WHERE id = ?').get(batchId);
  res.status(201).json({ batch, rows: evaluated });
});

router.post('/batches/:id/commit', (req, res) => {
  const db = getDb();
  const batchId = Number(req.params.id);
  const batch = db.prepare('SELECT * FROM admission_batches WHERE id = ?').get(batchId);
  if (!batch) return res.status(404).json({ error: 'Admission batch not found' });
  if (batch.status === 'Committed') {
    return res.status(400).json({ error: 'Batch has already been committed' });
  }

  const validRows = db
    .prepare("SELECT * FROM admission_batch_rows WHERE batch_id = ? AND validation_status = 'Valid'")
    .all(batchId);

  const insertAdm = db.prepare(`
    INSERT INTO admissions_onboarding (batch_id, intake_year, reference_number, full_name, full_name_am, email, department, faculty, program, admission_type)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  let committedCount = 0;
  for (const r of validRows) {
    const exists = db.prepare('SELECT id FROM admissions_onboarding WHERE reference_number = ?').get(r.reference_number);
    if (!exists) {
      insertAdm.run(batchId, batch.intake_year, r.reference_number, r.full_name, r.full_name_am, r.email, r.department, r.faculty, r.program, r.admission_type);
      db.prepare('UPDATE admission_batch_rows SET committed = 1 WHERE id = ?').run(r.id);
      committedCount += 1;
    }
  }

  db.prepare("UPDATE admission_batches SET status = 'Committed' WHERE id = ?").run(batchId);
  logAdmissionsAudit(db, req.user, 'batch_commit', 'admission_batches', batchId, `Committed ${committedCount} valid records`, batch.batch_code);

  res.json({ committedCount, batch: db.prepare('SELECT * FROM admission_batches WHERE id = ?').get(batchId) });
});

router.delete('/batches/:id', (req, res) => {
  const db = getDb();
  const batchId = Number(req.params.id);
  const batch = db.prepare('SELECT * FROM admission_batches WHERE id = ?').get(batchId);
  if (!batch) return res.status(404).json({ error: 'Admission batch not found' });
  if (batch.status === 'Committed') {
    return res.status(400).json({ error: 'Committed batches cannot be deleted' });
  }
  db.prepare('DELETE FROM admission_batches WHERE id = ?').run(batchId);
  logAdmissionsAudit(db, req.user, 'batch_deleted', 'admission_batches', batchId, 'Discarded previewed batch', batch.batch_code);
  res.json({ deleted: true });
});

router.get('/students', (req, res) => {
  const db = getDb();
  const intakeYear = req.query.intakeYear ? String(req.query.intakeYear) : '';
  const status = req.query.status ? String(req.query.status) : '';
  const search = req.query.search ? `%${String(req.query.search).trim()}%` : '';

  const clauses = [];
  const params = [];
  if (intakeYear) {
    clauses.push('intake_year = ?');
    params.push(intakeYear);
  }
  if (status) {
    clauses.push('onboarding_status = ?');
    params.push(status);
  }
  if (search) {
    clauses.push('(reference_number LIKE ? OR full_name LIKE ? OR email LIKE ? OR department LIKE ?)');
    params.push(search, search, search, search);
  }

  const whereSql = clauses.length ? `WHERE ${clauses.join(' AND ')}` : '';
  const students = db
    .prepare(`SELECT * FROM admissions_onboarding ${whereSql} ORDER BY created_at DESC, id DESC`)
    .all(...params);
  res.json({ students });
});

router.post('/students/:id/invite', (req, res) => {
  const db = getDb();
  const admId = Number(req.params.id);
  const adm = db.prepare('SELECT * FROM admissions_onboarding WHERE id = ?').get(admId);
  if (!adm) return res.status(404).json({ error: 'Admitted student record not found' });
  if (adm.duplicate_flag) {
    return res.status(400).json({ error: 'Resolve duplicate warning before inviting this student' });
  }

  const nextStatus = adm.onboarding_status === 'Not Invited' ? 'Invited' : adm.onboarding_status;
  db.prepare(`
    UPDATE admissions_onboarding
    SET invitation_sent_at = datetime('now'), onboarding_status = ?
    WHERE id = ?
  `).run(nextStatus, admId);

  logAdmissionsAudit(db, req.user, 'send_onboarding_invite', 'admissions_onboarding', admId, 'Sent onboarding invitation', adm.reference_number);
  res.json({ student: db.prepare('SELECT * FROM admissions_onboarding WHERE id = ?').get(admId) });
});

router.post('/students/:id/resolve-duplicate', (req, res) => {
  const db = getDb();
  const admId = Number(req.params.id);
  const { resolution } = req.body || {};
  if (!resolution || !String(resolution).trim()) {
    return res.status(400).json({ error: 'Duplicate resolution note is required' });
  }
  const adm = db.prepare('SELECT * FROM admissions_onboarding WHERE id = ?').get(admId);
  if (!adm) return res.status(404).json({ error: 'Admitted student record not found' });

  db.prepare(`
    UPDATE admissions_onboarding
    SET duplicate_flag = 0, duplicate_resolution = ?
    WHERE id = ?
  `).run(String(resolution).trim(), admId);

  logAdmissionsAudit(db, req.user, 'resolve_duplicate', 'admissions_onboarding', admId, String(resolution).trim(), adm.reference_number);
  res.json({ student: db.prepare('SELECT * FROM admissions_onboarding WHERE id = ?').get(admId) });
});

router.get('/documents', (req, res) => {
  const db = getDb();
  const intakeYear = req.query.intakeYear ? String(req.query.intakeYear) : '';
  const documents = db
    .prepare(`
      SELECT * FROM admissions_onboarding
      ${intakeYear ? 'WHERE intake_year = ?' : ''}
      ORDER BY CASE WHEN document_status = 'Submitted' THEN 0 ELSE 1 END, created_at DESC
    `)
    .all(...(intakeYear ? [intakeYear] : []));
  res.json({ documents });
});

router.post('/documents/:id/verify', (req, res) => {
  const db = getDb();
  const admId = Number(req.params.id);
  const { notes } = req.body || {};
  const adm = db.prepare('SELECT * FROM admissions_onboarding WHERE id = ?').get(admId);
  if (!adm) return res.status(404).json({ error: 'Admitted student record not found' });
  if (adm.document_status === 'Not Submitted') {
    return res.status(400).json({ error: 'Cannot verify documents before the student submits them' });
  }

  const nextOnboarding = adm.allocated_student_id ? 'Ready for Activation' : 'In Progress';
  db.prepare(`
    UPDATE admissions_onboarding
    SET document_status = 'Verified',
        verification_status = 'Verified',
        onboarding_status = ?,
        verified_by = ?,
        verified_at = datetime('now'),
        notes = COALESCE(?, notes)
    WHERE id = ?
  `).run(nextOnboarding, req.user.id, notes || null, admId);

  logAdmissionsAudit(db, req.user, 'verify_documents', 'admissions_onboarding', admId, notes || 'Verified submitted onboarding documents', adm.reference_number);
  res.json({ student: db.prepare('SELECT * FROM admissions_onboarding WHERE id = ?').get(admId) });
});

router.post('/documents/:id/request-correction', (req, res) => {
  const db = getDb();
  const admId = Number(req.params.id);
  const { reason, fieldsToCorrect } = req.body || {};
  if (!reason || !String(reason).trim()) {
    return res.status(400).json({ error: 'A correction reason is required' });
  }
  const adm = db.prepare('SELECT * FROM admissions_onboarding WHERE id = ?').get(admId);
  if (!adm) return res.status(404).json({ error: 'Admitted student record not found' });

  db.prepare(`
    UPDATE admissions_onboarding
    SET document_status = 'Correction Requested',
        onboarding_status = 'Correction Required',
        verification_status = 'Pending',
        notes = ?
    WHERE id = ?
  `).run(String(reason).trim(), admId);

  db.prepare(`
    INSERT INTO admission_correction_requests (admission_id, requested_by, reason, fields_to_correct, status)
    VALUES (?, ?, ?, ?, 'Open')
  `).run(admId, req.user.id, String(reason).trim(), fieldsToCorrect || 'Academic Documents');

  logAdmissionsAudit(db, req.user, 'request_correction', 'admissions_onboarding', admId, String(reason).trim(), adm.reference_number);
  res.json({ student: db.prepare('SELECT * FROM admissions_onboarding WHERE id = ?').get(admId) });
});

router.get('/corrections', (_req, res) => {
  const db = getDb();
  const corrections = db
    .prepare(`
      SELECT acr.*, ao.reference_number, ao.full_name, ao.email, ao.program
      FROM admission_correction_requests acr
      JOIN admissions_onboarding ao ON ao.id = acr.admission_id
      ORDER BY CASE WHEN acr.status = 'Open' THEN 0 ELSE 1 END, acr.created_at DESC
    `)
    .all();
  res.json({ corrections });
});

router.post('/corrections/:id/resolve', (req, res) => {
  const db = getDb();
  const corrId = Number(req.params.id);
  const corr = db.prepare('SELECT * FROM admission_correction_requests WHERE id = ?').get(corrId);
  if (!corr) return res.status(404).json({ error: 'Correction request not found' });

  db.prepare(`
    UPDATE admission_correction_requests
    SET status = 'Resolved', resolved_by = ?, resolved_at = datetime('now')
    WHERE id = ?
  `).run(req.user.id, corrId);

  db.prepare(`
    UPDATE admissions_onboarding
    SET document_status = 'Submitted', onboarding_status = 'Submitted'
    WHERE id = ? AND onboarding_status = 'Correction Required'
  `).run(corr.admission_id);

  logAdmissionsAudit(db, req.user, 'resolve_correction', 'admission_correction_requests', corrId, 'Marked correction resolved for re-verification');
  res.json({ correction: db.prepare('SELECT * FROM admission_correction_requests WHERE id = ?').get(corrId) });
});

router.get('/id-allocation', (_req, res) => {
  const db = getDb();
  const candidates = db
    .prepare(`
      SELECT * FROM admissions_onboarding
      WHERE verification_status = 'Verified' OR allocated_student_id IS NOT NULL
      ORDER BY CASE WHEN allocated_student_id IS NULL THEN 0 ELSE 1 END, created_at DESC
    `)
    .all();
  res.json({ candidates });
});

router.post('/id-allocation/:id', requireRole('admissions_supervisor'), (req, res) => {
  const db = getDb();
  const admId = Number(req.params.id);
  const { studentIdNumber } = req.body || {};
  const adm = db.prepare('SELECT * FROM admissions_onboarding WHERE id = ?').get(admId);
  if (!adm) return res.status(404).json({ error: 'Admitted student record not found' });
  if (adm.verification_status !== 'Verified' || adm.document_status !== 'Verified') {
    return res.status(400).json({ error: 'Documents must be verified before allocating an official Student ID' });
  }
  if (adm.duplicate_flag) {
    return res.status(400).json({ error: 'Resolve duplicate warning before allocating a Student ID' });
  }

  const allocatedId = String(studentIdNumber || `ETS-${2100 + admId}/19`).trim();
  const conflict = db
    .prepare('SELECT id FROM students WHERE student_id_number = ? UNION SELECT id FROM admissions_onboarding WHERE allocated_student_id = ? AND id != ?')
    .get(allocatedId, allocatedId, admId);
  if (conflict) {
    return res.status(409).json({ error: `Student ID ${allocatedId} is already allocated` });
  }

  db.prepare(`
    UPDATE admissions_onboarding
    SET allocated_student_id = ?,
        id_allocated_by = ?,
        id_allocated_at = datetime('now'),
        onboarding_status = CASE WHEN onboarding_status = 'Activated' THEN 'Activated' ELSE 'Ready for Activation' END
    WHERE id = ?
  `).run(allocatedId, req.user.id, admId);

  logAdmissionsAudit(db, req.user, 'allocate_student_id', 'admissions_onboarding', admId, `Allocated official Student ID ${allocatedId}`, adm.reference_number);
  res.json({ student: db.prepare('SELECT * FROM admissions_onboarding WHERE id = ?').get(admId) });
});

router.post('/students/:id/activate', requireRole('admissions_supervisor'), (req, res) => {
  const db = getDb();
  const admId = Number(req.params.id);
  const adm = db.prepare('SELECT * FROM admissions_onboarding WHERE id = ?').get(admId);
  if (!adm) return res.status(404).json({ error: 'Admitted student record not found' });

  if (adm.verification_status !== 'Verified' || adm.document_status !== 'Verified') {
    return res.status(400).json({ error: 'Only verified eligible records can be activated for registration' });
  }
  if (adm.duplicate_flag) {
    return res.status(400).json({ error: 'Cannot activate record with unresolved duplicate flag' });
  }
  if (!adm.allocated_student_id) {
    return res.status(400).json({ error: 'Official Student ID must be allocated before activation' });
  }
  if (adm.onboarding_status === 'Activated') {
    return res.status(400).json({ error: 'Student record is already activated' });
  }

  const baseUsername = adm.email.split('@')[0].toLowerCase().replace(/[^a-z0-9.]/g, '');
  let username = baseUsername || `student.${adm.id}`;
  if (db.prepare('SELECT id FROM users WHERE username = ?').get(username)) {
    username = `${username}.${adm.id}`;
  }

  const newUserId = db
    .prepare(`
      INSERT INTO users (username, email, password_hash, role, department, campus, language_pref)
      VALUES (?, ?, ?, 'student', ?, 'Main Campus', 'en')
    `)
    .run(username, adm.email, hashPassword('Student@2026'), adm.department).lastInsertRowid;

  db.prepare(`
    INSERT INTO students (
      user_id, student_id_number, full_name, full_name_am, department, faculty, program,
      admission_type, year_of_study, student_type, academic_status, cgpa, total_credits_earned,
      is_clearance_eligible
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1, 'current', 'Good Standing', 0.0, 0, 0)
  `).run(newUserId, adm.allocated_student_id, adm.full_name, adm.full_name_am || adm.full_name, adm.department, adm.faculty, adm.program, adm.admission_type);

  db.prepare(`
    UPDATE admissions_onboarding
    SET onboarding_status = 'Activated',
        activated_at = datetime('now'),
        activated_by = ?,
        activated_student_user_id = ?
    WHERE id = ?
  `).run(req.user.id, newUserId, admId);

  logAdmissionsAudit(db, req.user, 'activate_student_record', 'admissions_onboarding', admId, `Activated student ${adm.allocated_student_id} and handed off to Registrar`, adm.reference_number);
  res.json({ student: db.prepare('SELECT * FROM admissions_onboarding WHERE id = ?').get(admId), username });
});

router.get('/imports', (_req, res) => {
  const db = getDb();
  const batches = db.prepare('SELECT * FROM admission_batches ORDER BY created_at DESC, id DESC').all();
  res.json({ batches });
});

router.get('/reports/export', (req, res) => {
  const db = getDb();
  const intakeYear = req.query.intakeYear ? String(req.query.intakeYear) : '';
  const rows = db
    .prepare(`
      SELECT reference_number, full_name, email, faculty, department, program, admission_type,
             intake_year, onboarding_status, document_status, verification_status, allocated_student_id
      FROM admissions_onboarding
      ${intakeYear ? 'WHERE intake_year = ?' : ''}
      ORDER BY created_at DESC
    `)
    .all(...(intakeYear ? [intakeYear] : []));

  const header = 'ReferenceNumber,FullName,Email,Faculty,Department,Program,AdmissionType,IntakeYear,OnboardingStatus,DocumentStatus,VerificationStatus,AllocatedStudentID';
  const lines = rows.map((r) =>
    [
      `"${r.reference_number}"`,
      `"${r.full_name}"`,
      `"${r.email}"`,
      `"${r.faculty}"`,
      `"${r.department}"`,
      `"${r.program}"`,
      `"${r.admission_type}"`,
      `"${r.intake_year}"`,
      `"${r.onboarding_status}"`,
      `"${r.document_status}"`,
      `"${r.verification_status}"`,
      `"${r.allocated_student_id || ''}"`,
    ].join(',')
  );

  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="admissions_onboarding_report.csv"');
  res.send([header, ...lines].join('\n'));
});

router.get('/notifications', (req, res) => {
  const db = getDb();
  const notifications = db
    .prepare('SELECT * FROM notifications WHERE user_id = ? ORDER BY created_at DESC, id DESC')
    .all(req.user.id);
  res.json({ notifications });
});

export default router;

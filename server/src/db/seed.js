import { getDb } from './connection.js';
import { initializeSchema } from './schema.js';
import { hashPassword } from '../utils/crypto.js';
import { universityConfig } from '../config/university.js';

/**
 * Seeds the database with realistic Ethiopian University data if empty.
 * Safe to call repeatedly (idempotent).
 */
export function seedDatabase(db = getDb()) {
  initializeSchema(db);

  const existingUsers = db.prepare('SELECT COUNT(*) as count FROM users').get();
  if (existingUsers.count > 0) {
    return { seeded: false, message: 'Database already seeded' };
  }

  const defaultPass = hashPassword('Student@2026');
  const staffPass = hashPassword('Staff@2026');

  const insertUser = db.prepare(
    `INSERT INTO users (username, email, password_hash, role, department, campus, language_pref)
     VALUES (?, ?, ?, ?, ?, ?, ?)`
  );

  const u1 = insertUser.run('abebe.bikila', 'abebe.bikila@eu.edu.et', defaultPass, 'student', 'Software Engineering', 'Main Campus', 'en').lastInsertRowid;
  const u2 = insertUser.run('mekdes.tadesse', 'mekdes.tadesse@eu.edu.et', defaultPass, 'student', 'Computer Science', 'Main Campus', 'en').lastInsertRowid;
  const u3 = insertUser.run('dawit.haile', 'dawit.haile@eu.edu.et', defaultPass, 'student', 'Electrical Engineering', 'Main Campus', 'en').lastInsertRowid;
  const u4 = insertUser.run('hana.girma', 'hana.girma@eu.edu.et', defaultPass, 'student', 'Software Engineering', 'Main Campus', 'en').lastInsertRowid;
  const u5 = insertUser.run('yonas.bekele', 'yonas.bekele@eu.edu.et', defaultPass, 'student', 'Software Engineering', 'Main Campus', 'en').lastInsertRowid;
  const u6 = insertUser.run('bereket.tesfaye', 'bereket.tesfaye@eu.edu.et', defaultPass, 'student', 'Computer Science', 'Main Campus', 'en').lastInsertRowid;
  const adv1 = insertUser.run('advisor.selam', 'selam.tesfaye@eu.edu.et', staffPass, 'advisor', 'Software Engineering', 'Main Campus', 'en').lastInsertRowid;
  const adv2 = insertUser.run('advisor.bereket', 'bereket.tadesse@eu.edu.et', staffPass, 'advisor', 'Electrical Engineering', 'Main Campus', 'en').lastInsertRowid;
  const headSe = insertUser.run('head.se', 'se.head@eu.edu.et', staffPass, 'department_head', 'Software Engineering', 'Main Campus', 'en').lastInsertRowid;
  insertUser.run('head.cs', 'cs.head@eu.edu.et', staffPass, 'department_head', 'Computer Science', 'Main Campus', 'en');
  const regOfficer = insertUser.run('registrar.kifle', 'kifle.girma@eu.edu.et', staffPass, 'registrar', null, 'Main Campus', 'en').lastInsertRowid;
  insertUser.run('registrar.manager', 'manager.registrar@eu.edu.et', staffPass, 'registrar_manager', null, 'Main Campus', 'en');
  const libOfficer = insertUser.run('lib.officer', 'library.officer@eu.edu.et', staffPass, 'library_officer', 'Main Library', 'Main Campus', 'en').lastInsertRowid;
  insertUser.run('lib.supervisor', 'library.supervisor@eu.edu.et', staffPass, 'library_supervisor', 'Main Library', 'Main Campus', 'en');
  const finOfficer = insertUser.run('fin.officer', 'finance.officer@eu.edu.et', staffPass, 'finance_officer', 'Finance Office', 'Main Campus', 'en').lastInsertRowid;
  insertUser.run('fin.supervisor', 'finance.supervisor@eu.edu.et', staffPass, 'finance_supervisor', 'Finance Office', 'Main Campus', 'en');
  const dormOfficer = insertUser.run('dorm.officer', 'dormitory.officer@eu.edu.et', staffPass, 'dormitory_officer', 'Student Residence', 'Main Campus', 'en').lastInsertRowid;
  insertUser.run('dorm.supervisor', 'residence.supervisor@eu.edu.et', staffPass, 'residence_supervisor', 'Student Residence', 'Main Campus', 'en');
  const propOfficer = insertUser.run('prop.officer', 'property.officer@eu.edu.et', staffPass, 'property_officer', 'Central Property & Store', 'Main Campus', 'en').lastInsertRowid;
  const saOfficer = insertUser.run('sa.officer', 'sa.officer@eu.edu.et', staffPass, 'student_affairs_officer', 'Student Affairs & Services', 'Main Campus', 'en').lastInsertRowid;
  insertUser.run('sa.supervisor', 'sa.supervisor@eu.edu.et', staffPass, 'student_affairs_supervisor', 'Student Affairs & Services', 'Main Campus', 'en');
  insertUser.run('sys.admin', 'admin@eu.edu.et', hashPassword('Admin@2026'), 'admin', 'ICT Directorate', 'Main Campus', 'en');
  insertUser.run('uni.president', 'leadership@eu.edu.et', staffPass, 'management', 'University Leadership', 'Main Campus', 'en');
  const admOfficer = insertUser.run('adm.officer', 'adm.officer@eu.edu.et', staffPass, 'admissions_officer', 'Admissions Office', 'Main Campus', 'en').lastInsertRowid;
  const admSupervisor = insertUser.run('adm.supervisor', 'adm.supervisor@eu.edu.et', staffPass, 'admissions_supervisor', 'Admissions Office', 'Main Campus', 'en').lastInsertRowid;

  const insertStudent = db.prepare(`
    INSERT INTO students (
      user_id, student_id_number, full_name, full_name_am, department, faculty, program,
      admission_type, year_of_study, student_type, academic_status, hold_reason,
      cgpa, total_credits_earned, phone, personal_email, emergency_contact_name,
      emergency_contact_phone, address, is_clearance_eligible, clearance_ineligible_reason
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const s1 = insertStudent.run(
    u1, 'ETS-1042/15', 'Abebe Bikila', 'አበበ ቢቂላ',
    'Software Engineering', 'College of Computing & Informatics', 'BSc in Software Engineering',
    'Regular', 3, 'current', 'Good Standing', null,
    3.62, 84, '+251 911 234 567', 'abebe.b.personal@gmail.com',
    'Bikila Tolosa', '+251 911 889 900', 'Bole Sub-city, Woreda 03, Addis Ababa',
    0, 'Clearance is only open to graduating students or approved withdrawal/transfer cases.'
  ).lastInsertRowid;

  const s2 = insertStudent.run(
    u2, 'ETS-0419/13', 'Mekdes Tadesse', 'መቅደስ ታደሰ',
    'Computer Science', 'College of Computing & Informatics', 'BSc in Computer Science',
    'Regular', 5, 'graduating', 'Graduating', null,
    3.84, 142, '+251 922 345 678', 'mekdes.t@gmail.com',
    'Tadesse Alemu', '+251 913 445 566', 'Yeka Sub-city, Woreda 08, Addis Ababa',
    1, null
  ).lastInsertRowid;

  const s3 = insertStudent.run(
    u3, 'ETS-2210/16', 'Dawit Haile', 'ዳዊት ኃይሌ',
    'Electrical Engineering', 'Institute of Technology', 'BSc in Electrical & Computer Engineering',
    'Regular', 2, 'current', 'Academic Hold',
    'Unreturned laboratory oscilloscope from Semester II 2025/2026. Contact EE Lab Office.',
    2.78, 52, '+251 933 456 789', 'dawit.haile@gmail.com',
    'Haile Gebre', '+251 911 776 655', 'Arada Sub-city, Woreda 01, Addis Ababa',
    0, 'Resolve your active Academic Hold before initiating clearance.'
  ).lastInsertRowid;

  const s4 = insertStudent.run(
    u4, 'ETS-1189/15', 'Hana Girma', 'ሃና ግርማ',
    'Software Engineering', 'College of Computing & Informatics', 'BSc in Software Engineering',
    'Regular', 3, 'current', 'Good Standing', null,
    3.48, 80, '+251 944 556 677', 'hana.girma@gmail.com',
    'Girma Bekele', '+251 911 334 455', 'Kirkos Sub-city, Woreda 05, Addis Ababa',
    0, 'Clearance is only open to graduating students or approved withdrawal/transfer cases.'
  ).lastInsertRowid;

  const s5 = insertStudent.run(
    u5, 'ETS-1305/15', 'Yonas Bekele', 'ዮናስ በቀለ',
    'Software Engineering', 'College of Computing & Informatics', 'BSc in Software Engineering',
    'Regular', 3, 'current', 'Good Standing', null,
    3.31, 78, '+251 955 667 788', 'yonas.bekele@gmail.com',
    'Bekele Tadesse', '+251 911 223 344', 'Nifas Silk Sub-city, Woreda 02, Addis Ababa',
    0, 'Clearance is only open to graduating students or approved withdrawal/transfer cases.'
  ).lastInsertRowid;

  const s6 = insertStudent.run(
    u6, 'ETS-0388/13', 'Bereket Tesfaye', 'በረከት ተስፋዬ',
    'Computer Science', 'College of Computing & Informatics', 'BSc in Computer Science',
    'Regular', 5, 'graduating', 'Graduating', null,
    3.71, 144, '+251 966 778 899', 'bereket.t@gmail.com',
    'Tesfaye Desta', '+251 911 554 433', 'Lideta Sub-city, Woreda 04, Addis Ababa',
    1, null
  ).lastInsertRowid;

  db.prepare(`UPDATE students SET graduation_status = 'Eligible for Review' WHERE id IN (?, ?)`).run(s2, s6);

  // Assign advisees to advisors (enforces strict advisor scope on server)
  const insertAssign = db.prepare(`
    INSERT INTO advisor_assignments (advisor_user_id, student_id, program)
    VALUES (?, ?, ?)
  `);
  insertAssign.run(adv1, s1, 'BSc in Software Engineering');
  insertAssign.run(adv1, s2, 'BSc in Computer Science');
  insertAssign.run(adv1, s4, 'BSc in Software Engineering');
  insertAssign.run(adv2, s3, 'BSc in Electrical & Computer Engineering');

  // Academic terms
  const termId = db.prepare(`
    INSERT INTO academic_terms (
      academic_year, semester, is_current, registration_open,
      registration_start, registration_end, add_drop_start, add_drop_end,
      clearance_start, clearance_end
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    '2026/2027', 'Semester I', 1, 1,
    '2026-11-15', '2026-12-15', '2026-12-16', '2026-12-25',
    '2026-11-10', '2027-01-15'
  ).lastInsertRowid;

  // Courses
  const insertCourse = db.prepare(`
    INSERT INTO courses (code, title, title_am, credit_hours, department, prerequisite_code, year_level, semester_offered)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const c1 = insertCourse.run('SEng3011', 'Software Design & Architecture', 'የሶፍትዌር ዲዛይን እና አርክቴክቸር', 4, 'Software Engineering', 'SEng2021', 3, 'Semester I').lastInsertRowid;
  const c2 = insertCourse.run('SEng3021', 'Database Management Systems', 'የዳታቤዝ አስተዳደር ስርዓቶች', 4, 'Software Engineering', 'CS2011', 3, 'Semester I').lastInsertRowid;
  const c3 = insertCourse.run('SEng3031', 'Web Engineering & Cloud Systems', 'ዌብ ኢንጂነሪንግ እና ክላውድ', 3, 'Software Engineering', null, 3, 'Semester I').lastInsertRowid;
  const c4 = insertCourse.run('SEng3041', 'Operating Systems', 'ኦፕሬቲንግ ሲስተምስ', 4, 'Software Engineering', 'CS2011', 3, 'Semester I').lastInsertRowid;
  const c5 = insertCourse.run('SEng3051', 'Research Methods in Computing', 'የምርምር ዘዴዎች', 3, 'Software Engineering', null, 3, 'Semester I').lastInsertRowid;
  const c6 = insertCourse.run('CS4011', 'Senior Capstone Project I', 'የመመረቂያ ፕሮጀክት I', 4, 'Computer Science', null, 5, 'Semester I').lastInsertRowid;
  const c7 = insertCourse.run('CS4021', 'Information & Network Security', 'የመረጃ እና ኔትወርክ ደህንነት', 3, 'Computer Science', null, 5, 'Semester I').lastInsertRowid;
  const c8 = insertCourse.run('EE2011', 'Circuit Analysis II', 'ሰርኪውት ትንተና II', 4, 'Electrical Engineering', null, 2, 'Semester I').lastInsertRowid;

  // Course sections for current term
  const insertSection = db.prepare(`
    INSERT INTO course_sections (course_id, term_id, section_name, instructor_name, day_of_week, start_time, end_time, room, capacity, enrolled_count)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const sec1 = insertSection.run(c1, termId, 'Sec A', 'Dr. Solomon Abera', 'Mon / Wed', '08:30', '10:00', 'ICT-201', 45, 28).lastInsertRowid;
  insertSection.run(c1, termId, 'Sec B', 'Ato Bereket Lemma', 'Tue / Thu', '10:30', '12:00', 'ICT-202', 45, 19);
  const sec2 = insertSection.run(c2, termId, 'Sec A', 'Dr. Tigist Hailu', 'Mon / Wed', '10:30', '12:00', 'ICT-105', 50, 34).lastInsertRowid;
  const sec3 = insertSection.run(c3, termId, 'Sec A', 'W/ro Bethlehem Assefa', 'Tue / Thu', '08:30', '10:00', 'LAB-03', 40, 25).lastInsertRowid;
  insertSection.run(c4, termId, 'Sec A', 'Dr. Girma Tesfaye', 'Tue / Thu', '14:00', '15:30', 'ICT-301', 45, 22);
  const sec5 = insertSection.run(c5, termId, 'Sec A', 'Prof. Alemayehu Bekele', 'Fri', '08:30', '11:30', 'AUD-02', 60, 31).lastInsertRowid;
  const sec6 = insertSection.run(c6, termId, 'Sec A', 'Dr. Meron Kebede', 'Mon / Wed', '14:00', '15:30', 'CS-401', 35, 30).lastInsertRowid;
  const sec7 = insertSection.run(c7, termId, 'Sec A', 'Ato Yohannes Desta', 'Tue / Thu', '10:30', '12:00', 'CS-402', 40, 29).lastInsertRowid;
  insertSection.run(c8, termId, 'Sec A', 'Dr. Fikadu Tola', 'Mon / Wed', '08:30', '10:00', 'ENG-104', 50, 41);

  // Completed academic records for Abebe (including prerequisites SEng2021, CS2011)
  const insertRecord = db.prepare(`
    INSERT INTO academic_records (student_id, academic_year, semester, course_code, course_title, credit_hours, grade, grade_points)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `);

  insertRecord.run(s1, '2024/2025', 'Semester I', 'CS1011', 'Introduction to Programming', 4, 'A', 4.0);
  insertRecord.run(s1, '2024/2025', 'Semester I', 'MATH1011', 'Applied Mathematics I', 4, 'B+', 3.5);
  insertRecord.run(s1, '2024/2025', 'Semester II', 'CS2011', 'Data Structures & Algorithms', 4, 'A-', 3.75);
  insertRecord.run(s1, '2025/2026', 'Semester I', 'SEng2021', 'Object-Oriented Software Engineering', 4, 'A', 4.0);
  insertRecord.run(s1, '2025/2026', 'Semester II', 'CS2042', 'Computer Architecture', 3, 'B', 3.0);

  insertRecord.run(s2, '2024/2025', 'Semester I', 'CS3011', 'Algorithms & Complexity', 4, 'A', 4.0);
  insertRecord.run(s2, '2024/2025', 'Semester II', 'CS3022', 'Compiler Design', 4, 'A-', 3.75);
  insertRecord.run(s2, '2025/2026', 'Semester I', 'CS3051', 'Artificial Intelligence', 4, 'A', 4.0);

  // Draft registration for Abebe (so he can continue/add courses and submit)
  const reg1 = db.prepare(`
    INSERT INTO semester_registrations (reference_number, student_id, term_id, status)
    VALUES (?, ?, ?, ?)
  `).run('REG-2026-104201', s1, termId, 'Draft').lastInsertRowid;

  db.prepare(`INSERT INTO registration_courses (registration_id, section_id, course_id) VALUES (?, ?, ?)`).run(reg1, sec1, c1);
  db.prepare(`INSERT INTO registration_courses (registration_id, section_id, course_id) VALUES (?, ?, ?)`).run(reg1, sec2, c2);
  db.prepare(`INSERT INTO registration_courses (registration_id, section_id, course_id) VALUES (?, ?, ?)`).run(reg1, sec3, c3);

  // Approved registration for Mekdes + Registration Slip document
  const reg2 = db.prepare(`
    INSERT INTO semester_registrations (reference_number, student_id, term_id, status, advisor_comment, submitted_at, approved_at)
    VALUES (?, ?, ?, 'Approved', 'Approved for graduating semester.', datetime('now', '-5 days'), datetime('now', '-3 days'))
  `).run('REG-2026-041901', s2, termId).lastInsertRowid;

  db.prepare(`INSERT INTO registration_courses (registration_id, section_id, course_id) VALUES (?, ?, ?)`).run(reg2, sec6, c6);
  db.prepare(`INSERT INTO registration_courses (registration_id, section_id, course_id) VALUES (?, ?, ?)`).run(reg2, sec7, c7);

  // Pending Awaiting Approval registration for Hana Girma (assigned to advisor.selam)
  const reg4 = db.prepare(`
    INSERT INTO semester_registrations (reference_number, student_id, term_id, status, submitted_at)
    VALUES (?, ?, ?, 'Awaiting Approval', datetime('now', '-1 day'))
  `).run('REG-2026-118901', s4, termId).lastInsertRowid;

  db.prepare(`INSERT INTO registration_courses (registration_id, section_id, course_id) VALUES (?, ?, ?)`).run(reg4, sec1, c1);
  db.prepare(`INSERT INTO registration_courses (registration_id, section_id, course_id) VALUES (?, ?, ?)`).run(reg4, sec2, c2);
  db.prepare(`INSERT INTO registration_courses (registration_id, section_id, course_id) VALUES (?, ?, ?)`).run(reg4, sec3, c3);
  db.prepare(`INSERT INTO registration_courses (registration_id, section_id, course_id) VALUES (?, ?, ?)`).run(reg4, sec5, c5);

  // Advisor Recommended registration for Yonas Bekele (awaiting Department Head action)
  const reg5 = db.prepare(`
    INSERT INTO semester_registrations (
      reference_number, student_id, term_id, status,
      advisor_decision, advisor_decided_by, advisor_decided_at, advisor_comment, submitted_at
    ) VALUES (?, ?, ?, 'Advisor Recommended', 'Recommended', ?, datetime('now', '-1 day'), 'Recommended by advisor for department approval.', datetime('now', '-2 days'))
  `).run('REG-2026-130501', s5, termId, adv1).lastInsertRowid;

  db.prepare(`INSERT INTO registration_courses (registration_id, section_id, course_id) VALUES (?, ?, ?)`).run(reg5, sec1, c1);
  db.prepare(`INSERT INTO registration_courses (registration_id, section_id, course_id) VALUES (?, ?, ?)`).run(reg5, sec2, c2);
  db.prepare(`INSERT INTO registration_courses (registration_id, section_id, course_id) VALUES (?, ?, ?)`).run(reg5, sec3, c3);
  db.prepare(`INSERT INTO registration_courses (registration_id, section_id, course_id) VALUES (?, ?, ?)`).run(reg5, sec5, c5);

  // Notification for Department Head
  db.prepare(`
    INSERT INTO notifications (user_id, title, message, category, link)
    VALUES (?, 'Registration Awaiting Department Action', 'Yonas Bekele (ETS-1305/15) registration was recommended by advisor and awaits department review.', 'registration', '/department/approvals')
  `).run(headSe);

  // Department Approved registration for Bereket Tesfaye (awaiting final Registrar approval)
  const reg6 = db.prepare(`
    INSERT INTO semester_registrations (
      reference_number, student_id, term_id, status,
      advisor_decision, advisor_decided_by, advisor_decided_at,
      dept_decision, dept_decided_by, dept_decided_at, dept_comment, submitted_at
    ) VALUES (?, ?, ?, 'Department Approved', 'Recommended', ?, datetime('now', '-2 days'), 'Approved', ?, datetime('now', '-1 day'), 'Department approved for graduating semester.', datetime('now', '-3 days'))
  `).run('REG-2026-038801', s6, termId, adv1, headSe).lastInsertRowid;
  db.prepare(`INSERT INTO registration_courses (registration_id, section_id, course_id) VALUES (?, ?, ?)`).run(reg6, sec6, c6);

  // Clearance case for Bereket Tesfaye where all 5 non-registrar offices are Approved and REG is Pending
  const clr6 = db.prepare(`
    INSERT INTO clearance_cases (reference_number, student_id, term_id, reason, status)
    VALUES (?, ?, ?, 'Graduation Clearance - Class of 2027', 'In Progress')
  `).run('CLR-2026-038899', s6, termId).lastInsertRowid;
  const insertTaskEarly = db.prepare(`
    INSERT INTO clearance_office_tasks (
      clearance_case_id, office_code, office_name, office_name_am, step_order,
      status, office_query, action_needed
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `);
  for (const office of universityConfig.clearanceOffices) {
    const isReg = office.code === 'REG';
    insertTaskEarly.run(
      clr6,
      office.code,
      office.name,
      office.nameAm,
      office.order,
      isReg ? 'Pending' : 'Approved',
      null,
      isReg ? 'Awaiting final Registrar certification' : 'Cleared'
    );
  }

  // Admissions Batches & Onboarding queue
  const insertBatch = db.prepare(`
    INSERT INTO admission_batches (batch_code, intake_year, program, source_system, total_rows, valid_rows, error_rows, status, uploaded_by)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  const batch1 = insertBatch.run('BATCH-2026-REG-01', '2026/2027', 'BSc in Software Engineering', 'MoE National Placement', 4, 3, 1, 'Committed', admOfficer).lastInsertRowid;
  const batch2 = insertBatch.run('BATCH-2026-EXT-01', '2026/2027', 'BSc in Computer Science', 'Direct Extension Intake', 2, 2, 0, 'Committed', admOfficer).lastInsertRowid;

  const insertBatchRow = db.prepare(`
    INSERT INTO admission_batch_rows (batch_id, row_number, reference_number, full_name, full_name_am, email, department, faculty, program, admission_type, validation_status, validation_errors, committed)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  insertBatchRow.run(batch1, 1, 'ADM-2026-880101', 'Selamawit Bekele', 'ሰላማዊት በቀለ', 'selamawit.b@eu.edu.et', 'Software Engineering', 'College of Computing & Informatics', 'BSc in Software Engineering', 'Regular', 'Valid', null, 1);
  insertBatchRow.run(batch1, 2, 'ADM-2026-880103', 'Dawit Haile', 'ዳዊት ኃይሌ', 'dawit.h@eu.edu.et', 'Software Engineering', 'College of Computing & Informatics', 'BSc in Software Engineering', 'Regular', 'Valid', null, 1);
  insertBatchRow.run(batch1, 3, 'ADM-2026-880104', 'Tigist Lemma', 'ትግስት ለማ', 'tigist.l@eu.edu.et', 'Software Engineering', 'College of Computing & Informatics', 'BSc in Software Engineering', 'Regular', 'Valid', null, 1);
  insertBatchRow.run(batch1, 4, 'ADM-2026-ERR-01', 'Invalid Row Sample', '', 'invalid-email', 'Software Engineering', 'College of Computing & Informatics', 'BSc in Software Engineering', 'Regular', 'Error', 'Malformed email address', 0);
  insertBatchRow.run(batch2, 1, 'ADM-2026-880102', 'Natnael Kebede', 'ናትናኤል ከበደ', 'natnael.k@eu.edu.et', 'Computer Science', 'College of Computing & Informatics', 'BSc in Computer Science', 'Extension', 'Valid', null, 1);
  insertBatchRow.run(batch2, 2, 'ADM-2026-880105', 'Bereket Tadesse', 'በረከት ታደሰ', 'bereket.t@eu.edu.et', 'Computer Science', 'College of Computing & Informatics', 'BSc in Computer Science', 'Extension', 'Duplicate', 'Potential duplicate email or name match', 1);

  const insertAdm = db.prepare(`
    INSERT INTO admissions_onboarding (
      batch_id, intake_year, reference_number, full_name, full_name_am, email,
      department, faculty, program, admission_type,
      invitation_sent_at, onboarding_status, document_status, verification_status,
      duplicate_flag, allocated_student_id, id_allocated_by, id_allocated_at,
      activated_at, activated_by, verified_by, verified_at, notes
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  const adm1 = insertAdm.run(batch1, '2026/2027', 'ADM-2026-880101', 'Selamawit Bekele', 'ሰላማዊት በቀለ', 'selamawit.b@eu.edu.et', 'Software Engineering', 'College of Computing & Informatics', 'BSc in Software Engineering', 'Regular', '2026-11-26T09:00:00Z', 'Submitted', 'Submitted', 'Pending', 0, null, null, null, null, null, null, null, null).lastInsertRowid;
  insertAdm.run(batch2, '2026/2027', 'ADM-2026-880102', 'Natnael Kebede', 'ናትናኤል ከበደ', 'natnael.k@eu.edu.et', 'Computer Science', 'College of Computing & Informatics', 'BSc in Computer Science', 'Extension', '2026-11-27T10:00:00Z', 'In Progress', 'Submitted', 'Pending', 0, null, null, null, null, null, null, null, null);
  const adm3 = insertAdm.run(batch1, '2026/2027', 'ADM-2026-880103', 'Dawit Haile', 'ዳዊት ኃይሌ', 'dawit.h@eu.edu.et', 'Software Engineering', 'College of Computing & Informatics', 'BSc in Software Engineering', 'Regular', '2026-11-25T08:30:00Z', 'Correction Required', 'Correction Requested', 'Pending', 0, null, null, null, null, null, null, null, 'Grade 12 transcript scan is blurry').lastInsertRowid;
  insertAdm.run(batch1, '2026/2027', 'ADM-2026-880104', 'Tigist Lemma', 'ትግስት ለማ', 'tigist.l@eu.edu.et', 'Software Engineering', 'College of Computing & Informatics', 'BSc in Software Engineering', 'Regular', '2026-11-24T11:00:00Z', 'Ready for Activation', 'Verified', 'Verified', 0, 'ETS-2101/19', admSupervisor, '2026-11-27T14:00:00Z', null, null, admOfficer, '2026-11-26T15:00:00Z', 'All onboarding documents verified');
  insertAdm.run(batch2, '2026/2027', 'ADM-2026-880105', 'Bereket Tadesse', 'በረከት ታደሰ', 'bereket.t@eu.edu.et', 'Computer Science', 'College of Computing & Informatics', 'BSc in Computer Science', 'Extension', null, 'Not Invited', 'Not Submitted', 'Pending', 1, null, null, null, null, null, null, null, 'Flagged for duplicate check against previous intake');
  insertAdm.run(batch1, '2026/2027', 'ADM-2026-880106', 'Hanna Girma', 'ሐና ግርማ', 'hanna.g@eu.edu.et', 'Software Engineering', 'College of Computing & Informatics', 'BSc in Software Engineering', 'Regular', '2026-11-23T09:00:00Z', 'Activated', 'Verified', 'Verified', 0, 'ETS-2100/19', admSupervisor, '2026-11-25T10:00:00Z', '2026-11-26T16:00:00Z', admSupervisor, admOfficer, '2026-11-24T14:00:00Z', 'Activated and handed off to Registrar');

  db.prepare(`
    INSERT INTO admission_correction_requests (admission_id, requested_by, reason, fields_to_correct, status)
    VALUES (?, ?, ?, ?, ?)
  `).run(adm3, admOfficer, 'Grade 12 national exam transcript is illegible. Please upload a clear PDF.', 'Grade 12 Transcript', 'Open');

  // Seed notification for adm1 / admissions staff
  db.prepare(`
    INSERT INTO notifications (user_id, title, message, category)
    VALUES (?, ?, ?, ?)
  `).run(admOfficer, 'New Onboarding Documents Submitted', `Admission ${adm1} (ADM-2026-880101) submitted onboarding documents for verification.`, 'admissions');

  // Initial audit event
  db.prepare(`
    INSERT INTO audit_events (actor_user_id, actor_role, action_type, target_type, target_id, reason, reference_number)
    VALUES (?, 'registrar', 'system_init', 'academic_term', ?, 'Opened 2026/2027 Semester I registration window', 'TERM-2026-1')
  `).run(regOfficer, termId);

  // Pending Library Clearance case for Yonas Bekele + Outstanding Library Obligation
  const clr5 = db.prepare(`
    INSERT INTO clearance_cases (reference_number, student_id, term_id, reason, status, submitted_at)
    VALUES (?, ?, ?, 'University Transfer Clearance', 'In Progress', datetime('now', '-3 days'))
  `).run('CLR-2026-130599', s5, termId).lastInsertRowid;
  for (const office of universityConfig.clearanceOffices) {
    insertTaskEarly.run(
      clr5,
      office.code,
      office.name,
      office.nameAm,
      office.order,
      'Pending',
      null,
      'Awaiting office verification'
    );
  }

  db.prepare(`
    INSERT INTO library_obligations (student_id, item_title, item_code, obligation_type, fine_amount, due_date, status)
    VALUES (?, 'Clean Architecture (ISBN 978-0134494166)', 'LIB-BK-2041', 'Book', 150.0, '2026-11-10', 'Outstanding')
  `).run(s5);

  db.prepare(`
    INSERT INTO notifications (user_id, title, message, category, link)
    VALUES (?, 'New Library Clearance Request', 'Yonas Bekele (ETS-1305/15) submitted clearance CLR-2026-130599 requiring library verification.', 'clearance', '/library/requests')
  `).run(libOfficer);

  // Finance account & pending payment transaction for Yonas Bekele
  db.prepare(`
    INSERT INTO financial_accounts (student_id, accounting_period, tuition_balance, cost_sharing_balance, other_fees_balance, total_outstanding, account_status, notes)
    VALUES (?, 'FY 2026/2027', 0, 2500.0, 0, 2500.0, 'Payment Submitted', 'Cost-sharing settlement submitted for verification.')
  `).run(s5);

  db.prepare(`
    INSERT INTO financial_transactions (student_id, transaction_reference, amount, payment_channel, verification_status, notes)
    VALUES (?, 'TXN-CBE-2026-99412', 2500.0, 'Commercial Bank of Ethiopia', 'Pending', 'Awaiting finance officer bank reconciliation.')
  `).run(s5);

  db.prepare(`
    INSERT INTO notifications (user_id, title, message, category, link)
    VALUES (?, 'Payment Verification Pending', 'Yonas Bekele (ETS-1305/15) submitted TXN-CBE-2026-99412 (2500 ETB) for clearance CLR-2026-130599.', 'clearance', '/finance/payments')
  `).run(finOfficer);

  // Dormitory allocations for Mekdes (Block 12) and Yonas (Block 04)
  const insertDorm = db.prepare(`
    INSERT INTO dormitory_allocations (student_id, campus, residence_block, room_number, bed_number, key_code, key_returned, property_returned, inspection_status)
    VALUES (?, 'Main Campus', ?, ?, ?, ?, 0, 0, 'Pending')
  `);
  insertDorm.run(s2, 'Block 12 - Female Residence', '204', 'B2', 'KEY-B12-204');
  insertDorm.run(s5, 'Block 04 - Male Residence', '112', 'A1', 'KEY-B04-112');

  db.prepare(`
    INSERT INTO notifications (user_id, title, message, category, link)
    VALUES (?, 'Dormitory Inspection Pending', 'Yonas Bekele (ETS-1305/15) requested dormitory clearance CLR-2026-130599 (Block 04, Room 112).', 'clearance', '/dormitory/inspections')
  `).run(dormOfficer);

  // Property & Store assigned assets (procurement fields restricted from officer API responses)
  const insertAsset = db.prepare(`
    INSERT INTO property_assets (student_id, asset_tag, item_description, category, issue_date, return_status, condition_notes, unit_cost, procurement_vendor)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  insertAsset.run(s5, 'AST-LAB-4401', 'Digital Multimeter Fluke 115', 'Lab Equipment', '2026-03-12', 'Assigned', 'Issued for Embedded Systems Lab', 14500.0, 'EthioTech Supplies PLC');
  insertAsset.run(s3, 'AST-LAB-3109', 'Tektronix Digital Oscilloscope TBS1052B', 'Lab Equipment', '2026-02-04', 'Missing', 'Unreturned from Semester II 2025/2026', 68000.0, 'Addis Scientific Instruments');

  db.prepare(`
    INSERT INTO notifications (user_id, title, message, category, link)
    VALUES (?, 'Property Return Verification Required', 'Yonas Bekele (ETS-1305/15) has 1 assigned lab asset (AST-LAB-4401) for CLR-2026-130599.', 'clearance', '/property/verification')
  `).run(propOfficer);

  // Student Affairs restricted service records
  db.prepare(`
    INSERT INTO student_affairs_records (student_id, service_category, summary, confidential_notes, id_card_returned, club_handover_done, service_status)
    VALUES (?, 'ID Card & Union', 'Student ID card and Robotics Club coordinator handover pending.', 'Confidential internal note: verify club key handover with Dean of Students.', 0, 0, 'Active')
  `).run(s5);

  db.prepare(`
    INSERT INTO notifications (user_id, title, message, category, link)
    VALUES (?, 'Student Affairs Clearance Pending', 'Yonas Bekele (ETS-1305/15) requires Student Affairs clearance verification for CLR-2026-130599.', 'clearance', '/student-affairs/pending')
  `).run(saOfficer);

  // University Structure Units
  const insertUnit = db.prepare(`INSERT INTO university_units (unit_type, name, code, parent_name) VALUES (?, ?, ?, ?)`);
  insertUnit.run('Campus', 'Main Campus', 'CMP-MAIN', null);
  insertUnit.run('College', 'College of Computing & Informatics', 'COL-CCI', 'Main Campus');
  insertUnit.run('Department', 'Software Engineering', 'DEP-SE', 'College of Computing & Informatics');
  insertUnit.run('Department', 'Computer Science', 'DEP-CS', 'College of Computing & Informatics');
  insertUnit.run('Program', 'BSc in Software Engineering', 'PRG-BSE', 'Software Engineering');

  // Clearance Workflow Templates
  const insertTpl = db.prepare(`INSERT INTO clearance_templates (office_code, office_name, step_order, is_mandatory) VALUES (?, ?, ?, 1)`);
  for (const office of universityConfig.clearanceOffices) {
    insertTpl.run(office.code, office.name, office.order);
  }

  // Notification Templates
  const insertNT = db.prepare(`INSERT INTO notification_templates (event_key, channel, subject, body_template) VALUES (?, ?, ?, ?)`);
  insertNT.run('registration_submitted', 'in_app', 'Registration Submitted', 'Your registration {{ref}} has been submitted for advisor review.');
  insertNT.run('clearance_query', 'in_app', 'Clearance Action Required', '{{office}} requires follow-up on {{ref}}.');

  // System Integrations
  const insertInt = db.prepare(`INSERT INTO system_integrations (name, category, endpoint_label, status, last_error) VALUES (?, ?, ?, ?, ?)`);
  insertInt.run('Student Information & SIS Core', 'Core DB', 'internal://sqlite-sis', 'Healthy', null);
  insertInt.run('University Library Catalog (ILS)', 'Library', 'https://ils.eu.edu.et/api', 'Healthy', null);
  insertInt.run('Finance & Cost-Sharing Ledger', 'Finance', 'https://finance.eu.edu.et/ledger', 'Healthy', null);

  // Academic records for Hana (missing SEng2021 prerequisite intentionally? Let's give her CS2011 & SEng2021 so she's valid, or omit SEng2021 to show prerequisite warning!)
  insertRecord.run(s4, '2024/2025', 'Semester II', 'CS2011', 'Data Structures & Algorithms', 4, 'B+', 3.5);
  insertRecord.run(s4, '2025/2026', 'Semester I', 'SEng2021', 'Object-Oriented Software Engineering', 4, 'B', 3.0);

  // Private advising note (never visible to students)
  db.prepare(`
    INSERT INTO advising_notes (advisor_user_id, student_id, term_id, note_type, visibility, content)
    VALUES (?, ?, ?, 'course_advising', 'advisor_only', ?)
  `).run(adv1, s1, termId, 'Abebe needs 1 more 3-credit course in his draft to reach the 12-credit minimum.');

  db.prepare(`
    INSERT INTO documents (reference_number, student_id, doc_type, title, term_id, related_id)
    VALUES (?, ?, 'registration_slip', ?, ?, ?)
  `).run('DOC-2026-041901', s2, '2026/2027 Semester I Registration Slip', termId, reg2);

  // Active clearance case for Mekdes (graduating student) with 1 office query so student can respond/upload evidence
  const clr2 = db.prepare(`
    INSERT INTO clearance_cases (reference_number, student_id, term_id, reason, status)
    VALUES (?, ?, ?, ?, 'Action Required')
  `).run('CLR-2026-041988', s2, termId, 'Graduation Clearance - Class of 2027').lastInsertRowid;

  const insertTask = db.prepare(`
    INSERT INTO clearance_office_tasks (
      clearance_case_id, office_code, office_name, office_name_am, step_order,
      status, office_query, action_needed
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `);

  for (const office of universityConfig.clearanceOffices) {
    let status = 'Pending';
    let query = null;
    let actionNeeded = 'Awaiting office review';
    if (office.code === 'LIB') {
      status = 'Approved';
      actionNeeded = 'Cleared';
    } else if (office.code === 'DORM') {
      status = 'Query';
      query = 'Please upload your signed dormitory key handover receipt from Block 12.';
      actionNeeded = 'Upload receipt & respond to query';
    }
    insertTask.run(clr2, office.code, office.name, office.nameAm, office.order, status, query, actionNeeded);
  }

  // Notifications
  const insertNotif = db.prepare(`
    INSERT INTO notifications (user_id, title, message, category, is_read, link)
    VALUES (?, ?, ?, ?, ?, ?)
  `);
  insertNotif.run(u1, 'Semester I Registration Open', 'Online registration for 2026/2027 Semester I is now open until Dec 15, 2026.', 'registration', 0, '/registration/semester');
  insertNotif.run(u1, 'Draft Registration Saved', 'You have 3 courses (11 credit hours) in your draft registration. Add at least 1 more course to meet the 12-credit minimum.', 'registration', 0, '/registration/courses');
  insertNotif.run(u2, 'Dormitory Office Query on Clearance', 'Student Dormitory & Housing requested a key handover receipt for CLR-2026-041988.', 'clearance', 0, '/clearance');
  insertNotif.run(u2, 'Registration Slip Ready', 'Your 2026/2027 Semester I Registration Slip (DOC-2026-041901) is available for download.', 'document', 1, '/documents');
  insertNotif.run(u3, 'Academic Hold Placed', 'An academic hold is active on your account: Unreturned laboratory oscilloscope.', 'hold', 0, '/profile');
  insertNotif.run(adv1, 'New Course Registration Awaiting Review', 'Hana Girma (ETS-1189/15) submitted 14 credit hours for Semester I advising review.', 'advising', 0, '/advisor/approvals');

  // Announcements
  const insertAnnouncement = db.prepare(`
    INSERT INTO announcements (title, body, department, priority)
    VALUES (?, ?, ?, ?)
  `);
  insertAnnouncement.run(
    '2026/2027 Semester I Registration Window',
    'All regular and graduating students must complete course selection and submit for advisor approval before December 15, 2026.',
    null,
    'important'
  );
  insertAnnouncement.run(
    'Graduating Class Clearance Schedule',
    'Graduating students may initiate online clearance starting November 10, 2026. Ensure all library books and lab equipment are returned.',
    null,
    'normal'
  );
  insertAnnouncement.run(
    'Software Engineering Advising Hours',
    'Academic advisors for Software Engineering will review submitted course registrations daily between 09:00 and 16:00.',
    'Software Engineering',
    'normal'
  );

  // Activity logs
  const insertLog = db.prepare(`
    INSERT INTO activity_logs (student_id, actor_user_id, action_type, description, reference_number)
    VALUES (?, ?, ?, ?, ?)
  `);
  insertLog.run(s1, u1, 'registration_draft', 'Created Semester I registration draft with 3 courses', 'REG-2026-104201');
  insertLog.run(s2, u2, 'registration_approved', 'Semester I registration approved by advisor', 'REG-2026-041901');
  insertLog.run(s2, u2, 'document_issued', 'Official Registration Slip issued', 'DOC-2026-041901');
  insertLog.run(s2, u2, 'clearance_started', 'Initiated graduation clearance case', 'CLR-2026-041988');

  return { seeded: true, message: 'Seeded Ethiopian University database successfully' };
}

// Allow running directly via `node src/db/seed.js`
if (process.argv[1] && process.argv[1].endsWith('seed.js')) {
  const result = seedDatabase();
  console.log(result.message);
}

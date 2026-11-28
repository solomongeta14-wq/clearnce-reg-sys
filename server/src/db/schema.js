/**
 * Initializes the shared SQLite schema for the Ethiopian University
 * Online Registration & Clearance Management System.
 */
export function initializeSchema(db) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT NOT NULL UNIQUE,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL CHECK (role IN ('student', 'advisor', 'department_head', 'registrar', 'registrar_manager', 'library_officer', 'library_supervisor', 'finance_officer', 'finance_supervisor', 'dormitory_officer', 'residence_supervisor', 'property_officer', 'student_affairs_officer', 'student_affairs_supervisor', 'admissions_officer', 'admissions_supervisor', 'management', 'clearance_officer', 'admin')),
      department TEXT,
      campus TEXT DEFAULT 'Main Campus',
      language_pref TEXT NOT NULL DEFAULT 'en',
      is_active INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS students (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
      student_id_number TEXT NOT NULL UNIQUE,
      full_name TEXT NOT NULL,
      full_name_am TEXT NOT NULL,
      department TEXT NOT NULL,
      faculty TEXT NOT NULL,
      program TEXT NOT NULL,
      admission_type TEXT NOT NULL DEFAULT 'Regular',
      year_of_study INTEGER NOT NULL,
      student_type TEXT NOT NULL CHECK (student_type IN ('current', 'graduating')),
      academic_status TEXT NOT NULL DEFAULT 'Good Standing',
      hold_reason TEXT,
      cgpa REAL NOT NULL DEFAULT 0.0,
      total_credits_earned INTEGER NOT NULL DEFAULT 0,
      phone TEXT,
      personal_email TEXT,
      emergency_contact_name TEXT,
      emergency_contact_phone TEXT,
      address TEXT,
      is_clearance_eligible INTEGER NOT NULL DEFAULT 0,
      clearance_ineligible_reason TEXT,
      graduation_status TEXT NOT NULL DEFAULT 'Not Eligible' CHECK (graduation_status IN ('Not Eligible', 'Eligible for Review', 'Approved for Graduation', 'Deferred')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS academic_terms (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      academic_year TEXT NOT NULL,
      semester TEXT NOT NULL,
      is_current INTEGER NOT NULL DEFAULT 0,
      registration_open INTEGER NOT NULL DEFAULT 1,
      registration_start TEXT NOT NULL,
      registration_end TEXT NOT NULL,
      add_drop_start TEXT NOT NULL,
      add_drop_end TEXT NOT NULL,
      clearance_start TEXT NOT NULL,
      clearance_end TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS academic_records (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      student_id INTEGER NOT NULL REFERENCES students(id) ON DELETE CASCADE,
      academic_year TEXT NOT NULL,
      semester TEXT NOT NULL,
      course_code TEXT NOT NULL,
      course_title TEXT NOT NULL,
      credit_hours INTEGER NOT NULL,
      grade TEXT NOT NULL,
      grade_points REAL NOT NULL
    );

    CREATE TABLE IF NOT EXISTS courses (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      code TEXT NOT NULL UNIQUE,
      title TEXT NOT NULL,
      title_am TEXT NOT NULL,
      credit_hours INTEGER NOT NULL,
      department TEXT NOT NULL,
      prerequisite_code TEXT,
      year_level INTEGER NOT NULL,
      semester_offered TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS course_sections (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      course_id INTEGER NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
      term_id INTEGER NOT NULL REFERENCES academic_terms(id) ON DELETE CASCADE,
      section_name TEXT NOT NULL,
      instructor_name TEXT NOT NULL,
      day_of_week TEXT NOT NULL,
      start_time TEXT NOT NULL,
      end_time TEXT NOT NULL,
      room TEXT NOT NULL,
      capacity INTEGER NOT NULL DEFAULT 45,
      enrolled_count INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS semester_registrations (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      reference_number TEXT NOT NULL UNIQUE,
      student_id INTEGER NOT NULL REFERENCES students(id) ON DELETE CASCADE,
      term_id INTEGER NOT NULL REFERENCES academic_terms(id) ON DELETE CASCADE,
      status TEXT NOT NULL CHECK (status IN ('Draft', 'Submitted', 'Awaiting Approval', 'Advisor Recommended', 'Department Approved', 'Approved', 'Rejected')),
      advisor_comment TEXT,
      advisor_decision TEXT CHECK (advisor_decision IN ('Recommended', 'Returned')),
      advisor_decided_by INTEGER REFERENCES users(id),
      advisor_decided_at TEXT,
      dept_comment TEXT,
      dept_decision TEXT CHECK (dept_decision IN ('Approved', 'Returned')),
      dept_decided_by INTEGER REFERENCES users(id),
      dept_decided_at TEXT,
      registrar_approved_by INTEGER REFERENCES users(id),
      registrar_approved_at TEXT,
      manual_override_reason TEXT,
      submitted_at TEXT,
      approved_at TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now')),
      UNIQUE(student_id, term_id)
    );

    CREATE TABLE IF NOT EXISTS advisor_assignments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      advisor_user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      student_id INTEGER NOT NULL REFERENCES students(id) ON DELETE CASCADE,
      program TEXT,
      assigned_at TEXT NOT NULL DEFAULT (datetime('now')),
      UNIQUE(advisor_user_id, student_id)
    );

    CREATE TABLE IF NOT EXISTS advising_notes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      advisor_user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      student_id INTEGER NOT NULL REFERENCES students(id) ON DELETE CASCADE,
      term_id INTEGER REFERENCES academic_terms(id),
      note_type TEXT NOT NULL DEFAULT 'general' CHECK (note_type IN ('general', 'course_advising', 'academic_warning', 'follow_up')),
      visibility TEXT NOT NULL DEFAULT 'advisor_only' CHECK (visibility IN ('advisor_only', 'department_staff')),
      content TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS registration_courses (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      registration_id INTEGER NOT NULL REFERENCES semester_registrations(id) ON DELETE CASCADE,
      section_id INTEGER NOT NULL REFERENCES course_sections(id) ON DELETE CASCADE,
      course_id INTEGER NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
      status TEXT NOT NULL DEFAULT 'Enrolled' CHECK (status IN ('Enrolled', 'Dropped')),
      added_at TEXT NOT NULL DEFAULT (datetime('now')),
      UNIQUE(registration_id, course_id)
    );

    CREATE TABLE IF NOT EXISTS profile_correction_requests (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      reference_number TEXT NOT NULL UNIQUE,
      student_id INTEGER NOT NULL REFERENCES students(id) ON DELETE CASCADE,
      field_name TEXT NOT NULL,
      current_value TEXT NOT NULL,
      requested_value TEXT NOT NULL,
      reason TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'Pending' CHECK (status IN ('Pending', 'Approved', 'Rejected')),
      reviewer_note TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS clearance_cases (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      reference_number TEXT NOT NULL UNIQUE,
      student_id INTEGER NOT NULL REFERENCES students(id) ON DELETE CASCADE,
      term_id INTEGER NOT NULL REFERENCES academic_terms(id) ON DELETE CASCADE,
      reason TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'In Progress' CHECK (status IN ('In Progress', 'Action Required', 'Approved', 'Rejected')),
      submitted_at TEXT NOT NULL DEFAULT (datetime('now')),
      completed_at TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS clearance_office_tasks (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      clearance_case_id INTEGER NOT NULL REFERENCES clearance_cases(id) ON DELETE CASCADE,
      office_code TEXT NOT NULL,
      office_name TEXT NOT NULL,
      office_name_am TEXT NOT NULL,
      step_order INTEGER NOT NULL,
      status TEXT NOT NULL DEFAULT 'Pending' CHECK (status IN ('Pending', 'Approved', 'Query', 'Rejected', 'Not Applicable', 'Referred')),
      office_query TEXT,
      student_response TEXT,
      evidence_file TEXT,
      evidence_original_name TEXT,
      action_needed TEXT,
      assigned_staff_id INTEGER REFERENCES users(id),
      decided_by INTEGER REFERENCES users(id),
      decided_at TEXT,
      staff_notes TEXT,
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS documents (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      reference_number TEXT NOT NULL UNIQUE,
      student_id INTEGER NOT NULL REFERENCES students(id) ON DELETE CASCADE,
      doc_type TEXT NOT NULL CHECK (doc_type IN ('registration_slip', 'clearance_certificate')),
      title TEXT NOT NULL,
      term_id INTEGER REFERENCES academic_terms(id),
      related_id INTEGER NOT NULL,
      issued_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS notifications (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      title TEXT NOT NULL,
      message TEXT NOT NULL,
      category TEXT NOT NULL DEFAULT 'general',
      is_read INTEGER NOT NULL DEFAULT 0,
      link TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS announcements (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      body TEXT NOT NULL,
      department TEXT,
      priority TEXT NOT NULL DEFAULT 'normal' CHECK (priority IN ('normal', 'important', 'urgent')),
      published_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS activity_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      student_id INTEGER NOT NULL REFERENCES students(id) ON DELETE CASCADE,
      actor_user_id INTEGER REFERENCES users(id),
      action_type TEXT NOT NULL,
      description TEXT NOT NULL,
      reference_number TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS support_tickets (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      reference_number TEXT NOT NULL UNIQUE,
      student_id INTEGER NOT NULL REFERENCES students(id) ON DELETE CASCADE,
      category TEXT NOT NULL,
      subject TEXT NOT NULL,
      message TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'Open' CHECK (status IN ('Open', 'In Review', 'Resolved')),
      staff_reply TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE TABLE IF NOT EXISTS admission_batches (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      batch_code TEXT NOT NULL UNIQUE,
      intake_year TEXT NOT NULL,
      program TEXT NOT NULL,
      source_system TEXT NOT NULL DEFAULT 'MoE National Placement',
      total_rows INTEGER NOT NULL DEFAULT 0,
      valid_rows INTEGER NOT NULL DEFAULT 0,
      error_rows INTEGER NOT NULL DEFAULT 0,
      status TEXT NOT NULL DEFAULT 'Previewed' CHECK (status IN ('Previewed', 'Committed', 'Failed')),
      uploaded_by INTEGER REFERENCES users(id),
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS admission_batch_rows (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      batch_id INTEGER NOT NULL REFERENCES admission_batches(id) ON DELETE CASCADE,
      row_number INTEGER NOT NULL,
      reference_number TEXT NOT NULL,
      full_name TEXT NOT NULL,
      full_name_am TEXT NOT NULL DEFAULT '',
      email TEXT NOT NULL,
      department TEXT NOT NULL,
      faculty TEXT NOT NULL,
      program TEXT NOT NULL,
      admission_type TEXT NOT NULL DEFAULT 'Regular',
      validation_status TEXT NOT NULL DEFAULT 'Valid' CHECK (validation_status IN ('Valid', 'Error', 'Duplicate')),
      validation_errors TEXT,
      committed INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS admissions_onboarding (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      batch_id INTEGER REFERENCES admission_batches(id),
      intake_year TEXT NOT NULL DEFAULT '2026/2027',
      reference_number TEXT NOT NULL UNIQUE,
      full_name TEXT NOT NULL,
      full_name_am TEXT NOT NULL,
      email TEXT NOT NULL,
      department TEXT NOT NULL,
      faculty TEXT NOT NULL,
      program TEXT NOT NULL,
      admission_type TEXT NOT NULL DEFAULT 'Regular',
      invitation_sent_at TEXT,
      onboarding_status TEXT NOT NULL DEFAULT 'Not Invited' CHECK (onboarding_status IN ('Not Invited', 'Invited', 'In Progress', 'Submitted', 'Correction Required', 'Ready for Activation', 'Activated')),
      document_status TEXT NOT NULL DEFAULT 'Not Submitted' CHECK (document_status IN ('Not Submitted', 'Submitted', 'Verified', 'Correction Requested')),
      verification_status TEXT NOT NULL DEFAULT 'Pending' CHECK (verification_status IN ('Pending', 'Verified', 'Rejected')),
      duplicate_flag INTEGER NOT NULL DEFAULT 0,
      duplicate_resolution TEXT,
      allocated_student_id TEXT,
      id_allocated_by INTEGER REFERENCES users(id),
      id_allocated_at TEXT,
      activated_at TEXT,
      activated_by INTEGER REFERENCES users(id),
      activated_student_user_id INTEGER REFERENCES users(id),
      verified_by INTEGER REFERENCES users(id),
      verified_at TEXT,
      notes TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS admission_correction_requests (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      admission_id INTEGER NOT NULL REFERENCES admissions_onboarding(id) ON DELETE CASCADE,
      requested_by INTEGER NOT NULL REFERENCES users(id),
      reason TEXT NOT NULL,
      fields_to_correct TEXT NOT NULL DEFAULT 'Academic Documents',
      status TEXT NOT NULL DEFAULT 'Open' CHECK (status IN ('Open', 'Resubmitted', 'Resolved')),
      student_response TEXT,
      resolved_by INTEGER REFERENCES users(id),
      resolved_at TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS library_obligations (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      student_id INTEGER NOT NULL REFERENCES students(id) ON DELETE CASCADE,
      item_title TEXT NOT NULL,
      item_code TEXT NOT NULL,
      obligation_type TEXT NOT NULL CHECK (obligation_type IN ('Book', 'Fine', 'Equipment')),
      fine_amount REAL NOT NULL DEFAULT 0,
      due_date TEXT,
      status TEXT NOT NULL DEFAULT 'Outstanding' CHECK (status IN ('Outstanding', 'Returned', 'Settled')),
      verified_by INTEGER REFERENCES users(id),
      verified_at TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS financial_accounts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      student_id INTEGER NOT NULL UNIQUE REFERENCES students(id) ON DELETE CASCADE,
      accounting_period TEXT NOT NULL DEFAULT 'FY 2026/2027',
      tuition_balance REAL NOT NULL DEFAULT 0,
      cost_sharing_balance REAL NOT NULL DEFAULT 0,
      other_fees_balance REAL NOT NULL DEFAULT 0,
      total_outstanding REAL NOT NULL DEFAULT 0,
      account_status TEXT NOT NULL DEFAULT 'Cleared' CHECK (account_status IN ('Cleared', 'Balance Due', 'Payment Submitted')),
      last_verified_by INTEGER REFERENCES users(id),
      last_verified_at TEXT,
      notes TEXT
    );

    CREATE TABLE IF NOT EXISTS financial_transactions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      student_id INTEGER NOT NULL REFERENCES students(id) ON DELETE CASCADE,
      transaction_reference TEXT NOT NULL UNIQUE,
      amount REAL NOT NULL,
      payment_channel TEXT NOT NULL,
      verification_status TEXT NOT NULL DEFAULT 'Pending' CHECK (verification_status IN ('Pending', 'Verified', 'Rejected')),
      verified_by INTEGER REFERENCES users(id),
      verified_at TEXT,
      notes TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS dormitory_allocations (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      student_id INTEGER NOT NULL UNIQUE REFERENCES students(id) ON DELETE CASCADE,
      campus TEXT NOT NULL DEFAULT 'Main Campus',
      residence_block TEXT NOT NULL,
      room_number TEXT NOT NULL,
      bed_number TEXT NOT NULL,
      key_code TEXT NOT NULL,
      key_returned INTEGER NOT NULL DEFAULT 0,
      property_returned INTEGER NOT NULL DEFAULT 0,
      inspection_status TEXT NOT NULL DEFAULT 'Pending' CHECK (inspection_status IN ('Pending', 'Passed', 'Issue Flagged')),
      inspection_notes TEXT,
      inspected_by INTEGER REFERENCES users(id),
      inspected_at TEXT,
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS property_assets (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      student_id INTEGER NOT NULL REFERENCES students(id) ON DELETE CASCADE,
      asset_tag TEXT NOT NULL UNIQUE,
      item_description TEXT NOT NULL,
      category TEXT NOT NULL DEFAULT 'Lab Equipment',
      issue_date TEXT NOT NULL,
      return_status TEXT NOT NULL DEFAULT 'Assigned' CHECK (return_status IN ('Assigned', 'Returned', 'Not Assigned', 'Damaged', 'Missing', 'Action Required', 'Waived')),
      condition_notes TEXT,
      unit_cost REAL,
      procurement_vendor TEXT,
      verified_by INTEGER REFERENCES users(id),
      verified_at TEXT,
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS student_affairs_records (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      student_id INTEGER NOT NULL REFERENCES students(id) ON DELETE CASCADE,
      service_category TEXT NOT NULL CHECK (service_category IN ('ID Card & Union', 'Student Service', 'Restricted Case')),
      summary TEXT NOT NULL,
      confidential_notes TEXT,
      id_card_returned INTEGER NOT NULL DEFAULT 0,
      club_handover_done INTEGER NOT NULL DEFAULT 0,
      service_status TEXT NOT NULL DEFAULT 'Active' CHECK (service_status IN ('Active', 'Cleared', 'Referred')),
      updated_by INTEGER REFERENCES users(id),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS university_units (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      unit_type TEXT NOT NULL CHECK (unit_type IN ('Campus', 'College', 'Department', 'Program')),
      name TEXT NOT NULL,
      code TEXT NOT NULL UNIQUE,
      parent_name TEXT,
      is_active INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS clearance_templates (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      office_code TEXT NOT NULL UNIQUE,
      office_name TEXT NOT NULL,
      step_order INTEGER NOT NULL,
      is_mandatory INTEGER NOT NULL DEFAULT 1,
      is_active INTEGER NOT NULL DEFAULT 1,
      version INTEGER NOT NULL DEFAULT 1,
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS notification_templates (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      event_key TEXT NOT NULL UNIQUE,
      channel TEXT NOT NULL DEFAULT 'in_app',
      subject TEXT NOT NULL,
      body_template TEXT NOT NULL,
      is_enabled INTEGER NOT NULL DEFAULT 1,
      version INTEGER NOT NULL DEFAULT 1,
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS system_integrations (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL UNIQUE,
      category TEXT NOT NULL,
      endpoint_label TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'Healthy' CHECK (status IN ('Healthy', 'Degraded', 'Disconnected')),
      last_checked_at TEXT NOT NULL DEFAULT (datetime('now')),
      last_error TEXT
    );

    CREATE TABLE IF NOT EXISTS import_jobs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      import_type TEXT NOT NULL,
      total_rows INTEGER NOT NULL,
      valid_rows INTEGER NOT NULL,
      failed_rows INTEGER NOT NULL,
      status TEXT NOT NULL CHECK (status IN ('Previewed', 'Committed', 'Failed')),
      created_by INTEGER REFERENCES users(id),
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS config_change_history (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      actor_user_id INTEGER NOT NULL REFERENCES users(id),
      config_area TEXT NOT NULL,
      change_summary TEXT NOT NULL,
      reason TEXT NOT NULL,
      version INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS audit_events (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      actor_user_id INTEGER NOT NULL REFERENCES users(id),
      actor_role TEXT NOT NULL,
      action_type TEXT NOT NULL,
      target_type TEXT NOT NULL,
      target_id INTEGER,
      reason TEXT,
      reference_number TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
  `);
}

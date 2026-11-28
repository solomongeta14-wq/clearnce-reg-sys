export type Language = 'en' | 'am';

export interface User {
  id: number;
  username: string;
  email: string;
  role: 'student' | 'advisor' | 'department_head' | 'registrar' | 'registrar_manager' | 'library_officer' | 'library_supervisor' | 'finance_officer' | 'finance_supervisor' | 'dormitory_officer' | 'residence_supervisor' | 'property_officer' | 'student_affairs_officer' | 'student_affairs_supervisor' | 'admissions_officer' | 'admissions_supervisor' | 'management' | 'clearance_officer' | 'admin';
  department?: string | null;
  campus?: string | null;
  languagePref: Language;
}

export interface Student {
  id: number;
  user_id: number;
  student_id_number: string;
  full_name: string;
  full_name_am: string;
  department: string;
  faculty: string;
  program: string;
  admission_type: string;
  year_of_study: number;
  student_type: 'current' | 'graduating';
  academic_status: string;
  hold_reason: string | null;
  cgpa: number;
  total_credits_earned: number;
  phone: string | null;
  personal_email: string | null;
  emergency_contact_name: string | null;
  emergency_contact_phone: string | null;
  address: string | null;
  is_clearance_eligible: number;
  clearance_ineligible_reason: string | null;
}

export interface AcademicTerm {
  id: number;
  academic_year: string;
  semester: string;
  is_current: number;
  registration_open: number;
  registration_start: string;
  registration_end: string;
  add_drop_start: string;
  add_drop_end: string;
  clearance_start: string;
  clearance_end: string;
}

export interface UniversityConfig {
  name: string;
  nameAm: string;
  shortName: string;
  motto: string;
  supportedLanguages: Language[];
  defaultLanguage: Language;
  minCreditHours: number;
  maxCreditHours: number;
}

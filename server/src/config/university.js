/**
 * Shared university configuration for Ethiopian University Online Registration & Clearance System.
 * Centralizes institution branding, active academic calendar, credit limits, and clearance offices.
 */
export const universityConfig = {
  name: 'Ethiopian University',
  nameAm: 'የኢትዮጵያ ዩኒቨርሲቲ',
  shortName: 'EU Portal',
  motto: 'Excellence in Knowledge, Integrity in Service',
  supportedLanguages: ['en', 'am'],
  defaultLanguage: 'en',
  minCreditHours: 12,
  maxCreditHours: 22,
  regularMaxCreditHours: 20,
  clearanceOffices: [
    { code: 'LIB', name: 'Main Library', nameAm: 'ዋና ቤተ-መጻሕፍት', order: 1 },
    { code: 'DORM', name: 'Student Dormitory & Housing', nameAm: 'የተማሪዎች መኖሪያ ቤት', order: 2 },
    { code: 'CAF', name: 'Student Cafeteria & Dining', nameAm: 'የተማሪዎች ካፊቴሪያ', order: 3 },
    { code: 'LAB', name: 'Department Laboratory & Property', nameAm: 'የትምህርት ክፍል ላቦራቶሪ', order: 4 },
    { code: 'SA', name: 'Student Affairs & Services', nameAm: 'የተማሪዎች ጉዳይ እና አገልግሎት', order: 5 },
    { code: 'FIN', name: 'Finance & Cost Sharing Office', nameAm: 'ፋይናንስ እና የወጪ መጋራት', order: 6 },
    { code: 'REG', name: 'Office of the Registrar', nameAm: 'ሬጅስትራር ጽ/ቤት', order: 7 }
  ]
};

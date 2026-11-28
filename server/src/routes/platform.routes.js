import { Router } from 'express';
import { getDb } from '../db/connection.js';
import { universityConfig } from '../config/university.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

router.get('/config', (_req, res) => {
  const db = getDb();
  const currentTerm = db.prepare('SELECT * FROM academic_terms WHERE is_current = 1 LIMIT 1').get();
  res.json({
    university: {
      name: universityConfig.name,
      nameAm: universityConfig.nameAm,
      shortName: universityConfig.shortName,
      motto: universityConfig.motto,
      supportedLanguages: universityConfig.supportedLanguages,
      defaultLanguage: universityConfig.defaultLanguage,
      minCreditHours: universityConfig.minCreditHours,
      maxCreditHours: universityConfig.maxCreditHours
    },
    currentTerm: currentTerm || null
  });
});

router.get('/terms', requireAuth, (_req, res) => {
  const db = getDb();
  const terms = db.prepare('SELECT * FROM academic_terms ORDER BY academic_year DESC, id DESC').all();
  res.json({ terms });
});

router.get('/deadlines', requireAuth, (_req, res) => {
  const db = getDb();
  const term = db.prepare('SELECT * FROM academic_terms WHERE is_current = 1 LIMIT 1').get();
  if (!term) {
    return res.json({ deadlines: [] });
  }
  const deadlines = [
    {
      id: 'reg-window',
      task: 'Semester Registration Window',
      taskAm: 'የሴሚስተር ምዝገባ ጊዜ',
      startDate: term.registration_start,
      endDate: term.registration_end,
      category: 'registration',
      isOpen: Boolean(term.registration_open)
    },
    {
      id: 'add-drop',
      task: 'Course Add / Drop Period',
      taskAm: 'የኮርስ መጨመር / መቀነስ ጊዜ',
      startDate: term.add_drop_start,
      endDate: term.add_drop_end,
      category: 'add_drop',
      isOpen: true
    },
    {
      id: 'clearance-window',
      task: 'Clearance Submission Window',
      taskAm: 'የክሊራንስ ማመልከቻ ጊዜ',
      startDate: term.clearance_start,
      endDate: term.clearance_end,
      category: 'clearance',
      isOpen: true
    }
  ];
  res.json({ deadlines, term });
});

router.get('/announcements', requireAuth, (req, res) => {
  const db = getDb();
  const dept = req.student?.department || null;
  const rows = db.prepare(`
    SELECT * FROM announcements
    WHERE department IS NULL OR department = ?
    ORDER BY published_at DESC, id DESC
  `).all(dept);
  res.json({ announcements: rows });
});

export default router;

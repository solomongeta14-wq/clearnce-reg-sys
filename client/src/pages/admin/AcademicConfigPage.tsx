import React, { useEffect, useState, useCallback } from 'react';
import { apiRequest } from '../../api/client';
import type { AcademicTerm } from '../../types';
import { LoadingState } from '../../components/common/LoadingState';
import { AlertBanner } from '../../components/common/AlertBanner';

interface HistoryRow {
  id: number;
  actor_username: string;
  config_area: string;
  change_summary: string;
  reason: string;
  version: number;
  created_at: string;
}

interface CourseRow {
  id: number;
  code: string;
  title: string;
  credit_hours: number;
  department: string;
  year_level: number;
  semester_offered: string;
}

export function AcademicConfigPage() {
  const [terms, setTerms] = useState<AcademicTerm[]>([]);
  const [courses, setCourses] = useState<CourseRow[]>([]);
  const [history, setHistory] = useState<HistoryRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; msg: string } | null>(null);

  // Add Term state
  const [academicYear, setAcademicYear] = useState('2027/2028');
  const [semester, setSemester] = useState('Semester I');
  const [registrationStart, setRegistrationStart] = useState('2027-09-01');
  const [registrationEnd, setRegistrationEnd] = useState('2027-09-30');
  const [termReason, setTermReason] = useState('');

  // Add Course state
  const [courseCode, setCourseCode] = useState('');
  const [courseTitle, setCourseTitle] = useState('');
  const [credits, setCredits] = useState(3);
  const [courseDept, setCourseDept] = useState('Software Engineering');
  const [courseReason, setCourseReason] = useState('');

  const load = useCallback(() => {
    setLoading(true);
    apiRequest<{ terms: AcademicTerm[]; courses: CourseRow[]; history: HistoryRow[] }>('/api/admin/academic-config')
      .then((res) => {
        setTerms(res.terms || []);
        setCourses(res.courses || []);
        setHistory(res.history || []);
      })
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const toggleTerm = async (term: AcademicTerm) => {
    const reason = window.prompt('Enter mandatory audit reason for changing registration window:');
    if (!reason || !reason.trim()) return;
    setFeedback(null);
    try {
      await apiRequest(`/api/admin/academic-config/${term.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ registrationOpen: !term.registration_open, reason })
      });
      setFeedback({ type: 'success', msg: 'Academic configuration updated.' });
      load();
    } catch (err) {
      setFeedback({ type: 'error', msg: err instanceof Error ? err.message : 'Update failed' });
    }
  };

  const handleCreateTerm = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    try {
      await apiRequest('/api/admin/academic-config', {
        method: 'POST',
        body: JSON.stringify({ academicYear, semester, registrationStart, registrationEnd, reason: termReason })
      });
      setTermReason('');
      setFeedback({ type: 'success', msg: 'Academic term created.' });
      load();
    } catch (err) {
      setFeedback({ type: 'error', msg: err instanceof Error ? err.message : 'Failed to create term' });
    }
  };

  const handleDeleteTerm = async (term: AcademicTerm) => {
    const reason = window.prompt(`Audit reason to remove ${term.academic_year} ${term.semester}:`);
    if (!reason || !reason.trim()) return;
    setFeedback(null);
    try {
      await apiRequest(`/api/admin/academic-config/${term.id}`, {
        method: 'DELETE',
        body: JSON.stringify({ reason })
      });
      setFeedback({ type: 'success', msg: 'Academic term removed.' });
      load();
    } catch (err) {
      setFeedback({ type: 'error', msg: err instanceof Error ? err.message : 'Delete failed' });
    }
  };

  const handleCreateCourse = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    try {
      await apiRequest('/api/admin/courses', {
        method: 'POST',
        body: JSON.stringify({ code: courseCode, title: courseTitle, credits, department: courseDept, reason: courseReason })
      });
      setCourseCode('');
      setCourseTitle('');
      setCourseReason('');
      setFeedback({ type: 'success', msg: 'Course added to catalog.' });
      load();
    } catch (err) {
      setFeedback({ type: 'error', msg: err instanceof Error ? err.message : 'Failed to add course' });
    }
  };

  const handleDeleteCourse = async (c: CourseRow) => {
    const reason = window.prompt(`Audit reason to remove course ${c.code}:`);
    if (!reason || !reason.trim()) return;
    setFeedback(null);
    try {
      await apiRequest(`/api/admin/courses/${c.id}`, {
        method: 'DELETE',
        body: JSON.stringify({ reason })
      });
      setFeedback({ type: 'success', msg: `Course ${c.code} removed.` });
      load();
    } catch (err) {
      setFeedback({ type: 'error', msg: err instanceof Error ? err.message : 'Delete failed' });
    }
  };

  if (loading) return <LoadingState label="Loading academic configuration..." />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Academic Configuration</h1>
        <p className="text-sm text-slate-500">Manage academic terms, registration windows, and the university course catalog.</p>
      </div>

      {feedback && <AlertBanner variant={feedback.type} message={feedback.msg} />}

      <section className="rounded-xl border border-slate-200 bg-white p-5">
        <h2 className="text-base font-semibold text-slate-900">Add Academic Term</h2>
        <form onSubmit={handleCreateTerm} className="mt-3 grid grid-cols-1 gap-3 text-xs sm:grid-cols-3">
          <input required value={academicYear} onChange={(e) => setAcademicYear(e.target.value)} placeholder="Academic Year (e.g. 2027/2028) *" className="rounded-lg border border-slate-300 px-3 py-2" />
          <select value={semester} onChange={(e) => setSemester(e.target.value)} className="rounded-lg border border-slate-300 px-3 py-2">
            <option value="Semester I">Semester I</option>
            <option value="Semester II">Semester II</option>
            <option value="Summer">Summer</option>
          </select>
          <input required value={termReason} onChange={(e) => setTermReason(e.target.value)} placeholder="Audit Reason *" className="rounded-lg border border-slate-300 px-3 py-2" />
          <input required type="date" value={registrationStart} onChange={(e) => setRegistrationStart(e.target.value)} className="rounded-lg border border-slate-300 px-3 py-2" />
          <input required type="date" value={registrationEnd} onChange={(e) => setRegistrationEnd(e.target.value)} className="rounded-lg border border-slate-300 px-3 py-2" />
          <div>
            <button type="submit" className="rounded-lg bg-eu-green px-4 py-2 font-semibold text-white">Add Term</button>
          </div>
        </form>
      </section>

      <section className="space-y-3">
        {terms.map((t) => (
          <div key={t.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-5">
            <div>
              <p className="text-base font-semibold text-slate-900">
                {t.academic_year} • {t.semester} {t.is_current ? <span className="ml-2 rounded-full bg-emerald-100 px-2 py-0.5 text-xs text-emerald-800">Current</span> : null}
              </p>
              <p className="text-xs text-slate-500">Reg: {t.registration_start} to {t.registration_end} • Clearance: {t.clearance_start} to {t.clearance_end}</p>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => toggleTerm(t)}
                className={`rounded-lg px-4 py-2 text-xs font-semibold text-white ${t.registration_open ? 'bg-rose-600' : 'bg-eu-green'}`}
              >
                {t.registration_open ? 'Close Registration' : 'Open Registration'}
              </button>
              {!t.is_current && (
                <button
                  type="button"
                  onClick={() => handleDeleteTerm(t)}
                  className="rounded-lg border border-rose-200 px-3 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-50"
                >
                  Remove
                </button>
              )}
            </div>
          </div>
        ))}
      </section>

      <section className="rounded-xl border border-slate-200 bg-white p-5 space-y-4">
        <h2 className="text-base font-semibold text-slate-900">Course Catalog Management</h2>
        <form onSubmit={handleCreateCourse} className="grid grid-cols-1 gap-3 text-xs sm:grid-cols-3">
          <input required value={courseCode} onChange={(e) => setCourseCode(e.target.value)} placeholder="Course Code (e.g. SE410) *" className="rounded-lg border border-slate-300 px-3 py-2" />
          <input required value={courseTitle} onChange={(e) => setCourseTitle(e.target.value)} placeholder="Course Title *" className="rounded-lg border border-slate-300 px-3 py-2" />
          <input required type="number" min={1} max={10} value={credits} onChange={(e) => setCredits(Number(e.target.value))} placeholder="Credits *" className="rounded-lg border border-slate-300 px-3 py-2" />
          <input required value={courseDept} onChange={(e) => setCourseDept(e.target.value)} placeholder="Department *" className="rounded-lg border border-slate-300 px-3 py-2" />
          <input required value={courseReason} onChange={(e) => setCourseReason(e.target.value)} placeholder="Audit Reason *" className="rounded-lg border border-slate-300 px-3 py-2" />
          <div>
            <button type="submit" className="rounded-lg bg-slate-900 px-4 py-2 font-semibold text-white">Add Course</button>
          </div>
        </form>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500">
                <th className="py-2 pr-3">Code</th>
                <th className="py-2 pr-3">Title</th>
                <th className="py-2 pr-3">Department</th>
                <th className="py-2 pr-3">Credits</th>
                <th className="py-2 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {courses.map((c) => (
                <tr key={c.id}>
                  <td className="py-2 pr-3 font-mono font-semibold">{c.code}</td>
                  <td className="py-2 pr-3">{c.title}</td>
                  <td className="py-2 pr-3 text-slate-600">{c.department}</td>
                  <td className="py-2 pr-3">{c.credit_hours}</td>
                  <td className="py-2 text-right">
                    <button
                      type="button"
                      onClick={() => handleDeleteCourse(c)}
                      className="rounded border border-rose-200 px-2.5 py-1 text-xs font-medium text-rose-700 hover:bg-rose-50"
                    >
                      Remove
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="rounded-xl border border-slate-200 bg-white p-5">
        <h2 className="text-base font-semibold text-slate-900">Configuration Change History</h2>
        <div className="mt-3 divide-y divide-slate-100 text-xs">
          {history.map((h) => (
            <div key={h.id} className="py-2">
              <p className="font-semibold text-slate-800">[{h.config_area} v{h.version}] {h.change_summary}</p>
              <p className="text-slate-500">By {h.actor_username} • Reason: {h.reason} • {h.created_at}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

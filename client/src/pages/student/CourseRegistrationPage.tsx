import { useEffect, useState, useCallback } from 'react';
import { Plus, Trash2, Send } from 'lucide-react';
import { apiRequest } from '../../api/client';
import { useI18n } from '../../i18n/useI18n';
import { LoadingState } from '../../components/common/LoadingState';
import { AlertBanner } from '../../components/common/AlertBanner';
import { StatusBadge } from '../../components/common/StatusBadge';
import { EmptyState } from '../../components/common/EmptyState';
import { ConfirmDialog } from '../../components/common/ConfirmDialog';

interface SelectedCourse {
  registration_course_id: number;
  course_id: number;
  code: string;
  title: string;
  title_am: string;
  credit_hours: number;
  section_name: string;
  instructor_name: string;
  day_of_week: string;
  start_time: string;
  end_time: string;
  room: string;
}

interface CatalogCourse {
  section_id: number;
  course_id: number;
  code: string;
  title: string;
  title_am: string;
  credit_hours: number;
  department: string;
  prerequisite_code: string | null;
  prerequisiteMet: boolean;
  section_name: string;
  instructor_name: string;
  day_of_week: string;
  start_time: string;
  end_time: string;
  room: string;
  seatsRemaining: number;
}

export function CourseRegistrationPage() {
  const { t, lang } = useI18n();
  const [statusData, setStatusData] = useState<{
    eligibility: { eligible: boolean; reason: string | null };
    registration: { reference_number: string; status: string } | null;
    selectedCourses: SelectedCourse[];
    totalCredits: number;
    creditLimits: { min: number; max: number };
  } | null>(null);
  const [catalog, setCatalog] = useState<CatalogCourse[]>([]);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; msg: string } | null>(null);
  const [confirmSubmit, setConfirmSubmit] = useState(false);
  const [busy, setBusy] = useState(false);

  const loadAll = useCallback(async () => {
    try {
      const [st, cat] = await Promise.all([
        apiRequest<typeof statusData>('/api/student/registration/status'),
        apiRequest<{ courses: CatalogCourse[] }>('/api/student/registration/catalog')
      ]);
      setStatusData(st);
      setCatalog(cat.courses);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleAdd = async (sectionId: number) => {
    setFeedback(null);
    try {
      const res = await apiRequest<{ message: string }>('/api/student/registration/courses', {
        method: 'POST',
        body: JSON.stringify({ sectionId })
      });
      setFeedback({ type: 'success', msg: res.message });
      await loadAll();
    } catch (err) {
      setFeedback({ type: 'error', msg: err instanceof Error ? err.message : 'Could not add course' });
    }
  };

  const handleDrop = async (courseId: number) => {
    setFeedback(null);
    try {
      await apiRequest(`/api/student/registration/courses/${courseId}`, { method: 'DELETE' });
      setFeedback({ type: 'success', msg: 'Course removed from selection.' });
      await loadAll();
    } catch (err) {
      setFeedback({ type: 'error', msg: err instanceof Error ? err.message : 'Could not drop course' });
    }
  };

  const handleSubmitForApproval = async () => {
    setBusy(true);
    setFeedback(null);
    try {
      await apiRequest('/api/student/registration/submit', { method: 'POST' });
      setConfirmSubmit(false);
      setFeedback({ type: 'success', msg: 'Registration submitted for advisor approval!' });
      await loadAll();
    } catch (err) {
      setConfirmSubmit(false);
      setFeedback({ type: 'error', msg: err instanceof Error ? err.message : 'Submission failed' });
    } finally {
      setBusy(false);
    }
  };

  if (loading) return <LoadingState label={t.common.loading} />;
  if (!statusData) return <AlertBanner variant="error" message="Unable to load course registration." />;

  const reg = statusData.registration;
  const isEditable = Boolean(reg && ['Draft', 'Rejected'].includes(reg.status) && statusData.eligibility.eligible);
  const selectedIds = new Set(statusData.selectedCourses.map((c) => c.course_id));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">{t.nav.courseReg}</h1>
          <p className="text-sm text-slate-500">
            Select courses ({statusData.creditLimits.min}–{statusData.creditLimits.max} credit hours) and submit for advisor approval.
          </p>
        </div>
        {reg && <StatusBadge status={reg.status} />}
      </div>

      {!statusData.eligibility.eligible && statusData.eligibility.reason && (
        <AlertBanner variant="warning" title="Action Unavailable" message={statusData.eligibility.reason} />
      )}

      {feedback && <AlertBanner variant={feedback.type} message={feedback.msg} />}

      {/* Selected Courses */}
      <section className="rounded-xl border border-slate-200 bg-white p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Selected Courses ({statusData.totalCredits} Credit Hours)
            </h2>
            {reg && <p className="text-xs text-slate-500">Reference: {reg.reference_number}</p>}
          </div>
          {isEditable && (
            <button
              type="button"
              onClick={() => setConfirmSubmit(true)}
              className="inline-flex items-center gap-2 rounded-lg bg-eu-green px-4 py-2 text-xs font-semibold text-white hover:bg-eu-green-dark"
            >
              <Send className="h-3.5 w-3.5" />
              Submit for Advisor Approval
            </button>
          )}
        </div>

        <div className="mt-4">
          {statusData.selectedCourses.length === 0 ? (
            <EmptyState
              title="No courses selected"
              description={!reg ? 'Start semester registration first, then add courses below.' : 'Choose courses from the catalog below.'}
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs sm:text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-xs text-slate-500">
                    <th className="py-2 pr-3">Code</th>
                    <th className="py-2 pr-3">Title</th>
                    <th className="py-2 pr-3">Credits</th>
                    <th className="py-2 pr-3">Schedule</th>
                    <th className="py-2 pr-3">Section</th>
                    {isEditable && <th className="py-2 text-right">Action</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {statusData.selectedCourses.map((c) => (
                    <tr key={c.course_id}>
                      <td className="py-2.5 pr-3 font-semibold">{c.code}</td>
                      <td className="py-2.5 pr-3">{lang === 'am' ? c.title_am : c.title}</td>
                      <td className="py-2.5 pr-3">{c.credit_hours}</td>
                      <td className="py-2.5 pr-3 text-xs text-slate-600">{c.day_of_week} {c.start_time}-{c.end_time}</td>
                      <td className="py-2.5 pr-3">{c.section_name}</td>
                      {isEditable && (
                        <td className="py-2.5 text-right">
                          <button
                            type="button"
                            onClick={() => handleDrop(c.course_id)}
                            className="inline-flex items-center gap-1 rounded-md border border-rose-200 px-2.5 py-1 text-xs font-medium text-rose-700 hover:bg-rose-50"
                          >
                            <Trash2 className="h-3.5 w-3.5" /> Drop
                          </button>
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </section>

      {/* Course Catalog */}
      <section className="rounded-xl border border-slate-200 bg-white p-5">
        <h2 className="text-base font-semibold text-slate-900">Available Course Sections</h2>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-xs sm:text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs text-slate-500">
                <th className="py-2 pr-3">Code</th>
                <th className="py-2 pr-3">Title</th>
                <th className="py-2 pr-3">Cr</th>
                <th className="py-2 pr-3">Section / Schedule</th>
                <th className="py-2 pr-3">Prerequisite</th>
                <th className="py-2 pr-3">Seats</th>
                <th className="py-2 text-right">Add</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {catalog.map((c) => {
                const alreadyAdded = selectedIds.has(c.course_id);
                return (
                  <tr key={c.section_id}>
                    <td className="py-2.5 pr-3 font-semibold">{c.code}</td>
                    <td className="py-2.5 pr-3">
                      <p>{lang === 'am' ? c.title_am : c.title}</p>
                      <p className="text-[11px] text-slate-500">{c.department} • {c.instructor_name}</p>
                    </td>
                    <td className="py-2.5 pr-3">{c.credit_hours}</td>
                    <td className="py-2.5 pr-3 text-xs">
                      {c.section_name} • {c.day_of_week} {c.start_time}-{c.end_time} ({c.room})
                    </td>
                    <td className="py-2.5 pr-3 text-xs">
                      {c.prerequisite_code ? (
                        <span className={c.prerequisiteMet ? 'text-emerald-700' : 'font-semibold text-rose-600'}>
                          {c.prerequisite_code} {c.prerequisiteMet ? '(Met)' : '(Missing)'}
                        </span>
                      ) : (
                        <span className="text-slate-400">None</span>
                      )}
                    </td>
                    <td className="py-2.5 pr-3">{c.seatsRemaining}</td>
                    <td className="py-2.5 text-right">
                      <button
                        type="button"
                        disabled={!isEditable || alreadyAdded || c.seatsRemaining === 0}
                        onClick={() => handleAdd(c.section_id)}
                        className="inline-flex items-center gap-1 rounded-md bg-eu-green px-2.5 py-1 text-xs font-semibold text-white hover:bg-eu-green-dark disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        {alreadyAdded ? 'Added' : 'Add'}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      <ConfirmDialog
        open={confirmSubmit}
        title="Submit Registration for Approval"
        message={`Submit ${statusData.selectedCourses.length} courses (${statusData.totalCredits} credit hours) to your academic advisor?`}
        confirmLabel="Submit Registration"
        busy={busy}
        onConfirm={handleSubmitForApproval}
        onCancel={() => setConfirmSubmit(false)}
      />
    </div>
  );
}

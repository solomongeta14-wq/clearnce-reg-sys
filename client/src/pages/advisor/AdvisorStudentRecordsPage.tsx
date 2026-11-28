import { useEffect, useState } from 'react';
import { useOutletContext, useSearchParams } from 'react-router-dom';
import { apiRequest } from '../../api/client';
import type { AdvisorOutletContext } from '../../components/advisor/AdvisorShell';
import { LoadingState } from '../../components/common/LoadingState';
import { StatusBadge } from '../../components/common/StatusBadge';
import { EmptyState } from '../../components/common/EmptyState';
import { AlertBanner } from '../../components/common/AlertBanner';
import type { Student } from '../../types';

interface AdviseeOption {
  id: number;
  student_id_number: string;
  full_name: string;
  program: string;
}

interface SnapshotResponse {
  student: Student;
  academicRecords: Array<{
    id: number;
    academic_year: string;
    semester: string;
    course_code: string;
    course_title: string;
    credit_hours: number;
    grade: string;
    grade_points: number;
  }>;
  curriculum: Array<{
    id: number;
    code: string;
    title: string;
    credit_hours: number;
    prerequisite_code: string | null;
    year_level: number;
  }>;
}

export function AdvisorStudentRecordsPage() {
  const { selectedTermId } = useOutletContext<AdvisorOutletContext>();
  const [searchParams, setSearchParams] = useSearchParams();
  const [advisees, setAdvisees] = useState<AdviseeOption[]>([]);
  const [selectedId, setSelectedId] = useState<string>(searchParams.get('studentId') || '');
  const [snapshot, setSnapshot] = useState<SnapshotResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    apiRequest<{ advisees: AdviseeOption[] }>('/api/advisor/advisees')
      .then((res) => {
        setAdvisees(res.advisees);
        if (!selectedId && res.advisees.length > 0) {
          setSelectedId(String(res.advisees[0].id));
        }
      })
      .finally(() => setLoading(false));
  }, [selectedId]);

  useEffect(() => {
    if (!selectedId) return;
    setError(null);
    apiRequest<SnapshotResponse>(
      `/api/advisor/advisees/${selectedId}/snapshot${selectedTermId ? `?termId=${selectedTermId}` : ''}`
    )
      .then(setSnapshot)
      .catch((err) => {
        setSnapshot(null);
        setError(err instanceof Error ? err.message : 'Unable to load student snapshot');
      });
  }, [selectedId, selectedTermId]);

  if (loading) return <LoadingState label="Loading advisee records..." />;

  const completedSet = new Set(snapshot?.academicRecords.map((r) => r.course_code) || []);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Student Academic Records</h1>
          <p className="text-sm text-slate-500">Academic snapshot, completed courses, prerequisites, and department curriculum.</p>
        </div>
        <select
          value={selectedId}
          onChange={(e) => {
            setSelectedId(e.target.value);
            setSearchParams({ studentId: e.target.value });
          }}
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-800"
        >
          {advisees.map((a) => (
            <option key={a.id} value={a.id}>
              {a.full_name} ({a.student_id_number})
            </option>
          ))}
        </select>
      </div>

      {error && <AlertBanner variant="error" message={error} />}

      {!snapshot ? (
        <EmptyState title="Select an advisee" description="Choose an assigned advisee above to view their academic snapshot." />
      ) : (
        <>
          <section className="rounded-xl border border-slate-200 bg-white p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-semibold text-slate-900">
                  {snapshot.student.full_name} ({snapshot.student.student_id_number})
                </h2>
                <p className="text-xs text-slate-500">
                  {snapshot.student.program} • Year {snapshot.student.year_of_study} • CGPA: {snapshot.student.cgpa.toFixed(2)} • Earned Credits: {snapshot.student.total_credits_earned}
                </p>
              </div>
              <StatusBadge status={snapshot.student.academic_status} />
            </div>
          </section>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <section className="rounded-xl border border-slate-200 bg-white p-5">
              <h2 className="text-base font-semibold text-slate-900">Completed Courses & Credit History</h2>
              <div className="mt-3">
                {snapshot.academicRecords.length === 0 ? (
                  <EmptyState title="No completed courses" description="No graded coursework recorded yet." />
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead>
                        <tr className="border-b border-slate-200 text-slate-500">
                          <th className="py-2 pr-2">Term</th>
                          <th className="py-2 pr-2">Code</th>
                          <th className="py-2 pr-2">Title</th>
                          <th className="py-2 pr-2">Cr</th>
                          <th className="py-2">Grade</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {snapshot.academicRecords.map((r) => (
                          <tr key={r.id}>
                            <td className="py-2 pr-2 text-slate-500">{r.academic_year} {r.semester}</td>
                            <td className="py-2 pr-2 font-semibold">{r.course_code}</td>
                            <td className="py-2 pr-2">{r.course_title}</td>
                            <td className="py-2 pr-2">{r.credit_hours}</td>
                            <td className="py-2 font-bold text-eu-green">{r.grade}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </section>

            <section className="rounded-xl border border-slate-200 bg-white p-5">
              <h2 className="text-base font-semibold text-slate-900">Department Curriculum & Prerequisites</h2>
              <div className="mt-3 overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-500">
                      <th className="py-2 pr-2">Code</th>
                      <th className="py-2 pr-2">Title</th>
                      <th className="py-2 pr-2">Prereq</th>
                      <th className="py-2">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {snapshot.curriculum.map((c) => {
                      const done = completedSet.has(c.code);
                      return (
                        <tr key={c.id}>
                          <td className="py-2 pr-2 font-semibold">{c.code}</td>
                          <td className="py-2 pr-2">{c.title}</td>
                          <td className="py-2 pr-2 text-slate-500">{c.prerequisite_code || '—'}</td>
                          <td className="py-2">
                            <span className={done ? 'font-semibold text-emerald-700' : 'text-slate-500'}>
                              {done ? 'Completed' : `Year ${c.year_level}`}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </section>
          </div>
        </>
      )}
    </div>
  );
}

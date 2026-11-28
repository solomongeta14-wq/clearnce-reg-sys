import { useEffect, useState, useCallback } from 'react';
import { apiRequest } from '../../api/client';
import { LoadingState } from '../../components/common/LoadingState';
import { AlertBanner } from '../../components/common/AlertBanner';
import { EmptyState } from '../../components/common/EmptyState';

interface AdvisorWorkload {
  id: number;
  username: string;
  email: string;
  assigned_count: number;
}

interface StudentAssignmentRow {
  id: number;
  student_id_number: string;
  full_name: string;
  program: string;
  year_of_study: number;
  advisor_user_id: number | null;
  advisor_username: string | null;
}

export function AdvisorAssignmentsPage() {
  const [advisors, setAdvisors] = useState<AdvisorWorkload[]>([]);
  const [students, setStudents] = useState<StudentAssignmentRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; msg: string } | null>(null);

  const load = useCallback(() => {
    setLoading(true);
    apiRequest<{ advisors: AdvisorWorkload[]; students: StudentAssignmentRow[] }>('/api/department/assignments')
      .then((res) => {
        setAdvisors(res.advisors);
        setStudents(res.students);
      })
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleAssign = async (studentId: number, advisorUserId: number) => {
    if (!advisorUserId) return;
    setFeedback(null);
    try {
      const res = await apiRequest<{ message: string }>('/api/department/assignments', {
        method: 'POST',
        body: JSON.stringify({ studentId, advisorUserId })
      });
      setFeedback({ type: 'success', msg: res.message });
      load();
    } catch (err) {
      setFeedback({ type: 'error', msg: err instanceof Error ? err.message : 'Assignment failed' });
    }
  };

  if (loading) return <LoadingState label="Loading advisor assignments..." />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Staff / Advisor Assignments</h1>
        <p className="text-sm text-slate-500">Review advisor workload and assign academic advisors within your department.</p>
      </div>

      {feedback && <AlertBanner variant={feedback.type} message={feedback.msg} />}

      <section className="rounded-xl border border-slate-200 bg-white p-5">
        <h2 className="text-base font-semibold text-slate-900">Department Advisors & Workload</h2>
        <div className="mt-3">
          {advisors.length === 0 ? (
            <EmptyState title="No department advisors" description="No academic advisors are currently assigned to this department." />
          ) : (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {advisors.map((a) => (
                <div key={a.id} className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs">
                  <p className="font-semibold text-slate-900">{a.username}</p>
                  <p className="text-slate-500">{a.email}</p>
                  <p className="mt-2 font-semibold text-eu-green">{a.assigned_count} Assigned Advisees</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      <section className="rounded-xl border border-slate-200 bg-white p-5">
        <h2 className="text-base font-semibold text-slate-900">Student Advisor Assignments</h2>
        <div className="mt-3 overflow-x-auto">
          <table className="w-full text-left text-xs sm:text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs text-slate-500">
                <th className="py-2 pr-3">Student ID</th>
                <th className="py-2 pr-3">Name</th>
                <th className="py-2 pr-3">Year</th>
                <th className="py-2 pr-3">Current Advisor</th>
                <th className="py-2">Assign Advisor</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {students.map((s) => (
                <tr key={s.id}>
                  <td className="py-2.5 pr-3 font-mono font-semibold">{s.student_id_number}</td>
                  <td className="py-2.5 pr-3">{s.full_name}</td>
                  <td className="py-2.5 pr-3">Year {s.year_of_study}</td>
                  <td className="py-2.5 pr-3 font-medium text-slate-700">{s.advisor_username || 'Unassigned'}</td>
                  <td className="py-2.5">
                    <select
                      value={s.advisor_user_id || ''}
                      onChange={(e) => handleAssign(s.id, Number(e.target.value))}
                      className="rounded-lg border border-slate-300 px-2.5 py-1 text-xs"
                    >
                      <option value="">Select advisor...</option>
                      {advisors.map((a) => (
                        <option key={a.id} value={a.id}>{a.username}</option>
                      ))}
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

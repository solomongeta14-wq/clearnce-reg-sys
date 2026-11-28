import { useEffect, useState, useCallback } from 'react';
import { apiRequest } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import { LoadingState } from '../../components/common/LoadingState';
import { StatusBadge } from '../../components/common/StatusBadge';
import { EmptyState } from '../../components/common/EmptyState';
import { AlertBanner } from '../../components/common/AlertBanner';

interface GradCandidate {
  id: number;
  student_id_number: string;
  full_name: string;
  department: string;
  program: string;
  cgpa: number;
  total_credits_earned: number;
  graduation_status: string;
}

export function GraduationEligibilityPage() {
  const { user } = useAuth();
  const [candidates, setCandidates] = useState<GradCandidate[]>([]);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; msg: string } | null>(null);

  const load = useCallback(() => {
    setLoading(true);
    apiRequest<{ candidates: GradCandidate[] }>('/api/registrar/graduation')
      .then((res) => setCandidates(res.candidates))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleDecide = async (studentId: number, graduationStatus: 'Approved for Graduation' | 'Deferred') => {
    setFeedback(null);
    try {
      await apiRequest(`/api/registrar/graduation/${studentId}/decide`, {
        method: 'POST',
        body: JSON.stringify({ graduationStatus, reason: `Registrar Manager decision: ${graduationStatus}` })
      });
      setFeedback({ type: 'success', msg: `Updated graduation status to ${graduationStatus}.` });
      load();
    } catch (err) {
      setFeedback({ type: 'error', msg: err instanceof Error ? err.message : 'Action failed' });
    }
  };

  if (loading) return <LoadingState label="Loading graduation candidates..." />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Graduation Eligibility</h1>
        <p className="text-sm text-slate-500">Review graduating candidates and credit completion.</p>
      </div>

      {feedback && <AlertBanner variant={feedback.type} message={feedback.msg} />}

      <section className="rounded-xl border border-slate-200 bg-white p-5">
        {candidates.length === 0 ? (
          <EmptyState title="No graduation candidates" description="Eligible graduating students will appear here." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs text-slate-500">
                  <th className="py-2 pr-3">Student ID</th>
                  <th className="py-2 pr-3">Name</th>
                  <th className="py-2 pr-3">Department</th>
                  <th className="py-2 pr-3">CGPA</th>
                  <th className="py-2 pr-3">Credits</th>
                  <th className="py-2 pr-3">Status</th>
                  {user?.role === 'registrar_manager' && <th className="py-2 text-right">Action</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {candidates.map((c) => (
                  <tr key={c.id}>
                    <td className="py-2.5 pr-3 font-mono font-semibold">{c.student_id_number}</td>
                    <td className="py-2.5 pr-3 font-medium">{c.full_name}</td>
                    <td className="py-2.5 pr-3 text-xs text-slate-600">{c.department}</td>
                    <td className="py-2.5 pr-3 font-semibold">{c.cgpa.toFixed(2)}</td>
                    <td className="py-2.5 pr-3">{c.total_credits_earned}</td>
                    <td className="py-2.5 pr-3"><StatusBadge status={c.graduation_status} /></td>
                    {user?.role === 'registrar_manager' && (
                      <td className="py-2.5 text-right">
                        <div className="flex justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => handleDecide(c.id, 'Approved for Graduation')}
                            className="rounded bg-eu-green px-2.5 py-1 text-xs font-semibold text-white"
                          >
                            Approve
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDecide(c.id, 'Deferred')}
                            className="rounded border border-slate-300 px-2.5 py-1 text-xs font-medium"
                          >
                            Defer
                          </button>
                        </div>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}

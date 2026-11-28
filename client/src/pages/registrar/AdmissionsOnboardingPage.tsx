import { useEffect, useState, useCallback } from 'react';
import { useOutletContext } from 'react-router-dom';
import { CheckCircle2, XCircle } from 'lucide-react';
import { apiRequest } from '../../api/client';
import type { RegistrarOutletContext } from '../../components/registrar/RegistrarShell';
import { LoadingState } from '../../components/common/LoadingState';
import { StatusBadge } from '../../components/common/StatusBadge';
import { EmptyState } from '../../components/common/EmptyState';
import { AlertBanner } from '../../components/common/AlertBanner';

interface AdmissionRow {
  id: number;
  reference_number: string;
  full_name: string;
  email: string;
  department: string;
  program: string;
  admission_type: string;
  verification_status: string;
}

export function AdmissionsOnboardingPage() {
  const { refreshCounts } = useOutletContext<RegistrarOutletContext>();
  const [admissions, setAdmissions] = useState<AdmissionRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; msg: string } | null>(null);

  const load = useCallback(() => {
    setLoading(true);
    apiRequest<{ admissions: AdmissionRow[] }>('/api/registrar/admissions')
      .then((res) => setAdmissions(res.admissions))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleDecision = async (id: number, decision: 'verify' | 'reject') => {
    setFeedback(null);
    try {
      await apiRequest(`/api/registrar/admissions/${id}/verify`, {
        method: 'POST',
        body: JSON.stringify({ decision, notes: decision === 'verify' ? 'Verified by Registrar' : 'Incomplete documents' })
      });
      setFeedback({
        type: 'success',
        msg: decision === 'verify' ? 'Applicant verified and onboarded as active student.' : 'Application rejected.'
      });
      await Promise.all([load(), refreshCounts()]);
    } catch (err) {
      setFeedback({ type: 'error', msg: err instanceof Error ? err.message : 'Action failed' });
    }
  };

  if (loading) return <LoadingState label="Loading admissions queue..." />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Admissions / Onboarding</h1>
        <p className="text-sm text-slate-500">Verify newly admitted students and provision official student records.</p>
      </div>

      {feedback && <AlertBanner variant={feedback.type} message={feedback.msg} />}

      <section className="rounded-xl border border-slate-200 bg-white p-5">
        {admissions.length === 0 ? (
          <EmptyState title="No admissions records" description="Newly admitted students awaiting onboarding will appear here." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs text-slate-500">
                  <th className="py-2 pr-3">Reference</th>
                  <th className="py-2 pr-3">Applicant</th>
                  <th className="py-2 pr-3">Department / Program</th>
                  <th className="py-2 pr-3">Type</th>
                  <th className="py-2 pr-3">Status</th>
                  <th className="py-2 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {admissions.map((a) => (
                  <tr key={a.id}>
                    <td className="py-2.5 pr-3 font-mono font-semibold">{a.reference_number}</td>
                    <td className="py-2.5 pr-3">
                      <p className="font-medium text-slate-900">{a.full_name}</p>
                      <p className="text-xs text-slate-500">{a.email}</p>
                    </td>
                    <td className="py-2.5 pr-3 text-xs">{a.department} — {a.program}</td>
                    <td className="py-2.5 pr-3">{a.admission_type}</td>
                    <td className="py-2.5 pr-3"><StatusBadge status={a.verification_status} /></td>
                    <td className="py-2.5 text-right">
                      {a.verification_status === 'Pending' && (
                        <div className="flex justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => handleDecision(a.id, 'verify')}
                            className="inline-flex items-center gap-1 rounded bg-eu-green px-2.5 py-1 text-xs font-semibold text-white"
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" /> Verify
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDecision(a.id, 'reject')}
                            className="inline-flex items-center gap-1 rounded border border-rose-300 px-2.5 py-1 text-xs font-semibold text-rose-700"
                          >
                            <XCircle className="h-3.5 w-3.5" /> Reject
                          </button>
                        </div>
                      )}
                    </td>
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

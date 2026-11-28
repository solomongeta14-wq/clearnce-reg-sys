import { useEffect, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { apiRequest } from '../../api/client';
import type { AdvisorOutletContext } from '../../components/advisor/AdvisorShell';
import { LoadingState } from '../../components/common/LoadingState';
import { StatusBadge } from '../../components/common/StatusBadge';
import { EmptyState } from '../../components/common/EmptyState';

interface HistoryItem {
  id: number;
  reference_number: string;
  status: string;
  advisor_decision: string | null;
  advisor_comment: string | null;
  advisor_decided_at: string | null;
  student_id_number: string;
  full_name: string;
  program: string;
  academic_year: string;
  semester: string;
}

export function RegistrationHistoryPage() {
  const { selectedTermId } = useOutletContext<AdvisorOutletContext>();
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    apiRequest<{ history: HistoryItem[] }>(
      `/api/advisor/history${selectedTermId ? `?termId=${selectedTermId}` : ''}`
    )
      .then((res) => setHistory(res.history))
      .finally(() => setLoading(false));
  }, [selectedTermId]);

  if (loading) return <LoadingState label="Loading registration history..." />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Registration History</h1>
        <p className="text-sm text-slate-500">Audit trail of advisee registrations, advisor decisions, and timestamps.</p>
      </div>

      <section className="rounded-xl border border-slate-200 bg-white p-5">
        {history.length === 0 ? (
          <EmptyState title="No registration history" description="No advisee registrations found for the selected term." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs text-slate-500">
                  <th className="py-2 pr-3">Reference</th>
                  <th className="py-2 pr-3">Student</th>
                  <th className="py-2 pr-3">Program</th>
                  <th className="py-2 pr-3">Status</th>
                  <th className="py-2 pr-3">Advisor Decision</th>
                  <th className="py-2">Decided At</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {history.map((h) => (
                  <tr key={h.id}>
                    <td className="py-2.5 pr-3 font-mono font-semibold">{h.reference_number}</td>
                    <td className="py-2.5 pr-3">{h.full_name} ({h.student_id_number})</td>
                    <td className="py-2.5 pr-3 text-slate-600">{h.program}</td>
                    <td className="py-2.5 pr-3"><StatusBadge status={h.status} /></td>
                    <td className="py-2.5 pr-3 text-xs">{h.advisor_decision || 'Pending'}</td>
                    <td className="py-2.5 text-xs text-slate-500">{h.advisor_decided_at || '—'}</td>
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

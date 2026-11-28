import { useEffect, useState } from 'react';
import { apiRequest } from '../../api/client';
import { LoadingState } from '../../components/common/LoadingState';
import { StatusBadge } from '../../components/common/StatusBadge';
import { EmptyState } from '../../components/common/EmptyState';

interface ReferralRow {
  task_id: number;
  reference_number: string;
  student_id_number: string;
  full_name: string;
  department: string;
  staff_notes: string | null;
  decided_at: string;
}

export function CaseReferralsPage() {
  const [referrals, setReferrals] = useState<ReferralRow[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiRequest<{ referrals: ReferralRow[] }>('/api/student-affairs/referrals')
      .then((res) => setReferrals(res.referrals))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingState label="Loading referred cases..." />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Case Referrals</h1>
        <p className="text-sm text-slate-500">Escalated or disputed cases referred to an authorized supervisor.</p>
      </div>

      <section className="rounded-xl border border-slate-200 bg-white p-5">
        {referrals.length === 0 ? (
          <EmptyState title="No referred cases" description="Escalated Student Affairs cases will appear here." />
        ) : (
          <div className="divide-y divide-slate-100">
            {referrals.map((r) => (
              <div key={r.task_id} className="flex flex-col justify-between gap-2 py-3 sm:flex-row sm:items-center">
                <div>
                  <p className="text-sm font-semibold text-slate-900">{r.full_name} ({r.student_id_number}) — {r.reference_number}</p>
                  <p className="text-xs text-slate-600">{r.staff_notes || 'Referred to supervisor'}</p>
                </div>
                <StatusBadge status="Referred" />
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

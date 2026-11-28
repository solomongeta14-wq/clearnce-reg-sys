import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Inbox,
  Package,
  CheckCircle2,
  AlertOctagon,
  ShieldCheck,
  ArrowRight
} from 'lucide-react';
import { apiRequest } from '../../api/client';
import { StatCard } from '../../components/common/StatCard';
import { StatusBadge } from '../../components/common/StatusBadge';
import { LoadingState } from '../../components/common/LoadingState';
import { EmptyState } from '../../components/common/EmptyState';
import { AlertBanner } from '../../components/common/AlertBanner';

interface PropertyOverviewData {
  cards: {
    newRequests: number;
    itemsAwaitingVerification: number;
    itemsConfirmedReturned: number;
    unresolvedItemRecords: number;
    completedClearances: number;
  };
  queue: Array<{
    task_id: number;
    reference_number: string;
    student_id_number: string;
    full_name: string;
    status: string;
    unresolved_count: number;
  }>;
  discrepancies: Array<{
    id: number;
    asset_tag: string;
    item_description: string;
    student_id_number: string;
    full_name: string;
    return_status: string;
    condition_notes: string | null;
  }>;
  recentApprovals: Array<{
    task_id: number;
    reference_number: string;
    full_name: string;
    status: string;
    decided_by_username: string;
    decided_at: string;
  }>;
}

export function PropertyOverviewPage() {
  const [data, setData] = useState<PropertyOverviewData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    apiRequest<PropertyOverviewData>('/api/property/overview')
      .then(setData)
      .catch((err) => setError(err instanceof Error ? err.message : 'Failed to load property overview'))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingState label="Loading property & store dashboard..." />;
  if (error || !data) return <AlertBanner variant="error" message={error || 'Unable to load overview'} />;

  const { cards, queue, discrepancies, recentApprovals } = data;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Property & Store Clearance Dashboard</h1>
        <p className="text-sm text-slate-500">
          Track university-owned equipment assigned to students and verify returns during clearance.
        </p>
      </div>

      {/* 5 Overview Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
        <StatCard title="New Property Requests" value={cards.newRequests} icon={<Inbox className="h-5 w-5" />} accent="blue" />
        <StatCard title="Awaiting Return Verification" value={cards.itemsAwaitingVerification} icon={<Package className="h-5 w-5" />} accent={cards.itemsAwaitingVerification > 0 ? 'amber' : 'slate'} />
        <StatCard title="Confirmed Returned" value={cards.itemsConfirmedReturned} icon={<CheckCircle2 className="h-5 w-5" />} accent="green" />
        <StatCard title="Unresolved Item Records" value={cards.unresolvedItemRecords} icon={<AlertOctagon className="h-5 w-5" />} accent={cards.unresolvedItemRecords > 0 ? 'rose' : 'slate'} />
        <StatCard title="Completed Clearances" value={cards.completedClearances} icon={<ShieldCheck className="h-5 w-5" />} accent="green" />
      </div>

      {/* Clearance Queue */}
      <section className="rounded-xl border border-slate-200 bg-white p-5">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold text-slate-900">Student Property Clearance Queue</h2>
          <Link to="/property/verification" className="text-xs font-semibold text-eu-green hover:underline">
            Verify returns
          </Link>
        </div>
        <div className="mt-3">
          {queue.length === 0 ? (
            <EmptyState title="No property clearance requests" description="Incoming property clearance tasks will appear here." />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs sm:text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-xs text-slate-500">
                    <th className="py-2 pr-3">Student</th>
                    <th className="py-2 pr-3">Clearance Ref</th>
                    <th className="py-2 pr-3">Unresolved Assets</th>
                    <th className="py-2 pr-3">Status</th>
                    <th className="py-2 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {queue.map((q) => (
                    <tr key={q.task_id}>
                      <td className="py-2.5 pr-3 font-medium">{q.full_name} ({q.student_id_number})</td>
                      <td className="py-2.5 pr-3 font-mono text-xs">{q.reference_number}</td>
                      <td className="py-2.5 pr-3 font-semibold">{q.unresolved_count}</td>
                      <td className="py-2.5 pr-3"><StatusBadge status={q.status} /></td>
                      <td className="py-2.5 text-right">
                        <Link
                          to={`/property/verification?taskId=${q.task_id}`}
                          className="inline-flex items-center gap-1 rounded-lg bg-eu-green px-3 py-1.5 text-xs font-semibold text-white hover:bg-eu-green-dark"
                        >
                          Verify <ArrowRight className="h-3.5 w-3.5" />
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </section>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-900">Discrepancy Queue (Missing / Damaged)</h2>
            <Link to="/property/discrepancies" className="text-xs font-semibold text-eu-green hover:underline">View all</Link>
          </div>
          <div className="mt-3">
            {discrepancies.length === 0 ? (
              <EmptyState title="No discrepancies" description="Missing, damaged, or disputed asset records will appear here." />
            ) : (
              <div className="space-y-2 text-xs">
                {discrepancies.map((d) => (
                  <div key={d.id} className="flex items-center justify-between rounded-lg border border-rose-200 bg-rose-50 p-3">
                    <div>
                      <p className="font-semibold text-rose-900">{d.asset_tag} — {d.item_description}</p>
                      <p className="text-rose-700">{d.full_name} ({d.student_id_number}) • {d.condition_notes}</p>
                    </div>
                    <StatusBadge status={d.return_status} />
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-5">
          <h2 className="text-base font-semibold text-slate-900">Recent Approvals & Decisions</h2>
          <div className="mt-3">
            {recentApprovals.length === 0 ? (
              <EmptyState title="No recent decisions" description="Completed property clearance decisions will appear here." />
            ) : (
              <div className="divide-y divide-slate-100 text-xs">
                {recentApprovals.map((r) => (
                  <div key={r.task_id} className="flex items-center justify-between py-2.5">
                    <div>
                      <p className="font-semibold text-slate-800">{r.full_name} ({r.reference_number})</p>
                      <p className="text-slate-500">By {r.decided_by_username || 'Staff'} • {r.decided_at}</p>
                    </div>
                    <StatusBadge status={r.status} />
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}

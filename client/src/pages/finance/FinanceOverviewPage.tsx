import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Inbox,
  CreditCard,
  Wallet,
  AlertTriangle,
  CheckCircle2,
  ArrowRight
} from 'lucide-react';
import { apiRequest } from '../../api/client';
import { StatCard } from '../../components/common/StatCard';
import { StatusBadge } from '../../components/common/StatusBadge';
import { LoadingState } from '../../components/common/LoadingState';
import { EmptyState } from '../../components/common/EmptyState';
import { AlertBanner } from '../../components/common/AlertBanner';

interface FinanceOverviewData {
  cards: {
    newRequests: number;
    awaitingPaymentVerification: number;
    casesWithOutstandingBalance: number;
    actionRequiredFromStudent: number;
    financialClearancesCompleted: number;
  };
  queue: Array<{
    task_id: number;
    reference_number: string;
    student_id_number: string;
    full_name: string;
    submitted_at: string;
    status: string;
    total_outstanding: number;
    account_status: string;
  }>;
  recentDecisions: Array<{
    task_id: number;
    reference_number: string;
    full_name: string;
    status: string;
    decided_by_username: string;
    decided_at: string;
  }>;
}

export function FinanceOverviewPage() {
  const [data, setData] = useState<FinanceOverviewData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    apiRequest<FinanceOverviewData>('/api/finance/overview')
      .then(setData)
      .catch((err) => setError(err instanceof Error ? err.message : 'Failed to load finance overview'))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingState label="Loading finance office dashboard..." />;
  if (error || !data) return <AlertBanner variant="error" message={error || 'Unable to load overview'} />;

  const { cards, queue, recentDecisions } = data;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Finance Office Dashboard</h1>
        <p className="text-sm text-slate-500">
          Verify university financial obligations, reconcile payments, and process financial clearances.
        </p>
      </div>

      {/* 5 Overview Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
        <StatCard title="New Requests" value={cards.newRequests} icon={<Inbox className="h-5 w-5" />} accent="blue" />
        <StatCard title="Awaiting Payment Verification" value={cards.awaitingPaymentVerification} icon={<CreditCard className="h-5 w-5" />} accent={cards.awaitingPaymentVerification > 0 ? 'amber' : 'slate'} />
        <StatCard title="Outstanding Balance Cases" value={cards.casesWithOutstandingBalance} icon={<Wallet className="h-5 w-5" />} accent={cards.casesWithOutstandingBalance > 0 ? 'rose' : 'slate'} />
        <StatCard title="Action Required" value={cards.actionRequiredFromStudent} icon={<AlertTriangle className="h-5 w-5" />} accent="amber" />
        <StatCard title="Clearances Completed" value={cards.financialClearancesCompleted} icon={<CheckCircle2 className="h-5 w-5" />} accent="green" />
      </div>

      {/* Financial Clearance Queue */}
      <section className="rounded-xl border border-slate-200 bg-white p-5">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold text-slate-900">Financial Clearance Queue</h2>
          <Link to="/finance/pending" className="text-xs font-semibold text-eu-green hover:underline">
            Review all
          </Link>
        </div>
        <div className="mt-3">
          {queue.length === 0 ? (
            <EmptyState title="No financial clearance requests" description="Incoming financial clearance tasks will appear here." />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs sm:text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-xs text-slate-500">
                    <th className="py-2 pr-3">Student ID</th>
                    <th className="py-2 pr-3">Name</th>
                    <th className="py-2 pr-3">Clearance Ref</th>
                    <th className="py-2 pr-3">Account</th>
                    <th className="py-2 pr-3">Status</th>
                    <th className="py-2 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {queue.slice(0, 8).map((q) => (
                    <tr key={q.task_id}>
                      <td className="py-2.5 pr-3 font-mono font-semibold">{q.student_id_number}</td>
                      <td className="py-2.5 pr-3 font-medium">{q.full_name}</td>
                      <td className="py-2.5 pr-3 font-mono text-xs">{q.reference_number}</td>
                      <td className="py-2.5 pr-3"><StatusBadge status={q.account_status} /></td>
                      <td className="py-2.5 pr-3"><StatusBadge status={q.status} /></td>
                      <td className="py-2.5 text-right">
                        <Link
                          to={`/finance/pending?taskId=${q.task_id}`}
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

      {/* Recent Decisions */}
      <section className="rounded-xl border border-slate-200 bg-white p-5">
        <h2 className="text-base font-semibold text-slate-900">Recent Financial Decisions</h2>
        <div className="mt-3">
          {recentDecisions.length === 0 ? (
            <EmptyState title="No recent decisions" description="Processed financial clearance decisions will appear here." />
          ) : (
            <div className="divide-y divide-slate-100 text-xs">
              {recentDecisions.map((d) => (
                <div key={d.task_id} className="flex items-center justify-between py-2.5">
                  <div>
                    <p className="font-semibold text-slate-800">{d.full_name} ({d.reference_number})</p>
                    <p className="text-slate-500">By {d.decided_by_username || 'Staff'} • {d.decided_at}</p>
                  </div>
                  <StatusBadge status={d.status} />
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}

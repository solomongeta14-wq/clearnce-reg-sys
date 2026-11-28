import { useEffect, useState } from 'react';
import { Link, useOutletContext } from 'react-router-dom';
import {
  Inbox,
  ClipboardCheck,
  KeyRound,
  AlertTriangle,
  CheckCircle2,
  ArrowRight
} from 'lucide-react';
import { apiRequest } from '../../api/client';
import type { DormitoryOutletContext } from '../../components/dormitory/DormitoryShell';
import { StatCard } from '../../components/common/StatCard';
import { StatusBadge } from '../../components/common/StatusBadge';
import { LoadingState } from '../../components/common/LoadingState';
import { EmptyState } from '../../components/common/EmptyState';
import { AlertBanner } from '../../components/common/AlertBanner';

interface DormOverviewData {
  cards: {
    newRequests: number;
    pendingInspections: number;
    keysAwaitingReturn: number;
    actionRequiredCases: number;
    completedClearances: number;
  };
  queue: Array<{
    task_id: number;
    reference_number: string;
    student_id_number: string;
    full_name: string;
    residence_block: string | null;
    room_number: string | null;
    key_returned: number;
    inspection_status: string | null;
    status: string;
  }>;
  recentDecisions: Array<{
    task_id: number;
    reference_number: string;
    full_name: string;
    status: string;
    decided_by_username: string;
    decided_at: string;
  }>;
  overdueTasks: Array<{
    task_id: number;
    reference_number: string;
    full_name: string;
    student_id_number: string;
    submitted_at: string;
  }>;
}

export function DormitoryOverviewPage() {
  const { selectedResidence } = useOutletContext<DormitoryOutletContext>();
  const [data, setData] = useState<DormOverviewData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setLoading(true);
    apiRequest<DormOverviewData>(
      `/api/dormitory/overview${selectedResidence ? `?residence=${encodeURIComponent(selectedResidence)}` : ''}`
    )
      .then(setData)
      .catch((err) => setError(err instanceof Error ? err.message : 'Failed to load dormitory overview'))
      .finally(() => setLoading(false));
  }, [selectedResidence]);

  if (loading) return <LoadingState label="Loading dormitory clearance dashboard..." />;
  if (error || !data) return <AlertBanner variant="error" message={error || 'Unable to load overview'} />;

  const { cards, queue, recentDecisions, overdueTasks } = data;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Dormitory Clearance Dashboard</h1>
        <p className="text-sm text-slate-500">
          Verify room inspections, key handovers, and process dormitory departure clearances.
        </p>
      </div>

      {/* 5 Overview Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
        <StatCard title="New Clearance Requests" value={cards.newRequests} icon={<Inbox className="h-5 w-5" />} accent="blue" />
        <StatCard title="Pending Room Inspections" value={cards.pendingInspections} icon={<ClipboardCheck className="h-5 w-5" />} accent={cards.pendingInspections > 0 ? 'amber' : 'green'} />
        <StatCard title="Keys Awaiting Return" value={cards.keysAwaitingReturn} icon={<KeyRound className="h-5 w-5" />} accent={cards.keysAwaitingReturn > 0 ? 'rose' : 'slate'} />
        <StatCard title="Action Required" value={cards.actionRequiredCases} icon={<AlertTriangle className="h-5 w-5" />} accent="amber" />
        <StatCard title="Completed Clearances" value={cards.completedClearances} icon={<CheckCircle2 className="h-5 w-5" />} accent="green" />
      </div>

      {/* Queue */}
      <section className="rounded-xl border border-slate-200 bg-white p-5">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold text-slate-900">Dormitory Clearance Queue</h2>
          <Link to="/dormitory/inspections" className="text-xs font-semibold text-eu-green hover:underline">
            Open inspections
          </Link>
        </div>
        <div className="mt-3">
          {queue.length === 0 ? (
            <EmptyState title="No dormitory clearance requests" description="Requests for dormitory clearance will appear here." />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs sm:text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-xs text-slate-500">
                    <th className="py-2 pr-3">Student</th>
                    <th className="py-2 pr-3">Clearance Ref</th>
                    <th className="py-2 pr-3">Residence / Room</th>
                    <th className="py-2 pr-3">Inspection</th>
                    <th className="py-2 pr-3">Status</th>
                    <th className="py-2 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {queue.map((q) => (
                    <tr key={q.task_id}>
                      <td className="py-2.5 pr-3 font-medium">{q.full_name} ({q.student_id_number})</td>
                      <td className="py-2.5 pr-3 font-mono text-xs">{q.reference_number}</td>
                      <td className="py-2.5 pr-3 text-xs text-slate-600">
                        {q.residence_block ? `${q.residence_block} • Rm ${q.room_number}` : 'No room allocated'}
                      </td>
                      <td className="py-2.5 pr-3">
                        {q.inspection_status ? <StatusBadge status={q.inspection_status} /> : '—'}
                      </td>
                      <td className="py-2.5 pr-3"><StatusBadge status={q.status} /></td>
                      <td className="py-2.5 text-right">
                        <Link
                          to={`/dormitory/inspections?taskId=${q.task_id}`}
                          className="inline-flex items-center gap-1 rounded-lg bg-eu-green px-3 py-1.5 text-xs font-semibold text-white hover:bg-eu-green-dark"
                        >
                          Inspect <ArrowRight className="h-3.5 w-3.5" />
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
          <h2 className="text-base font-semibold text-slate-900">Recent Decisions</h2>
          <div className="mt-3">
            {recentDecisions.length === 0 ? (
              <EmptyState title="No recent decisions" description="Completed dormitory inspections and decisions will appear here." />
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

        <section className="rounded-xl border border-slate-200 bg-white p-5">
          <h2 className="text-base font-semibold text-slate-900">Overdue Tasks</h2>
          <div className="mt-3">
            {overdueTasks.length === 0 ? (
              <EmptyState title="No overdue tasks" description="Dormitory tasks pending longer than 48 hours will appear here." />
            ) : (
              <div className="space-y-2 text-xs">
                {overdueTasks.map((o) => (
                  <div key={o.task_id} className="flex items-center justify-between rounded-lg border border-amber-200 bg-amber-50 p-3">
                    <div>
                      <p className="font-semibold text-amber-900">{o.full_name} ({o.student_id_number})</p>
                      <p className="text-amber-700">{o.reference_number} • Submitted {o.submitted_at}</p>
                    </div>
                    <Link to={`/dormitory/inspections?taskId=${o.task_id}`} className="font-semibold text-amber-900 underline">
                      Inspect
                    </Link>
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

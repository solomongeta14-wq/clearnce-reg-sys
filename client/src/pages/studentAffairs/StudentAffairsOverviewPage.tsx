import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Inbox,
  Clock,
  AlertTriangle,
  Forward,
  CheckCircle2,
  ArrowRight
} from 'lucide-react';
import { apiRequest } from '../../api/client';
import { StatCard } from '../../components/common/StatCard';
import { StatusBadge } from '../../components/common/StatusBadge';
import { LoadingState } from '../../components/common/LoadingState';
import { EmptyState } from '../../components/common/EmptyState';
import { AlertBanner } from '../../components/common/AlertBanner';

interface SaOverviewData {
  cards: {
    newRequests: number;
    pendingReview: number;
    awaitingStudentAction: number;
    referredCases: number;
    completedTasks: number;
  };
  queue: Array<{
    task_id: number;
    reference_number: string;
    student_id_number: string;
    full_name: string;
    due_date: string;
    status: string;
  }>;
  referrals: Array<{
    task_id: number;
    reference_number: string;
    full_name: string;
    student_id_number: string;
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

export function StudentAffairsOverviewPage() {
  const [data, setData] = useState<SaOverviewData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    apiRequest<SaOverviewData>('/api/student-affairs/overview')
      .then(setData)
      .catch((err) => setError(err instanceof Error ? err.message : 'Failed to load Student Affairs overview'))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingState label="Loading Student Affairs dashboard..." />;
  if (error || !data) return <AlertBanner variant="error" message={error || 'Unable to load overview'} />;

  const { cards, queue, referrals, recentDecisions } = data;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Student Affairs Dashboard</h1>
        <p className="text-sm text-slate-500">
          Process student-affairs clearance tasks while keeping confidential internal notes restricted.
        </p>
      </div>

      {/* 5 Overview Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
        <StatCard title="New Requests" value={cards.newRequests} icon={<Inbox className="h-5 w-5" />} accent="blue" />
        <StatCard title="Pending Review" value={cards.pendingReview} icon={<Clock className="h-5 w-5" />} accent={cards.pendingReview > 0 ? 'amber' : 'green'} />
        <StatCard title="Awaiting Student Action" value={cards.awaitingStudentAction} icon={<AlertTriangle className="h-5 w-5" />} accent="amber" />
        <StatCard title="Referred Cases" value={cards.referredCases} icon={<Forward className="h-5 w-5" />} accent={cards.referredCases > 0 ? 'rose' : 'slate'} />
        <StatCard title="Completed Tasks" value={cards.completedTasks} icon={<CheckCircle2 className="h-5 w-5" />} accent="green" />
      </div>

      {/* Assigned Task Queue */}
      <section className="rounded-xl border border-slate-200 bg-white p-5">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold text-slate-900">Assigned Task Queue</h2>
          <Link to="/student-affairs/pending" className="text-xs font-semibold text-eu-green hover:underline">
            Review all
          </Link>
        </div>
        <div className="mt-3">
          {queue.length === 0 ? (
            <EmptyState title="No Student Affairs tasks" description="Assigned clearance tasks will appear here." />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs sm:text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-xs text-slate-500">
                    <th className="py-2 pr-3">Student</th>
                    <th className="py-2 pr-3">Clearance Ref</th>
                    <th className="py-2 pr-3">Due Date</th>
                    <th className="py-2 pr-3">Status</th>
                    <th className="py-2 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {queue.map((q) => (
                    <tr key={q.task_id}>
                      <td className="py-2.5 pr-3 font-medium">{q.full_name} ({q.student_id_number})</td>
                      <td className="py-2.5 pr-3 font-mono text-xs">{q.reference_number}</td>
                      <td className="py-2.5 pr-3 text-xs text-slate-500">{q.due_date}</td>
                      <td className="py-2.5 pr-3"><StatusBadge status={q.status} /></td>
                      <td className="py-2.5 text-right">
                        <Link
                          to={`/student-affairs/pending?taskId=${q.task_id}`}
                          className="inline-flex items-center gap-1 rounded-lg bg-eu-green px-3 py-1.5 text-xs font-semibold text-white hover:bg-eu-green-dark"
                        >
                          Review <ArrowRight className="h-3.5 w-3.5" />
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
            <h2 className="text-base font-semibold text-slate-900">Referral & Escalation Queue</h2>
            <Link to="/student-affairs/referrals" className="text-xs font-semibold text-eu-green hover:underline">Open referrals</Link>
          </div>
          <div className="mt-3">
            {referrals.length === 0 ? (
              <EmptyState title="No referred cases" description="Escalated or referred student-affairs cases will appear here." />
            ) : (
              <div className="space-y-2 text-xs">
                {referrals.map((r) => (
                  <div key={r.task_id} className="flex items-center justify-between rounded-lg border border-indigo-200 bg-indigo-50 p-3">
                    <span className="font-semibold text-indigo-900">{r.full_name} ({r.reference_number})</span>
                    <StatusBadge status="Referred" />
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-5">
          <h2 className="text-base font-semibold text-slate-900">Recent Decisions</h2>
          <div className="mt-3">
            {recentDecisions.length === 0 ? (
              <EmptyState title="No recent decisions" description="Completed Student Affairs decisions will appear here." />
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
    </div>
  );
}

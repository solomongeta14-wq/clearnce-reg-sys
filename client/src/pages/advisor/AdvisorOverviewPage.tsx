import { useEffect, useState } from 'react';
import { Link, useOutletContext } from 'react-router-dom';
import {
  Users,
  UserCheck,
  ClipboardCheck,
  CheckCircle2,
  RotateCcw,
  Clock,
  Calendar,
  ArrowRight
} from 'lucide-react';
import { apiRequest } from '../../api/client';
import type { AdvisorOutletContext } from '../../components/advisor/AdvisorShell';
import { StatCard } from '../../components/common/StatCard';
import { StatusBadge } from '../../components/common/StatusBadge';
import { LoadingState } from '../../components/common/LoadingState';
import { EmptyState } from '../../components/common/EmptyState';
import { AlertBanner } from '../../components/common/AlertBanner';

interface AdvisorOverviewData {
  cards: {
    assignedAdvisees: number;
    studentsAwaitingAdvising: number;
    pendingCourseApprovals: number;
    approvedThisSemester: number;
    returnedRegistrations: number;
  };
  pendingQueue: Array<{
    id: number;
    student_id_number: string;
    full_name: string;
    program: string;
    year_of_study: number;
    registration_id: number;
    reference_number: string;
    registration_status: string;
    submitted_at: string;
  }>;
  advisees: Array<{
    id: number;
    student_id_number: string;
    full_name: string;
    program: string;
    year_of_study: number;
    academic_status: string;
    registration_status: string | null;
  }>;
  recentActivity: Array<{
    id: number;
    full_name: string;
    student_id_number: string;
    description: string;
    reference_number: string | null;
    created_at: string;
  }>;
  deadlines: Array<{ id: string; task: string; endDate: string }>;
}

export function AdvisorOverviewPage() {
  const { selectedTermId } = useOutletContext<AdvisorOutletContext>();
  const [data, setData] = useState<AdvisorOverviewData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setLoading(true);
    apiRequest<AdvisorOverviewData>(
      `/api/advisor/overview${selectedTermId ? `?termId=${selectedTermId}` : ''}`
    )
      .then(setData)
      .catch((err) => setError(err instanceof Error ? err.message : 'Failed to load advisor overview'))
      .finally(() => setLoading(false));
  }, [selectedTermId]);

  if (loading) return <LoadingState label="Loading advisor workspace..." />;
  if (error || !data) return <AlertBanner variant="error" message={error || 'Unable to load overview'} />;

  const { cards, pendingQueue, advisees, recentActivity, deadlines } = data;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Academic Advisor Dashboard</h1>
        <p className="text-sm text-slate-500">
          Review assigned advisees, validate course selections, and process registration recommendations.
        </p>
      </div>

      {/* 5 Dashboard Overview Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
        <StatCard
          title="Assigned Advisees"
          value={cards.assignedAdvisees}
          icon={<Users className="h-5 w-5" />}
          accent="green"
        />
        <StatCard
          title="Awaiting Advising"
          value={cards.studentsAwaitingAdvising}
          icon={<UserCheck className="h-5 w-5" />}
          accent="slate"
        />
        <StatCard
          title="Pending Course Approvals"
          value={cards.pendingCourseApprovals}
          icon={<ClipboardCheck className="h-5 w-5" />}
          accent={cards.pendingCourseApprovals > 0 ? 'amber' : 'green'}
        />
        <StatCard
          title="Approved This Semester"
          value={cards.approvedThisSemester}
          icon={<CheckCircle2 className="h-5 w-5" />}
          accent="blue"
        />
        <StatCard
          title="Returned for Correction"
          value={cards.returnedRegistrations}
          icon={<RotateCcw className="h-5 w-5" />}
          accent={cards.returnedRegistrations > 0 ? 'rose' : 'slate'}
        />
      </div>

      {/* Pending Approval Queue */}
      <section className="rounded-xl border border-slate-200 bg-white p-5">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold text-slate-900">Pending Approval Queue</h2>
          <Link to="/advisor/approvals" className="text-xs font-semibold text-eu-green hover:underline">
            Open full queue
          </Link>
        </div>
        <div className="mt-4">
          {pendingQueue.length === 0 ? (
            <EmptyState
              title="No registrations pending review"
              description="Submitted course registrations from your assigned advisees will appear here."
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs sm:text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-xs text-slate-500">
                    <th className="py-2 pr-3">Student ID</th>
                    <th className="py-2 pr-3">Name</th>
                    <th className="py-2 pr-3">Program</th>
                    <th className="py-2 pr-3">Submitted</th>
                    <th className="py-2 pr-3">Status</th>
                    <th className="py-2 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {pendingQueue.map((item) => (
                    <tr key={item.id}>
                      <td className="py-2.5 pr-3 font-mono font-semibold">{item.student_id_number}</td>
                      <td className="py-2.5 pr-3 font-medium text-slate-900">{item.full_name}</td>
                      <td className="py-2.5 pr-3 text-slate-600">{item.program}</td>
                      <td className="py-2.5 pr-3 text-xs text-slate-500">{item.submitted_at || '—'}</td>
                      <td className="py-2.5 pr-3"><StatusBadge status={item.registration_status} /></td>
                      <td className="py-2.5 text-right">
                        <Link
                          to={`/advisor/approvals?studentId=${item.id}`}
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
        {/* Advisee List */}
        <section className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-900">My Advisees</h2>
            <Link to="/advisor/advisees" className="text-xs font-semibold text-eu-green hover:underline">
              View all
            </Link>
          </div>
          <div className="mt-3">
            {advisees.length === 0 ? (
              <EmptyState title="No assigned advisees" description="Students assigned to you will appear here." />
            ) : (
              <div className="divide-y divide-slate-100">
                {advisees.map((a) => (
                  <div key={a.id} className="flex items-center justify-between gap-2 py-2.5 text-xs">
                    <div>
                      <p className="font-semibold text-slate-900">
                        {a.full_name} <span className="font-mono text-slate-500">({a.student_id_number})</span>
                      </p>
                      <p className="text-slate-500">{a.program} • Year {a.year_of_study}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <StatusBadge status={a.academic_status} />
                      <Link
                        to={`/advisor/records?studentId=${a.id}`}
                        className="rounded border border-slate-200 px-2 py-1 font-medium text-eu-green hover:bg-emerald-50"
                      >
                        Snapshot
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* Recent Advising Activity & Deadlines */}
        <div className="space-y-6">
          <section className="rounded-xl border border-slate-200 bg-white p-5">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-slate-900">Recent Advising Activity</h2>
              <Clock className="h-4 w-4 text-slate-400" />
            </div>
            <div className="mt-3">
              {recentActivity.length === 0 ? (
                <EmptyState title="No recent activity" description="Advisee registration and advising events will appear here." />
              ) : (
                <ul className="divide-y divide-slate-100 text-xs">
                  {recentActivity.map((act) => (
                    <li key={act.id} className="py-2">
                      <p className="font-medium text-slate-800">
                        <span className="font-semibold">{act.full_name}:</span> {act.description}
                      </p>
                      <p className="mt-0.5 text-slate-400">{act.created_at}</p>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </section>

          <section className="rounded-xl border border-slate-200 bg-white p-5">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-slate-900">Upcoming Registration Deadlines</h2>
              <Calendar className="h-4 w-4 text-slate-400" />
            </div>
            <div className="mt-3 divide-y divide-slate-100 text-sm">
              {deadlines.length === 0 ? (
                <EmptyState title="No configured deadlines" description="No deadlines set for the selected term." />
              ) : (
                deadlines.map((d) => (
                  <div key={d.id} className="flex items-center justify-between py-2 text-xs">
                    <span className="font-medium text-slate-800">{d.task}</span>
                    <span className="text-slate-500">Due {d.endDate}</span>
                  </div>
                ))
              )}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}

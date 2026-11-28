import { useEffect, useState } from 'react';
import { Link, useOutletContext } from 'react-router-dom';
import {
  Users,
  CheckCircle2,
  UserX,
  ClipboardCheck,
  ShieldAlert,
  ArrowRight,
  Calendar,
  Megaphone
} from 'lucide-react';
import { apiRequest } from '../../api/client';
import type { DepartmentOutletContext } from '../../components/department/DepartmentShell';
import { StatCard } from '../../components/common/StatCard';
import { StatusBadge } from '../../components/common/StatusBadge';
import { LoadingState } from '../../components/common/LoadingState';
import { EmptyState } from '../../components/common/EmptyState';
import { AlertBanner } from '../../components/common/AlertBanner';

interface DeptOverviewData {
  department: string;
  campus: string;
  cards: {
    totalActiveStudents: number;
    registeredThisSemester: number;
    notYetRegistered: number;
    awaitingDepartmentAction: number;
    graduatingOpenClearance: number;
  };
  approvalQueue: Array<{
    id: number;
    student_id_number: string;
    full_name: string;
    program: string;
    year_of_study: number;
    credit_load: number;
    advisor_decision: string | null;
    registration_status: string;
  }>;
  distribution: Array<{
    program: string;
    year_of_study: number;
    academic_status: string;
    count: number;
  }>;
  offerings: Array<{
    section_id: number;
    code: string;
    title: string;
    section_name: string;
    capacity: number;
    enrolled_count: number;
  }>;
  clearanceReviews: Array<{
    id: number;
    reference_number: string;
    full_name: string;
    student_id_number: string;
    lab_status: string;
    action_needed: string;
  }>;
  recentDecisions: Array<{
    reference_number: string;
    full_name: string;
    dept_decision: string;
    dept_decided_at: string;
  }>;
  deadlines: Array<{ id: string; task: string; endDate: string }>;
  announcements: Array<{ id: number; title: string; body: string }>;
}

export function DepartmentOverviewPage() {
  const { selectedTermId } = useOutletContext<DepartmentOutletContext>();
  const [data, setData] = useState<DeptOverviewData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setLoading(true);
    apiRequest<DeptOverviewData>(
      `/api/department/overview${selectedTermId ? `?termId=${selectedTermId}` : ''}`
    )
      .then(setData)
      .catch((err) => setError(err instanceof Error ? err.message : 'Failed to load department overview'))
      .finally(() => setLoading(false));
  }, [selectedTermId]);

  if (loading) return <LoadingState label="Loading department dashboard..." />;
  if (error || !data) return <AlertBanner variant="error" message={error || 'Unable to load overview'} />;

  const { cards, approvalQueue, distribution, offerings, clearanceReviews, recentDecisions, deadlines, announcements } = data;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">{data.department} Dashboard</h1>
        <p className="text-sm text-slate-500">
          {data.campus} • Monitor departmental students, course offerings, registrations, and clearance verification.
        </p>
      </div>

      {/* 5 Overview Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
        <StatCard title="Active Dept Students" value={cards.totalActiveStudents} icon={<Users className="h-5 w-5" />} accent="green" />
        <StatCard title="Registered This Semester" value={cards.registeredThisSemester} icon={<CheckCircle2 className="h-5 w-5" />} accent="blue" />
        <StatCard title="Not Yet Registered" value={cards.notYetRegistered} icon={<UserX className="h-5 w-5" />} accent="slate" />
        <StatCard
          title="Awaiting Dept Action"
          value={cards.awaitingDepartmentAction}
          icon={<ClipboardCheck className="h-5 w-5" />}
          accent={cards.awaitingDepartmentAction > 0 ? 'amber' : 'green'}
        />
        <StatCard
          title="Graduating Open Clearance"
          value={cards.graduatingOpenClearance}
          icon={<ShieldAlert className="h-5 w-5" />}
          accent={cards.graduatingOpenClearance > 0 ? 'amber' : 'slate'}
        />
      </div>

      {/* 1. Registration Approval Queue */}
      <section className="rounded-xl border border-slate-200 bg-white p-5">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold text-slate-900">Registration Approval Queue</h2>
          <Link to="/department/approvals" className="text-xs font-semibold text-eu-green hover:underline">
            Manage approvals
          </Link>
        </div>
        <div className="mt-3">
          {approvalQueue.length === 0 ? (
            <EmptyState title="No registrations awaiting department action" description="Advisor-recommended registrations will appear here." />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs sm:text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-xs text-slate-500">
                    <th className="py-2 pr-3">Student</th>
                    <th className="py-2 pr-3">Program</th>
                    <th className="py-2 pr-3">Level</th>
                    <th className="py-2 pr-3">Credit Load</th>
                    <th className="py-2 pr-3">Advisor Decision</th>
                    <th className="py-2 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {approvalQueue.map((q) => (
                    <tr key={q.id}>
                      <td className="py-2.5 pr-3 font-medium">{q.full_name} ({q.student_id_number})</td>
                      <td className="py-2.5 pr-3 text-slate-600">{q.program}</td>
                      <td className="py-2.5 pr-3">Year {q.year_of_study}</td>
                      <td className="py-2.5 pr-3 font-semibold">{q.credit_load} Cr</td>
                      <td className="py-2.5 pr-3"><StatusBadge status={q.advisor_decision || 'Recommended'} /></td>
                      <td className="py-2.5 text-right">
                        <Link
                          to="/department/approvals"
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
        {/* 2. Student Distribution */}
        <section className="rounded-xl border border-slate-200 bg-white p-5">
          <h2 className="text-base font-semibold text-slate-900">Student Distribution</h2>
          <div className="mt-3">
            {distribution.length === 0 ? (
              <EmptyState title="No student distribution data" description="No active students found in this department." />
            ) : (
              <div className="divide-y divide-slate-100 text-xs">
                {distribution.map((d, idx) => (
                  <div key={idx} className="flex items-center justify-between py-2.5">
                    <div>
                      <p className="font-semibold text-slate-800">{d.program} • Year {d.year_of_study}</p>
                      <p className="text-slate-500">{d.academic_status}</p>
                    </div>
                    <span className="rounded-full bg-slate-100 px-2.5 py-0.5 font-bold text-slate-800">{d.count}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* 3. Course Offering Overview */}
        <section className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-900">Course Offering Overview</h2>
            <Link to="/department/offerings" className="text-xs font-semibold text-eu-green hover:underline">
              Manage offerings
            </Link>
          </div>
          <div className="mt-3">
            {offerings.length === 0 ? (
              <EmptyState title="No course offerings" description="No sections scheduled for this department in the selected term." />
            ) : (
              <div className="divide-y divide-slate-100 text-xs">
                {offerings.slice(0, 6).map((o) => (
                  <div key={o.section_id} className="flex items-center justify-between py-2.5">
                    <div>
                      <p className="font-semibold text-slate-800">{o.code} ({o.section_name})</p>
                      <p className="text-slate-500">{o.title}</p>
                    </div>
                    <span className="font-mono font-semibold text-slate-700">
                      {o.enrolled_count}/{o.capacity}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* 4. Clearance Cases Requiring Verification */}
        <section className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-900">Clearance Cases Requiring Verification</h2>
            <Link to="/department/clearance" className="text-xs font-semibold text-eu-green hover:underline">
              Open reviews
            </Link>
          </div>
          <div className="mt-3">
            {clearanceReviews.length === 0 ? (
              <EmptyState title="No open clearance cases" description="Department clearance verification requests will appear here." />
            ) : (
              <div className="space-y-2">
                {clearanceReviews.map((c) => (
                  <div key={c.id} className="flex items-center justify-between rounded-lg border border-slate-100 bg-slate-50 p-3 text-xs">
                    <div>
                      <p className="font-semibold text-slate-900">{c.full_name} ({c.student_id_number})</p>
                      <p className="text-slate-500">{c.reference_number} • {c.action_needed}</p>
                    </div>
                    <StatusBadge status={c.lab_status || 'Pending'} />
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* 5. Recent Decisions, Deadlines & Announcements */}
        <section className="space-y-4 rounded-xl border border-slate-200 bg-white p-5">
          <h2 className="text-base font-semibold text-slate-900">Recent Decisions, Deadlines & Notices</h2>
          {recentDecisions.length > 0 && (
            <div className="space-y-1.5 text-xs">
              {recentDecisions.map((r) => (
                <div key={r.reference_number} className="flex items-center justify-between rounded bg-slate-50 px-2.5 py-1.5">
                  <span>{r.full_name} ({r.reference_number})</span>
                  <StatusBadge status={r.dept_decision} />
                </div>
              ))}
            </div>
          )}
          <div className="border-t border-slate-100 pt-3">
            <p className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-slate-700">
              <Calendar className="h-3.5 w-3.5 text-eu-green" /> Upcoming Deadlines
            </p>
            {deadlines.map((d) => (
              <div key={d.id} className="flex justify-between py-1 text-xs text-slate-600">
                <span>{d.task}</span>
                <span>Due {d.endDate}</span>
              </div>
            ))}
          </div>
          <div className="border-t border-slate-100 pt-3">
            <p className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-slate-700">
              <Megaphone className="h-3.5 w-3.5 text-eu-green" /> Announcements
            </p>
            {announcements.map((a) => (
              <div key={a.id} className="py-1 text-xs">
                <p className="font-semibold text-slate-800">{a.title}</p>
                <p className="text-slate-500">{a.body}</p>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}

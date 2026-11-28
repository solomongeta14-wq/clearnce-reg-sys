import { useEffect, useState } from 'react';
import { Link, useOutletContext } from 'react-router-dom';
import {
  Users,
  UserPlus,
  CheckCircle2,
  ClipboardCheck,
  GraduationCap,
  ShieldCheck,
  ArrowRight,
  History
} from 'lucide-react';
import { apiRequest } from '../../api/client';
import type { RegistrarOutletContext } from '../../components/registrar/RegistrarShell';
import { StatCard } from '../../components/common/StatCard';
import { StatusBadge } from '../../components/common/StatusBadge';
import { LoadingState } from '../../components/common/LoadingState';
import { EmptyState } from '../../components/common/EmptyState';
import { AlertBanner } from '../../components/common/AlertBanner';

interface RegistrarOverviewData {
  cards: {
    totalActiveStudents: number;
    pendingOnboarding: number;
    registeredThisSemester: number;
    pendingRegistrationApprovals: number;
    eligibleForGraduationReview: number;
    clearanceAwaitingRegistrar: number;
  };
  registrationProgress: Array<{
    faculty: string;
    department: string;
    program: string;
    total_students: number;
    approved_count: number;
    pending_count: number;
  }>;
  pendingQueue: Array<{
    id: number;
    reference_number: string;
    status: string;
    student_id_number: string;
    full_name: string;
    department: string;
  }>;
  admissionsSummary: Array<{ verification_status: string; count: number }>;
  clearanceByOffice: Array<{
    office_code: string;
    office_name: string;
    approved_count: number;
    pending_count: number;
    query_count: number;
  }>;
  graduationQueue: Array<{
    id: number;
    student_id_number: string;
    full_name: string;
    department: string;
    cgpa: number;
    graduation_status: string;
  }>;
  recentEvents: Array<{
    id: number;
    actor_username: string;
    action_type: string;
    reason: string | null;
    created_at: string;
  }>;
}

export function RegistrarOverviewPage() {
  const { selectedTermId } = useOutletContext<RegistrarOutletContext>();
  const [data, setData] = useState<RegistrarOverviewData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setLoading(true);
    apiRequest<RegistrarOverviewData>(
      `/api/registrar/overview${selectedTermId ? `?termId=${selectedTermId}` : ''}`
    )
      .then(setData)
      .catch((err) => setError(err instanceof Error ? err.message : 'Failed to load overview'))
      .finally(() => setLoading(false));
  }, [selectedTermId]);

  if (loading) return <LoadingState label="Loading registrar overview..." />;
  if (error || !data) return <AlertBanner variant="error" message={error || 'Unable to load overview'} />;

  const { cards, registrationProgress, pendingQueue, admissionsSummary, clearanceByOffice, graduationQueue, recentEvents } = data;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Registrar Dashboard</h1>
        <p className="text-sm text-slate-500">
          Central oversight of student records, admissions onboarding, registration approvals, and clearance certification.
        </p>
      </div>

      {/* 6 Overview Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <StatCard title="Total Active Students" value={cards.totalActiveStudents} icon={<Users className="h-5 w-5" />} accent="green" />
        <StatCard title="Awaiting Onboarding" value={cards.pendingOnboarding} icon={<UserPlus className="h-5 w-5" />} accent={cards.pendingOnboarding > 0 ? 'amber' : 'slate'} />
        <StatCard title="Registered This Semester" value={cards.registeredThisSemester} icon={<CheckCircle2 className="h-5 w-5" />} accent="blue" />
        <StatCard title="Pending Registration Approvals" value={cards.pendingRegistrationApprovals} icon={<ClipboardCheck className="h-5 w-5" />} accent={cards.pendingRegistrationApprovals > 0 ? 'amber' : 'green'} />
        <StatCard title="Eligible for Graduation Review" value={cards.eligibleForGraduationReview} icon={<GraduationCap className="h-5 w-5" />} accent="blue" />
        <StatCard title="Clearance Awaiting Registrar" value={cards.clearanceAwaitingRegistrar} icon={<ShieldCheck className="h-5 w-5" />} accent={cards.clearanceAwaitingRegistrar > 0 ? 'amber' : 'slate'} />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* 1. Registration Progress by College/Dept/Program */}
        <section className="rounded-xl border border-slate-200 bg-white p-5">
          <h2 className="text-base font-semibold text-slate-900">Registration Progress by Department</h2>
          <div className="mt-3 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500">
                  <th className="py-2 pr-2">Department / Program</th>
                  <th className="py-2 pr-2">Total</th>
                  <th className="py-2 pr-2">Approved</th>
                  <th className="py-2">Pending</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {registrationProgress.map((r, i) => (
                  <tr key={i}>
                    <td className="py-2 pr-2">
                      <p className="font-semibold text-slate-800">{r.department}</p>
                      <p className="text-[11px] text-slate-500">{r.program}</p>
                    </td>
                    <td className="py-2 pr-2">{r.total_students}</td>
                    <td className="py-2 pr-2 font-semibold text-emerald-700">{r.approved_count}</td>
                    <td className="py-2 font-semibold text-amber-700">{r.pending_count}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* 2. Pending Registration & Exception Queue */}
        <section className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-900">Pending Registration Queue</h2>
            <Link to="/registrar/approvals" className="inline-flex items-center gap-1 text-xs font-semibold text-eu-green hover:underline">
              Open queue <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          <div className="mt-3">
            {pendingQueue.length === 0 ? (
              <EmptyState title="No pending registrations" description="Registrations awaiting registrar action will appear here." />
            ) : (
              <div className="divide-y divide-slate-100 text-xs">
                {pendingQueue.map((q) => (
                  <div key={q.id} className="flex items-center justify-between py-2.5">
                    <div>
                      <p className="font-semibold text-slate-900">{q.full_name} ({q.student_id_number})</p>
                      <p className="text-slate-500">{q.reference_number} • {q.department}</p>
                    </div>
                    <StatusBadge status={q.status} />
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* 3. Admission / Onboarding Summary */}
        <section className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-900">Admissions / Onboarding Summary</h2>
            <Link to="/registrar/admissions" className="text-xs font-semibold text-eu-green hover:underline">Manage</Link>
          </div>
          <div className="mt-3 grid grid-cols-3 gap-3 text-center text-xs">
            {admissionsSummary.map((a) => (
              <div key={a.verification_status} className="rounded-lg bg-slate-50 p-3">
                <p className="text-lg font-bold text-slate-900">{a.count}</p>
                <p className="text-slate-500">{a.verification_status}</p>
              </div>
            ))}
          </div>
        </section>

        {/* 4. Clearance Overview by Office */}
        <section className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-900">Clearance Overview by Office</h2>
            <Link to="/registrar/clearance" className="text-xs font-semibold text-eu-green hover:underline">View cases</Link>
          </div>
          <div className="mt-3 divide-y divide-slate-100 text-xs">
            {clearanceByOffice.map((o) => (
              <div key={o.office_code} className="flex items-center justify-between py-2">
                <span className="font-medium text-slate-800">{o.office_name}</span>
                <div className="flex gap-3">
                  <span className="text-emerald-700 font-semibold">{o.approved_count} Cleared</span>
                  <span className="text-amber-700 font-semibold">{o.pending_count} Pending</span>
                  {o.query_count > 0 && <span className="text-rose-700 font-semibold">{o.query_count} Query</span>}
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* 5. Graduation Eligibility Review Queue */}
        <section className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-900">Graduation Eligibility Queue</h2>
            <Link to="/registrar/graduation" className="text-xs font-semibold text-eu-green hover:underline">Review</Link>
          </div>
          <div className="mt-3">
            {graduationQueue.length === 0 ? (
              <EmptyState title="No graduation candidates" description="Eligible graduating students will appear here." />
            ) : (
              <div className="divide-y divide-slate-100 text-xs">
                {graduationQueue.map((g) => (
                  <div key={g.id} className="flex items-center justify-between py-2.5">
                    <div>
                      <p className="font-semibold text-slate-900">{g.full_name} ({g.student_id_number})</p>
                      <p className="text-slate-500">{g.department} • CGPA {g.cgpa.toFixed(2)}</p>
                    </div>
                    <StatusBadge status={g.graduation_status} />
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* 6. Recent Audit & Workflow Events */}
        <section className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-900">Recent Workflow & Audit Events</h2>
            <History className="h-4 w-4 text-slate-400" />
          </div>
          <div className="mt-3 divide-y divide-slate-100 text-xs">
            {recentEvents.map((e) => (
              <div key={e.id} className="py-2">
                <p className="font-medium text-slate-800">
                  <span className="font-semibold">{e.actor_username}:</span> {e.reason || e.action_type}
                </p>
                <p className="text-[11px] text-slate-400">{e.created_at}</p>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}

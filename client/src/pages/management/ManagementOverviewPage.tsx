import { useEffect, useState } from 'react';
import { useOutletContext, Link } from 'react-router-dom';
import {
  Users,
  CheckCircle2,
  UserX,
  FolderClock,
  Award,
  Clock,
  AlertTriangle,
  Info,
  ArrowRight,
} from 'lucide-react';
import { apiRequest } from '../../api/client';
import { StatCard } from '../../components/common/StatCard';
import { LoadingState } from '../../components/common/LoadingState';
import { AlertBanner } from '../../components/common/AlertBanner';
import type { ManagementOutletContext } from '../../components/management/ManagementShell';

interface OverviewResponse {
  reportingPeriod: string;
  lastUpdatedAt: string;
  metricDefinitions: {
    registrationCompletionRate: string;
    avgClearanceProcessingHours: string;
  };
  cards: {
    totalActiveStudents: number;
    registrationCompletionRate: number;
    studentsNotYetRegistered: number;
    openClearanceCases: number;
    completedClearances: number;
    avgClearanceProcessingHours: number | null;
  };
  registrationProgress: Array<{
    faculty: string;
    department: string;
    program: string;
    admission_type: string;
    total_students: number;
    approved_count: number;
    in_review_count: number;
  }>;
  clearanceByOffice: Array<{
    office_code: string;
    office_name: string;
    approved_count: number;
    pending_count: number;
    query_count: number;
    referred_count: number;
  }>;
  graduationPipeline: Array<{
    graduation_status: string;
    count: number;
  }>;
  finalCertificatesIssued: number;
  bottlenecks: Array<{
    office_name: string;
    stalled_count: number;
  }>;
}

export function ManagementOverviewPage() {
  const { buildQuery } = useOutletContext<ManagementOutletContext>();
  const [data, setData] = useState<OverviewResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    setLoading(true);
    setError('');
    apiRequest<OverviewResponse>(`/api/management/overview${buildQuery()}`)
      .then(setData)
      .catch((err) => setError(err instanceof Error ? err.message : 'Failed to load executive overview'))
      .finally(() => setLoading(false));
  }, [buildQuery]);

  if (loading) return <LoadingState label="Loading executive overview..." />;
  if (error) return <AlertBanner variant="error" title="Error" message={error} />;
  if (!data) return null;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Executive Overview</h1>
          <p className="mt-1 text-sm text-slate-600">
            Aggregated, de-identified institutional KPIs for {data.reportingPeriod}
          </p>
        </div>
        <div className="text-xs text-slate-500">
          Last updated: {new Date(data.lastUpdatedAt).toLocaleString()}
        </div>
      </div>

      {/* 6 Executive KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <StatCard
          title="Total Active Students"
          value={data.cards.totalActiveStudents}
          icon={<Users className="h-5 w-5" />}
          accent="blue"
        />
        <StatCard
          title="Registration Completion Rate"
          value={`${data.cards.registrationCompletionRate}%`}
          icon={<CheckCircle2 className="h-5 w-5" />}
          accent="green"
        />
        <StatCard
          title="Students Not Yet Registered"
          value={data.cards.studentsNotYetRegistered}
          icon={<UserX className="h-5 w-5" />}
          accent="amber"
        />
        <StatCard
          title="Open Clearance Cases"
          value={data.cards.openClearanceCases}
          icon={<FolderClock className="h-5 w-5" />}
          accent="slate"
        />
        <StatCard
          title="Completed Clearances"
          value={data.cards.completedClearances}
          icon={<Award className="h-5 w-5" />}
          accent="green"
        />
        <StatCard
          title="Avg Clearance Processing Time"
          value={
            data.cards.avgClearanceProcessingHours !== null
              ? `${data.cards.avgClearanceProcessingHours} hrs`
              : 'N/A'
          }
          icon={<Clock className="h-5 w-5" />}
          accent="blue"
        />
      </div>

      {/* Metric Definitions */}
      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="flex items-start gap-2.5 text-xs text-slate-600">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
          <div className="space-y-1">
            <p>
              <strong>Registration Completion Rate:</strong> {data.metricDefinitions.registrationCompletionRate}
            </p>
            <p>
              <strong>Avg Clearance Processing Time:</strong> {data.metricDefinitions.avgClearanceProcessingHours}
            </p>
          </div>
        </div>
      </div>

      {/* Registration Progress by College / Department / Program / Modality */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Registration Progress by College, Department, Program & Modality
            </h2>
            <p className="text-xs text-slate-500">De-identified unit-level completion counts</p>
          </div>
          <Link
            to="/management/registration"
            className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 hover:text-emerald-800"
          >
            Full Registration Analytics <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200 text-sm">
            <thead className="bg-slate-50 text-left text-xs font-semibold uppercase text-slate-600">
              <tr>
                <th className="px-3 py-2.5">College / Faculty</th>
                <th className="px-3 py-2.5">Department</th>
                <th className="px-3 py-2.5">Program</th>
                <th className="px-3 py-2.5">Modality</th>
                <th className="px-3 py-2.5 text-right">Total</th>
                <th className="px-3 py-2.5 text-right">Approved</th>
                <th className="px-3 py-2.5 text-right">In Review</th>
                <th className="px-3 py-2.5 text-right">Rate</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {data.registrationProgress.map((row, idx) => {
                const rate = row.total_students
                  ? Math.round((row.approved_count / row.total_students) * 100)
                  : 0;
                return (
                  <tr key={idx} className="hover:bg-slate-50">
                    <td className="px-3 py-2.5 font-medium text-slate-800">{row.faculty}</td>
                    <td className="px-3 py-2.5 text-slate-700">{row.department}</td>
                    <td className="px-3 py-2.5 text-slate-600">{row.program}</td>
                    <td className="px-3 py-2.5 text-slate-600">{row.admission_type}</td>
                    <td className="px-3 py-2.5 text-right font-medium">{row.total_students}</td>
                    <td className="px-3 py-2.5 text-right text-emerald-700">{row.approved_count}</td>
                    <td className="px-3 py-2.5 text-right text-amber-700">{row.in_review_count}</td>
                    <td className="px-3 py-2.5 text-right font-semibold">{rate}%</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Clearance Distribution by Office & Bottlenecks */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold text-slate-900">Clearance Case Distribution by Office</h2>
              <p className="text-xs text-slate-500">Task status breakdown across clearance offices</p>
            </div>
            <Link
              to="/management/performance"
              className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 hover:text-emerald-800"
            >
              Office Performance <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-sm">
              <thead className="bg-slate-50 text-left text-xs font-semibold uppercase text-slate-600">
                <tr>
                  <th className="px-3 py-2.5">Office</th>
                  <th className="px-3 py-2.5 text-right">Approved</th>
                  <th className="px-3 py-2.5 text-right">Pending</th>
                  <th className="px-3 py-2.5 text-right">Query</th>
                  <th className="px-3 py-2.5 text-right">Referred</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.clearanceByOffice.map((o) => (
                  <tr key={o.office_code} className="hover:bg-slate-50">
                    <td className="px-3 py-2.5 font-medium text-slate-800">{o.office_name}</td>
                    <td className="px-3 py-2.5 text-right text-emerald-700">{o.approved_count}</td>
                    <td className="px-3 py-2.5 text-right text-amber-700">{o.pending_count}</td>
                    <td className="px-3 py-2.5 text-right text-rose-700">{o.query_count}</td>
                    <td className="px-3 py-2.5 text-right text-indigo-700">{o.referred_count}</td>
                  </tr>
                ))}
                {data.clearanceByOffice.length === 0 && (
                  <tr>
                    <td colSpan={5} className="px-3 py-6 text-center text-xs text-slate-500">
                      No clearance office tasks recorded for this filter.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className="space-y-6">
          {/* Graduation Pipeline */}
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="text-base font-semibold text-slate-900">Graduation Clearance Pipeline</h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Final Certificates Issued: <strong className="text-slate-900">{data.finalCertificatesIssued}</strong>
            </p>
            <div className="mt-4 space-y-2.5">
              {data.graduationPipeline.map((g) => (
                <div
                  key={g.graduation_status}
                  className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2 text-sm"
                >
                  <span className="font-medium text-slate-700">{g.graduation_status}</span>
                  <span className="font-semibold text-slate-900">{g.count}</span>
                </div>
              ))}
              {data.graduationPipeline.length === 0 && (
                <p className="text-xs text-slate-500">No graduating cohort records in scope.</p>
              )}
            </div>
          </div>

          {/* Bottlenecks */}
          <div className="rounded-xl border border-amber-200 bg-amber-50/60 p-5 shadow-sm">
            <div className="flex items-center gap-2 text-amber-900">
              <AlertTriangle className="h-4 w-4 text-amber-600" />
              <h2 className="text-base font-semibold">Exceptions & Bottlenecks</h2>
            </div>
            <div className="mt-3 space-y-2">
              {data.bottlenecks.map((b) => (
                <div
                  key={b.office_name}
                  className="flex items-center justify-between rounded-lg bg-white px-3 py-2 text-sm shadow-sm"
                >
                  <span className="font-medium text-slate-800">{b.office_name}</span>
                  <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-800">
                    {b.stalled_count} open
                  </span>
                </div>
              ))}
              {data.bottlenecks.length === 0 && (
                <p className="text-xs text-slate-600">No stalled clearance offices detected.</p>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

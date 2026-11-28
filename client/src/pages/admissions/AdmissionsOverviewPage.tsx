import { useEffect, useState } from 'react';
import { useOutletContext, Link } from 'react-router-dom';
import {
  Users,
  MailCheck,
  Clock,
  FileCheck,
  AlertCircle,
  CheckCircle2,
  AlertTriangle,
  ArrowRight,
} from 'lucide-react';
import { apiRequest } from '../../api/client';
import { StatCard } from '../../components/common/StatCard';
import { LoadingState } from '../../components/common/LoadingState';
import { AlertBanner } from '../../components/common/AlertBanner';
import { StatusBadge } from '../../components/common/StatusBadge';
import type { AdmissionsOutletContext } from '../../components/admissions/AdmissionsShell';

interface AdmissionsOverviewData {
  cards: {
    totalAdmittedRecords: number;
    invitationsSent: number;
    onboardingInProgress: number;
    documentsAwaitingVerification: number;
    correctionRequestsOpen: number;
    studentsActivated: number;
  };
  batchSummary: Array<{
    id: number;
    batch_code: string;
    intake_year: string;
    program: string;
    total_rows: number;
    valid_rows: number;
    error_rows: number;
    status: string;
  }>;
  onboardingByProgram: Array<{
    program: string;
    intake_year: string;
    admission_type: string;
    total: number;
    activated: number;
    in_progress: number;
  }>;
  documentQueue: Array<{
    id: number;
    reference_number: string;
    full_name: string;
    program: string;
    document_status: string;
  }>;
  duplicateWarnings: Array<{
    id: number;
    reference_number: string;
    full_name: string;
    email: string;
    notes: string | null;
  }>;
  correctionRequests: Array<{
    id: number;
    reference_number: string;
    full_name: string;
    fields_to_correct: string;
    reason: string;
    status: string;
  }>;
  recentlyActivated: Array<{
    id: number;
    reference_number: string;
    full_name: string;
    allocated_student_id: string | null;
    activated_at: string | null;
  }>;
  incompleteCases: Array<{
    id: number;
    reference_number: string;
    full_name: string;
    onboarding_status: string;
    document_status: string;
  }>;
}

export function AdmissionsOverviewPage() {
  const { buildQuery } = useOutletContext<AdmissionsOutletContext>();
  const [data, setData] = useState<AdmissionsOverviewData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    setLoading(true);
    setError('');
    apiRequest<AdmissionsOverviewData>(`/api/admissions/overview${buildQuery()}`)
      .then(setData)
      .catch((err) => setError(err instanceof Error ? err.message : 'Failed to load admissions overview'))
      .finally(() => setLoading(false));
  }, [buildQuery]);

  if (loading) return <LoadingState label="Loading admissions dashboard..." />;
  if (error) return <AlertBanner variant="error" title="Error" message={error} />;
  if (!data) return null;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Admissions Office Dashboard</h1>
        <p className="mt-1 text-sm text-slate-600">
          Pre-registration admitted student onboarding, document verification, and Registrar handoff
        </p>
      </div>

      {/* 6 Overview Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <StatCard
          title="Total Admitted Records"
          value={data.cards.totalAdmittedRecords}
          icon={<Users className="h-5 w-5" />}
          accent="blue"
        />
        <StatCard
          title="Invitations Sent"
          value={data.cards.invitationsSent}
          icon={<MailCheck className="h-5 w-5" />}
          accent="slate"
        />
        <StatCard
          title="Onboarding in Progress"
          value={data.cards.onboardingInProgress}
          icon={<Clock className="h-5 w-5" />}
          accent="amber"
        />
        <StatCard
          title="Documents Awaiting Verification"
          value={data.cards.documentsAwaitingVerification}
          icon={<FileCheck className="h-5 w-5" />}
          accent="amber"
        />
        <StatCard
          title="Correction Requests"
          value={data.cards.correctionRequestsOpen}
          icon={<AlertCircle className="h-5 w-5" />}
          accent="rose"
        />
        <StatCard
          title="Students Activated"
          value={data.cards.studentsActivated}
          icon={<CheckCircle2 className="h-5 w-5" />}
          accent="green"
        />
      </div>

      {/* Section 1 & 2: Batch Summary & Onboarding by Program */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-900">Admission Batch Summary</h2>
            <Link to="/admissions/batches" className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-700">
              Manage Batches <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-sm">
              <thead className="bg-slate-50 text-left text-xs font-semibold uppercase text-slate-600">
                <tr>
                  <th className="px-3 py-2">Batch</th>
                  <th className="px-3 py-2">Program</th>
                  <th className="px-3 py-2 text-right">Valid / Err</th>
                  <th className="px-3 py-2">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.batchSummary.map((b) => (
                  <tr key={b.id}>
                    <td className="px-3 py-2 font-mono text-xs text-slate-800">{b.batch_code}</td>
                    <td className="px-3 py-2 text-slate-700">{b.program}</td>
                    <td className="px-3 py-2 text-right text-xs">
                      <span className="font-semibold text-emerald-700">{b.valid_rows}</span> /{' '}
                      <span className="font-semibold text-rose-600">{b.error_rows}</span>
                    </td>
                    <td className="px-3 py-2">
                      <StatusBadge status={b.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-900">Onboarding Progress by Program & Intake</h2>
            <Link to="/admissions/onboarding" className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-700">
              View Pipeline <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-sm">
              <thead className="bg-slate-50 text-left text-xs font-semibold uppercase text-slate-600">
                <tr>
                  <th className="px-3 py-2">Program</th>
                  <th className="px-3 py-2">Modality</th>
                  <th className="px-3 py-2 text-right">Total</th>
                  <th className="px-3 py-2 text-right">Activated</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.onboardingByProgram.map((p, i) => (
                  <tr key={i}>
                    <td className="px-3 py-2 font-medium text-slate-800">{p.program}</td>
                    <td className="px-3 py-2 text-slate-600">{p.admission_type}</td>
                    <td className="px-3 py-2 text-right">{p.total}</td>
                    <td className="px-3 py-2 text-right font-semibold text-emerald-700">{p.activated}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Section 3 & 4: Document Queue & Duplicate Warnings */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-900">Document Verification Queue</h2>
            <Link to="/admissions/documents" className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-700">
              Review Queue <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          <div className="space-y-2.5">
            {data.documentQueue.map((d) => (
              <div key={d.id} className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2.5 text-sm">
                <div>
                  <p className="font-medium text-slate-800">{d.full_name}</p>
                  <p className="text-xs text-slate-500">
                    {d.reference_number} • {d.program}
                  </p>
                </div>
                <StatusBadge status={d.document_status} />
              </div>
            ))}
            {data.documentQueue.length === 0 && (
              <p className="text-xs text-slate-500">No documents awaiting verification.</p>
            )}
          </div>
        </div>

        <div className="rounded-xl border border-amber-200 bg-amber-50/50 p-5 shadow-sm">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-base font-semibold text-amber-900">
              <AlertTriangle className="h-4 w-4 text-amber-600" />
              Duplicate or Inconsistent Record Warnings
            </h2>
            <Link to="/admissions/students" className="text-xs font-semibold text-amber-800 hover:underline">
              Resolve in Admitted Students
            </Link>
          </div>
          <div className="space-y-2.5">
            {data.duplicateWarnings.map((w) => (
              <div key={w.id} className="rounded-lg bg-white p-3 text-sm shadow-sm">
                <p className="font-medium text-slate-900">
                  {w.full_name} <span className="font-mono text-xs text-slate-500">({w.reference_number})</span>
                </p>
                <p className="text-xs text-slate-600">{w.notes || w.email}</p>
              </div>
            ))}
            {data.duplicateWarnings.length === 0 && (
              <p className="text-xs text-slate-600">No unresolved duplicate warnings.</p>
            )}
          </div>
        </div>
      </div>

      {/* Section 5 & 6: Correction Requests & Recently Activated / Incomplete */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-900">Correction Requests Awaiting Action</h2>
            <Link to="/admissions/corrections" className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-700">
              View All <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          <div className="space-y-2.5">
            {data.correctionRequests.map((c) => (
              <div key={c.id} className="rounded-lg bg-slate-50 p-3 text-sm">
                <div className="flex items-center justify-between">
                  <span className="font-medium text-slate-900">{c.full_name}</span>
                  <StatusBadge status={c.status} />
                </div>
                <p className="mt-1 text-xs text-slate-600">
                  <strong>{c.fields_to_correct}:</strong> {c.reason}
                </p>
              </div>
            ))}
            {data.correctionRequests.length === 0 && (
              <p className="text-xs text-slate-500">No open correction requests.</p>
            )}
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="mb-3 text-base font-semibold text-slate-900">Recently Activated & Incomplete Cases</h2>
          <div className="space-y-3">
            <div>
              <p className="mb-1.5 text-xs font-semibold uppercase text-emerald-700">Recently Activated</p>
              {data.recentlyActivated.map((a) => (
                <div key={a.id} className="flex items-center justify-between py-1 text-sm">
                  <span className="font-medium text-slate-800">{a.full_name}</span>
                  <span className="font-mono text-xs text-emerald-700">{a.allocated_student_id}</span>
                </div>
              ))}
            </div>
            <div className="border-t border-slate-100 pt-2">
              <p className="mb-1.5 text-xs font-semibold uppercase text-amber-700">Incomplete Onboarding</p>
              {data.incompleteCases.map((inc) => (
                <div key={inc.id} className="flex items-center justify-between py-1 text-sm">
                  <span className="text-slate-700">{inc.full_name}</span>
                  <StatusBadge status={inc.onboarding_status} />
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

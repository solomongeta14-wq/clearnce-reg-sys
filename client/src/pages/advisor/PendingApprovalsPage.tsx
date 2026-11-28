import { useEffect, useState, useCallback } from 'react';
import { useOutletContext, useSearchParams } from 'react-router-dom';
import { CheckCircle2, RotateCcw, AlertTriangle } from 'lucide-react';
import { apiRequest } from '../../api/client';
import type { AdvisorOutletContext } from '../../components/advisor/AdvisorShell';
import { LoadingState } from '../../components/common/LoadingState';
import { StatusBadge } from '../../components/common/StatusBadge';
import { EmptyState } from '../../components/common/EmptyState';
import { AlertBanner } from '../../components/common/AlertBanner';
import { ConfirmDialog } from '../../components/common/ConfirmDialog';

interface ApprovalRow {
  id: number;
  student_id: number;
  reference_number: string;
  status: string;
  submitted_at: string | null;
  student_id_number: string;
  full_name: string;
  program: string;
  year_of_study: number;
  total_credits: number;
  advisor_comment: string | null;
}

interface CourseReviewData {
  courses: Array<{
    id: number;
    code: string;
    title: string;
    credit_hours: number;
    prerequisite_code: string | null;
    prerequisiteMet: boolean;
    section_name: string;
    day_of_week: string;
    start_time: string;
    end_time: string;
    room: string;
  }>;
  totalCredits: number;
  timetableWarnings: string[];
  prerequisiteWarnings: string[];
}

export function PendingApprovalsPage() {
  const { selectedTermId, refreshCounts } = useOutletContext<AdvisorOutletContext>();
  const [searchParams] = useSearchParams();
  const [approvals, setApprovals] = useState<ApprovalRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('Awaiting Approval');
  const [programFilter, setProgramFilter] = useState('');
  const [submittedFrom, setSubmittedFrom] = useState('');
  const [selectedRow, setSelectedRow] = useState<ApprovalRow | null>(null);
  const [review, setReview] = useState<CourseReviewData | null>(null);
  const [comment, setComment] = useState('');
  const [confirmAction, setConfirmAction] = useState<'recommend' | 'return' | null>(null);
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; msg: string } | null>(null);

  const loadApprovals = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams();
    if (selectedTermId) params.set('termId', String(selectedTermId));
    if (statusFilter) params.set('status', statusFilter);
    if (programFilter) params.set('program', programFilter);
    if (submittedFrom) params.set('submittedFrom', submittedFrom);

    try {
      const res = await apiRequest<{ approvals: ApprovalRow[] }>(`/api/advisor/approvals?${params.toString()}`);
      setApprovals(res.approvals);
      const targetStudentId = searchParams.get('studentId');
      if (targetStudentId) {
        const match = res.approvals.find((a) => String(a.student_id) === targetStudentId);
        if (match) setSelectedRow(match);
      }
    } finally {
      setLoading(false);
    }
  }, [selectedTermId, statusFilter, programFilter, submittedFrom, searchParams]);

  useEffect(() => {
    loadApprovals();
  }, [loadApprovals]);

  useEffect(() => {
    if (!selectedRow) {
      setReview(null);
      return;
    }
    apiRequest<{ courseReview: CourseReviewData }>(
      `/api/advisor/advisees/${selectedRow.student_id}/snapshot${selectedTermId ? `?termId=${selectedTermId}` : ''}`
    ).then((res) => setReview(res.courseReview));
  }, [selectedRow, selectedTermId]);

  const handleDecision = async () => {
    if (!selectedRow || !confirmAction) return;
    setBusy(true);
    setFeedback(null);
    try {
      await apiRequest(`/api/advisor/approvals/${selectedRow.id}/decide`, {
        method: 'POST',
        body: JSON.stringify({ decision: confirmAction, comment })
      });
      setConfirmAction(null);
      setComment('');
      setSelectedRow(null);
      setFeedback({
        type: 'success',
        msg:
          confirmAction === 'recommend'
            ? 'Registration recommended for Registrar approval.'
            : 'Registration returned to student with explanation.'
      });
      await Promise.all([loadApprovals(), refreshCounts()]);
    } catch (err) {
      setConfirmAction(null);
      setFeedback({ type: 'error', msg: err instanceof Error ? err.message : 'Action failed' });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Pending Course Approvals</h1>
        <p className="text-sm text-slate-500">
          Review proposed courses, prerequisite checks, and timetable warnings before recommending or returning.
        </p>
      </div>

      {feedback && <AlertBanner variant={feedback.type} message={feedback.msg} />}

      {/* Filters */}
      <div className="grid grid-cols-1 gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:grid-cols-3">
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-lg border border-slate-300 px-3 py-2 text-xs"
        >
          <option value="">All Statuses</option>
          <option value="Awaiting Approval">Awaiting Approval</option>
          <option value="Submitted">Submitted</option>
          <option value="Advisor Recommended">Advisor Recommended</option>
          <option value="Approved">Registrar Approved</option>
          <option value="Rejected">Returned / Rejected</option>
        </select>
        <input
          value={programFilter}
          onChange={(e) => setProgramFilter(e.target.value)}
          placeholder="Filter by exact program..."
          className="rounded-lg border border-slate-300 px-3 py-2 text-xs"
        />
        <input
          type="date"
          value={submittedFrom}
          onChange={(e) => setSubmittedFrom(e.target.value)}
          className="rounded-lg border border-slate-300 px-3 py-2 text-xs"
        />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Queue Table */}
        <section className="rounded-xl border border-slate-200 bg-white p-5 lg:col-span-6">
          <h2 className="text-base font-semibold text-slate-900">Registration Queue</h2>
          <div className="mt-3">
            {loading ? (
              <LoadingState label="Loading queue..." />
            ) : approvals.length === 0 ? (
              <EmptyState title="No matching registrations" description="No registrations match the current filters." />
            ) : (
              <div className="divide-y divide-slate-100">
                {approvals.map((row) => (
                  <button
                    key={row.id}
                    type="button"
                    onClick={() => setSelectedRow(row)}
                    className={`flex w-full items-center justify-between gap-3 rounded-lg p-3 text-left transition ${
                      selectedRow?.id === row.id ? 'bg-emerald-50 ring-1 ring-eu-green' : 'hover:bg-slate-50'
                    }`}
                  >
                    <div>
                      <p className="text-sm font-semibold text-slate-900">
                        {row.full_name} <span className="font-mono text-xs text-slate-500">({row.student_id_number})</span>
                      </p>
                      <p className="text-xs text-slate-500">
                        {row.reference_number} • {row.total_credits} Cr • {row.program}
                      </p>
                    </div>
                    <StatusBadge status={row.status} />
                  </button>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* Course Selection Review Panel */}
        <section className="rounded-xl border border-slate-200 bg-white p-5 lg:col-span-6">
          <h2 className="text-base font-semibold text-slate-900">Course Selection Review</h2>
          {!selectedRow || !review ? (
            <div className="mt-4">
              <EmptyState
                title="Select a registration"
                description="Choose a student from the queue to inspect selected courses, credit total, and prerequisite validation."
              />
            </div>
          ) : (
            <div className="mt-4 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-slate-50 p-3 text-xs">
                <div>
                  <p className="font-semibold text-slate-900">{selectedRow.full_name}</p>
                  <p className="text-slate-500">Ref: {selectedRow.reference_number} • Total: {review.totalCredits} Cr</p>
                </div>
                <StatusBadge status={selectedRow.status} />
              </div>

              {(review.timetableWarnings.length > 0 || review.prerequisiteWarnings.length > 0) && (
                <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
                  <p className="flex items-center gap-1.5 font-semibold">
                    <AlertTriangle className="h-4 w-4" /> Validation Warnings
                  </p>
                  <ul className="mt-1 list-disc pl-5">
                    {[...review.prerequisiteWarnings, ...review.timetableWarnings].map((w) => (
                      <li key={w}>{w}</li>
                    ))}
                  </ul>
                </div>
              )}

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-500">
                      <th className="py-2 pr-2">Course</th>
                      <th className="py-2 pr-2">Cr</th>
                      <th className="py-2 pr-2">Schedule</th>
                      <th className="py-2">Prereq</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {review.courses.map((c) => (
                      <tr key={c.id}>
                        <td className="py-2 pr-2 font-medium">{c.code} — {c.title}</td>
                        <td className="py-2 pr-2">{c.credit_hours}</td>
                        <td className="py-2 pr-2 text-slate-500">{c.day_of_week} {c.start_time}-{c.end_time}</td>
                        <td className="py-2">
                          <span className={c.prerequisiteMet ? 'text-emerald-700' : 'font-semibold text-rose-600'}>
                            {c.prerequisiteMet ? 'OK' : `Missing ${c.prerequisite_code}`}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {['Awaiting Approval', 'Submitted'].includes(selectedRow.status) && (
                <div className="space-y-3 border-t border-slate-100 pt-4">
                  <label className="block text-xs font-medium text-slate-700">
                    Advisor Comment / Reason (required if returning)
                  </label>
                  <textarea
                    rows={2}
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                    placeholder="Provide advising feedback or reason for returning..."
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                  />
                  <div className="flex flex-wrap gap-3">
                    <button
                      type="button"
                      onClick={() => setConfirmAction('recommend')}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-eu-green px-4 py-2 text-xs font-semibold text-white hover:bg-eu-green-dark"
                    >
                      <CheckCircle2 className="h-4 w-4" />
                      Approve / Recommend
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmAction('return')}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-rose-300 px-4 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-50"
                    >
                      <RotateCcw className="h-4 w-4" />
                      Return for Changes
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </section>
      </div>

      <ConfirmDialog
        open={confirmAction !== null}
        title={confirmAction === 'recommend' ? 'Recommend Registration' : 'Return Registration'}
        message={
          confirmAction === 'recommend'
            ? `Recommend ${selectedRow?.full_name}'s registration (${selectedRow?.reference_number}) for Registrar approval?`
            : `Return ${selectedRow?.full_name}'s registration (${selectedRow?.reference_number}) with your explanation?`
        }
        confirmLabel={confirmAction === 'recommend' ? 'Confirm Recommendation' : 'Return Registration'}
        busy={busy}
        onConfirm={handleDecision}
        onCancel={() => setConfirmAction(null)}
      />
    </div>
  );
}

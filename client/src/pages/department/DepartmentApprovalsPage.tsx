import { useEffect, useState, useCallback } from 'react';
import { useOutletContext } from 'react-router-dom';
import { CheckCircle2, RotateCcw } from 'lucide-react';
import { apiRequest } from '../../api/client';
import type { DepartmentOutletContext } from '../../components/department/DepartmentShell';
import { LoadingState } from '../../components/common/LoadingState';
import { StatusBadge } from '../../components/common/StatusBadge';
import { EmptyState } from '../../components/common/EmptyState';
import { AlertBanner } from '../../components/common/AlertBanner';
import { ConfirmDialog } from '../../components/common/ConfirmDialog';

interface DeptApproval {
  id: number;
  reference_number: string;
  status: string;
  advisor_decision: string | null;
  advisor_comment: string | null;
  student_id_number: string;
  full_name: string;
  program: string;
  year_of_study: number;
  total_credits: number;
  courses: Array<{ code: string; title: string; credit_hours: number; section_name: string }>;
}

export function DepartmentApprovalsPage() {
  const { selectedTermId, refreshCounts } = useOutletContext<DepartmentOutletContext>();
  const [approvals, setApprovals] = useState<DeptApproval[]>([]);
  const [statusFilter, setStatusFilter] = useState('Advisor Recommended');
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<DeptApproval | null>(null);
  const [comment, setComment] = useState('');
  const [confirmAction, setConfirmAction] = useState<'approve' | 'return' | null>(null);
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; msg: string } | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams();
    if (selectedTermId) params.set('termId', String(selectedTermId));
    if (statusFilter) params.set('status', statusFilter);
    try {
      const res = await apiRequest<{ approvals: DeptApproval[] }>(`/api/department/approvals?${params.toString()}`);
      setApprovals(res.approvals);
    } finally {
      setLoading(false);
    }
  }, [selectedTermId, statusFilter]);

  useEffect(() => {
    load();
  }, [load]);

  const handleDecision = async () => {
    if (!selected || !confirmAction) return;
    setBusy(true);
    setFeedback(null);
    try {
      await apiRequest(`/api/department/approvals/${selected.id}/decide`, {
        method: 'POST',
        body: JSON.stringify({ decision: confirmAction, comment })
      });
      setConfirmAction(null);
      setComment('');
      setSelected(null);
      setFeedback({
        type: 'success',
        msg: confirmAction === 'approve' ? 'Registration approved at department level.' : 'Registration returned with reason.'
      });
      await Promise.all([load(), refreshCounts()]);
    } catch (err) {
      setConfirmAction(null);
      setFeedback({ type: 'error', msg: err instanceof Error ? err.message : 'Decision failed' });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Registration Approvals</h1>
          <p className="text-sm text-slate-500">Review course load, advisor recommendations, and process department approvals.</p>
        </div>
        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold">
          <option value="">All Statuses</option>
          <option value="Advisor Recommended">Advisor Recommended</option>
          <option value="Awaiting Approval">Awaiting Approval</option>
          <option value="Department Approved">Department Approved</option>
          <option value="Rejected">Returned / Rejected</option>
        </select>
      </div>

      {feedback && <AlertBanner variant={feedback.type} message={feedback.msg} />}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <section className="rounded-xl border border-slate-200 bg-white p-5 lg:col-span-6">
          <h2 className="text-base font-semibold text-slate-900">Department Queue</h2>
          <div className="mt-3">
            {loading ? (
              <LoadingState label="Loading approvals..." />
            ) : approvals.length === 0 ? (
              <EmptyState title="No registrations found" description="No department registrations match the selected status." />
            ) : (
              <div className="divide-y divide-slate-100">
                {approvals.map((a) => (
                  <button
                    key={a.id}
                    type="button"
                    onClick={() => setSelected(a)}
                    className={`flex w-full items-center justify-between gap-3 rounded-lg p-3 text-left transition ${
                      selected?.id === a.id ? 'bg-emerald-50 ring-1 ring-eu-green' : 'hover:bg-slate-50'
                    }`}
                  >
                    <div>
                      <p className="text-sm font-semibold text-slate-900">{a.full_name} ({a.student_id_number})</p>
                      <p className="text-xs text-slate-500">{a.reference_number} • Year {a.year_of_study} • {a.total_credits} Cr</p>
                    </div>
                    <StatusBadge status={a.status} />
                  </button>
                ))}
              </div>
            )}
          </div>
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-5 lg:col-span-6">
          <h2 className="text-base font-semibold text-slate-900">Course Load & Decision</h2>
          {!selected ? (
            <div className="mt-4">
              <EmptyState title="Select a registration" description="Choose a registration from the queue to inspect courses and make a decision." />
            </div>
          ) : (
            <div className="mt-4 space-y-4">
              <div className="rounded-lg bg-slate-50 p-3 text-xs">
                <p className="font-semibold text-slate-900">{selected.full_name} — {selected.reference_number}</p>
                <p className="text-slate-600">Advisor Decision: {selected.advisor_decision || 'Pending'} {selected.advisor_comment ? `(${selected.advisor_comment})` : ''}</p>
              </div>
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500">
                    <th className="py-2 pr-2">Code</th>
                    <th className="py-2 pr-2">Title</th>
                    <th className="py-2 pr-2">Cr</th>
                    <th className="py-2">Section</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {selected.courses.map((c) => (
                    <tr key={c.code}>
                      <td className="py-2 pr-2 font-semibold">{c.code}</td>
                      <td className="py-2 pr-2">{c.title}</td>
                      <td className="py-2 pr-2">{c.credit_hours}</td>
                      <td className="py-2">{c.section_name}</td>
                    </tr>
                  ))}
                </tbody>
              </table>

              {['Advisor Recommended', 'Awaiting Approval', 'Submitted'].includes(selected.status) && (
                <div className="space-y-3 border-t border-slate-100 pt-4">
                  <textarea
                    rows={2}
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                    placeholder="Department decision note (required if returning)..."
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                  />
                  <div className="flex flex-wrap gap-3">
                    <button
                      type="button"
                      onClick={() => setConfirmAction('approve')}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-eu-green px-4 py-2 text-xs font-semibold text-white hover:bg-eu-green-dark"
                    >
                      <CheckCircle2 className="h-4 w-4" /> Approve Registration
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmAction('return')}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-rose-300 px-4 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-50"
                    >
                      <RotateCcw className="h-4 w-4" /> Return with Reason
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
        title={confirmAction === 'approve' ? 'Approve Department Registration' : 'Return Registration'}
        message={
          confirmAction === 'approve'
            ? `Approve ${selected?.full_name}'s registration (${selected?.reference_number}) at department level?`
            : `Return ${selected?.full_name}'s registration (${selected?.reference_number}) to the student?`
        }
        confirmLabel={confirmAction === 'approve' ? 'Approve' : 'Return'}
        busy={busy}
        onConfirm={handleDecision}
        onCancel={() => setConfirmAction(null)}
      />
    </div>
  );
}

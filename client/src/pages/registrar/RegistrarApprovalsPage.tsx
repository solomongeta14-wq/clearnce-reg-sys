import { useEffect, useState, useCallback } from 'react';
import { useOutletContext } from 'react-router-dom';
import { CheckCircle2, RotateCcw, ShieldAlert } from 'lucide-react';
import { apiRequest } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import type { RegistrarOutletContext } from '../../components/registrar/RegistrarShell';
import { LoadingState } from '../../components/common/LoadingState';
import { StatusBadge } from '../../components/common/StatusBadge';
import { EmptyState } from '../../components/common/EmptyState';
import { AlertBanner } from '../../components/common/AlertBanner';
import { ConfirmDialog } from '../../components/common/ConfirmDialog';

interface RegApprovalRow {
  id: number;
  reference_number: string;
  status: string;
  student_id_number: string;
  full_name: string;
  department: string;
  program: string;
  total_credits: number;
  advisor_decision: string | null;
  dept_decision: string | null;
}

export function RegistrarApprovalsPage() {
  const { user } = useAuth();
  const { selectedTermId, refreshCounts } = useOutletContext<RegistrarOutletContext>();
  const [approvals, setApprovals] = useState<RegApprovalRow[]>([]);
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [overrideRow, setOverrideRow] = useState<RegApprovalRow | null>(null);
  const [overrideReason, setOverrideReason] = useState('');
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; msg: string } | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams();
    if (selectedTermId) params.set('termId', String(selectedTermId));
    if (statusFilter) params.set('status', statusFilter);
    try {
      const res = await apiRequest<{ approvals: RegApprovalRow[] }>(`/api/registrar/approvals?${params.toString()}`);
      setApprovals(res.approvals);
    } finally {
      setLoading(false);
    }
  }, [selectedTermId, statusFilter]);

  useEffect(() => {
    load();
  }, [load]);

  const handleDecide = async (id: number, decision: 'approve' | 'return') => {
    setFeedback(null);
    const comment = decision === 'return' ? window.prompt('Enter mandatory reason for returning:') || '' : 'Approved by Registrar';
    if (decision === 'return' && !comment.trim()) return;
    try {
      await apiRequest(`/api/registrar/approvals/${id}/decide`, {
        method: 'POST',
        body: JSON.stringify({ decision, comment })
      });
      setFeedback({ type: 'success', msg: decision === 'approve' ? 'Registration officially approved & slip issued.' : 'Registration returned.' });
      await Promise.all([load(), refreshCounts()]);
    } catch (err) {
      setFeedback({ type: 'error', msg: err instanceof Error ? err.message : 'Action failed' });
    }
  };

  const handleManualOverride = async () => {
    if (!overrideRow) return;
    setFeedback(null);
    try {
      await apiRequest(`/api/registrar/approvals/${overrideRow.id}/manual-override`, {
        method: 'POST',
        body: JSON.stringify({ reason: overrideReason })
      });
      setOverrideRow(null);
      setOverrideReason('');
      setFeedback({ type: 'success', msg: 'Manual registration override approved and audited.' });
      await Promise.all([load(), refreshCounts()]);
    } catch (err) {
      setOverrideRow(null);
      setFeedback({ type: 'error', msg: err instanceof Error ? err.message : 'Override failed' });
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Registration Approvals</h1>
          <p className="text-sm text-slate-500">Process final registrar registration approvals and authorized manual exceptions.</p>
        </div>
        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold">
          <option value="">All Statuses</option>
          <option value="Department Approved">Department Approved</option>
          <option value="Advisor Recommended">Advisor Recommended</option>
          <option value="Awaiting Approval">Awaiting Approval</option>
          <option value="Approved">Approved</option>
          <option value="Rejected">Rejected</option>
        </select>
      </div>

      {feedback && <AlertBanner variant={feedback.type} message={feedback.msg} />}

      <section className="rounded-xl border border-slate-200 bg-white p-5">
        {loading ? (
          <LoadingState label="Loading registrations..." />
        ) : approvals.length === 0 ? (
          <EmptyState title="No registrations found" description="No semester registrations match your filter." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs text-slate-500">
                  <th className="py-2 pr-3">Reference</th>
                  <th className="py-2 pr-3">Student</th>
                  <th className="py-2 pr-3">Department</th>
                  <th className="py-2 pr-3">Credits</th>
                  <th className="py-2 pr-3">Status</th>
                  <th className="py-2 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {approvals.map((a) => (
                  <tr key={a.id}>
                    <td className="py-2.5 pr-3 font-mono font-semibold">{a.reference_number}</td>
                    <td className="py-2.5 pr-3">{a.full_name} ({a.student_id_number})</td>
                    <td className="py-2.5 pr-3 text-xs text-slate-600">{a.department}</td>
                    <td className="py-2.5 pr-3 font-semibold">{a.total_credits} Cr</td>
                    <td className="py-2.5 pr-3"><StatusBadge status={a.status} /></td>
                    <td className="py-2.5 text-right">
                      <div className="flex justify-end gap-2">
                        {a.status === 'Department Approved' && (
                          <button
                            type="button"
                            onClick={() => handleDecide(a.id, 'approve')}
                            className="inline-flex items-center gap-1 rounded bg-eu-green px-2.5 py-1 text-xs font-semibold text-white"
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" /> Final Approve
                          </button>
                        )}
                        {['Department Approved', 'Advisor Recommended', 'Awaiting Approval'].includes(a.status) && (
                          <button
                            type="button"
                            onClick={() => handleDecide(a.id, 'return')}
                            className="inline-flex items-center gap-1 rounded border border-rose-300 px-2.5 py-1 text-xs font-semibold text-rose-700"
                          >
                            <RotateCcw className="h-3.5 w-3.5" /> Return
                          </button>
                        )}
                        {user?.role === 'registrar_manager' && a.status !== 'Approved' && (
                          <button
                            type="button"
                            onClick={() => setOverrideRow(a)}
                            className="inline-flex items-center gap-1 rounded border border-amber-300 bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-800"
                          >
                            <ShieldAlert className="h-3.5 w-3.5" /> Override
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <ConfirmDialog
        open={overrideRow !== null}
        title="Manual Registration Override (Manager Authority)"
        message={`Provide a mandatory audit reason to manually approve ${overrideRow?.full_name} (${overrideRow?.reference_number}).`}
        confirmLabel="Approve Override"
        onConfirm={handleManualOverride}
        onCancel={() => setOverrideRow(null)}
      />
      {overrideRow && (
        <div className="fixed inset-x-0 bottom-6 z-50 mx-auto max-w-md px-4">
          <input
            value={overrideReason}
            onChange={(e) => setOverrideReason(e.target.value)}
            placeholder="Mandatory override reason..."
            className="w-full rounded-lg border-2 border-amber-400 bg-white px-3 py-2 text-xs shadow-lg"
          />
        </div>
      )}
    </div>
  );
}

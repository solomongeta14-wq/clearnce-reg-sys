import { useEffect, useState, useCallback } from 'react';
import { useOutletContext, useSearchParams } from 'react-router-dom';
import { CheckCircle2, AlertTriangle } from 'lucide-react';
import { apiRequest } from '../../api/client';
import type { FinanceOutletContext } from '../../components/finance/FinanceShell';
import { LoadingState } from '../../components/common/LoadingState';
import { StatusBadge } from '../../components/common/StatusBadge';
import { EmptyState } from '../../components/common/EmptyState';
import { AlertBanner } from '../../components/common/AlertBanner';
import { ConfirmDialog } from '../../components/common/ConfirmDialog';

interface FinanceTaskRow {
  task_id: number;
  reference_number: string;
  student_id_number: string;
  full_name: string;
  department: string;
  status: string;
  total_outstanding: number;
  account_status: string;
}

interface TaskDetail {
  task: FinanceTaskRow & { student_response: string | null; evidence_original_name: string | null };
  account: {
    accounting_period: string;
    tuition_balance: number;
    cost_sharing_balance: number;
    other_fees_balance: number;
    total_outstanding: number;
    account_status: string;
  };
  transactions: Array<{
    id: number;
    transaction_reference: string;
    amount: number;
    payment_channel: string;
    verification_status: string;
  }>;
}

interface FinanceQueuePageProps {
  title: string;
  subtitle: string;
  defaultStatus?: string;
}

export function FinanceQueuePage({ title, subtitle, defaultStatus = '' }: FinanceQueuePageProps) {
  const { refreshCounts } = useOutletContext<FinanceOutletContext>();
  const [searchParams] = useSearchParams();
  const [tasks, setTasks] = useState<FinanceTaskRow[]>([]);
  const [selectedTaskId, setSelectedTaskId] = useState<number | null>(
    searchParams.get('taskId') ? Number(searchParams.get('taskId')) : null
  );
  const [detail, setDetail] = useState<TaskDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [notes, setNotes] = useState('');
  const [confirmDecision, setConfirmDecision] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; msg: string } | null>(null);

  const loadTasks = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams();
    if (defaultStatus) params.set('status', defaultStatus);
    try {
      const res = await apiRequest<{ tasks: FinanceTaskRow[] }>(`/api/finance/tasks?${params.toString()}`);
      setTasks(res.tasks);
    } finally {
      setLoading(false);
    }
  }, [defaultStatus]);

  useEffect(() => {
    loadTasks();
  }, [loadTasks]);

  const loadDetail = useCallback((taskId: number) => {
    apiRequest<TaskDetail>(`/api/finance/tasks/${taskId}`).then(setDetail);
  }, []);

  useEffect(() => {
    if (selectedTaskId) loadDetail(selectedTaskId);
    else setDetail(null);
  }, [selectedTaskId, loadDetail]);

  const handleDecision = async () => {
    if (!selectedTaskId || !confirmDecision) return;
    setFeedback(null);
    try {
      await apiRequest(`/api/finance/tasks/${selectedTaskId}/decide`, {
        method: 'POST',
        body: JSON.stringify({ decision: confirmDecision, notes })
      });
      setConfirmDecision(null);
      setNotes('');
      setFeedback({ type: 'success', msg: `Financial clearance updated to ${confirmDecision}.` });
      loadDetail(selectedTaskId);
      await Promise.all([loadTasks(), refreshCounts()]);
    } catch (err) {
      setConfirmDecision(null);
      setFeedback({ type: 'error', msg: err instanceof Error ? err.message : 'Decision failed' });
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">{title}</h1>
        <p className="text-sm text-slate-500">{subtitle}</p>
      </div>

      {feedback && <AlertBanner variant={feedback.type} message={feedback.msg} />}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <section className="rounded-xl border border-slate-200 bg-white p-5 lg:col-span-5">
          <h2 className="text-base font-semibold text-slate-900">Clearance Queue</h2>
          <div className="mt-3">
            {loading ? (
              <LoadingState label="Loading queue..." />
            ) : tasks.length === 0 ? (
              <EmptyState title="No tasks in this queue" description="No financial clearance tasks match this filter." />
            ) : (
              <div className="divide-y divide-slate-100">
                {tasks.map((t) => (
                  <button
                    key={t.task_id}
                    type="button"
                    onClick={() => setSelectedTaskId(t.task_id)}
                    className={`flex w-full items-center justify-between gap-2 rounded-lg p-3 text-left transition ${
                      selectedTaskId === t.task_id ? 'bg-emerald-50 ring-1 ring-eu-green' : 'hover:bg-slate-50'
                    }`}
                  >
                    <div>
                      <p className="text-sm font-semibold text-slate-900">{t.full_name} ({t.student_id_number})</p>
                      <p className="text-xs text-slate-500">
                        {t.reference_number} • Balance: {t.total_outstanding} ETB
                      </p>
                    </div>
                    <StatusBadge status={t.status} />
                  </button>
                ))}
              </div>
            )}
          </div>
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-5 lg:col-span-7">
          <h2 className="text-base font-semibold text-slate-900">Verified Account Summary</h2>
          {!detail ? (
            <div className="mt-4">
              <EmptyState title="Select a clearance task" description="Choose a student from the queue to inspect verified account balances and transactions." />
            </div>
          ) : (
            <div className="mt-4 space-y-4">
              <div className="grid grid-cols-2 gap-3 rounded-lg bg-slate-50 p-4 text-xs sm:grid-cols-4">
                <div><p className="text-slate-500">Tuition Due</p><p className="font-bold">{detail.account.tuition_balance} ETB</p></div>
                <div><p className="text-slate-500">Cost Sharing</p><p className="font-bold">{detail.account.cost_sharing_balance} ETB</p></div>
                <div><p className="text-slate-500">Other Fees</p><p className="font-bold">{detail.account.other_fees_balance} ETB</p></div>
                <div><p className="text-slate-500">Total Outstanding</p><p className="font-bold text-rose-700">{detail.account.total_outstanding} ETB</p></div>
              </div>

              <div>
                <h3 className="text-xs font-semibold uppercase text-slate-500">Payment Transactions</h3>
                {detail.transactions.length === 0 ? (
                  <p className="mt-1 text-xs text-slate-500">No payment transactions recorded.</p>
                ) : (
                  <div className="mt-2 space-y-2">
                    {detail.transactions.map((tx) => (
                      <div key={tx.id} className="flex items-center justify-between rounded-lg border border-slate-200 p-2.5 text-xs">
                        <div>
                          <p className="font-mono font-semibold">{tx.transaction_reference}</p>
                          <p className="text-slate-500">{tx.payment_channel} • {tx.amount} ETB</p>
                        </div>
                        <StatusBadge status={tx.verification_status} />
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {detail.task.status !== 'Approved' && (
                <div className="space-y-3 border-t border-slate-100 pt-4">
                  <textarea
                    rows={2}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Supporting note / follow-up message (required for Action Required or Referred)..."
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                  />
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => setConfirmDecision('Approved')}
                      className="inline-flex items-center gap-1 rounded-lg bg-eu-green px-3 py-2 text-xs font-semibold text-white hover:bg-eu-green-dark"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" /> Mark Cleared
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDecision('Query')}
                      className="inline-flex items-center gap-1 rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-800"
                    >
                      <AlertTriangle className="h-3.5 w-3.5" /> Action Required
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDecision('Referred')}
                      className="rounded-lg border border-indigo-300 px-3 py-2 text-xs font-medium text-indigo-700"
                    >
                      Refer to Supervisor
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </section>
      </div>

      <ConfirmDialog
        open={confirmDecision !== null}
        title={`Confirm Finance Decision: ${confirmDecision}`}
        message={`Apply "${confirmDecision}" to ${detail?.task.full_name} (${detail?.task.reference_number})?`}
        confirmLabel="Confirm Decision"
        onConfirm={handleDecision}
        onCancel={() => setConfirmDecision(null)}
      />
    </div>
  );
}

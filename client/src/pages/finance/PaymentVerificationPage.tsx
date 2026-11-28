import { useEffect, useState, useCallback } from 'react';
import { useOutletContext } from 'react-router-dom';
import { CheckCircle2, XCircle } from 'lucide-react';
import { apiRequest } from '../../api/client';
import type { FinanceOutletContext } from '../../components/finance/FinanceShell';
import { LoadingState } from '../../components/common/LoadingState';
import { StatusBadge } from '../../components/common/StatusBadge';
import { EmptyState } from '../../components/common/EmptyState';
import { AlertBanner } from '../../components/common/AlertBanner';

interface TransactionRow {
  id: number;
  transaction_reference: string;
  student_id_number: string;
  full_name: string;
  amount: number;
  payment_channel: string;
  verification_status: string;
  verified_by_username: string | null;
  verified_at: string | null;
  notes: string | null;
}

export function PaymentVerificationPage() {
  const { refreshCounts } = useOutletContext<FinanceOutletContext>();
  const [transactions, setTransactions] = useState<TransactionRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; msg: string } | null>(null);

  const load = useCallback(() => {
    setLoading(true);
    apiRequest<{ transactions: TransactionRow[] }>('/api/finance/payments')
      .then((res) => setTransactions(res.transactions))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleVerify = async (id: number, decision: 'Verified' | 'Rejected') => {
    const notes = window.prompt(`Enter bank reconciliation reference / reason to mark ${decision}:`);
    if (!notes || !notes.trim()) return;
    setFeedback(null);
    try {
      await apiRequest(`/api/finance/payments/${id}/verify`, {
        method: 'POST',
        body: JSON.stringify({ decision, notes })
      });
      setFeedback({ type: 'success', msg: `Transaction marked ${decision}.` });
      await Promise.all([load(), refreshCounts()]);
    } catch (err) {
      setFeedback({ type: 'error', msg: err instanceof Error ? err.message : 'Verification failed' });
    }
  };

  if (loading) return <LoadingState label="Loading payment transactions..." />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Payment Verification</h1>
        <p className="text-sm text-slate-500">
          Reconcile submitted bank transactions before clearing financial obligations.
        </p>
      </div>

      {feedback && <AlertBanner variant={feedback.type} message={feedback.msg} />}

      <section className="rounded-xl border border-slate-200 bg-white p-5">
        {transactions.length === 0 ? (
          <EmptyState title="No payment transactions" description="Submitted payment references will appear here." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs text-slate-500">
                  <th className="py-2 pr-3">Reference</th>
                  <th className="py-2 pr-3">Student</th>
                  <th className="py-2 pr-3">Channel</th>
                  <th className="py-2 pr-3">Amount</th>
                  <th className="py-2 pr-3">Status</th>
                  <th className="py-2 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {transactions.map((tx) => (
                  <tr key={tx.id}>
                    <td className="py-2.5 pr-3 font-mono font-semibold">{tx.transaction_reference}</td>
                    <td className="py-2.5 pr-3">{tx.full_name} ({tx.student_id_number})</td>
                    <td className="py-2.5 pr-3 text-xs">{tx.payment_channel}</td>
                    <td className="py-2.5 pr-3 font-semibold">{tx.amount} ETB</td>
                    <td className="py-2.5 pr-3"><StatusBadge status={tx.verification_status} /></td>
                    <td className="py-2.5 text-right">
                      {tx.verification_status === 'Pending' ? (
                        <div className="flex justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => handleVerify(tx.id, 'Verified')}
                            className="inline-flex items-center gap-1 rounded bg-eu-green px-2.5 py-1 text-xs font-semibold text-white"
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" /> Verify
                          </button>
                          <button
                            type="button"
                            onClick={() => handleVerify(tx.id, 'Rejected')}
                            className="inline-flex items-center gap-1 rounded border border-rose-300 px-2.5 py-1 text-xs font-semibold text-rose-700"
                          >
                            <XCircle className="h-3.5 w-3.5" /> Reject
                          </button>
                        </div>
                      ) : (
                        <span className="text-xs text-slate-500">By {tx.verified_by_username}</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}

import { useEffect, useState, useCallback } from 'react';
import { Search } from 'lucide-react';
import { apiRequest } from '../../api/client';
import { LoadingState } from '../../components/common/LoadingState';
import { StatusBadge } from '../../components/common/StatusBadge';
import { EmptyState } from '../../components/common/EmptyState';
import { AlertBanner } from '../../components/common/AlertBanner';

interface ObligationRow {
  id: number;
  student_id_number: string;
  full_name: string;
  department: string;
  item_title: string;
  item_code: string;
  obligation_type: string;
  fine_amount: number;
  due_date: string | null;
  status: string;
}

export function LibraryObligationsPage() {
  const [obligations, setObligations] = useState<ObligationRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; msg: string } | null>(null);

  const load = useCallback(() => {
    setLoading(true);
    const params = new URLSearchParams();
    if (search) params.set('search', search);
    if (status) params.set('status', status);
    apiRequest<{ obligations: ObligationRow[] }>(`/api/library/obligations?${params.toString()}`)
      .then((res) => setObligations(res.obligations))
      .finally(() => setLoading(false));
  }, [search, status]);

  useEffect(() => {
    load();
  }, [load]);

  const handleSettle = async (id: number, resolution: 'Returned' | 'Settled') => {
    setFeedback(null);
    try {
      await apiRequest(`/api/library/obligations/${id}/settle`, {
        method: 'POST',
        body: JSON.stringify({ resolution })
      });
      setFeedback({ type: 'success', msg: `Obligation marked ${resolution}.` });
      load();
    } catch (err) {
      setFeedback({ type: 'error', msg: err instanceof Error ? err.message : 'Action failed' });
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Library Obligations</h1>
        <p className="text-sm text-slate-500">Search verified library loans, overdue items, and unsettled fines.</p>
      </div>

      {feedback && <AlertBanner variant={feedback.type} message={feedback.msg} />}

      <div className="grid grid-cols-1 gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:grid-cols-2">
        <div className="relative">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search student ID, name, or item code..."
            className="w-full rounded-lg border border-slate-300 py-2 pl-9 pr-3 text-xs"
          />
        </div>
        <select value={status} onChange={(e) => setStatus(e.target.value)} className="rounded-lg border border-slate-300 px-3 py-2 text-xs">
          <option value="">All Statuses</option>
          <option value="Outstanding">Outstanding</option>
          <option value="Returned">Returned</option>
          <option value="Settled">Settled</option>
        </select>
      </div>

      <section className="rounded-xl border border-slate-200 bg-white p-5">
        {loading ? (
          <LoadingState label="Loading library obligations..." />
        ) : obligations.length === 0 ? (
          <EmptyState title="No obligations found" description="No library obligations match your search." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs text-slate-500">
                  <th className="py-2 pr-3">Student</th>
                  <th className="py-2 pr-3">Item / Code</th>
                  <th className="py-2 pr-3">Type</th>
                  <th className="py-2 pr-3">Fine</th>
                  <th className="py-2 pr-3">Status</th>
                  <th className="py-2 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {obligations.map((o) => (
                  <tr key={o.id}>
                    <td className="py-2.5 pr-3">{o.full_name} ({o.student_id_number})</td>
                    <td className="py-2.5 pr-3 font-medium">{o.item_title} <span className="font-mono text-xs text-slate-500">({o.item_code})</span></td>
                    <td className="py-2.5 pr-3">{o.obligation_type}</td>
                    <td className="py-2.5 pr-3">{o.fine_amount} ETB</td>
                    <td className="py-2.5 pr-3"><StatusBadge status={o.status} /></td>
                    <td className="py-2.5 text-right">
                      {o.status === 'Outstanding' && (
                        <div className="flex justify-end gap-2">
                          <button type="button" onClick={() => handleSettle(o.id, 'Returned')} className="rounded bg-eu-green px-2.5 py-1 text-xs font-semibold text-white">Returned</button>
                          <button type="button" onClick={() => handleSettle(o.id, 'Settled')} className="rounded border border-slate-300 px-2.5 py-1 text-xs font-medium">Fine Settled</button>
                        </div>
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

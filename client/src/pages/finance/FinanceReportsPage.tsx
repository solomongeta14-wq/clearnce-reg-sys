import { useEffect, useState } from 'react';
import { Download } from 'lucide-react';
import { apiRequest, getAuthToken } from '../../api/client';
import { LoadingState } from '../../components/common/LoadingState';
import { StatusBadge } from '../../components/common/StatusBadge';
import { EmptyState } from '../../components/common/EmptyState';

interface StatusRow {
  status: string;
  count: number;
}

export function FinanceReportsPage() {
  const [rows, setRows] = useState<StatusRow[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiRequest<{ byStatus: StatusRow[] }>('/api/finance/reports')
      .then((res) => setRows(res.byStatus))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingState label="Generating finance reports..." />;
  const token = getAuthToken();

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Finance Reports</h1>
          <p className="text-sm text-slate-500">Reconcile financial clearance decisions and export authorized reports.</p>
        </div>
        <a
          href={`/api/finance/reports/export?token=${encodeURIComponent(token || '')}`}
          className="inline-flex items-center gap-2 rounded-lg bg-eu-green px-4 py-2 text-xs font-semibold text-white hover:bg-eu-green-dark"
        >
          <Download className="h-4 w-4" /> Export CSV Report
        </a>
      </div>

      <section className="rounded-xl border border-slate-200 bg-white p-5">
        {rows.length === 0 ? (
          <EmptyState title="No report data" description="No financial clearance tasks recorded yet." />
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            {rows.map((r) => (
              <div key={r.status} className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                <StatusBadge status={r.status} />
                <p className="mt-2 text-2xl font-bold text-slate-900">{r.count}</p>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

import { useEffect, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { apiRequest } from '../../api/client';
import { LoadingState } from '../../components/common/LoadingState';
import { AlertBanner } from '../../components/common/AlertBanner';
import type { ManagementOutletContext } from '../../components/management/ManagementShell';

interface OfficePerformanceRow {
  office_code: string;
  office_name: string;
  total_tasks: number;
  completed_tasks: number;
  open_tasks: number;
  avg_hours: number | null;
}

export function OperationalPerformancePage() {
  const { termId } = useOutletContext<ManagementOutletContext>();
  const [offices, setOffices] = useState<OfficePerformanceRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    setLoading(true);
    const q = termId ? `?termId=${encodeURIComponent(termId)}` : '';
    apiRequest<{ offices: OfficePerformanceRow[] }>(`/api/management/performance${q}`)
      .then((res) => setOffices(res.offices || []))
      .catch((err) => setError(err instanceof Error ? err.message : 'Failed to load operational performance'))
      .finally(() => setLoading(false));
  }, [termId]);

  if (loading) return <LoadingState message="Loading office performance metrics..." />;
  if (error) return <AlertBanner variant="error" title="Error" message={error} />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Operational Performance</h1>
        <p className="mt-1 text-sm text-slate-600">
          Office workload, backlog, and mean clearance turnaround time comparison
        </p>
      </div>

      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm">
        <table className="min-w-full divide-y divide-slate-200 text-sm">
          <thead className="bg-slate-50 text-left text-xs font-semibold uppercase text-slate-600">
            <tr>
              <th className="px-4 py-3">Office</th>
              <th className="px-4 py-3 text-right">Total Tasks</th>
              <th className="px-4 py-3 text-right">Completed</th>
              <th className="px-4 py-3 text-right">Open Backlog</th>
              <th className="px-4 py-3 text-right">Avg Turnaround (hrs)</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {offices.map((o) => (
              <tr key={o.office_code} className="hover:bg-slate-50">
                <td className="px-4 py-3 font-medium text-slate-800">{o.office_name}</td>
                <td className="px-4 py-3 text-right">{o.total_tasks}</td>
                <td className="px-4 py-3 text-right text-emerald-700">{o.completed_tasks}</td>
                <td className="px-4 py-3 text-right text-amber-700">{o.open_tasks}</td>
                <td className="px-4 py-3 text-right font-semibold">
                  {o.avg_hours !== null ? `${Number(o.avg_hours).toFixed(1)} hrs` : '—'}
                </td>
              </tr>
            ))}
            {offices.length === 0 && (
              <tr>
                <td colSpan={5} className="px-4 py-6 text-center text-slate-500">
                  No clearance office performance records for this term.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

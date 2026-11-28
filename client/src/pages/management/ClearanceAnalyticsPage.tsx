import { useEffect, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { apiRequest } from '../../api/client';
import { LoadingState } from '../../components/common/LoadingState';
import { AlertBanner } from '../../components/common/AlertBanner';
import type { ManagementOutletContext } from '../../components/management/ManagementShell';

interface ClearanceAnalyticsData {
  byCaseStatus: Array<{ status: string; count: number }>;
  lastUpdatedAt: string;
}

export function ClearanceAnalyticsPage() {
  const { buildQuery } = useOutletContext<ManagementOutletContext>();
  const [data, setData] = useState<ClearanceAnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    setLoading(true);
    apiRequest<ClearanceAnalyticsData>(`/api/management/clearance-analytics${buildQuery()}`)
      .then(setData)
      .catch((err) => setError(err instanceof Error ? err.message : 'Failed to load clearance analytics'))
      .finally(() => setLoading(false));
  }, [buildQuery]);

  if (loading) return <LoadingState message="Loading clearance analytics..." />;
  if (error) return <AlertBanner variant="error" title="Error" message={error} />;
  if (!data) return null;

  const total = data.byCaseStatus.reduce((s, r) => s + r.count, 0) || 1;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Clearance Analytics</h1>
          <p className="mt-1 text-sm text-slate-600">
            University-wide clearance case volume and lifecycle status breakdown
          </p>
        </div>
        <span className="text-xs text-slate-500">
          Updated: {new Date(data.lastUpdatedAt).toLocaleString()}
        </span>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <h2 className="mb-4 text-base font-semibold text-slate-900">Clearance Cases by Status</h2>
        <div className="space-y-3">
          {data.byCaseStatus.map((row) => {
            const pct = Math.round((row.count / total) * 100);
            return (
              <div key={row.status}>
                <div className="mb-1 flex justify-between text-sm">
                  <span className="font-medium text-slate-800">{row.status}</span>
                  <span className="font-semibold text-slate-900">
                    {row.count} ({pct}%)
                  </span>
                </div>
                <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                  <div className="h-full rounded-full bg-indigo-600" style={{ width: `${pct}%` }} />
                </div>
              </div>
            );
          })}
          {data.byCaseStatus.length === 0 && (
            <p className="text-sm text-slate-500">No clearance cases found for the selected filter.</p>
          )}
        </div>
      </div>
    </div>
  );
}

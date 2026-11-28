import { useEffect, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { apiRequest } from '../../api/client';
import { LoadingState } from '../../components/common/LoadingState';
import { AlertBanner } from '../../components/common/AlertBanner';
import type { ManagementOutletContext } from '../../components/management/ManagementShell';

interface RegistrationAnalyticsData {
  byStatus: Array<{ status: string; count: number }>;
  byModality: Array<{ admission_type: string; total: number; approved: number }>;
  lastUpdatedAt: string;
}

export function RegistrationAnalyticsPage() {
  const { buildQuery } = useOutletContext<ManagementOutletContext>();
  const [data, setData] = useState<RegistrationAnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    setLoading(true);
    apiRequest<RegistrationAnalyticsData>(`/api/management/registration-analytics${buildQuery()}`)
      .then(setData)
      .catch((err) => setError(err instanceof Error ? err.message : 'Failed to load registration analytics'))
      .finally(() => setLoading(false));
  }, [buildQuery]);

  if (loading) return <LoadingState message="Loading registration analytics..." />;
  if (error) return <AlertBanner variant="error" title="Error" message={error} />;
  if (!data) return null;

  const totalByStatus = data.byStatus.reduce((sum, item) => sum + item.count, 0) || 1;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Registration Analytics</h1>
          <p className="mt-1 text-sm text-slate-600">
            Status distribution and modality completion breakdown (de-identified)
          </p>
        </div>
        <span className="text-xs text-slate-500">
          Updated: {new Date(data.lastUpdatedAt).toLocaleString()}
        </span>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="mb-4 text-base font-semibold text-slate-900">Registration Status Breakdown</h2>
          <div className="space-y-3">
            {data.byStatus.map((item) => {
              const pct = Math.round((item.count / totalByStatus) * 100);
              return (
                <div key={item.status}>
                  <div className="mb-1 flex justify-between text-sm">
                    <span className="font-medium text-slate-700">{item.status}</span>
                    <span className="font-semibold text-slate-900">
                      {item.count} ({pct}%)
                    </span>
                  </div>
                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full bg-emerald-600"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="mb-4 text-base font-semibold text-slate-900">Completion by Study Modality</h2>
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-sm">
              <thead className="bg-slate-50 text-left text-xs font-semibold uppercase text-slate-600">
                <tr>
                  <th className="px-3 py-2.5">Modality</th>
                  <th className="px-3 py-2.5 text-right">Total Students</th>
                  <th className="px-3 py-2.5 text-right">Registrar Approved</th>
                  <th className="px-3 py-2.5 text-right">Completion %</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.byModality.map((m) => {
                  const pct = m.total ? Math.round((m.approved / m.total) * 100) : 0;
                  return (
                    <tr key={m.admission_type} className="hover:bg-slate-50">
                      <td className="px-3 py-2.5 font-medium text-slate-800">{m.admission_type}</td>
                      <td className="px-3 py-2.5 text-right">{m.total}</td>
                      <td className="px-3 py-2.5 text-right text-emerald-700">{m.approved}</td>
                      <td className="px-3 py-2.5 text-right font-semibold">{pct}%</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}

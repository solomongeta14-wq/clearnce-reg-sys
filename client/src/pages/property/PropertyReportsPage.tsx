import { useEffect, useState } from 'react';
import { apiRequest } from '../../api/client';
import { LoadingState } from '../../components/common/LoadingState';
import { StatusBadge } from '../../components/common/StatusBadge';

interface ReportsData {
  byClearanceStatus: Array<{ status: string; count: number }>;
  byAssetStatus: Array<{ return_status: string; count: number }>;
}

export function PropertyReportsPage() {
  const [data, setData] = useState<ReportsData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiRequest<ReportsData>('/api/property/reports')
      .then(setData)
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingState label="Generating property reports..." />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Property & Store Reports</h1>
        <p className="text-sm text-slate-500">Clearance task outcomes and asset return verification summary.</p>
      </div>

      {data && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <section className="rounded-xl border border-slate-200 bg-white p-5">
            <h2 className="text-base font-semibold text-slate-900">Clearance Task Statuses</h2>
            <div className="mt-3 space-y-2">
              {data.byClearanceStatus.map((r) => (
                <div key={r.status} className="flex items-center justify-between rounded bg-slate-50 p-3 text-sm">
                  <StatusBadge status={r.status} />
                  <span className="font-bold">{r.count}</span>
                </div>
              ))}
            </div>
          </section>

          <section className="rounded-xl border border-slate-200 bg-white p-5">
            <h2 className="text-base font-semibold text-slate-900">Asset Return Outcomes</h2>
            <div className="mt-3 space-y-2">
              {data.byAssetStatus.map((r) => (
                <div key={r.return_status} className="flex items-center justify-between rounded bg-slate-50 p-3 text-sm">
                  <StatusBadge status={r.return_status} />
                  <span className="font-bold">{r.count}</span>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}
    </div>
  );
}

import { useEffect, useState } from 'react';
import { apiRequest } from '../../api/client';
import { LoadingState } from '../../components/common/LoadingState';
import { StatusBadge } from '../../components/common/StatusBadge';

interface ReportsData {
  byStatus: Array<{ status: string; count: number }>;
  byResidence: Array<{
    residence_block: string;
    total_allocated: number;
    keys_returned: number;
    inspections_passed: number;
  }>;
}

export function DormitoryReportsPage() {
  const [data, setData] = useState<ReportsData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiRequest<ReportsData>('/api/dormitory/reports')
      .then(setData)
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingState label="Generating dormitory reports..." />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Dormitory Clearance Reports</h1>
        <p className="text-sm text-slate-500">Clearance status summary and residence block handover progress.</p>
      </div>

      {data && (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            {data.byStatus.map((s) => (
              <div key={s.status} className="rounded-xl border border-slate-200 bg-white p-4">
                <StatusBadge status={s.status} />
                <p className="mt-2 text-2xl font-bold text-slate-900">{s.count}</p>
              </div>
            ))}
          </div>

          <section className="rounded-xl border border-slate-200 bg-white p-5">
            <h2 className="text-base font-semibold text-slate-900">By Residence Block</h2>
            <div className="mt-3 overflow-x-auto">
              <table className="w-full text-left text-xs sm:text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-xs text-slate-500">
                    <th className="py-2 pr-3">Residence Block</th>
                    <th className="py-2 pr-3">Allocated Students</th>
                    <th className="py-2 pr-3">Keys Returned</th>
                    <th className="py-2">Inspections Passed</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {data.byResidence.map((r) => (
                    <tr key={r.residence_block}>
                      <td className="py-2.5 pr-3 font-semibold">{r.residence_block}</td>
                      <td className="py-2.5 pr-3">{r.total_allocated}</td>
                      <td className="py-2.5 pr-3">{r.keys_returned}</td>
                      <td className="py-2.5 font-semibold text-emerald-700">{r.inspections_passed}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}
    </div>
  );
}

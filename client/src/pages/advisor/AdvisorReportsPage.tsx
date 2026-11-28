import { useEffect, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { apiRequest } from '../../api/client';
import type { AdvisorOutletContext } from '../../components/advisor/AdvisorShell';
import { LoadingState } from '../../components/common/LoadingState';
import { EmptyState } from '../../components/common/EmptyState';

interface ReportRow {
  program: string;
  total_advisees: number;
  pending_count: number;
  approved_count: number;
  returned_count: number;
}

export function AdvisorReportsPage() {
  const { selectedTermId } = useOutletContext<AdvisorOutletContext>();
  const [rows, setRows] = useState<ReportRow[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    apiRequest<{ byProgram: ReportRow[] }>(
      `/api/advisor/reports${selectedTermId ? `?termId=${selectedTermId}` : ''}`
    )
      .then((res) => setRows(res.byProgram))
      .finally(() => setLoading(false));
  }, [selectedTermId]);

  if (loading) return <LoadingState label="Generating authorized scope report..." />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Reports (Authorized Scope)</h1>
        <p className="text-sm text-slate-500">Live advising summary across your assigned programs for the selected semester.</p>
      </div>

      <section className="rounded-xl border border-slate-200 bg-white p-5">
        {rows.length === 0 ? (
          <EmptyState title="No report data" description="No assigned advisee data available for this term." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs text-slate-500">
                  <th className="py-2 pr-3">Program</th>
                  <th className="py-2 pr-3">Assigned Advisees</th>
                  <th className="py-2 pr-3">Pending Review</th>
                  <th className="py-2 pr-3">Recommended / Approved</th>
                  <th className="py-2">Returned</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {rows.map((r) => (
                  <tr key={r.program}>
                    <td className="py-2.5 pr-3 font-semibold text-slate-900">{r.program}</td>
                    <td className="py-2.5 pr-3">{r.total_advisees}</td>
                    <td className="py-2.5 pr-3 text-amber-700 font-semibold">{r.pending_count}</td>
                    <td className="py-2.5 pr-3 text-emerald-700 font-semibold">{r.approved_count}</td>
                    <td className="py-2.5 text-rose-700 font-semibold">{r.returned_count}</td>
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

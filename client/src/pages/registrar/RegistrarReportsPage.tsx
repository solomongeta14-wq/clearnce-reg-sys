import { useEffect, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { Download } from 'lucide-react';
import { apiRequest, getAuthToken } from '../../api/client';
import type { RegistrarOutletContext } from '../../components/registrar/RegistrarShell';
import { LoadingState } from '../../components/common/LoadingState';

interface DeptReportRow {
  department: string;
  total_students: number;
  registered_count: number;
  awaiting_registrar_count: number;
}

export function RegistrarReportsPage() {
  const { selectedTermId } = useOutletContext<RegistrarOutletContext>();
  const [rows, setRows] = useState<DeptReportRow[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    apiRequest<{ byDepartment: DeptReportRow[] }>(
      `/api/registrar/reports${selectedTermId ? `?termId=${selectedTermId}` : ''}`
    )
      .then((res) => setRows(res.byDepartment))
      .finally(() => setLoading(false));
  }, [selectedTermId]);

  if (loading) return <LoadingState label="Generating registrar analytics..." />;

  const token = getAuthToken();
  const exportUrl = `/api/registrar/reports/export?token=${encodeURIComponent(token || '')}${
    selectedTermId ? `&termId=${selectedTermId}` : ''
  }`;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Reports & Analytics</h1>
          <p className="text-sm text-slate-500">University-wide registration analytics by department.</p>
        </div>
        <a
          href={exportUrl}
          className="inline-flex items-center gap-2 rounded-lg bg-eu-green px-4 py-2 text-xs font-semibold text-white hover:bg-eu-green-dark"
        >
          <Download className="h-4 w-4" />
          Export University CSV
        </a>
      </div>

      <section className="rounded-xl border border-slate-200 bg-white p-5">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs sm:text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs text-slate-500">
                <th className="py-2 pr-3">Department</th>
                <th className="py-2 pr-3">Total Students</th>
                <th className="py-2 pr-3">Officially Registered</th>
                <th className="py-2">Awaiting Registrar</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rows.map((r) => (
                <tr key={r.department}>
                  <td className="py-2.5 pr-3 font-semibold">{r.department}</td>
                  <td className="py-2.5 pr-3">{r.total_students}</td>
                  <td className="py-2.5 pr-3 font-semibold text-emerald-700">{r.registered_count}</td>
                  <td className="py-2.5 font-semibold text-amber-700">{r.awaiting_registrar_count}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

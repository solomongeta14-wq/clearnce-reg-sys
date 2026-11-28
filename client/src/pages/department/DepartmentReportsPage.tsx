import { useEffect, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { Download } from 'lucide-react';
import { apiRequest, getAuthToken } from '../../api/client';
import type { DepartmentOutletContext } from '../../components/department/DepartmentShell';
import { LoadingState } from '../../components/common/LoadingState';
import { EmptyState } from '../../components/common/EmptyState';

interface ReportSummaryRow {
  program: string;
  year_of_study: number;
  total_students: number;
  registered_count: number;
  awaiting_dept_count: number;
  returned_count: number;
}

export function DepartmentReportsPage() {
  const { selectedTermId } = useOutletContext<DepartmentOutletContext>();
  const [department, setDepartment] = useState('');
  const [summary, setSummary] = useState<ReportSummaryRow[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    apiRequest<{ department: string; summary: ReportSummaryRow[] }>(
      `/api/department/reports${selectedTermId ? `?termId=${selectedTermId}` : ''}`
    )
      .then((res) => {
        setDepartment(res.department);
        setSummary(res.summary);
      })
      .finally(() => setLoading(false));
  }, [selectedTermId]);

  if (loading) return <LoadingState label="Generating department report..." />;

  const token = getAuthToken();
  const exportUrl = `/api/department/reports/export?token=${encodeURIComponent(token || '')}${
    selectedTermId ? `&termId=${selectedTermId}` : ''
  }`;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Department Reports</h1>
          <p className="text-sm text-slate-500">Registration statistics scoped strictly to {department}.</p>
        </div>
        <a
          href={exportUrl}
          className="inline-flex items-center gap-2 rounded-lg bg-eu-green px-4 py-2 text-xs font-semibold text-white hover:bg-eu-green-dark"
        >
          <Download className="h-4 w-4" />
          Export CSV Report
        </a>
      </div>

      <section className="rounded-xl border border-slate-200 bg-white p-5">
        {summary.length === 0 ? (
          <EmptyState title="No report data" description="No student records found for this department." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs text-slate-500">
                  <th className="py-2 pr-3">Program</th>
                  <th className="py-2 pr-3">Year</th>
                  <th className="py-2 pr-3">Total Students</th>
                  <th className="py-2 pr-3">Dept / Final Approved</th>
                  <th className="py-2 pr-3">Awaiting Dept</th>
                  <th className="py-2">Returned</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {summary.map((r, idx) => (
                  <tr key={idx}>
                    <td className="py-2.5 pr-3 font-semibold">{r.program}</td>
                    <td className="py-2.5 pr-3">Year {r.year_of_study}</td>
                    <td className="py-2.5 pr-3">{r.total_students}</td>
                    <td className="py-2.5 pr-3 font-semibold text-emerald-700">{r.registered_count}</td>
                    <td className="py-2.5 pr-3 font-semibold text-amber-700">{r.awaiting_dept_count}</td>
                    <td className="py-2.5 font-semibold text-rose-700">{r.returned_count}</td>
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

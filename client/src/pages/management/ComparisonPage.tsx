import { useEffect, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { apiRequest } from '../../api/client';
import { LoadingState } from '../../components/common/LoadingState';
import { AlertBanner } from '../../components/common/AlertBanner';
import type { ManagementOutletContext } from '../../components/management/ManagementShell';

interface DeptComparisonRow {
  faculty: string;
  department: string;
  total_students: number;
  registered_students: number;
  holds_count: number;
}

export function ComparisonPage() {
  const { termId } = useOutletContext<ManagementOutletContext>();
  const [rows, setRows] = useState<DeptComparisonRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    setLoading(true);
    const q = termId ? `?termId=${encodeURIComponent(termId)}` : '';
    apiRequest<{ departments: DeptComparisonRow[] }>(`/api/management/comparison${q}`)
      .then((res) => setRows(res.departments || []))
      .catch((err) => setError(err instanceof Error ? err.message : 'Failed to load comparison'))
      .finally(() => setLoading(false));
  }, [termId]);

  if (loading) return <LoadingState message="Loading college & department comparison..." />;
  if (error) return <AlertBanner variant="error" title="Error" message={error} />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">College / Department Comparison</h1>
        <p className="mt-1 text-sm text-slate-600">
          Side-by-side registration completion and academic hold rates across academic units
        </p>
      </div>

      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm">
        <table className="min-w-full divide-y divide-slate-200 text-sm">
          <thead className="bg-slate-50 text-left text-xs font-semibold uppercase text-slate-600">
            <tr>
              <th className="px-4 py-3">College / Faculty</th>
              <th className="px-4 py-3">Department</th>
              <th className="px-4 py-3 text-right">Total Students</th>
              <th className="px-4 py-3 text-right">Registered</th>
              <th className="px-4 py-3 text-right">Completion %</th>
              <th className="px-4 py-3 text-right">Academic Holds</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {rows.map((r, i) => {
              const rate = r.total_students ? Math.round((r.registered_students / r.total_students) * 100) : 0;
              return (
                <tr key={i} className="hover:bg-slate-50">
                  <td className="px-4 py-3 font-medium text-slate-800">{r.faculty}</td>
                  <td className="px-4 py-3 text-slate-700">{r.department}</td>
                  <td className="px-4 py-3 text-right">{r.total_students}</td>
                  <td className="px-4 py-3 text-right text-emerald-700">{r.registered_students}</td>
                  <td className="px-4 py-3 text-right font-semibold">{rate}%</td>
                  <td className="px-4 py-3 text-right text-rose-700">{r.holds_count}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

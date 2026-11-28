import { useEffect, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { apiRequest } from '../../api/client';
import { LoadingState } from '../../components/common/LoadingState';
import { AlertBanner } from '../../components/common/AlertBanner';
import type { ManagementOutletContext } from '../../components/management/ManagementShell';

interface PopulationRow {
  faculty: string;
  department: string;
  year_of_study: number;
  student_type: string;
  academic_status: string;
  count: number;
}

export function StudentPopulationPage() {
  const { buildQuery } = useOutletContext<ManagementOutletContext>();
  const [rows, setRows] = useState<PopulationRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    setLoading(true);
    apiRequest<{ population: PopulationRow[] }>(`/api/management/population${buildQuery()}`)
      .then((res) => setRows(res.population || []))
      .catch((err) => setError(err instanceof Error ? err.message : 'Failed to load population summary'))
      .finally(() => setLoading(false));
  }, [buildQuery]);

  if (loading) return <LoadingState message="Loading student population..." />;
  if (error) return <AlertBanner variant="error" title="Error" message={error} />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Student Population</h1>
        <p className="mt-1 text-sm text-slate-600">
          Aggregated enrollment counts by college, department, year of study, cohort type, and academic standing (no individual PII)
        </p>
      </div>

      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm">
        <table className="min-w-full divide-y divide-slate-200 text-sm">
          <thead className="bg-slate-50 text-left text-xs font-semibold uppercase text-slate-600">
            <tr>
              <th className="px-4 py-3">College / Faculty</th>
              <th className="px-4 py-3">Department</th>
              <th className="px-4 py-3">Year</th>
              <th className="px-4 py-3">Cohort Type</th>
              <th className="px-4 py-3">Academic Standing</th>
              <th className="px-4 py-3 text-right">Student Count</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {rows.map((r, i) => (
              <tr key={i} className="hover:bg-slate-50">
                <td className="px-4 py-3 font-medium text-slate-800">{r.faculty}</td>
                <td className="px-4 py-3 text-slate-700">{r.department}</td>
                <td className="px-4 py-3 text-slate-600">Year {r.year_of_study}</td>
                <td className="px-4 py-3 text-slate-600 capitalize">{r.student_type}</td>
                <td className="px-4 py-3 text-slate-700">{r.academic_status}</td>
                <td className="px-4 py-3 text-right font-semibold text-slate-900">{r.count}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

import { useEffect, useState } from 'react';
import { apiRequest } from '../../api/client';
import { LoadingState } from '../../components/common/LoadingState';
import { AlertBanner } from '../../components/common/AlertBanner';
import { StatusBadge } from '../../components/common/StatusBadge';

interface ImportBatch {
  id: number;
  batch_code: string;
  intake_year: string;
  program: string;
  source_system: string;
  total_rows: number;
  valid_rows: number;
  error_rows: number;
  status: string;
  created_at: string;
}

export function ImportHistoryPage() {
  const [batches, setBatches] = useState<ImportBatch[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    setLoading(true);
    apiRequest<{ batches: ImportBatch[] }>('/api/admissions/imports')
      .then((res) => setBatches(res.batches || []))
      .catch((err) => setError(err instanceof Error ? err.message : 'Failed to load import history'))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingState label="Loading import history..." />;
  if (error) return <AlertBanner variant="error" title="Error" message={error} />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Import History</h1>
        <p className="mt-1 text-sm text-slate-600">
          Audit log of all admission placement imports, validation counts, and commit outcomes
        </p>
      </div>

      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm">
        <table className="min-w-full divide-y divide-slate-200 text-sm">
          <thead className="bg-slate-50 text-left text-xs font-semibold uppercase text-slate-600">
            <tr>
              <th className="px-4 py-3">Batch Code</th>
              <th className="px-4 py-3">Source</th>
              <th className="px-4 py-3">Intake</th>
              <th className="px-4 py-3">Program</th>
              <th className="px-4 py-3 text-right">Total</th>
              <th className="px-4 py-3 text-right">Valid</th>
              <th className="px-4 py-3 text-right">Errors</th>
              <th className="px-4 py-3">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {batches.map((b) => (
              <tr key={b.id} className="hover:bg-slate-50">
                <td className="px-4 py-3 font-mono text-xs font-semibold text-slate-800">{b.batch_code}</td>
                <td className="px-4 py-3 text-slate-600">{b.source_system}</td>
                <td className="px-4 py-3 text-slate-600">{b.intake_year}</td>
                <td className="px-4 py-3 text-slate-800">{b.program}</td>
                <td className="px-4 py-3 text-right">{b.total_rows}</td>
                <td className="px-4 py-3 text-right text-emerald-700">{b.valid_rows}</td>
                <td className="px-4 py-3 text-right text-rose-600">{b.error_rows}</td>
                <td className="px-4 py-3">
                  <StatusBadge status={b.status} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

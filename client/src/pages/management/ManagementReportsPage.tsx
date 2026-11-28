import { useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { Download, ShieldCheck } from 'lucide-react';
import { getAuthToken } from '../../api/client';
import { AlertBanner } from '../../components/common/AlertBanner';
import type { ManagementOutletContext } from '../../components/management/ManagementShell';

export function ManagementReportsPage() {
  const { buildQuery, faculty, department } = useOutletContext<ManagementOutletContext>();
  const [downloading, setDownloading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const handleDownloadCsv = async () => {
    setDownloading(true);
    setError('');
    setSuccess('');
    try {
      const token = getAuthToken();
      const res = await fetch(`/api/management/reports/export${buildQuery()}`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      if (!res.ok) {
        throw new Error('Failed to export executive summary CSV');
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'university_executive_summary.csv';
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      setSuccess('De-identified executive summary CSV downloaded successfully.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Export failed');
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Reports & Exports</h1>
        <p className="mt-1 text-sm text-slate-600">
          Download aggregated, de-identified executive reports respecting active term, college, and department filters
        </p>
      </div>

      {error && <AlertBanner variant="error" title="Export Failed" message={error} />}
      {success && <AlertBanner variant="success" title="Export Complete" message={success} />}

      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
              <ShieldCheck className="h-4 w-4" />
              Strictly De-identified (No Student Names or IDs)
            </div>
            <h2 className="text-lg font-semibold text-slate-900">
              University Executive Registration & Enrollment Summary (CSV)
            </h2>
            <p className="text-sm text-slate-600">
              Current scope:{' '}
              <strong>{faculty || 'All Colleges'}</strong> / <strong>{department || 'All Departments'}</strong>
            </p>
          </div>
          <button
            onClick={handleDownloadCsv}
            disabled={downloading}
            className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
          >
            <Download className="h-4 w-4" />
            {downloading ? 'Preparing CSV...' : 'Download Executive CSV'}
          </button>
        </div>
      </div>
    </div>
  );
}

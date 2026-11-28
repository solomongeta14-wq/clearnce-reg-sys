import { useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { Download } from 'lucide-react';
import { getAuthToken } from '../../api/client';
import { AlertBanner } from '../../components/common/AlertBanner';
import type { AdmissionsOutletContext } from '../../components/admissions/AdmissionsShell';

export function AdmissionsReportsPage() {
  const { buildQuery, intakeYear } = useOutletContext<AdmissionsOutletContext>();
  const [downloading, setDownloading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const handleDownload = async () => {
    setDownloading(true);
    setError('');
    setSuccess('');
    try {
      const token = getAuthToken();
      const res = await fetch(`/api/admissions/reports/export${buildQuery()}`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      if (!res.ok) throw new Error('Failed to export admissions CSV');
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'admissions_onboarding_report.csv';
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      setSuccess('Admissions onboarding CSV exported successfully.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Export failed');
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Admissions Reports</h1>
        <p className="mt-1 text-sm text-slate-600">
          Export onboarding, document verification, and Student ID allocation status reports
        </p>
      </div>

      {error && <AlertBanner variant="error" title="Export Failed" message={error} />}
      {success && <AlertBanner variant="success" title="Exported" message={success} />}

      <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <div>
          <h2 className="text-base font-semibold text-slate-900">
            Admitted Student Onboarding Reconciliation (CSV)
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Intake Scope: <strong>{intakeYear || 'All Intake Years'}</strong>
          </p>
        </div>
        <button
          onClick={handleDownload}
          disabled={downloading}
          className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
        >
          <Download className="h-4 w-4" />
          {downloading ? 'Exporting...' : 'Download CSV Report'}
        </button>
      </div>
    </div>
  );
}

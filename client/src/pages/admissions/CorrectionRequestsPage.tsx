import { useEffect, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { CheckCircle2 } from 'lucide-react';
import { apiRequest } from '../../api/client';
import { LoadingState } from '../../components/common/LoadingState';
import { AlertBanner } from '../../components/common/AlertBanner';
import { StatusBadge } from '../../components/common/StatusBadge';
import type { AdmissionsOutletContext } from '../../components/admissions/AdmissionsShell';

interface CorrectionItem {
  id: number;
  reference_number: string;
  full_name: string;
  email: string;
  program: string;
  fields_to_correct: string;
  reason: string;
  status: string;
  created_at: string;
}

export function CorrectionRequestsPage() {
  const { refreshCounts } = useOutletContext<AdmissionsOutletContext>();
  const [items, setItems] = useState<CorrectionItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const loadItems = () => {
    setLoading(true);
    apiRequest<{ corrections: CorrectionItem[] }>('/api/admissions/corrections')
      .then((res) => setItems(res.corrections || []))
      .catch((err) => setError(err instanceof Error ? err.message : 'Failed to load correction requests'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadItems();
  }, []);

  const handleResolve = async (id: number) => {
    setError('');
    setSuccess('');
    try {
      await apiRequest(`/api/admissions/corrections/${id}/resolve`, { method: 'POST' });
      setSuccess('Correction request marked resolved and returned for document verification.');
      loadItems();
      await refreshCounts();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to resolve correction');
    }
  };

  if (loading) return <LoadingState label="Loading correction requests..." />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Correction Requests</h1>
        <p className="mt-1 text-sm text-slate-600">
          Track applicant document/profile correction requests and mark resolved once resubmitted
        </p>
      </div>

      {error && <AlertBanner variant="error" title="Error" message={error} />}
      {success && <AlertBanner variant="success" title="Resolved" message={success} />}

      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm">
        <table className="min-w-full divide-y divide-slate-200 text-sm">
          <thead className="bg-slate-50 text-left text-xs font-semibold uppercase text-slate-600">
            <tr>
              <th className="px-4 py-3">Applicant</th>
              <th className="px-4 py-3">Fields</th>
              <th className="px-4 py-3">Reason</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {items.map((c) => (
              <tr key={c.id} className="hover:bg-slate-50">
                <td className="px-4 py-3">
                  <p className="font-medium text-slate-900">{c.full_name}</p>
                  <p className="font-mono text-xs text-slate-500">{c.reference_number}</p>
                </td>
                <td className="px-4 py-3 text-slate-700">{c.fields_to_correct}</td>
                <td className="px-4 py-3 text-xs text-slate-600">{c.reason}</td>
                <td className="px-4 py-3">
                  <StatusBadge status={c.status} />
                </td>
                <td className="px-4 py-3 text-right">
                  {c.status !== 'Resolved' && (
                    <button
                      onClick={() => handleResolve(c.id)}
                      className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-emerald-700"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" /> Mark Resolved
                    </button>
                  )}
                </td>
              </tr>
            ))}
            {items.length === 0 && (
              <tr>
                <td colSpan={5} className="px-4 py-6 text-center text-slate-500">
                  No correction requests found.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

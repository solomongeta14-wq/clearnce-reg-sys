import { useEffect, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { CheckCircle, MessageSquareWarning } from 'lucide-react';
import { apiRequest } from '../../api/client';
import { LoadingState } from '../../components/common/LoadingState';
import { AlertBanner } from '../../components/common/AlertBanner';
import { StatusBadge } from '../../components/common/StatusBadge';
import type { AdmissionsOutletContext } from '../../components/admissions/AdmissionsShell';

interface DocRecord {
  id: number;
  reference_number: string;
  full_name: string;
  program: string;
  document_status: string;
  verification_status: string;
  notes: string | null;
}

export function DocumentVerificationPage() {
  const { buildQuery, refreshCounts } = useOutletContext<AdmissionsOutletContext>();
  const [docs, setDocs] = useState<DocRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const loadDocs = () => {
    setLoading(true);
    apiRequest<{ documents: DocRecord[] }>(`/api/admissions/documents${buildQuery()}`)
      .then((res) => setDocs(res.documents || []))
      .catch((err) => setError(err instanceof Error ? err.message : 'Failed to load document queue'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadDocs();
  }, [buildQuery]);

  const handleVerify = async (id: number) => {
    setError('');
    setSuccess('');
    try {
      await apiRequest(`/api/admissions/documents/${id}/verify`, {
        method: 'POST',
        body: JSON.stringify({ notes: 'Verified official academic documents' }),
      });
      setSuccess('Documents verified.');
      loadDocs();
      await refreshCounts();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Verification failed');
    }
  };

  const handleRequestCorrection = async (id: number) => {
    const reason = window.prompt('Enter required correction reason (mandatory):');
    if (!reason || !reason.trim()) return;
    setError('');
    setSuccess('');
    try {
      await apiRequest(`/api/admissions/documents/${id}/request-correction`, {
        method: 'POST',
        body: JSON.stringify({ reason: reason.trim(), fieldsToCorrect: 'Onboarding Documents' }),
      });
      setSuccess('Correction requested from applicant.');
      loadDocs();
      await refreshCounts();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to request correction');
    }
  };

  if (loading) return <LoadingState label="Loading document verification queue..." />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Document Verification</h1>
        <p className="mt-1 text-sm text-slate-600">
          Submitted documents require explicit admissions staff verification before ID allocation or activation
        </p>
      </div>

      {error && <AlertBanner variant="error" title="Error" message={error} />}
      {success && <AlertBanner variant="success" title="Updated" message={success} />}

      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm">
        <table className="min-w-full divide-y divide-slate-200 text-sm">
          <thead className="bg-slate-50 text-left text-xs font-semibold uppercase text-slate-600">
            <tr>
              <th className="px-4 py-3">Reference</th>
              <th className="px-4 py-3">Applicant</th>
              <th className="px-4 py-3">Program</th>
              <th className="px-4 py-3">Document Status</th>
              <th className="px-4 py-3">Notes</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {docs.map((d) => (
              <tr key={d.id} className="hover:bg-slate-50">
                <td className="px-4 py-3 font-mono text-xs text-slate-700">{d.reference_number}</td>
                <td className="px-4 py-3 font-medium text-slate-900">{d.full_name}</td>
                <td className="px-4 py-3 text-slate-600">{d.program}</td>
                <td className="px-4 py-3">
                  <StatusBadge status={d.document_status} />
                </td>
                <td className="px-4 py-3 text-xs text-slate-500">{d.notes || '—'}</td>
                <td className="px-4 py-3 text-right">
                  {d.document_status !== 'Not Submitted' && d.document_status !== 'Verified' && (
                    <div className="inline-flex gap-1.5">
                      <button
                        onClick={() => handleVerify(d.id)}
                        className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-emerald-700"
                      >
                        <CheckCircle className="h-3.5 w-3.5" /> Verify
                      </button>
                      <button
                        onClick={() => handleRequestCorrection(d.id)}
                        className="inline-flex items-center gap-1 rounded-lg bg-rose-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-rose-700"
                      >
                        <MessageSquareWarning className="h-3.5 w-3.5" /> Correction
                      </button>
                    </div>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

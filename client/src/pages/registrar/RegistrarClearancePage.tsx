import { useEffect, useState, useCallback } from 'react';
import { useOutletContext } from 'react-router-dom';
import { ShieldCheck } from 'lucide-react';
import { apiRequest } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import type { RegistrarOutletContext } from '../../components/registrar/RegistrarShell';
import { LoadingState } from '../../components/common/LoadingState';
import { StatusBadge } from '../../components/common/StatusBadge';
import { EmptyState } from '../../components/common/EmptyState';
import { AlertBanner } from '../../components/common/AlertBanner';
import { ConfirmDialog } from '../../components/common/ConfirmDialog';

interface ClearanceCaseRow {
  id: number;
  reference_number: string;
  student_id_number: string;
  full_name: string;
  department: string;
  reason: string;
  status: string;
  readyForFinalCertification: boolean;
  tasks: Array<{ id: number; office_name: string; status: string }>;
}

export function RegistrarClearancePage() {
  const { user } = useAuth();
  const { selectedTermId, refreshCounts } = useOutletContext<RegistrarOutletContext>();
  const [cases, setCases] = useState<ClearanceCaseRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [certifyTarget, setCertifyTarget] = useState<ClearanceCaseRow | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; msg: string } | null>(null);

  const load = useCallback(() => {
    setLoading(true);
    apiRequest<{ clearanceCases: ClearanceCaseRow[] }>(
      `/api/registrar/clearance${selectedTermId ? `?termId=${selectedTermId}` : ''}`
    )
      .then((res) => setCases(res.clearanceCases))
      .finally(() => setLoading(false));
  }, [selectedTermId]);

  useEffect(() => {
    load();
  }, [load]);

  const handleCertify = async () => {
    if (!certifyTarget) return;
    setFeedback(null);
    try {
      const res = await apiRequest<{ certificateReference: string }>(
        `/api/registrar/clearance/${certifyTarget.id}/certify`,
        { method: 'POST' }
      );
      setCertifyTarget(null);
      setFeedback({
        type: 'success',
        msg: `Final clearance certified! Certificate issued (${res.certificateReference}).`
      });
      await Promise.all([load(), refreshCounts()]);
    } catch (err) {
      setCertifyTarget(null);
      setFeedback({ type: 'error', msg: err instanceof Error ? err.message : 'Certification failed' });
    }
  };

  if (loading) return <LoadingState label="Loading clearance cases..." />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Clearance Management</h1>
        <p className="text-sm text-slate-500">
          Verify office sign-offs and issue final clearance certificates (requires Registrar Manager authority).
        </p>
      </div>

      {feedback && <AlertBanner variant={feedback.type} message={feedback.msg} />}

      <section className="space-y-4">
        {cases.length === 0 ? (
          <EmptyState title="No clearance cases" description="Student clearance cases for the selected term will appear here." />
        ) : (
          cases.map((c) => (
            <div key={c.id} className="rounded-xl border border-slate-200 bg-white p-5">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                <div>
                  <p className="text-sm font-semibold text-slate-900">
                    {c.full_name} ({c.student_id_number}) — <span className="font-mono">{c.reference_number}</span>
                  </p>
                  <p className="text-xs text-slate-500">{c.department} • {c.reason}</p>
                </div>
                <div className="flex items-center gap-2">
                  <StatusBadge status={c.status} />
                  {user?.role === 'registrar_manager' && c.status !== 'Approved' && (
                    <button
                      type="button"
                      disabled={!c.readyForFinalCertification}
                      onClick={() => setCertifyTarget(c)}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-eu-green px-3 py-1.5 text-xs font-semibold text-white hover:bg-eu-green-dark disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      <ShieldCheck className="h-3.5 w-3.5" />
                      Issue Final Clearance
                    </button>
                  )}
                </div>
              </div>
              <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
                {c.tasks.map((t) => (
                  <div key={t.id} className="rounded-lg bg-slate-50 p-2 text-xs">
                    <p className="truncate font-medium text-slate-700">{t.office_name}</p>
                    <div className="mt-1"><StatusBadge status={t.status} /></div>
                  </div>
                ))}
              </div>
            </div>
          ))
        )}
      </section>

      <ConfirmDialog
        open={certifyTarget !== null}
        title="Issue Final Clearance Certificate"
        message={`All mandatory offices are cleared for ${certifyTarget?.full_name} (${certifyTarget?.reference_number}). Issue final clearance certificate?`}
        confirmLabel="Issue Certificate"
        onConfirm={handleCertify}
        onCancel={() => setCertifyTarget(null)}
      />
    </div>
  );
}

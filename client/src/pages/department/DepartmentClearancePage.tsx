import { useEffect, useState, useCallback } from 'react';
import { useOutletContext } from 'react-router-dom';
import { CheckCircle2, AlertCircle } from 'lucide-react';
import { apiRequest } from '../../api/client';
import type { DepartmentOutletContext } from '../../components/department/DepartmentShell';
import { LoadingState } from '../../components/common/LoadingState';
import { StatusBadge } from '../../components/common/StatusBadge';
import { EmptyState } from '../../components/common/EmptyState';
import { AlertBanner } from '../../components/common/AlertBanner';

interface ClearanceRow {
  id: number;
  reference_number: string;
  reason: string;
  case_status: string;
  student_id_number: string;
  full_name: string;
  program: string;
  task_id: number;
  lab_status: string;
  office_query: string | null;
  action_needed: string;
}

export function DepartmentClearancePage() {
  const { selectedTermId } = useOutletContext<DepartmentOutletContext>();
  const [cases, setCases] = useState<ClearanceRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [queryTaskId, setQueryTaskId] = useState<number | null>(null);
  const [queryText, setQueryText] = useState('');
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; msg: string } | null>(null);

  const load = useCallback(() => {
    setLoading(true);
    apiRequest<{ clearanceCases: ClearanceRow[] }>(
      `/api/department/clearance${selectedTermId ? `?termId=${selectedTermId}` : ''}`
    )
      .then((res) => setCases(res.clearanceCases))
      .finally(() => setLoading(false));
  }, [selectedTermId]);

  useEffect(() => {
    load();
  }, [load]);

  const handleVerify = async (taskId: number, decision: 'approve' | 'query') => {
    setFeedback(null);
    try {
      await apiRequest(`/api/department/clearance/tasks/${taskId}/verify`, {
        method: 'POST',
        body: JSON.stringify({ decision, query: queryText })
      });
      setQueryTaskId(null);
      setQueryText('');
      setFeedback({
        type: 'success',
        msg: decision === 'approve' ? 'Department clearance verified.' : 'Clearance query sent to student.'
      });
      load();
    } catch (err) {
      setFeedback({ type: 'error', msg: err instanceof Error ? err.message : 'Verification failed' });
    }
  };

  if (loading) return <LoadingState label="Loading department clearance reviews..." />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Clearance Reviews</h1>
        <p className="text-sm text-slate-500">Verify department laboratory & property obligations for your department students.</p>
      </div>

      {feedback && <AlertBanner variant={feedback.type} message={feedback.msg} />}

      <section className="rounded-xl border border-slate-200 bg-white p-5">
        {cases.length === 0 ? (
          <EmptyState title="No clearance cases" description="No students in your department have open clearance cases for this term." />
        ) : (
          <div className="space-y-4">
            {cases.map((c) => (
              <div key={c.id} className="rounded-xl border border-slate-200 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-sm font-semibold text-slate-900">
                      {c.full_name} ({c.student_id_number}) — <span className="font-mono">{c.reference_number}</span>
                    </p>
                    <p className="text-xs text-slate-500">{c.reason} • {c.action_needed}</p>
                  </div>
                  <StatusBadge status={c.lab_status} />
                </div>

                {c.lab_status !== 'Approved' && (
                  <div className="mt-3 flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => handleVerify(c.task_id, 'approve')}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-eu-green px-3 py-1.5 text-xs font-semibold text-white hover:bg-eu-green-dark"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" /> Verify & Clear Dept Lab
                    </button>
                    <button
                      type="button"
                      onClick={() => setQueryTaskId(c.task_id)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-amber-300 px-3 py-1.5 text-xs font-semibold text-amber-800 hover:bg-amber-50"
                    >
                      <AlertCircle className="h-3.5 w-3.5" /> Flag Obligation / Query
                    </button>
                  </div>
                )}

                {queryTaskId === c.task_id && (
                  <div className="mt-3 flex flex-col gap-2 rounded-lg bg-slate-50 p-3 sm:flex-row">
                    <input
                      value={queryText}
                      onChange={(e) => setQueryText(e.target.value)}
                      placeholder="Describe unreturned lab equipment or department obligation..."
                      className="flex-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs"
                    />
                    <button
                      type="button"
                      onClick={() => handleVerify(c.task_id, 'query')}
                      className="rounded-lg bg-amber-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-amber-700"
                    >
                      Send Query
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

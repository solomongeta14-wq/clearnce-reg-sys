import { useEffect, useState, useCallback } from 'react';
import { useOutletContext, useSearchParams } from 'react-router-dom';
import { CheckCircle2, AlertTriangle } from 'lucide-react';
import { apiRequest } from '../../api/client';
import type { PropertyOutletContext } from '../../components/property/PropertyShell';
import { LoadingState } from '../../components/common/LoadingState';
import { StatusBadge } from '../../components/common/StatusBadge';
import { EmptyState } from '../../components/common/EmptyState';
import { AlertBanner } from '../../components/common/AlertBanner';
import { ConfirmDialog } from '../../components/common/ConfirmDialog';

interface PropertyTaskRow {
  task_id: number;
  reference_number: string;
  student_id_number: string;
  full_name: string;
  department: string;
  status: string;
  unresolved_count: number;
}

interface AssetItem {
  id: number;
  asset_tag: string;
  item_description: string;
  category: string;
  issue_date: string;
  return_status: string;
  condition_notes: string | null;
}

interface PropertyQueuePageProps {
  title: string;
  subtitle: string;
  defaultStatus?: string;
}

export function PropertyQueuePage({ title, subtitle, defaultStatus = '' }: PropertyQueuePageProps) {
  const { refreshCounts } = useOutletContext<PropertyOutletContext>();
  const [searchParams] = useSearchParams();
  const [tasks, setTasks] = useState<PropertyTaskRow[]>([]);
  const [selectedTaskId, setSelectedTaskId] = useState<number | null>(
    searchParams.get('taskId') ? Number(searchParams.get('taskId')) : null
  );
  const [detail, setDetail] = useState<{ task: PropertyTaskRow; assets: AssetItem[] } | null>(null);
  const [loading, setLoading] = useState(true);
  const [notes, setNotes] = useState('');
  const [confirmDecision, setConfirmDecision] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; msg: string } | null>(null);

  const loadTasks = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams();
    if (defaultStatus) params.set('status', defaultStatus);
    try {
      const res = await apiRequest<{ tasks: PropertyTaskRow[] }>(`/api/property/tasks?${params.toString()}`);
      setTasks(res.tasks);
    } finally {
      setLoading(false);
    }
  }, [defaultStatus]);

  useEffect(() => {
    loadTasks();
  }, [loadTasks]);

  const loadDetail = useCallback((taskId: number) => {
    apiRequest<{ task: PropertyTaskRow; assets: AssetItem[] }>(`/api/property/tasks/${taskId}`).then(setDetail);
  }, []);

  useEffect(() => {
    if (selectedTaskId) loadDetail(selectedTaskId);
    else setDetail(null);
  }, [selectedTaskId, loadDetail]);

  const handleAssetVerify = async (assetId: number, returnStatus: string) => {
    const needsNotes = ['Damaged', 'Missing', 'Action Required', 'Waived'].includes(returnStatus);
    const conditionNotes = needsNotes
      ? window.prompt(`Enter condition notes / reason for marking ${returnStatus}:`) || ''
      : 'Returned in satisfactory condition';
    if (needsNotes && !conditionNotes.trim()) return;

    setFeedback(null);
    try {
      await apiRequest(`/api/property/assets/${assetId}/verify`, {
        method: 'POST',
        body: JSON.stringify({ returnStatus, conditionNotes })
      });
      setFeedback({ type: 'success', msg: `Asset updated to ${returnStatus}.` });
      if (selectedTaskId) loadDetail(selectedTaskId);
      await Promise.all([loadTasks(), refreshCounts()]);
    } catch (err) {
      setFeedback({ type: 'error', msg: err instanceof Error ? err.message : 'Verification failed' });
    }
  };

  const handleDecision = async () => {
    if (!selectedTaskId || !confirmDecision) return;
    setFeedback(null);
    try {
      await apiRequest(`/api/property/tasks/${selectedTaskId}/decide`, {
        method: 'POST',
        body: JSON.stringify({ decision: confirmDecision, notes })
      });
      setConfirmDecision(null);
      setNotes('');
      setFeedback({ type: 'success', msg: `Property clearance updated to ${confirmDecision}.` });
      loadDetail(selectedTaskId);
      await Promise.all([loadTasks(), refreshCounts()]);
    } catch (err) {
      setConfirmDecision(null);
      setFeedback({ type: 'error', msg: err instanceof Error ? err.message : 'Decision failed' });
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">{title}</h1>
        <p className="text-sm text-slate-500">{subtitle}</p>
      </div>

      {feedback && <AlertBanner variant={feedback.type} message={feedback.msg} />}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <section className="rounded-xl border border-slate-200 bg-white p-5 lg:col-span-5">
          <h2 className="text-base font-semibold text-slate-900">Clearance Queue</h2>
          <div className="mt-3">
            {loading ? (
              <LoadingState label="Loading tasks..." />
            ) : tasks.length === 0 ? (
              <EmptyState title="No tasks in this queue" description="No property clearance tasks match this filter." />
            ) : (
              <div className="divide-y divide-slate-100">
                {tasks.map((t) => (
                  <button
                    key={t.task_id}
                    type="button"
                    onClick={() => setSelectedTaskId(t.task_id)}
                    className={`flex w-full items-center justify-between gap-2 rounded-lg p-3 text-left transition ${
                      selectedTaskId === t.task_id ? 'bg-emerald-50 ring-1 ring-eu-green' : 'hover:bg-slate-50'
                    }`}
                  >
                    <div>
                      <p className="text-sm font-semibold text-slate-900">{t.full_name} ({t.student_id_number})</p>
                      <p className="text-xs text-slate-500">
                        {t.reference_number} • {t.unresolved_count} unresolved
                      </p>
                    </div>
                    <StatusBadge status={t.status} />
                  </button>
                ))}
              </div>
            )}
          </div>
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-5 lg:col-span-7">
          <h2 className="text-base font-semibold text-slate-900">Assigned Assets & Return Inspection</h2>
          {!detail ? (
            <div className="mt-4">
              <EmptyState title="Select a clearance task" description="Choose a student from the queue to inspect assigned equipment and record return status." />
            </div>
          ) : (
            <div className="mt-4 space-y-4">
              {detail.assets.length === 0 ? (
                <p className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs text-slate-600">
                  No university property or lab equipment assigned to this student.
                </p>
              ) : (
                <div className="space-y-3">
                  {detail.assets.map((a) => (
                    <div key={a.id} className="rounded-lg border border-slate-200 p-3 text-xs">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <p className="font-semibold text-slate-900">{a.asset_tag} — {a.item_description}</p>
                          <p className="text-slate-500">Issued: {a.issue_date} • {a.condition_notes || 'No condition notes'}</p>
                        </div>
                        <StatusBadge status={a.return_status} />
                      </div>
                      <div className="mt-3 flex flex-wrap gap-1.5">
                        {['Returned', 'Not Assigned', 'Damaged', 'Missing', 'Waived'].map((st) => (
                          <button
                            key={st}
                            type="button"
                            onClick={() => handleAssetVerify(a.id, st)}
                            className="rounded border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-medium hover:bg-slate-50"
                          >
                            Mark {st}
                          </button>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {detail.task.status !== 'Approved' && (
                <div className="space-y-3 border-t border-slate-100 pt-4">
                  <textarea
                    rows={2}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Inspection / clearance decision notes (required for Action Required or Referred)..."
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                  />
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => setConfirmDecision('Approved')}
                      className="inline-flex items-center gap-1 rounded-lg bg-eu-green px-3 py-2 text-xs font-semibold text-white hover:bg-eu-green-dark"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" /> Confirm Property Clearance
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDecision('Query')}
                      className="inline-flex items-center gap-1 rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-800"
                    >
                      <AlertTriangle className="h-3.5 w-3.5" /> Action Required
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDecision('Referred')}
                      className="rounded-lg border border-indigo-300 px-3 py-2 text-xs font-medium text-indigo-700"
                    >
                      Refer Discrepancy
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </section>
      </div>

      <ConfirmDialog
        open={confirmDecision !== null}
        title={`Confirm Property Decision: ${confirmDecision}`}
        message={`Apply "${confirmDecision}" to ${detail?.task.full_name} (${detail?.task.reference_number})?`}
        confirmLabel="Confirm Decision"
        onConfirm={handleDecision}
        onCancel={() => setConfirmDecision(null)}
      />
    </div>
  );
}

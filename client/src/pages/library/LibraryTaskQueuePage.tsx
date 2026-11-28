import { useEffect, useState, useCallback } from 'react';
import { useOutletContext, useSearchParams } from 'react-router-dom';
import { CheckCircle2, AlertTriangle, RotateCcw } from 'lucide-react';
import { apiRequest } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import type { LibraryOutletContext } from '../../components/library/LibraryShell';
import { LoadingState } from '../../components/common/LoadingState';
import { StatusBadge } from '../../components/common/StatusBadge';
import { EmptyState } from '../../components/common/EmptyState';
import { AlertBanner } from '../../components/common/AlertBanner';
import { ConfirmDialog } from '../../components/common/ConfirmDialog';

interface TaskRow {
  task_id: number;
  reference_number: string;
  student_id_number: string;
  full_name: string;
  department: string;
  program: string;
  status: string;
  submitted_at: string;
  outstanding_count: number;
}

interface TaskDetailResponse {
  task: TaskRow & {
    office_query: string | null;
    student_response: string | null;
    evidence_original_name: string | null;
    staff_notes: string | null;
  };
  obligations: Array<{
    id: number;
    item_title: string;
    item_code: string;
    obligation_type: string;
    fine_amount: number;
    due_date: string | null;
    status: string;
  }>;
}

interface LibraryTaskQueuePageProps {
  title: string;
  subtitle: string;
  defaultStatus?: string;
}

export function LibraryTaskQueuePage({ title, subtitle, defaultStatus = '' }: LibraryTaskQueuePageProps) {
  const { user } = useAuth();
  const { search, refreshCounts } = useOutletContext<LibraryOutletContext>();
  const [searchParams] = useSearchParams();
  const [tasks, setTasks] = useState<TaskRow[]>([]);
  const [selectedTaskId, setSelectedTaskId] = useState<number | null>(
    searchParams.get('taskId') ? Number(searchParams.get('taskId')) : null
  );
  const [detail, setDetail] = useState<TaskDetailResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [notes, setNotes] = useState('');
  const [confirmDecision, setConfirmDecision] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; msg: string } | null>(null);

  const loadTasks = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams();
    if (defaultStatus) params.set('status', defaultStatus);
    if (search) params.set('search', search);
    try {
      const res = await apiRequest<{ tasks: TaskRow[] }>(`/api/library/tasks?${params.toString()}`);
      setTasks(res.tasks);
    } finally {
      setLoading(false);
    }
  }, [defaultStatus, search]);

  useEffect(() => {
    loadTasks();
  }, [loadTasks]);

  const loadDetail = useCallback((taskId: number) => {
    apiRequest<TaskDetailResponse>(`/api/library/tasks/${taskId}`).then(setDetail);
  }, []);

  useEffect(() => {
    if (selectedTaskId) loadDetail(selectedTaskId);
    else setDetail(null);
  }, [selectedTaskId, loadDetail]);

  const handleSettleObligation = async (obId: number) => {
    setFeedback(null);
    try {
      await apiRequest(`/api/library/obligations/${obId}/settle`, {
        method: 'POST',
        body: JSON.stringify({ resolution: 'Returned' })
      });
      setFeedback({ type: 'success', msg: 'Library obligation verified as Returned.' });
      if (selectedTaskId) loadDetail(selectedTaskId);
      await Promise.all([loadTasks(), refreshCounts()]);
    } catch (err) {
      setFeedback({ type: 'error', msg: err instanceof Error ? err.message : 'Settlement failed' });
    }
  };

  const handleDecision = async () => {
    if (!selectedTaskId || !confirmDecision) return;
    setFeedback(null);
    try {
      await apiRequest(`/api/library/tasks/${selectedTaskId}/decide`, {
        method: 'POST',
        body: JSON.stringify({ decision: confirmDecision, notes })
      });
      setConfirmDecision(null);
      setNotes('');
      setFeedback({ type: 'success', msg: `Library task updated to ${confirmDecision}.` });
      loadDetail(selectedTaskId);
      await Promise.all([loadTasks(), refreshCounts()]);
    } catch (err) {
      setConfirmDecision(null);
      setFeedback({ type: 'error', msg: err instanceof Error ? err.message : 'Decision failed' });
    }
  };

  const handleReopen = async () => {
    if (!selectedTaskId) return;
    const reason = window.prompt('Enter authorized supervisor reason to re-open:');
    if (!reason || !reason.trim()) return;
    try {
      await apiRequest(`/api/library/tasks/${selectedTaskId}/reopen`, {
        method: 'POST',
        body: JSON.stringify({ reason })
      });
      setFeedback({ type: 'success', msg: 'Task re-opened by Library Supervisor.' });
      loadDetail(selectedTaskId);
      await Promise.all([loadTasks(), refreshCounts()]);
    } catch (err) {
      setFeedback({ type: 'error', msg: err instanceof Error ? err.message : 'Re-open failed' });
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
          <h2 className="text-base font-semibold text-slate-900">Task Queue</h2>
          <div className="mt-3">
            {loading ? (
              <LoadingState label="Loading tasks..." />
            ) : tasks.length === 0 ? (
              <EmptyState title="No tasks in this queue" description="No library clearance tasks match this filter." />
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
                        {t.reference_number} • {t.outstanding_count > 0 ? `${t.outstanding_count} outstanding` : 'No outstanding items'}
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
          <h2 className="text-base font-semibold text-slate-900">Obligation Check & Evidence Panel</h2>
          {!detail ? (
            <div className="mt-4">
              <EmptyState title="Select a clearance task" description="Choose a student task on the left to inspect verified library obligations and evidence." />
            </div>
          ) : (
            <div className="mt-4 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-slate-50 p-3 text-xs">
                <div>
                  <p className="font-semibold text-slate-900">{detail.task.full_name} ({detail.task.student_id_number})</p>
                  <p className="text-slate-500">{detail.task.department} • Ref: {detail.task.reference_number}</p>
                </div>
                <StatusBadge status={detail.task.status} />
              </div>

              {/* Verified Library Obligations */}
              <div>
                <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">Verified Library Obligations</h3>
                {detail.obligations.length === 0 ? (
                  <p className="mt-2 rounded-lg border border-slate-200 p-3 text-xs text-slate-600">
                    No unreturned books, fines, or library obligations recorded.
                  </p>
                ) : (
                  <div className="mt-2 space-y-2">
                    {detail.obligations.map((ob) => (
                      <div key={ob.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 p-3 text-xs">
                        <div>
                          <p className="font-semibold text-slate-900">{ob.item_title} ({ob.item_code})</p>
                          <p className="text-slate-500">Type: {ob.obligation_type} • Fine: {ob.fine_amount} ETB • Due: {ob.due_date || 'N/A'}</p>
                        </div>
                        <div className="flex items-center gap-2">
                          <StatusBadge status={ob.status} />
                          {ob.status === 'Outstanding' && (
                            <button
                              type="button"
                              onClick={() => handleSettleObligation(ob.id)}
                              className="rounded bg-eu-green px-2.5 py-1 text-xs font-semibold text-white hover:bg-eu-green-dark"
                            >
                              Verify Returned
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Evidence & Comment Panel */}
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs">
                <p className="font-semibold text-slate-800">Student Evidence & Comments</p>
                <p className="mt-1 text-[11px] text-slate-500">
                  Note: A student-uploaded receipt is not automatic proof of settlement; verify against library records above.
                </p>
                {detail.task.student_response ? (
                  <p className="mt-2 text-slate-700">
                    <strong>Response:</strong> {detail.task.student_response}{' '}
                    {detail.task.evidence_original_name && <span className="font-mono text-eu-green">[{detail.task.evidence_original_name}]</span>}
                  </p>
                ) : (
                  <p className="mt-2 text-slate-500">No student response or evidence uploaded.</p>
                )}
              </div>

              {/* Decision Controls */}
              {detail.task.status !== 'Approved' ? (
                <div className="space-y-3 border-t border-slate-100 pt-4">
                  <textarea
                    rows={2}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Supporting notes / next step explanation (required for Action Required or Referred)..."
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                  />
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => setConfirmDecision('Approved')}
                      className="inline-flex items-center gap-1 rounded-lg bg-eu-green px-3 py-2 text-xs font-semibold text-white hover:bg-eu-green-dark"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" /> Mark Cleared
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
                      onClick={() => setConfirmDecision('Not Applicable')}
                      className="rounded-lg border border-slate-300 px-3 py-2 text-xs font-medium text-slate-700"
                    >
                      Not Applicable
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDecision('Referred')}
                      className="rounded-lg border border-indigo-300 px-3 py-2 text-xs font-medium text-indigo-700"
                    >
                      Refer to Supervisor
                    </button>
                  </div>
                </div>
              ) : (
                user?.role === 'library_supervisor' && (
                  <button
                    type="button"
                    onClick={handleReopen}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    <RotateCcw className="h-3.5 w-3.5" /> Re-open Task (Supervisor)
                  </button>
                )
              )}
            </div>
          )}
        </section>
      </div>

      <ConfirmDialog
        open={confirmDecision !== null}
        title={`Confirm Library Decision: ${confirmDecision}`}
        message={`Apply "${confirmDecision}" to ${detail?.task.full_name} (${detail?.task.reference_number})?`}
        confirmLabel="Confirm Decision"
        onConfirm={handleDecision}
        onCancel={() => setConfirmDecision(null)}
      />
    </div>
  );
}

import { useEffect, useState, useCallback } from 'react';
import { useOutletContext, useSearchParams } from 'react-router-dom';
import { CheckCircle2, AlertTriangle, Lock } from 'lucide-react';
import { apiRequest } from '../../api/client';
import type { StudentAffairsOutletContext } from '../../components/studentAffairs/StudentAffairsShell';
import { LoadingState } from '../../components/common/LoadingState';
import { StatusBadge } from '../../components/common/StatusBadge';
import { EmptyState } from '../../components/common/EmptyState';
import { AlertBanner } from '../../components/common/AlertBanner';
import { ConfirmDialog } from '../../components/common/ConfirmDialog';

interface SaTaskRow {
  task_id: number;
  reference_number: string;
  student_id_number: string;
  full_name: string;
  department: string;
  status: string;
  due_date: string;
}

interface SaDetail {
  task: SaTaskRow & { student_response: string | null; evidence_original_name: string | null };
  serviceRecord: {
    id: number;
    service_category: string;
    summary: string;
    confidential_notes: string | null;
    id_card_returned: number;
    club_handover_done: number;
  } | null;
}

interface StudentAffairsQueuePageProps {
  title: string;
  subtitle: string;
  defaultStatus?: string;
}

export function StudentAffairsQueuePage({ title, subtitle, defaultStatus = '' }: StudentAffairsQueuePageProps) {
  const { refreshCounts } = useOutletContext<StudentAffairsOutletContext>();
  const [searchParams] = useSearchParams();
  const [tasks, setTasks] = useState<SaTaskRow[]>([]);
  const [selectedTaskId, setSelectedTaskId] = useState<number | null>(
    searchParams.get('taskId') ? Number(searchParams.get('taskId')) : null
  );
  const [detail, setDetail] = useState<SaDetail | null>(null);
  const [loading, setLoading] = useState(true);

  const [idCardReturned, setIdCardReturned] = useState(false);
  const [clubHandoverDone, setClubHandoverDone] = useState(false);
  const [confidentialNotes, setConfidentialNotes] = useState('');
  const [studentMessage, setStudentMessage] = useState('');
  const [confirmDecision, setConfirmDecision] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; msg: string } | null>(null);

  const loadTasks = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams();
    if (defaultStatus) params.set('status', defaultStatus);
    try {
      const res = await apiRequest<{ tasks: SaTaskRow[] }>(`/api/student-affairs/tasks?${params.toString()}`);
      setTasks(res.tasks);
    } finally {
      setLoading(false);
    }
  }, [defaultStatus]);

  useEffect(() => {
    loadTasks();
  }, [loadTasks]);

  const loadDetail = useCallback((taskId: number) => {
    apiRequest<SaDetail>(`/api/student-affairs/tasks/${taskId}`).then((res) => {
      setDetail(res);
      setIdCardReturned(Boolean(res.serviceRecord?.id_card_returned));
      setClubHandoverDone(Boolean(res.serviceRecord?.club_handover_done));
      setConfidentialNotes(res.serviceRecord?.confidential_notes || '');
    });
  }, []);

  useEffect(() => {
    if (selectedTaskId) loadDetail(selectedTaskId);
    else setDetail(null);
  }, [selectedTaskId, loadDetail]);

  const handleSaveChecklist = async () => {
    if (!selectedTaskId) return;
    setFeedback(null);
    try {
      await apiRequest(`/api/student-affairs/tasks/${selectedTaskId}/checklist`, {
        method: 'POST',
        body: JSON.stringify({ idCardReturned, clubHandoverDone, confidentialNotes })
      });
      setFeedback({ type: 'success', msg: 'Student Affairs checklist and confidential notes saved.' });
      loadDetail(selectedTaskId);
    } catch (err) {
      setFeedback({ type: 'error', msg: err instanceof Error ? err.message : 'Save failed' });
    }
  };

  const handleDecision = async () => {
    if (!selectedTaskId || !confirmDecision) return;
    setFeedback(null);
    try {
      await apiRequest(`/api/student-affairs/tasks/${selectedTaskId}/decide`, {
        method: 'POST',
        body: JSON.stringify({ decision: confirmDecision, studentMessage, confidentialNotes })
      });
      setConfirmDecision(null);
      setStudentMessage('');
      setFeedback({ type: 'success', msg: `Student Affairs task updated to ${confirmDecision}.` });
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
          <h2 className="text-base font-semibold text-slate-900">Task Queue</h2>
          <div className="mt-3">
            {loading ? (
              <LoadingState label="Loading tasks..." />
            ) : tasks.length === 0 ? (
              <EmptyState title="No tasks in this queue" description="No Student Affairs tasks match this filter." />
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
                      <p className="text-xs text-slate-500">{t.reference_number} • Due {t.due_date}</p>
                    </div>
                    <StatusBadge status={t.status} />
                  </button>
                ))}
              </div>
            )}
          </div>
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-5 lg:col-span-7">
          <h2 className="text-base font-semibold text-slate-900">Requirements Checklist & Confidential Notes</h2>
          {!detail ? (
            <div className="mt-4">
              <EmptyState title="Select a task" description="Choose a student task on the left to review Student Affairs requirements." />
            </div>
          ) : (
            <div className="mt-4 space-y-4">
              <div className="space-y-3 rounded-lg border border-slate-200 bg-slate-50 p-4 text-xs">
                <p className="font-semibold text-slate-900">University Student-Affairs Checklist</p>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <label className="flex items-center gap-2 rounded border border-slate-200 bg-white p-2">
                    <input type="checkbox" checked={idCardReturned} onChange={(e) => setIdCardReturned(e.target.checked)} />
                    <span>Student ID Card returned / verified</span>
                  </label>
                  <label className="flex items-center gap-2 rounded border border-slate-200 bg-white p-2">
                    <input type="checkbox" checked={clubHandoverDone} onChange={(e) => setClubHandoverDone(e.target.checked)} />
                    <span>Student Union / Club handover complete</span>
                  </label>
                </div>

                <div>
                  <label className="flex items-center gap-1.5 font-semibold text-rose-800">
                    <Lock className="h-3.5 w-3.5" /> Confidential Internal Notes (Never visible to students)
                  </label>
                  <textarea
                    rows={2}
                    value={confidentialNotes}
                    onChange={(e) => setConfidentialNotes(e.target.value)}
                    placeholder="Internal-only Student Affairs notes..."
                    className="mt-1 w-full rounded-lg border border-rose-200 bg-white px-3 py-2 text-xs"
                  />
                </div>

                <button
                  type="button"
                  onClick={handleSaveChecklist}
                  className="rounded-lg border border-eu-green bg-white px-3 py-1.5 text-xs font-semibold text-eu-green hover:bg-emerald-50"
                >
                  Save Checklist & Internal Notes
                </button>
              </div>

              {detail.task.status !== 'Approved' && (
                <div className="space-y-3 border-t border-slate-100 pt-4">
                  <label className="block text-xs font-semibold text-slate-700">
                    Student-Visible Status Message (required for Action Required or Referrals)
                  </label>
                  <textarea
                    rows={2}
                    value={studentMessage}
                    onChange={(e) => setStudentMessage(e.target.value)}
                    placeholder="Clear, non-confidential next step for the student..."
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                  />
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => setConfirmDecision('Approved')}
                      className="inline-flex items-center gap-1 rounded-lg bg-eu-green px-3 py-2 text-xs font-semibold text-white hover:bg-eu-green-dark"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" /> Mark Complete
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
              )}
            </div>
          )}
        </section>
      </div>

      <ConfirmDialog
        open={confirmDecision !== null}
        title={`Confirm Student Affairs Decision: ${confirmDecision}`}
        message={`Apply "${confirmDecision}" to ${detail?.task.full_name} (${detail?.task.reference_number})?`}
        confirmLabel="Confirm Decision"
        onConfirm={handleDecision}
        onCancel={() => setConfirmDecision(null)}
      />
    </div>
  );
}

import { useEffect, useState, useCallback } from 'react';
import { useOutletContext, useSearchParams } from 'react-router-dom';
import { CheckCircle2, AlertTriangle, ClipboardCheck } from 'lucide-react';
import { apiRequest } from '../../api/client';
import type { DormitoryOutletContext } from '../../components/dormitory/DormitoryShell';
import { LoadingState } from '../../components/common/LoadingState';
import { StatusBadge } from '../../components/common/StatusBadge';
import { EmptyState } from '../../components/common/EmptyState';
import { AlertBanner } from '../../components/common/AlertBanner';
import { ConfirmDialog } from '../../components/common/ConfirmDialog';

interface DormTaskRow {
  task_id: number;
  reference_number: string;
  student_id_number: string;
  full_name: string;
  department: string;
  status: string;
  residence_block: string | null;
  room_number: string | null;
  key_returned: number;
  inspection_status: string | null;
}

interface DormDetail {
  task: DormTaskRow & { student_response: string | null; evidence_original_name: string | null };
  allocation: {
    id: number;
    residence_block: string;
    room_number: string;
    bed_number: string;
    key_code: string;
    key_returned: number;
    property_returned: number;
    inspection_status: string;
    inspection_notes: string | null;
  } | null;
}

interface DormitoryQueuePageProps {
  title: string;
  subtitle: string;
  defaultStatus?: string;
}

export function DormitoryQueuePage({ title, subtitle, defaultStatus = '' }: DormitoryQueuePageProps) {
  const { selectedResidence, refreshCounts } = useOutletContext<DormitoryOutletContext>();
  const [searchParams] = useSearchParams();
  const [tasks, setTasks] = useState<DormTaskRow[]>([]);
  const [selectedTaskId, setSelectedTaskId] = useState<number | null>(
    searchParams.get('taskId') ? Number(searchParams.get('taskId')) : null
  );
  const [detail, setDetail] = useState<DormDetail | null>(null);
  const [loading, setLoading] = useState(true);

  const [keyReturned, setKeyReturned] = useState(false);
  const [propertyReturned, setPropertyReturned] = useState(false);
  const [inspectionStatus, setInspectionStatus] = useState('Pending');
  const [inspectionNotes, setInspectionNotes] = useState('');

  const [notes, setNotes] = useState('');
  const [confirmDecision, setConfirmDecision] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; msg: string } | null>(null);

  const loadTasks = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams();
    if (defaultStatus) params.set('status', defaultStatus);
    if (selectedResidence) params.set('residence', selectedResidence);
    try {
      const res = await apiRequest<{ tasks: DormTaskRow[] }>(`/api/dormitory/tasks?${params.toString()}`);
      setTasks(res.tasks);
    } finally {
      setLoading(false);
    }
  }, [defaultStatus, selectedResidence]);

  useEffect(() => {
    loadTasks();
  }, [loadTasks]);

  const loadDetail = useCallback((taskId: number) => {
    apiRequest<DormDetail>(`/api/dormitory/tasks/${taskId}`).then((res) => {
      setDetail(res);
      if (res.allocation) {
        setKeyReturned(Boolean(res.allocation.key_returned));
        setPropertyReturned(Boolean(res.allocation.property_returned));
        setInspectionStatus(res.allocation.inspection_status);
        setInspectionNotes(res.allocation.inspection_notes || '');
      }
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
      await apiRequest(`/api/dormitory/tasks/${selectedTaskId}/checklist`, {
        method: 'POST',
        body: JSON.stringify({ keyReturned, propertyReturned, inspectionStatus, inspectionNotes })
      });
      setFeedback({ type: 'success', msg: 'Room inspection checklist recorded.' });
      loadDetail(selectedTaskId);
      await Promise.all([loadTasks(), refreshCounts()]);
    } catch (err) {
      setFeedback({ type: 'error', msg: err instanceof Error ? err.message : 'Checklist save failed' });
    }
  };

  const handleDecision = async () => {
    if (!selectedTaskId || !confirmDecision) return;
    setFeedback(null);
    try {
      await apiRequest(`/api/dormitory/tasks/${selectedTaskId}/decide`, {
        method: 'POST',
        body: JSON.stringify({ decision: confirmDecision, notes })
      });
      setConfirmDecision(null);
      setNotes('');
      setFeedback({ type: 'success', msg: `Dormitory clearance task updated to ${confirmDecision}.` });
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
          <h2 className="text-base font-semibold text-slate-900">Dormitory Queue</h2>
          <div className="mt-3">
            {loading ? (
              <LoadingState label="Loading tasks..." />
            ) : tasks.length === 0 ? (
              <EmptyState title="No tasks in this queue" description="No dormitory clearance tasks match this filter." />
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
                        {t.reference_number} • {t.residence_block ? `Rm ${t.room_number}` : 'No allocation'}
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
          <h2 className="text-base font-semibold text-slate-900">Inspection & Handover Checklist</h2>
          {!detail ? (
            <div className="mt-4">
              <EmptyState title="Select a dormitory task" description="Choose a student task on the left to complete room inspection and key handover." />
            </div>
          ) : (
            <div className="mt-4 space-y-4">
              {detail.allocation ? (
                <div className="space-y-3 rounded-lg border border-slate-200 bg-slate-50 p-4 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="font-semibold text-slate-900">
                        {detail.allocation.residence_block} — Room {detail.allocation.room_number} (Bed {detail.allocation.bed_number})
                      </p>
                      <p className="text-slate-500">Assigned Key: <code className="font-mono font-semibold">{detail.allocation.key_code}</code></p>
                    </div>
                    <StatusBadge status={detail.allocation.inspection_status} />
                  </div>

                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    <label className="flex items-center gap-2 rounded bg-white p-2 border border-slate-200">
                      <input type="checkbox" checked={keyReturned} onChange={(e) => setKeyReturned(e.target.checked)} />
                      <span>Room key returned ({detail.allocation.key_code})</span>
                    </label>
                    <label className="flex items-center gap-2 rounded bg-white p-2 border border-slate-200">
                      <input type="checkbox" checked={propertyReturned} onChange={(e) => setPropertyReturned(e.target.checked)} />
                      <span>Mattress / furniture verified intact</span>
                    </label>
                  </div>

                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    <select
                      value={inspectionStatus}
                      onChange={(e) => setInspectionStatus(e.target.value)}
                      className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs"
                    >
                      <option value="Pending">Inspection Pending</option>
                      <option value="Passed">Inspection Passed</option>
                      <option value="Issue Flagged">Issue Flagged</option>
                    </select>
                    <input
                      value={inspectionNotes}
                      onChange={(e) => setInspectionNotes(e.target.value)}
                      placeholder="Inspection notes..."
                      className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs"
                    />
                  </div>

                  <button
                    type="button"
                    onClick={handleSaveChecklist}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-eu-green bg-white px-3 py-1.5 text-xs font-semibold text-eu-green hover:bg-emerald-50"
                  >
                    <ClipboardCheck className="h-3.5 w-3.5" /> Save Checklist
                  </button>
                </div>
              ) : (
                <AlertBanner variant="info" message="No dormitory room allocation on record for this student." />
              )}

              {detail.task.student_response && (
                <div className="rounded-lg bg-slate-50 p-3 text-xs text-slate-700">
                  <strong>Student Response:</strong> {detail.task.student_response}{' '}
                  {detail.task.evidence_original_name && <span className="font-mono text-eu-green">[{detail.task.evidence_original_name}]</span>}
                </div>
              )}

              {detail.task.status !== 'Approved' && (
                <div className="space-y-3 border-t border-slate-100 pt-4">
                  <textarea
                    rows={2}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Decision note / corrective action explanation (required for Action Required or Referred)..."
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                  />
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => setConfirmDecision('Approved')}
                      className="inline-flex items-center gap-1 rounded-lg bg-eu-green px-3 py-2 text-xs font-semibold text-white hover:bg-eu-green-dark"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" /> Approve Dormitory Clearance
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDecision('Query')}
                      className="inline-flex items-center gap-1 rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-800"
                    >
                      <AlertTriangle className="h-3.5 w-3.5" /> Request Corrective Action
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
        title={`Confirm Dormitory Decision: ${confirmDecision}`}
        message={`Apply "${confirmDecision}" to ${detail?.task.full_name}'s dormitory task (${detail?.task.reference_number})?`}
        confirmLabel="Confirm Decision"
        onConfirm={handleDecision}
        onCancel={() => setConfirmDecision(null)}
      />
    </div>
  );
}

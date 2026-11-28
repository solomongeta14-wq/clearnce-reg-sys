import { useEffect, useState, useCallback } from 'react';
import { apiRequest } from '../../api/client';
import { LoadingState } from '../../components/common/LoadingState';
import { StatusBadge } from '../../components/common/StatusBadge';
import { AlertBanner } from '../../components/common/AlertBanner';

interface StaffRow {
  id: number;
  username: string;
  role: string;
}

interface AssignTaskRow {
  task_id: number;
  reference_number: string;
  student_id_number: string;
  full_name: string;
  status: string;
  assigned_staff_id: number | null;
  assigned_staff_username: string | null;
}

export function DormitoryAssignmentsPage() {
  const [staff, setStaff] = useState<StaffRow[]>([]);
  const [tasks, setTasks] = useState<AssignTaskRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; msg: string } | null>(null);

  const load = useCallback(() => {
    setLoading(true);
    apiRequest<{ staff: StaffRow[]; tasks: AssignTaskRow[] }>('/api/dormitory/assignments')
      .then((res) => {
        setStaff(res.staff);
        setTasks(res.tasks);
      })
      .catch((err) => setFeedback({ type: 'error', msg: err instanceof Error ? err.message : 'Forbidden' }))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleAssign = async (taskId: number, staffUserId: number) => {
    if (!staffUserId) return;
    setFeedback(null);
    try {
      await apiRequest('/api/dormitory/assignments', {
        method: 'POST',
        body: JSON.stringify({ taskId, staffUserId })
      });
      setFeedback({ type: 'success', msg: 'Dormitory task assigned.' });
      load();
    } catch (err) {
      setFeedback({ type: 'error', msg: err instanceof Error ? err.message : 'Assignment failed' });
    }
  };

  if (loading) return <LoadingState label="Loading residence staff assignments..." />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Staff Assignments (Supervisor)</h1>
        <p className="text-sm text-slate-500">Assign dormitory inspections and disputed cases to residence staff.</p>
      </div>

      {feedback && <AlertBanner variant={feedback.type} message={feedback.msg} />}

      <section className="rounded-xl border border-slate-200 bg-white p-5">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs sm:text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs text-slate-500">
                <th className="py-2 pr-3">Reference</th>
                <th className="py-2 pr-3">Student</th>
                <th className="py-2 pr-3">Status</th>
                <th className="py-2 pr-3">Assigned Staff</th>
                <th className="py-2">Reassign</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {tasks.map((t) => (
                <tr key={t.task_id}>
                  <td className="py-2.5 pr-3 font-mono font-semibold">{t.reference_number}</td>
                  <td className="py-2.5 pr-3">{t.full_name} ({t.student_id_number})</td>
                  <td className="py-2.5 pr-3"><StatusBadge status={t.status} /></td>
                  <td className="py-2.5 pr-3">{t.assigned_staff_username || 'Unassigned'}</td>
                  <td className="py-2.5">
                    <select
                      value={t.assigned_staff_id || ''}
                      onChange={(e) => handleAssign(t.task_id, Number(e.target.value))}
                      className="rounded-lg border border-slate-300 px-2.5 py-1 text-xs"
                    >
                      <option value="">Select staff...</option>
                      {staff.map((s) => (
                        <option key={s.id} value={s.id}>{s.username}</option>
                      ))}
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

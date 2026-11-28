import { useEffect, useState, useCallback } from 'react';
import { Search } from 'lucide-react';
import { apiRequest } from '../../api/client';
import { LoadingState } from '../../components/common/LoadingState';
import { StatusBadge } from '../../components/common/StatusBadge';
import { EmptyState } from '../../components/common/EmptyState';
import { AlertBanner } from '../../components/common/AlertBanner';
import type { Student } from '../../types';

export function RegistrarStudentsPage() {
  const [students, setStudents] = useState<Student[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [department, setDepartment] = useState('');
  const [editing, setEditing] = useState<Student | null>(null);
  const [nextStatus, setNextStatus] = useState('Good Standing');
  const [reason, setReason] = useState('');
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; msg: string } | null>(null);

  const load = useCallback(() => {
    setLoading(true);
    const params = new URLSearchParams();
    if (search) params.set('search', search);
    if (department) params.set('department', department);
    apiRequest<{ students: Student[] }>(`/api/registrar/students?${params.toString()}`)
      .then((res) => setStudents(res.students))
      .finally(() => setLoading(false));
  }, [search, department]);

  useEffect(() => {
    load();
  }, [load]);

  const handleStatusUpdate = async () => {
    if (!editing) return;
    setFeedback(null);
    try {
      await apiRequest(`/api/registrar/students/${editing.id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ academicStatus: nextStatus, reason })
      });
      setEditing(null);
      setReason('');
      setFeedback({ type: 'success', msg: 'Student academic status updated and audited.' });
      load();
    } catch (err) {
      setFeedback({ type: 'error', msg: err instanceof Error ? err.message : 'Status update failed' });
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Student Records</h1>
        <p className="text-sm text-slate-500">Search university student records and manage audited status transitions.</p>
      </div>

      {feedback && <AlertBanner variant={feedback.type} message={feedback.msg} />}

      <div className="grid grid-cols-1 gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:grid-cols-2">
        <div className="relative">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by student name or ID..."
            className="w-full rounded-lg border border-slate-300 py-2 pl-9 pr-3 text-xs"
          />
        </div>
        <select value={department} onChange={(e) => setDepartment(e.target.value)} className="rounded-lg border border-slate-300 px-3 py-2 text-xs">
          <option value="">All Departments</option>
          <option value="Software Engineering">Software Engineering</option>
          <option value="Computer Science">Computer Science</option>
          <option value="Electrical Engineering">Electrical Engineering</option>
        </select>
      </div>

      {editing && (
        <div className="rounded-xl border border-eu-green bg-emerald-50/50 p-4 space-y-3">
          <p className="text-sm font-semibold text-slate-900">
            Update Status for {editing.full_name} ({editing.student_id_number})
          </p>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <select value={nextStatus} onChange={(e) => setNextStatus(e.target.value)} className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs">
              <option value="Good Standing">Good Standing</option>
              <option value="Active">Active</option>
              <option value="Probation">Probation</option>
              <option value="Academic Hold">Academic Hold</option>
              <option value="Graduating">Graduating</option>
            </select>
            <input
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Mandatory reason for status transition..."
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
            />
          </div>
          <div className="flex gap-2">
            <button type="button" onClick={handleStatusUpdate} className="rounded-lg bg-eu-green px-4 py-1.5 text-xs font-semibold text-white">Save Transition</button>
            <button type="button" onClick={() => setEditing(null)} className="rounded-lg border border-slate-300 bg-white px-4 py-1.5 text-xs">Cancel</button>
          </div>
        </div>
      )}

      <section className="rounded-xl border border-slate-200 bg-white p-5">
        {loading ? (
          <LoadingState label="Loading student records..." />
        ) : students.length === 0 ? (
          <EmptyState title="No students found" description="Try adjusting your search or department filter." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs text-slate-500">
                  <th className="py-2 pr-3">Student ID</th>
                  <th className="py-2 pr-3">Name</th>
                  <th className="py-2 pr-3">Department</th>
                  <th className="py-2 pr-3">Year</th>
                  <th className="py-2 pr-3">CGPA</th>
                  <th className="py-2 pr-3">Status</th>
                  <th className="py-2 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {students.map((s) => (
                  <tr key={s.id}>
                    <td className="py-2.5 pr-3 font-mono font-semibold">{s.student_id_number}</td>
                    <td className="py-2.5 pr-3 font-medium text-slate-900">{s.full_name}</td>
                    <td className="py-2.5 pr-3 text-slate-600">{s.department}</td>
                    <td className="py-2.5 pr-3">Year {s.year_of_study}</td>
                    <td className="py-2.5 pr-3 font-semibold">{s.cgpa.toFixed(2)}</td>
                    <td className="py-2.5 pr-3"><StatusBadge status={s.academic_status} /></td>
                    <td className="py-2.5 text-right">
                      <button
                        type="button"
                        onClick={() => {
                          setEditing(s);
                          setNextStatus(s.academic_status);
                        }}
                        className="rounded border border-slate-300 px-2.5 py-1 text-xs font-medium hover:bg-slate-50"
                      >
                        Change Status
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}

import React, { useEffect, useState, useCallback } from 'react';
import { Search, UserPlus } from 'lucide-react';
import { apiRequest } from '../../api/client';
import { useOutletContext } from 'react-router-dom';
import type { AdminOutletContext } from '../../components/admin/AdminShell';
import { LoadingState } from '../../components/common/LoadingState';
import { AlertBanner } from '../../components/common/AlertBanner';
import { StatusBadge } from '../../components/common/StatusBadge';

interface AdminUserRow {
  id: number;
  username: string;
  email: string;
  role: string;
  department: string | null;
  campus: string | null;
  is_active: number;
}

export function UserManagementPage() {
  const { refreshCounts } = useOutletContext<AdminOutletContext>();
  const [users, setUsers] = useState<AdminUserRow[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; msg: string } | null>(null);

  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('Staff@2026');
  const [role, setRole] = useState('advisor');
  const [department, setDepartment] = useState('Software Engineering');
  const [reason, setReason] = useState('');

  const load = useCallback(() => {
    setLoading(true);
    apiRequest<{ users: AdminUserRow[] }>(
      `/api/admin/users${search ? `?search=${encodeURIComponent(search)}` : ''}`
    )
      .then((res) => setUsers(res.users))
      .finally(() => setLoading(false));
  }, [search]);

  useEffect(() => {
    load();
  }, [load]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    try {
      await apiRequest('/api/admin/users', {
        method: 'POST',
        body: JSON.stringify({ username, email, password, role, department, reason })
      });
      setUsername('');
      setEmail('');
      setReason('');
      setFeedback({ type: 'success', msg: 'User account created and audited.' });
      await Promise.all([load(), refreshCounts()]);
    } catch (err) {
      setFeedback({ type: 'error', msg: err instanceof Error ? err.message : 'Creation failed' });
    }
  };

  const toggleActive = async (u: AdminUserRow) => {
    const auditReason = window.prompt(`Enter audit reason to ${u.is_active ? 'suspend' : 'activate'} ${u.username}:`);
    if (!auditReason || !auditReason.trim()) return;
    setFeedback(null);
    try {
      await apiRequest(`/api/admin/users/${u.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ isActive: !u.is_active, reason: auditReason })
      });
      setFeedback({ type: 'success', msg: `Account ${u.username} updated.` });
      await Promise.all([load(), refreshCounts()]);
    } catch (err) {
      setFeedback({ type: 'error', msg: err instanceof Error ? err.message : 'Update failed' });
    }
  };

  const resetPassword = async (u: AdminUserRow) => {
    const newPassword = window.prompt(`Enter new password for ${u.username}:`, 'Staff@2026');
    if (!newPassword) return;
    const auditReason = window.prompt(`Enter audit reason for resetting ${u.username}'s password:`, 'Admin password reset');
    if (!auditReason || !auditReason.trim()) return;
    setFeedback(null);
    try {
      await apiRequest(`/api/admin/users/${u.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ password: newPassword, reason: auditReason })
      });
      setFeedback({ type: 'success', msg: `Password reset for ${u.username}.` });
      await load();
    } catch (err) {
      setFeedback({ type: 'error', msg: err instanceof Error ? err.message : 'Reset failed' });
    }
  };

  const removeUser = async (u: AdminUserRow) => {
    const auditReason = window.prompt(`Enter audit reason to permanently remove ${u.username}:`);
    if (!auditReason || !auditReason.trim()) return;
    setFeedback(null);
    try {
      await apiRequest(`/api/admin/users/${u.id}`, {
        method: 'DELETE',
        body: JSON.stringify({ reason: auditReason })
      });
      setFeedback({ type: 'success', msg: `Account ${u.username} removed.` });
      await Promise.all([load(), refreshCounts()]);
    } catch (err) {
      setFeedback({ type: 'error', msg: err instanceof Error ? err.message : 'Delete failed' });
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">User Management</h1>
        <p className="text-sm text-slate-500">Create, suspend, and manage platform accounts with mandatory audit reasons.</p>
      </div>

      {feedback && <AlertBanner variant={feedback.type} message={feedback.msg} />}

      <section className="rounded-xl border border-slate-200 bg-white p-5">
        <h2 className="flex items-center gap-2 text-base font-semibold text-slate-900">
          <UserPlus className="h-4 w-4 text-eu-green" /> Create Account
        </h2>
        <form onSubmit={handleCreate} className="mt-3 grid grid-cols-1 gap-3 text-xs sm:grid-cols-3">
          <input required value={username} onChange={(e) => setUsername(e.target.value)} placeholder="Username *" className="rounded-lg border border-slate-300 px-3 py-2" />
          <input required type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="University Email *" className="rounded-lg border border-slate-300 px-3 py-2" />
          <select value={role} onChange={(e) => setRole(e.target.value)} className="rounded-lg border border-slate-300 px-3 py-2">
            <option value="student">student</option>
            <option value="advisor">advisor</option>
            <option value="department_head">department_head</option>
            <option value="registrar">registrar</option>
            <option value="registrar_manager">registrar_manager</option>
            <option value="library_officer">library_officer</option>
            <option value="library_supervisor">library_supervisor</option>
            <option value="finance_officer">finance_officer</option>
            <option value="finance_supervisor">finance_supervisor</option>
            <option value="dormitory_officer">dormitory_officer</option>
            <option value="residence_supervisor">residence_supervisor</option>
            <option value="property_officer">property_officer</option>
            <option value="student_affairs_officer">student_affairs_officer</option>
            <option value="student_affairs_supervisor">student_affairs_supervisor</option>
            <option value="admissions_officer">admissions_officer</option>
            <option value="admissions_supervisor">admissions_supervisor</option>
            <option value="management">management</option>
            <option value="admin">admin</option>
          </select>
          <input value={department} onChange={(e) => setDepartment(e.target.value)} placeholder="Department / Office" className="rounded-lg border border-slate-300 px-3 py-2" />
          <input required value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Initial Password *" type="password" className="rounded-lg border border-slate-300 px-3 py-2" />
          <input required value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Audit Reason *" className="rounded-lg border border-slate-300 px-3 py-2" />
          <div className="sm:col-span-3">
            <button type="submit" className="rounded-lg bg-eu-green px-4 py-2 font-semibold text-white hover:bg-eu-green-dark">
              Create User Account
            </button>
          </div>
        </form>
      </section>

      <section className="rounded-xl border border-slate-200 bg-white p-5 space-y-4">
        <div className="relative max-w-sm">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search username or email..." className="w-full rounded-lg border border-slate-300 py-2 pl-9 pr-3 text-xs" />
        </div>
        {loading ? (
          <LoadingState label="Loading accounts..." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs text-slate-500">
                  <th className="py-2 pr-3">Username</th>
                  <th className="py-2 pr-3">Role</th>
                  <th className="py-2 pr-3">Department / Office</th>
                  <th className="py-2 pr-3">Status</th>
                  <th className="py-2 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {users.map((u) => (
                  <tr key={u.id}>
                    <td className="py-2.5 pr-3">
                      <p className="font-semibold text-slate-900">{u.username}</p>
                      <p className="text-xs text-slate-500">{u.email}</p>
                    </td>
                    <td className="py-2.5 pr-3 font-mono text-xs">{u.role}</td>
                    <td className="py-2.5 pr-3 text-xs text-slate-600">{u.department || '—'}</td>
                    <td className="py-2.5 pr-3"><StatusBadge status={u.is_active ? 'Active' : 'Rejected'} /></td>
                    <td className="py-2.5 text-right space-x-1.5 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => toggleActive(u)}
                        className="rounded border border-slate-300 px-2.5 py-1 text-xs font-medium hover:bg-slate-50"
                      >
                        {u.is_active ? 'Suspend' : 'Activate'}
                      </button>
                      <button
                        type="button"
                        onClick={() => resetPassword(u)}
                        className="rounded border border-slate-300 px-2.5 py-1 text-xs font-medium text-indigo-700 hover:bg-indigo-50"
                      >
                        Reset PW
                      </button>
                      <button
                        type="button"
                        onClick={() => removeUser(u)}
                        className="rounded border border-rose-200 px-2.5 py-1 text-xs font-medium text-rose-700 hover:bg-rose-50"
                      >
                        Remove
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

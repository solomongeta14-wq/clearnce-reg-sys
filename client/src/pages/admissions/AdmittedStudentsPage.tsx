import { useEffect, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { Mail, ShieldAlert, UserCheck, Search } from 'lucide-react';
import { apiRequest } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import { LoadingState } from '../../components/common/LoadingState';
import { AlertBanner } from '../../components/common/AlertBanner';
import { StatusBadge } from '../../components/common/StatusBadge';
import type { AdmissionsOutletContext } from '../../components/admissions/AdmissionsShell';

interface AdmittedStudent {
  id: number;
  reference_number: string;
  full_name: string;
  email: string;
  department: string;
  program: string;
  admission_type: string;
  intake_year: string;
  onboarding_status: string;
  document_status: string;
  verification_status: string;
  duplicate_flag: number;
  allocated_student_id: string | null;
}

export function AdmittedStudentsPage() {
  const { user } = useAuth();
  const isSupervisor = user?.role === 'admissions_supervisor';
  const { intakeYear, refreshCounts } = useOutletContext<AdmissionsOutletContext>();

  const [students, setStudents] = useState<AdmittedStudent[]>([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const loadStudents = () => {
    setLoading(true);
    const params = new URLSearchParams();
    if (intakeYear) params.set('intakeYear', intakeYear);
    if (statusFilter) params.set('status', statusFilter);
    if (search.trim()) params.set('search', search.trim());
    const q = params.toString() ? `?${params.toString()}` : '';

    apiRequest<{ students: AdmittedStudent[] }>(`/api/admissions/students${q}`)
      .then((res) => setStudents(res.students || []))
      .catch((err) => setError(err instanceof Error ? err.message : 'Failed to load admitted students'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadStudents();
  }, [intakeYear, statusFilter]);

  const handleInvite = async (id: number) => {
    setError('');
    setSuccess('');
    try {
      await apiRequest(`/api/admissions/students/${id}/invite`, { method: 'POST' });
      setSuccess('Onboarding invitation sent.');
      loadStudents();
      await refreshCounts();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to send invitation');
    }
  };

  const handleResolveDuplicate = async (id: number) => {
    const resolution = window.prompt('Enter duplicate review resolution (e.g., Confirmed unique applicant):', 'Confirmed unique applicant');
    if (!resolution) return;
    setError('');
    setSuccess('');
    try {
      await apiRequest(`/api/admissions/students/${id}/resolve-duplicate`, {
        method: 'POST',
        body: JSON.stringify({ resolution }),
      });
      setSuccess('Duplicate warning resolved.');
      loadStudents();
      await refreshCounts();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to resolve duplicate');
    }
  };

  const handleActivate = async (id: number) => {
    setError('');
    setSuccess('');
    try {
      const res = await apiRequest<{ username: string }>(`/api/admissions/students/${id}/activate`, {
        method: 'POST',
      });
      setSuccess(`Student activated and handed off to Registrar (username: ${res.username}).`);
      loadStudents();
      await refreshCounts();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Activation failed');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Admitted Students</h1>
        <p className="mt-1 text-sm text-slate-600">
          Invite admitted applicants, resolve duplicate warnings, and activate verified eligible records
        </p>
      </div>

      {error && <AlertBanner variant="error" title="Action Blocked" message={error} />}
      {success && <AlertBanner variant="success" title="Updated" message={success} />}

      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && loadStudents()}
            placeholder="Search by reference, name, email, or department..."
            className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
        >
          <option value="">All Onboarding Statuses</option>
          <option value="Not Invited">Not Invited</option>
          <option value="Invited">Invited</option>
          <option value="In Progress">In Progress</option>
          <option value="Submitted">Submitted</option>
          <option value="Correction Required">Correction Required</option>
          <option value="Ready for Activation">Ready for Activation</option>
          <option value="Activated">Activated</option>
        </select>
        <button
          onClick={loadStudents}
          className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800"
        >
          Search
        </button>
      </div>

      {loading ? (
        <LoadingState label="Loading admitted students..." />
      ) : (
        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm">
          <table className="min-w-full divide-y divide-slate-200 text-sm">
            <thead className="bg-slate-50 text-left text-xs font-semibold uppercase text-slate-600">
              <tr>
                <th className="px-4 py-3">Reference</th>
                <th className="px-4 py-3">Applicant</th>
                <th className="px-4 py-3">Program</th>
                <th className="px-4 py-3">Onboarding</th>
                <th className="px-4 py-3">Docs</th>
                <th className="px-4 py-3">Student ID</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {students.map((s) => (
                <tr key={s.id} className="hover:bg-slate-50">
                  <td className="px-4 py-3 font-mono text-xs text-slate-700">{s.reference_number}</td>
                  <td className="px-4 py-3">
                    <p className="font-medium text-slate-900">{s.full_name}</p>
                    <p className="text-xs text-slate-500">{s.email}</p>
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-700">
                    <p>{s.program}</p>
                    <p className="text-slate-500">{s.admission_type}</p>
                  </td>
                  <td className="px-4 py-3">
                    <StatusBadge status={s.onboarding_status} />
                  </td>
                  <td className="px-4 py-3">
                    <StatusBadge status={s.document_status} />
                  </td>
                  <td className="px-4 py-3 font-mono text-xs text-slate-700">
                    {s.allocated_student_id || '—'}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="inline-flex flex-wrap justify-end gap-1.5">
                      {s.duplicate_flag === 1 && (
                        <button
                          onClick={() => handleResolveDuplicate(s.id)}
                          className="inline-flex items-center gap-1 rounded-lg bg-amber-100 px-2.5 py-1 text-xs font-semibold text-amber-800 hover:bg-amber-200"
                        >
                          <ShieldAlert className="h-3.5 w-3.5" /> Resolve Dup
                        </button>
                      )}
                      {s.onboarding_status !== 'Activated' && s.duplicate_flag === 0 && (
                        <button
                          onClick={() => handleInvite(s.id)}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100"
                        >
                          <Mail className="h-3.5 w-3.5" /> Invite
                        </button>
                      )}
                      {isSupervisor && s.onboarding_status === 'Ready for Activation' && (
                        <button
                          onClick={() => handleActivate(s.id)}
                          className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-emerald-700"
                        >
                          <UserCheck className="h-3.5 w-3.5" /> Activate
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

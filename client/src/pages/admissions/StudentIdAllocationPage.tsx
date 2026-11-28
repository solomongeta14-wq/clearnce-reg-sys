import { useEffect, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { BadgeCheck, Lock } from 'lucide-react';
import { apiRequest } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import { LoadingState } from '../../components/common/LoadingState';
import { AlertBanner } from '../../components/common/AlertBanner';
import { StatusBadge } from '../../components/common/StatusBadge';
import type { AdmissionsOutletContext } from '../../components/admissions/AdmissionsShell';

interface IdCandidate {
  id: number;
  reference_number: string;
  full_name: string;
  program: string;
  verification_status: string;
  allocated_student_id: string | null;
  onboarding_status: string;
}

export function StudentIdAllocationPage() {
  const { user } = useAuth();
  const isSupervisor = user?.role === 'admissions_supervisor';
  const { refreshCounts } = useOutletContext<AdmissionsOutletContext>();

  const [candidates, setCandidates] = useState<IdCandidate[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const loadCandidates = () => {
    setLoading(true);
    apiRequest<{ candidates: IdCandidate[] }>('/api/admissions/id-allocation')
      .then((res) => setCandidates(res.candidates || []))
      .catch((err) => setError(err instanceof Error ? err.message : 'Failed to load ID allocation queue'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadCandidates();
  }, []);

  const handleAllocate = async (c: IdCandidate) => {
    const suggested = `ETS-${2100 + c.id}/19`;
    const studentIdNumber = window.prompt(`Confirm official Student ID for ${c.full_name}:`, suggested);
    if (!studentIdNumber || !studentIdNumber.trim()) return;
    setError('');
    setSuccess('');
    try {
      await apiRequest(`/api/admissions/id-allocation/${c.id}`, {
        method: 'POST',
        body: JSON.stringify({ studentIdNumber: studentIdNumber.trim() }),
      });
      setSuccess(`Allocated official Student ID ${studentIdNumber.trim()} to ${c.full_name}.`);
      loadCandidates();
      await refreshCounts();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'ID allocation failed');
    }
  };

  if (loading) return <LoadingState label="Loading ID allocation queue..." />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Student ID Allocation</h1>
        <p className="mt-1 text-sm text-slate-600">
          Authorized university Student ID assignment for verified applicants (auditable)
        </p>
      </div>

      {!isSupervisor && (
        <AlertBanner
          variant="warning"
          title="Supervisor Authority Required"
          message="Only an Admissions Supervisor can allocate or confirm official Student IDs. You are viewing this queue in read-only mode."
        />
      )}
      {error && <AlertBanner variant="error" title="Error" message={error} />}
      {success && <AlertBanner variant="success" title="Allocated" message={success} />}

      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm">
        <table className="min-w-full divide-y divide-slate-200 text-sm">
          <thead className="bg-slate-50 text-left text-xs font-semibold uppercase text-slate-600">
            <tr>
              <th className="px-4 py-3">Reference</th>
              <th className="px-4 py-3">Applicant</th>
              <th className="px-4 py-3">Program</th>
              <th className="px-4 py-3">Verification</th>
              <th className="px-4 py-3">Allocated ID</th>
              <th className="px-4 py-3 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {candidates.map((c) => (
              <tr key={c.id} className="hover:bg-slate-50">
                <td className="px-4 py-3 font-mono text-xs text-slate-700">{c.reference_number}</td>
                <td className="px-4 py-3 font-medium text-slate-900">{c.full_name}</td>
                <td className="px-4 py-3 text-slate-600">{c.program}</td>
                <td className="px-4 py-3">
                  <StatusBadge status={c.verification_status} />
                </td>
                <td className="px-4 py-3 font-mono text-xs font-semibold text-indigo-700">
                  {c.allocated_student_id || 'Unassigned'}
                </td>
                <td className="px-4 py-3 text-right">
                  {!c.allocated_student_id && isSupervisor && (
                    <button
                      onClick={() => handleAllocate(c)}
                      className="inline-flex items-center gap-1 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700"
                    >
                      <BadgeCheck className="h-3.5 w-3.5" /> Allocate ID
                    </button>
                  )}
                  {!c.allocated_student_id && !isSupervisor && (
                    <span className="inline-flex items-center gap-1 text-xs text-slate-400">
                      <Lock className="h-3.5 w-3.5" /> Supervisor Only
                    </span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

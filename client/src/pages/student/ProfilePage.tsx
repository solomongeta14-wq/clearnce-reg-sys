import React, { useEffect, useState } from 'react';
import { apiRequest } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import { useI18n } from '../../i18n/useI18n';
import type { Student } from '../../types';
import { LoadingState } from '../../components/common/LoadingState';
import { StatusBadge } from '../../components/common/StatusBadge';
import { AlertBanner } from '../../components/common/AlertBanner';
import { EmptyState } from '../../components/common/EmptyState';

interface CorrectionRequest {
  id: number;
  reference_number: string;
  field_name: string;
  current_value: string;
  requested_value: string;
  reason: string;
  status: string;
  created_at: string;
}

export function ProfilePage() {
  const { setStudent } = useAuth();
  const { t } = useI18n();
  const [profile, setProfile] = useState<Student | null>(null);
  const [requests, setRequests] = useState<CorrectionRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; msg: string } | null>(null);

  // Contact form state
  const [phone, setPhone] = useState('');
  const [personalEmail, setPersonalEmail] = useState('');
  const [emergencyName, setEmergencyName] = useState('');
  const [emergencyPhone, setEmergencyPhone] = useState('');
  const [address, setAddress] = useState('');
  const [savingContact, setSavingContact] = useState(false);

  // Correction request state
  const [fieldName, setFieldName] = useState('full_name');
  const [requestedValue, setRequestedValue] = useState('');
  const [reason, setReason] = useState('');
  const [submittingReq, setSubmittingReq] = useState(false);

  useEffect(() => {
    apiRequest<{ student: Student; correctionRequests: CorrectionRequest[] }>('/api/student/profile')
      .then((res) => {
        setProfile(res.student);
        setRequests(res.correctionRequests);
        setPhone(res.student.phone || '');
        setPersonalEmail(res.student.personal_email || '');
        setEmergencyName(res.student.emergency_contact_name || '');
        setEmergencyPhone(res.student.emergency_contact_phone || '');
        setAddress(res.student.address || '');
      })
      .finally(() => setLoading(false));
  }, []);

  const handleSaveContact = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    setSavingContact(true);
    try {
      const res = await apiRequest<{ student: Student; message: string }>('/api/student/profile/contact', {
        method: 'PATCH',
        body: JSON.stringify({
          phone,
          personalEmail,
          emergencyContactName: emergencyName,
          emergencyContactPhone: emergencyPhone,
          address
        })
      });
      setProfile(res.student);
      setStudent(res.student);
      setFeedback({ type: 'success', msg: res.message });
    } catch (err) {
      setFeedback({ type: 'error', msg: err instanceof Error ? err.message : 'Update failed' });
    } finally {
      setSavingContact(false);
    }
  };

  const handleCorrectionSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    setSubmittingReq(true);
    try {
      const res = await apiRequest<{ correctionRequest: CorrectionRequest }>(
        '/api/student/profile/correction-requests',
        {
          method: 'POST',
          body: JSON.stringify({ fieldName, requestedValue, reason })
        }
      );
      setRequests((prev) => [res.correctionRequest, ...prev]);
      setRequestedValue('');
      setReason('');
      setFeedback({
        type: 'success',
        msg: `Correction request submitted (${res.correctionRequest.reference_number}).`
      });
    } catch (err) {
      setFeedback({ type: 'error', msg: err instanceof Error ? err.message : 'Submission failed' });
    } finally {
      setSubmittingReq(false);
    }
  };

  if (loading) return <LoadingState label={t.common.loading} />;
  if (!profile) return <AlertBanner variant="error" message="Profile could not be loaded." />;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">{t.nav.profile}</h1>
          <p className="text-sm text-slate-500">View your official university record and manage permitted contact details.</p>
        </div>
        <StatusBadge status={profile.academic_status} />
      </div>

      {profile.hold_reason && (
        <AlertBanner variant="error" title="Academic Hold" message={profile.hold_reason} />
      )}

      {feedback && <AlertBanner variant={feedback.type} message={feedback.msg} />}

      {/* Official Academic Identity (Read-only) */}
      <section className="rounded-xl border border-slate-200 bg-white p-5">
        <h2 className="text-base font-semibold text-slate-900">Official Student Record</h2>
        <div className="mt-4 grid grid-cols-1 gap-4 text-sm sm:grid-cols-2 lg:grid-cols-3">
          <div><p className="text-xs text-slate-500">Full Name</p><p className="font-semibold">{profile.full_name}</p></div>
          <div><p className="text-xs text-slate-500">Full Name (Amharic)</p><p className="font-semibold">{profile.full_name_am}</p></div>
          <div><p className="text-xs text-slate-500">Student ID</p><p className="font-semibold">{profile.student_id_number}</p></div>
          <div><p className="text-xs text-slate-500">College / Faculty</p><p className="font-medium">{profile.faculty}</p></div>
          <div><p className="text-xs text-slate-500">Department</p><p className="font-medium">{profile.department}</p></div>
          <div><p className="text-xs text-slate-500">Program & Year</p><p className="font-medium">{profile.program} (Year {profile.year_of_study})</p></div>
        </div>
      </section>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Permitted Contact Details */}
        <section className="rounded-xl border border-slate-200 bg-white p-5">
          <h2 className="text-base font-semibold text-slate-900">Edit Contact Details</h2>
          <form onSubmit={handleSaveContact} className="mt-4 space-y-3 text-sm">
            <div>
              <label className="block text-xs font-medium text-slate-700">Phone Number *</label>
              <input value={phone} onChange={(e) => setPhone(e.target.value)} required className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2" />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">Personal Email</label>
              <input type="email" value={personalEmail} onChange={(e) => setPersonalEmail(e.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2" />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">Residential Address *</label>
              <input value={address} onChange={(e) => setAddress(e.target.value)} required className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2" />
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-medium text-slate-700">Emergency Contact Name *</label>
                <input value={emergencyName} onChange={(e) => setEmergencyName(e.target.value)} required className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2" />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700">Emergency Contact Phone *</label>
                <input value={emergencyPhone} onChange={(e) => setEmergencyPhone(e.target.value)} required className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2" />
              </div>
            </div>
            <button
              type="submit"
              disabled={savingContact}
              className="rounded-lg bg-eu-green px-4 py-2 text-xs font-semibold text-white hover:bg-eu-green-dark disabled:opacity-50"
            >
              {savingContact ? 'Saving...' : t.common.save}
            </button>
          </form>
        </section>

        {/* Profile Correction Request */}
        <section className="rounded-xl border border-slate-200 bg-white p-5">
          <h2 className="text-base font-semibold text-slate-900">Request Official Record Correction</h2>
          <p className="mt-1 text-xs text-slate-500">Restricted fields require Registrar verification.</p>
          <form onSubmit={handleCorrectionSubmit} className="mt-4 space-y-3 text-sm">
            <div>
              <label className="block text-xs font-medium text-slate-700">Field to Correct</label>
              <select value={fieldName} onChange={(e) => setFieldName(e.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2">
                <option value="full_name">Full Name (English)</option>
                <option value="full_name_am">Full Name (Amharic)</option>
                <option value="department">Department</option>
                <option value="program">Program</option>
                <option value="year_of_study">Year of Study</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">Requested Value *</label>
              <input value={requestedValue} onChange={(e) => setRequestedValue(e.target.value)} required className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2" />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">Reason / Supporting Details *</label>
              <textarea value={reason} onChange={(e) => setReason(e.target.value)} required rows={2} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2" />
            </div>
            <button
              type="submit"
              disabled={submittingReq}
              className="rounded-lg border border-eu-green px-4 py-2 text-xs font-semibold text-eu-green hover:bg-emerald-50 disabled:opacity-50"
            >
              {submittingReq ? 'Submitting...' : 'Submit Correction Request'}
            </button>
          </form>
        </section>
      </div>

      {/* Correction Request History */}
      <section className="rounded-xl border border-slate-200 bg-white p-5">
        <h2 className="text-base font-semibold text-slate-900">Correction Request History</h2>
        <div className="mt-3">
          {requests.length === 0 ? (
            <EmptyState title="No correction requests" description="Any submitted profile correction requests will appear here with a reference number." />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500">
                    <th className="py-2 pr-3">Reference</th>
                    <th className="py-2 pr-3">Field</th>
                    <th className="py-2 pr-3">Requested Value</th>
                    <th className="py-2 pr-3">Status</th>
                    <th className="py-2">Submitted</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {requests.map((r) => (
                    <tr key={r.id}>
                      <td className="py-2.5 pr-3 font-mono font-semibold">{r.reference_number}</td>
                      <td className="py-2.5 pr-3">{r.field_name}</td>
                      <td className="py-2.5 pr-3">{r.requested_value}</td>
                      <td className="py-2.5 pr-3"><StatusBadge status={r.status} /></td>
                      <td className="py-2.5 text-slate-500">{r.created_at}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}

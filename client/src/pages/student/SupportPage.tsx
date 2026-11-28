import React, { useEffect, useState } from 'react';
import { apiRequest } from '../../api/client';
import { useI18n } from '../../i18n/useI18n';
import { LoadingState } from '../../components/common/LoadingState';
import { StatusBadge } from '../../components/common/StatusBadge';
import { AlertBanner } from '../../components/common/AlertBanner';
import { EmptyState } from '../../components/common/EmptyState';

interface Ticket {
  id: number;
  reference_number: string;
  category: string;
  subject: string;
  message: string;
  status: string;
  staff_reply: string | null;
  created_at: string;
}

export function SupportPage() {
  const { t } = useI18n();
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [loading, setLoading] = useState(true);
  const [category, setCategory] = useState('Registration');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; msg: string } | null>(null);

  useEffect(() => {
    apiRequest<{ tickets: Ticket[] }>('/api/student/support/tickets')
      .then((res) => setTickets(res.tickets))
      .finally(() => setLoading(false));
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setFeedback(null);
    try {
      const res = await apiRequest<{ ticket: Ticket }>('/api/student/support/tickets', {
        method: 'POST',
        body: JSON.stringify({ category, subject, message })
      });
      setTickets((prev) => [res.ticket, ...prev]);
      setSubject('');
      setMessage('');
      setFeedback({
        type: 'success',
        msg: `Support ticket created (${res.ticket.reference_number}).`
      });
    } catch (err) {
      setFeedback({ type: 'error', msg: err instanceof Error ? err.message : 'Submission failed' });
    } finally {
      setBusy(false);
    }
  };

  if (loading) return <LoadingState label={t.common.loading} />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">{t.nav.support}</h1>
        <p className="text-sm text-slate-500">Contact the Registrar, Academic Advising, or ICT Helpdesk.</p>
      </div>

      {feedback && <AlertBanner variant={feedback.type} message={feedback.msg} />}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section className="rounded-xl border border-slate-200 bg-white p-5">
          <h2 className="text-base font-semibold text-slate-900">Submit a Support Request</h2>
          <form onSubmit={handleSubmit} className="mt-4 space-y-3 text-sm">
            <div>
              <label className="block text-xs font-medium text-slate-700">Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2"
              >
                <option value="Registration">Semester / Course Registration</option>
                <option value="Clearance">Clearance & Office Sign-off</option>
                <option value="Academic Hold">Academic Hold Inquiry</option>
                <option value="Technical">Portal / Technical Issue</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">Subject *</label>
              <input
                required
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="Brief summary of your issue"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">Message *</label>
              <textarea
                required
                rows={4}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Provide details, course codes, or reference numbers..."
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2"
              />
            </div>
            <button
              type="submit"
              disabled={busy}
              className="rounded-lg bg-eu-green px-4 py-2 text-xs font-semibold text-white hover:bg-eu-green-dark disabled:opacity-50"
            >
              {busy ? 'Submitting...' : 'Submit Ticket'}
            </button>
          </form>
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-5">
          <h2 className="text-base font-semibold text-slate-900">My Support Tickets</h2>
          <div className="mt-4">
            {tickets.length === 0 ? (
              <EmptyState title="No support tickets" description="Your submitted support inquiries and responses will appear here." />
            ) : (
              <div className="space-y-3">
                {tickets.map((tk) => (
                  <div key={tk.id} className="rounded-lg border border-slate-200 p-3 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono font-bold text-slate-900">{tk.reference_number}</span>
                      <StatusBadge status={tk.status} />
                    </div>
                    <p className="mt-1 text-sm font-semibold text-slate-800">{tk.subject}</p>
                    <p className="mt-1 text-slate-600">{tk.message}</p>
                    <p className="mt-2 text-[11px] text-slate-400">{tk.category} • {tk.created_at}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}

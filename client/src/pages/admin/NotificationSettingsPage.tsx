import React, { useEffect, useState, useCallback } from 'react';
import { apiRequest } from '../../api/client';
import { LoadingState } from '../../components/common/LoadingState';
import { AlertBanner } from '../../components/common/AlertBanner';

interface NotifTemplate {
  id: number;
  event_key: string;
  channel: string;
  subject: string;
  body_template: string;
  is_enabled: number;
  version: number;
}

export function NotificationSettingsPage() {
  const [templates, setTemplates] = useState<NotifTemplate[]>([]);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; msg: string } | null>(null);

  const [eventKey, setEventKey] = useState('');
  const [channel, setChannel] = useState('in_app');
  const [subject, setSubject] = useState('');
  const [bodyTemplate, setBodyTemplate] = useState('');
  const [reason, setReason] = useState('');

  const load = useCallback(() => {
    setLoading(true);
    apiRequest<{ templates: NotifTemplate[] }>('/api/admin/notification-templates')
      .then((res) => setTemplates(res.templates))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    try {
      await apiRequest('/api/admin/notification-templates', {
        method: 'POST',
        body: JSON.stringify({ eventKey, channel, subject, bodyTemplate, reason })
      });
      setEventKey('');
      setSubject('');
      setBodyTemplate('');
      setReason('');
      setFeedback({ type: 'success', msg: 'Notification template added.' });
      load();
    } catch (err) {
      setFeedback({ type: 'error', msg: err instanceof Error ? err.message : 'Failed to add template' });
    }
  };

  const toggleEnabled = async (tpl: NotifTemplate) => {
    const auditReason = window.prompt(`Enter audit reason to ${tpl.is_enabled ? 'disable' : 'enable'} ${tpl.event_key}:`);
    if (!auditReason || !auditReason.trim()) return;
    setFeedback(null);
    try {
      await apiRequest(`/api/admin/notification-templates/${tpl.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ isEnabled: !tpl.is_enabled, reason: auditReason })
      });
      setFeedback({ type: 'success', msg: `Notification template ${tpl.event_key} updated.` });
      load();
    } catch (err) {
      setFeedback({ type: 'error', msg: err instanceof Error ? err.message : 'Update failed' });
    }
  };

  const handleRemove = async (tpl: NotifTemplate) => {
    const auditReason = window.prompt(`Audit reason to remove template ${tpl.event_key}:`);
    if (!auditReason || !auditReason.trim()) return;
    setFeedback(null);
    try {
      await apiRequest(`/api/admin/notification-templates/${tpl.id}`, {
        method: 'DELETE',
        body: JSON.stringify({ reason: auditReason })
      });
      setFeedback({ type: 'success', msg: `Template ${tpl.event_key} removed.` });
      load();
    } catch (err) {
      setFeedback({ type: 'error', msg: err instanceof Error ? err.message : 'Delete failed' });
    }
  };

  if (loading) return <LoadingState label="Loading notification templates..." />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Notification Settings</h1>
        <p className="text-sm text-slate-500">Add, toggle, or remove versioned notification templates and delivery channels.</p>
      </div>

      {feedback && <AlertBanner variant={feedback.type} message={feedback.msg} />}

      <section className="rounded-xl border border-slate-200 bg-white p-5">
        <h2 className="text-base font-semibold text-slate-900">Add Notification Template</h2>
        <form onSubmit={handleAdd} className="mt-3 grid grid-cols-1 gap-3 text-xs sm:grid-cols-3">
          <input required value={eventKey} onChange={(e) => setEventKey(e.target.value)} placeholder="Event Key (e.g. admissions_invite) *" className="rounded-lg border border-slate-300 px-3 py-2" />
          <select value={channel} onChange={(e) => setChannel(e.target.value)} className="rounded-lg border border-slate-300 px-3 py-2">
            <option value="in_app">in_app</option>
            <option value="email">email</option>
            <option value="sms">sms</option>
          </select>
          <input required value={subject} onChange={(e) => setSubject(e.target.value)} placeholder="Subject *" className="rounded-lg border border-slate-300 px-3 py-2" />
          <input required value={bodyTemplate} onChange={(e) => setBodyTemplate(e.target.value)} placeholder="Body Template *" className="rounded-lg border border-slate-300 px-3 py-2 sm:col-span-2" />
          <input required value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Audit Reason *" className="rounded-lg border border-slate-300 px-3 py-2" />
          <div>
            <button type="submit" className="rounded-lg bg-eu-green px-4 py-2 font-semibold text-white">Add Template</button>
          </div>
        </form>
      </section>

      <section className="space-y-3">
        {templates.map((t) => (
          <div key={t.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-5">
            <div>
              <p className="text-sm font-semibold text-slate-900">{t.event_key} ({t.channel}) • v{t.version}</p>
              <p className="text-xs text-slate-600">{t.subject} — {t.body_template}</p>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => toggleEnabled(t)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold text-white ${t.is_enabled ? 'bg-slate-700' : 'bg-eu-green'}`}
              >
                {t.is_enabled ? 'Disable' : 'Enable'}
              </button>
              <button
                type="button"
                onClick={() => handleRemove(t)}
                className="rounded-lg border border-rose-200 px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-50"
              >
                Remove
              </button>
            </div>
          </div>
        ))}
      </section>
    </div>
  );
}

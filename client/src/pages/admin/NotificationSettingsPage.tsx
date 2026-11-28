import { useEffect, useState, useCallback } from 'react';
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

  const load = useCallback(() => {
    setLoading(true);
    apiRequest<{ templates: NotifTemplate[] }>('/api/admin/notification-templates')
      .then((res) => setTemplates(res.templates))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const toggleEnabled = async (tpl: NotifTemplate) => {
    const reason = window.prompt(`Enter audit reason to ${tpl.is_enabled ? 'disable' : 'enable'} ${tpl.event_key}:`);
    if (!reason || !reason.trim()) return;
    setFeedback(null);
    try {
      await apiRequest(`/api/admin/notification-templates/${tpl.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ isEnabled: !tpl.is_enabled, reason })
      });
      setFeedback({ type: 'success', msg: `Notification template ${tpl.event_key} updated.` });
      load();
    } catch (err) {
      setFeedback({ type: 'error', msg: err instanceof Error ? err.message : 'Update failed' });
    }
  };

  if (loading) return <LoadingState label="Loading notification templates..." />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Notification Settings</h1>
        <p className="text-sm text-slate-500">Manage versioned notification templates and delivery channels.</p>
      </div>

      {feedback && <AlertBanner variant={feedback.type} message={feedback.msg} />}

      <section className="space-y-3">
        {templates.map((t) => (
          <div key={t.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-5">
            <div>
              <p className="font-mono text-sm font-semibold text-slate-900">{t.event_key} (v{t.version})</p>
              <p className="text-xs text-slate-600">{t.subject} — {t.body_template}</p>
            </div>
            <button
              type="button"
              onClick={() => toggleEnabled(t)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold text-white ${t.is_enabled ? 'bg-eu-green' : 'bg-slate-500'}`}
            >
              {t.is_enabled ? 'Enabled' : 'Disabled'}
            </button>
          </div>
        ))}
      </section>
    </div>
  );
}

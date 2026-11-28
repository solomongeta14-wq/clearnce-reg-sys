import { useEffect, useState } from 'react';
import { Bell } from 'lucide-react';
import { apiRequest } from '../../api/client';
import { LoadingState } from '../../components/common/LoadingState';
import { AlertBanner } from '../../components/common/AlertBanner';

interface NotificationRow {
  id: number;
  title: string;
  message: string;
  category: string;
  created_at: string;
}

export function AdmissionsNotificationsPage() {
  const [items, setItems] = useState<NotificationRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    setLoading(true);
    apiRequest<{ notifications: NotificationRow[] }>('/api/admissions/notifications')
      .then((res) => setItems(res.notifications || []))
      .catch((err) => setError(err instanceof Error ? err.message : 'Failed to load notifications'))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingState label="Loading notifications..." />;
  if (error) return <AlertBanner variant="error" title="Error" message={error} />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Admissions Notifications</h1>
        <p className="mt-1 text-sm text-slate-600">
          Alerts for newly submitted onboarding documents, batch validation results, and correction updates
        </p>
      </div>

      <div className="space-y-3">
        {items.map((n) => (
          <div key={n.id} className="flex items-start gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
            <div className="mt-0.5 rounded-lg bg-indigo-50 p-2 text-indigo-600">
              <Bell className="h-4 w-4" />
            </div>
            <div className="flex-1">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-semibold text-slate-900">{n.title}</h3>
                <span className="text-xs text-slate-400">{new Date(n.created_at).toLocaleString()}</span>
              </div>
              <p className="mt-1 text-sm text-slate-600">{n.message}</p>
            </div>
          </div>
        ))}
        {items.length === 0 && (
          <div className="rounded-xl border border-slate-200 bg-white p-6 text-center text-sm text-slate-500">
            No admissions notifications at this time.
          </div>
        )}
      </div>
    </div>
  );
}

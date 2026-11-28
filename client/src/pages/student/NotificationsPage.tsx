import { useEffect, useState, useCallback } from 'react';
import { Bell, CheckCheck } from 'lucide-react';
import { Link, useOutletContext } from 'react-router-dom';
import { apiRequest } from '../../api/client';
import { useI18n } from '../../i18n/useI18n';
import { LoadingState } from '../../components/common/LoadingState';
import { EmptyState } from '../../components/common/EmptyState';

interface NotificationItem {
  id: number;
  title: string;
  message: string;
  category: string;
  is_read: number;
  link: string | null;
  created_at: string;
}

export function NotificationsPage() {
  const { t } = useI18n();
  const outletCtx = useOutletContext<{ refreshUnread?: () => Promise<void>; refreshCounts?: () => Promise<void> } | null>();
  const refreshUnread = outletCtx?.refreshUnread || outletCtx?.refreshCounts || (async () => {});
  const [items, setItems] = useState<NotificationItem[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    try {
      const res = await apiRequest<{ notifications: NotificationItem[] }>('/api/notifications');
      setItems(res.notifications);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const markRead = async (id: number) => {
    await apiRequest(`/api/notifications/${id}/read`, { method: 'PATCH' });
    await Promise.all([load(), refreshUnread()]);
  };

  const markAllRead = async () => {
    await apiRequest('/api/notifications/read-all', { method: 'POST' });
    await Promise.all([load(), refreshUnread()]);
  };

  if (loading) return <LoadingState label={t.common.loading} />;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">{t.nav.notifications}</h1>
          <p className="text-sm text-slate-500">Official alerts on registration, clearance queries, and issued documents.</p>
        </div>
        {items.some((i) => !i.is_read) && (
          <button
            type="button"
            onClick={markAllRead}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <CheckCheck className="h-4 w-4 text-eu-green" />
            Mark all as read
          </button>
        )}
      </div>

      <section className="rounded-xl border border-slate-200 bg-white p-5">
        {items.length === 0 ? (
          <EmptyState
            icon={<Bell className="h-10 w-10" />}
            title="No notifications"
            description="You have no notifications at this time."
          />
        ) : (
          <div className="divide-y divide-slate-100">
            {items.map((n) => (
              <div
                key={n.id}
                className={`flex flex-col justify-between gap-3 py-4 sm:flex-row sm:items-center ${
                  n.is_read ? 'opacity-75' : ''
                }`}
              >
                <div>
                  <div className="flex items-center gap-2">
                    {!n.is_read && <span className="h-2 w-2 rounded-full bg-eu-green" />}
                    <p className="text-sm font-semibold text-slate-900">{n.title}</p>
                  </div>
                  <p className="mt-1 text-xs text-slate-600">{n.message}</p>
                  <p className="mt-1 text-[11px] text-slate-400">{n.created_at}</p>
                </div>
                <div className="flex items-center gap-2">
                  {n.link && (
                    <Link
                      to={n.link}
                      className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-eu-green hover:bg-emerald-50"
                    >
                      Open
                    </Link>
                  )}
                  {!n.is_read && (
                    <button
                      type="button"
                      onClick={() => markRead(n.id)}
                      className="rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-200"
                    >
                      Mark read
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

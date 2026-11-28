import { useEffect, useState, FormEvent } from 'react';
import { Megaphone, Send } from 'lucide-react';
import { apiRequest } from '../../api/client';
import { LoadingState } from '../../components/common/LoadingState';
import { AlertBanner } from '../../components/common/AlertBanner';

interface Announcement {
  id: number;
  title: string;
  body: string;
  department: string;
  priority: string;
  published_at: string;
}

export function ManagementAnnouncementsPage() {
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [department, setDepartment] = useState('All');
  const [priority, setPriority] = useState<'normal' | 'high'>('normal');
  const [submitting, setSubmitting] = useState(false);

  const loadAnnouncements = () => {
    setLoading(true);
    apiRequest<{ announcements: Announcement[] }>('/api/management/announcements')
      .then((res) => setAnnouncements(res.announcements || []))
      .catch((err) => setError(err instanceof Error ? err.message : 'Failed to load announcements'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadAnnouncements();
  }, []);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    setSuccess('');
    try {
      await apiRequest('/api/management/announcements', {
        method: 'POST',
        body: JSON.stringify({ title, body, department, priority }),
      });
      setTitle('');
      setBody('');
      setSuccess('University announcement published.');
      loadAnnouncements();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to publish announcement');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Executive Announcements</h1>
        <p className="mt-1 text-sm text-slate-600">
          Publish university-wide notices and review active institutional communications
        </p>
      </div>

      {error && <AlertBanner variant="error" title="Error" message={error} />}
      {success && <AlertBanner variant="success" title="Published" message={success} />}

      <form
        onSubmit={handleSubmit}
        className="space-y-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
      >
        <h2 className="flex items-center gap-2 text-base font-semibold text-slate-900">
          <Megaphone className="h-4 w-4 text-emerald-600" />
          Publish New Announcement
        </h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="sm:col-span-2">
            <label className="mb-1 block text-xs font-medium text-slate-700">Title</label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Semester Registration Deadline Reminder"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none"
            />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Target Unit</label>
              <input
                type="text"
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Priority</label>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value as 'normal' | 'high')}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none"
              >
                <option value="normal">Normal</option>
                <option value="high">High</option>
              </select>
            </div>
          </div>
        </div>
        <div>
          <label className="mb-1 block text-xs font-medium text-slate-700">Message</label>
          <textarea
            required
            rows={3}
            value={body}
            onChange={(e) => setBody(e.target.value)}
            placeholder="Write executive announcement details..."
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none"
          />
        </div>
        <div className="flex justify-end">
          <button
            type="submit"
            disabled={submitting}
            className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
          >
            <Send className="h-4 w-4" />
            {submitting ? 'Publishing...' : 'Publish Announcement'}
          </button>
        </div>
      </form>

      {loading ? (
        <LoadingState message="Loading announcements..." />
      ) : (
        <div className="space-y-3">
          {announcements.map((a) => (
            <div key={a.id} className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-semibold text-slate-900">{a.title}</h3>
                <div className="flex items-center gap-2 text-xs">
                  <span className="rounded-full bg-slate-100 px-2.5 py-0.5 font-medium text-slate-700">
                    {a.department}
                  </span>
                  {a.priority === 'high' && (
                    <span className="rounded-full bg-rose-100 px-2.5 py-0.5 font-semibold text-rose-700">
                      High Priority
                    </span>
                  )}
                  <span className="text-slate-400">
                    {new Date(a.published_at).toLocaleDateString()}
                  </span>
                </div>
              </div>
              <p className="mt-2 text-sm text-slate-600">{a.body}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

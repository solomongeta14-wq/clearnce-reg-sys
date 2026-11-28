import { useEffect, useState } from 'react';
import { Calendar } from 'lucide-react';
import { apiRequest } from '../../api/client';
import { LoadingState } from '../../components/common/LoadingState';
import { EmptyState } from '../../components/common/EmptyState';

interface DeadlineItem {
  id: string;
  task: string;
  startDate: string;
  endDate: string;
  isOpen: boolean;
}

export function AcademicCalendarPage() {
  const [deadlines, setDeadlines] = useState<DeadlineItem[]>([]);
  const [termLabel, setTermLabel] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiRequest<{ deadlines: DeadlineItem[]; term?: { academic_year: string; semester: string } }>(
      '/api/platform/deadlines'
    )
      .then((res) => {
        setDeadlines(res.deadlines);
        if (res.term) setTermLabel(`${res.term.academic_year} • ${res.term.semester}`);
      })
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingState label="Loading academic calendar..." />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Academic Calendar</h1>
        <p className="text-sm text-slate-500">
          Configured university dates for {termLabel || 'the current academic term'}.
        </p>
      </div>

      <section className="rounded-xl border border-slate-200 bg-white p-5">
        {deadlines.length === 0 ? (
          <EmptyState title="No calendar dates configured" description="University academic dates will appear here once published." />
        ) : (
          <div className="divide-y divide-slate-100">
            {deadlines.map((d) => (
              <div key={d.id} className="flex flex-col justify-between gap-2 py-4 sm:flex-row sm:items-center">
                <div className="flex items-center gap-3">
                  <Calendar className="h-5 w-5 text-eu-green" />
                  <div>
                    <p className="text-sm font-semibold text-slate-900">{d.task}</p>
                    <p className="text-xs text-slate-500">{d.startDate} to {d.endDate}</p>
                  </div>
                </div>
                <span className={`self-start rounded-full px-2.5 py-0.5 text-xs font-semibold sm:self-auto ${
                  d.isOpen ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-600'
                }`}>
                  {d.isOpen ? 'Open' : 'Closed'}
                </span>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

import { useEffect, useState } from 'react';
import { apiRequest } from '../../api/client';
import { useI18n } from '../../i18n/useI18n';
import { LoadingState } from '../../components/common/LoadingState';
import { EmptyState } from '../../components/common/EmptyState';
import { StatusBadge } from '../../components/common/StatusBadge';

interface TimetableSlot {
  code: string;
  title: string;
  title_am: string;
  credit_hours: number;
  section_name: string;
  instructor_name: string;
  day_of_week: string;
  start_time: string;
  end_time: string;
  room: string;
}

export function TimetablePage() {
  const { t, lang } = useI18n();
  const [slots, setSlots] = useState<TimetableSlot[]>([]);
  const [regStatus, setRegStatus] = useState('Not Started');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiRequest<{ slots: TimetableSlot[]; registrationStatus: string }>('/api/student/timetable')
      .then((res) => {
        setSlots(res.slots);
        setRegStatus(res.registrationStatus);
      })
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingState label={t.common.loading} />;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">{t.nav.timetable}</h1>
          <p className="text-sm text-slate-500">Weekly class schedule for your selected courses.</p>
        </div>
        <StatusBadge status={regStatus} />
      </div>

      <section className="rounded-xl border border-slate-200 bg-white p-5">
        {slots.length === 0 ? (
          <EmptyState
            title="No timetable available"
            description="Select courses in Course Registration to generate your weekly class timetable."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs text-slate-500">
                  <th className="py-2 pr-3">Days</th>
                  <th className="py-2 pr-3">Time</th>
                  <th className="py-2 pr-3">Course</th>
                  <th className="py-2 pr-3">Section</th>
                  <th className="py-2 pr-3">Room</th>
                  <th className="py-2">Instructor</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs sm:text-sm">
                {slots.map((s) => (
                  <tr key={`${s.code}-${s.section_name}`}>
                    <td className="py-2.5 pr-3 font-medium">{s.day_of_week}</td>
                    <td className="py-2.5 pr-3">{s.start_time} – {s.end_time}</td>
                    <td className="py-2.5 pr-3">
                      <span className="font-semibold">{s.code}</span> — {lang === 'am' ? s.title_am : s.title}
                    </td>
                    <td className="py-2.5 pr-3">{s.section_name}</td>
                    <td className="py-2.5 pr-3 font-mono text-xs">{s.room}</td>
                    <td className="py-2.5">{s.instructor_name}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}

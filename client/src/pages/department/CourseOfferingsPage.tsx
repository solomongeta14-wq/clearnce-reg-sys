import { useEffect, useState, useCallback } from 'react';
import { useOutletContext } from 'react-router-dom';
import { apiRequest } from '../../api/client';
import type { DepartmentOutletContext } from '../../components/department/DepartmentShell';
import { LoadingState } from '../../components/common/LoadingState';
import { EmptyState } from '../../components/common/EmptyState';
import { AlertBanner } from '../../components/common/AlertBanner';

interface OfferingRow {
  section_id: number;
  code: string;
  title: string;
  credit_hours: number;
  section_name: string;
  instructor_name: string;
  day_of_week: string;
  start_time: string;
  end_time: string;
  room: string;
  capacity: number;
  enrolled_count: number;
}

export function CourseOfferingsPage() {
  const { selectedTermId } = useOutletContext<DepartmentOutletContext>();
  const [offerings, setOfferings] = useState<OfferingRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [capacity, setCapacity] = useState<number>(45);
  const [instructor, setInstructor] = useState('');
  const [room, setRoom] = useState('');
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; msg: string } | null>(null);

  const load = useCallback(() => {
    setLoading(true);
    apiRequest<{ offerings: OfferingRow[] }>(
      `/api/department/offerings${selectedTermId ? `?termId=${selectedTermId}` : ''}`
    )
      .then((res) => setOfferings(res.offerings))
      .finally(() => setLoading(false));
  }, [selectedTermId]);

  useEffect(() => {
    load();
  }, [load]);

  const startEdit = (row: OfferingRow) => {
    setEditingId(row.section_id);
    setCapacity(row.capacity);
    setInstructor(row.instructor_name);
    setRoom(row.room);
    setFeedback(null);
  };

  const saveEdit = async (sectionId: number) => {
    try {
      await apiRequest(`/api/department/offerings/${sectionId}`, {
        method: 'PATCH',
        body: JSON.stringify({ capacity, instructorName: instructor, room })
      });
      setEditingId(null);
      setFeedback({ type: 'success', msg: 'Course offering updated.' });
      load();
    } catch (err) {
      setFeedback({ type: 'error', msg: err instanceof Error ? err.message : 'Update failed' });
    }
  };

  if (loading) return <LoadingState label="Loading department course offerings..." />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Course Offerings</h1>
        <p className="text-sm text-slate-500">Manage section capacities, instructors, and rooms for your department.</p>
      </div>

      {feedback && <AlertBanner variant={feedback.type} message={feedback.msg} />}

      <section className="rounded-xl border border-slate-200 bg-white p-5">
        {offerings.length === 0 ? (
          <EmptyState title="No course offerings" description="No sections are scheduled for your department in this term." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs text-slate-500">
                  <th className="py-2 pr-3">Course</th>
                  <th className="py-2 pr-3">Section</th>
                  <th className="py-2 pr-3">Schedule</th>
                  <th className="py-2 pr-3">Instructor</th>
                  <th className="py-2 pr-3">Room</th>
                  <th className="py-2 pr-3">Enrolled / Cap</th>
                  <th className="py-2 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {offerings.map((o) => (
                  <tr key={o.section_id}>
                    <td className="py-2.5 pr-3">
                      <span className="font-semibold">{o.code}</span> — {o.title}
                    </td>
                    <td className="py-2.5 pr-3">{o.section_name}</td>
                    <td className="py-2.5 pr-3 text-xs text-slate-500">{o.day_of_week} {o.start_time}-{o.end_time}</td>
                    <td className="py-2.5 pr-3">
                      {editingId === o.section_id ? (
                        <input value={instructor} onChange={(e) => setInstructor(e.target.value)} className="w-36 rounded border px-2 py-1 text-xs" />
                      ) : (
                        o.instructor_name
                      )}
                    </td>
                    <td className="py-2.5 pr-3">
                      {editingId === o.section_id ? (
                        <input value={room} onChange={(e) => setRoom(e.target.value)} className="w-20 rounded border px-2 py-1 text-xs" />
                      ) : (
                        o.room
                      )}
                    </td>
                    <td className="py-2.5 pr-3 font-mono text-xs">
                      {o.enrolled_count} /{' '}
                      {editingId === o.section_id ? (
                        <input type="number" value={capacity} onChange={(e) => setCapacity(Number(e.target.value))} className="w-16 rounded border px-1.5 py-0.5 text-xs" />
                      ) : (
                        o.capacity
                      )}
                    </td>
                    <td className="py-2.5 text-right">
                      {editingId === o.section_id ? (
                        <div className="flex justify-end gap-2">
                          <button type="button" onClick={() => saveEdit(o.section_id)} className="rounded bg-eu-green px-2.5 py-1 text-xs font-semibold text-white">Save</button>
                          <button type="button" onClick={() => setEditingId(null)} className="rounded border px-2.5 py-1 text-xs">Cancel</button>
                        </div>
                      ) : (
                        <button type="button" onClick={() => startEdit(o)} className="rounded border border-slate-300 px-2.5 py-1 text-xs font-medium hover:bg-slate-50">
                          Edit
                        </button>
                      )}
                    </td>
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

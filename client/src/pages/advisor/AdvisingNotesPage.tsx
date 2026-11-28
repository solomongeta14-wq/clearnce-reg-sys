import React, { useEffect, useState } from 'react';
import { Lock } from 'lucide-react';
import { apiRequest } from '../../api/client';
import { LoadingState } from '../../components/common/LoadingState';
import { AlertBanner } from '../../components/common/AlertBanner';
import { EmptyState } from '../../components/common/EmptyState';

interface AdviseeOption {
  id: number;
  student_id_number: string;
  full_name: string;
}

interface NoteItem {
  id: number;
  student_id: number;
  full_name: string;
  student_id_number: string;
  note_type: string;
  visibility: string;
  content: string;
  created_at: string;
}

export function AdvisingNotesPage() {
  const [advisees, setAdvisees] = useState<AdviseeOption[]>([]);
  const [notes, setNotes] = useState<NoteItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [studentId, setStudentId] = useState('');
  const [noteType, setNoteType] = useState('course_advising');
  const [visibility, setVisibility] = useState('advisor_only');
  const [content, setContent] = useState('');
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; msg: string } | null>(null);

  useEffect(() => {
    Promise.all([
      apiRequest<{ advisees: AdviseeOption[] }>('/api/advisor/advisees'),
      apiRequest<{ notes: NoteItem[] }>('/api/advisor/notes')
    ])
      .then(([advRes, notesRes]) => {
        setAdvisees(advRes.advisees);
        setNotes(notesRes.notes);
        if (advRes.advisees.length > 0) setStudentId(String(advRes.advisees[0].id));
      })
      .finally(() => setLoading(false));
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setFeedback(null);
    try {
      const res = await apiRequest<{ note: NoteItem }>('/api/advisor/notes', {
        method: 'POST',
        body: JSON.stringify({ studentId: Number(studentId), noteType, visibility, content })
      });
      setNotes((prev) => [res.note, ...prev]);
      setContent('');
      setFeedback({ type: 'success', msg: 'Advising note recorded privately.' });
    } catch (err) {
      setFeedback({ type: 'error', msg: err instanceof Error ? err.message : 'Failed to save note' });
    } finally {
      setBusy(false);
    }
  };

  if (loading) return <LoadingState label="Loading advising notes..." />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Advising Notes</h1>
        <p className="text-sm text-slate-500">
          Record confidential advising notes. Notes are never visible to students or unrelated staff.
        </p>
      </div>

      {feedback && <AlertBanner variant={feedback.type} message={feedback.msg} />}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section className="rounded-xl border border-slate-200 bg-white p-5">
          <h2 className="flex items-center gap-2 text-base font-semibold text-slate-900">
            <Lock className="h-4 w-4 text-eu-green" /> New Advising Note
          </h2>
          <form onSubmit={handleSubmit} className="mt-4 space-y-3 text-sm">
            <div>
              <label className="block text-xs font-medium text-slate-700">Assigned Advisee *</label>
              <select
                required
                value={studentId}
                onChange={(e) => setStudentId(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
              >
                {advisees.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.full_name} ({a.student_id_number})
                  </option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-medium text-slate-700">Note Category</label>
                <select
                  value={noteType}
                  onChange={(e) => setNoteType(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                >
                  <option value="course_advising">Course Advising</option>
                  <option value="academic_warning">Academic Warning</option>
                  <option value="follow_up">Follow-Up</option>
                  <option value="general">General</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700">Privacy Restriction</label>
                <select
                  value={visibility}
                  onChange={(e) => setVisibility(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                >
                  <option value="advisor_only">Advisor Only (Private)</option>
                  <option value="department_staff">Department Staff Only</option>
                </select>
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">Note Content *</label>
              <textarea
                required
                rows={4}
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder="Record course plan recommendations, prerequisite discussions, or follow-up items..."
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
              />
            </div>
            <button
              type="submit"
              disabled={busy}
              className="rounded-lg bg-eu-green px-4 py-2 text-xs font-semibold text-white hover:bg-eu-green-dark disabled:opacity-50"
            >
              {busy ? 'Saving...' : 'Save Advising Note'}
            </button>
          </form>
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-5">
          <h2 className="text-base font-semibold text-slate-900">Recorded Notes</h2>
          <div className="mt-4">
            {notes.length === 0 ? (
              <EmptyState title="No advising notes yet" description="Notes you record for your advisees will appear here." />
            ) : (
              <div className="space-y-3">
                {notes.map((n) => (
                  <div key={n.id} className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-slate-900">
                        {n.full_name} ({n.student_id_number})
                      </span>
                      <span className="rounded bg-slate-200 px-2 py-0.5 text-[10px] font-semibold text-slate-700">
                        {n.visibility === 'advisor_only' ? 'Advisor Only' : 'Dept Staff'}
                      </span>
                    </div>
                    <p className="mt-1.5 text-slate-700">{n.content}</p>
                    <p className="mt-2 text-[11px] text-slate-400">{n.note_type} • {n.created_at}</p>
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

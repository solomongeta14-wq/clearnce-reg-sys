import { useEffect, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { Search } from 'lucide-react';
import { apiRequest } from '../../api/client';
import type { DepartmentOutletContext } from '../../components/department/DepartmentShell';
import { LoadingState } from '../../components/common/LoadingState';
import { StatusBadge } from '../../components/common/StatusBadge';
import { EmptyState } from '../../components/common/EmptyState';

interface DeptStudent {
  id: number;
  student_id_number: string;
  full_name: string;
  program: string;
  year_of_study: number;
  student_type: string;
  academic_status: string;
  cgpa: number;
  total_credits_earned: number;
  registration_status: string | null;
}

export function DepartmentStudentsPage() {
  const { selectedTermId } = useOutletContext<DepartmentOutletContext>();
  const [students, setStudents] = useState<DeptStudent[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [year, setYear] = useState('');
  const [status, setStatus] = useState('');

  useEffect(() => {
    setLoading(true);
    const params = new URLSearchParams();
    if (selectedTermId) params.set('termId', String(selectedTermId));
    if (search) params.set('search', search);
    if (year) params.set('year', year);
    if (status) params.set('status', status);

    apiRequest<{ students: DeptStudent[] }>(`/api/department/students?${params.toString()}`)
      .then((res) => setStudents(res.students))
      .finally(() => setLoading(false));
  }, [selectedTermId, search, year, status]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Department Students</h1>
        <p className="text-sm text-slate-500">Enrolled students within your department (sensitive personal details restricted).</p>
      </div>

      <div className="grid grid-cols-1 gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:grid-cols-3">
        <div className="relative">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name or ID..."
            className="w-full rounded-lg border border-slate-300 py-2 pl-9 pr-3 text-xs"
          />
        </div>
        <select value={year} onChange={(e) => setYear(e.target.value)} className="rounded-lg border border-slate-300 px-3 py-2 text-xs">
          <option value="">All Years</option>
          {[1, 2, 3, 4, 5].map((y) => <option key={y} value={y}>Year {y}</option>)}
        </select>
        <select value={status} onChange={(e) => setStatus(e.target.value)} className="rounded-lg border border-slate-300 px-3 py-2 text-xs">
          <option value="">All Academic Statuses</option>
          <option value="Good Standing">Good Standing</option>
          <option value="Graduating">Graduating</option>
          <option value="Academic Hold">Academic Hold</option>
          <option value="Probation">Probation</option>
        </select>
      </div>

      <section className="rounded-xl border border-slate-200 bg-white p-5">
        {loading ? (
          <LoadingState label="Loading department students..." />
        ) : students.length === 0 ? (
          <EmptyState title="No matching students" description="No students in your department match these filters." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs text-slate-500">
                  <th className="py-2 pr-3">Student ID</th>
                  <th className="py-2 pr-3">Name</th>
                  <th className="py-2 pr-3">Program</th>
                  <th className="py-2 pr-3">Year</th>
                  <th className="py-2 pr-3">CGPA</th>
                  <th className="py-2 pr-3">Academic Status</th>
                  <th className="py-2">Registration</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {students.map((s) => (
                  <tr key={s.id}>
                    <td className="py-2.5 pr-3 font-mono font-semibold">{s.student_id_number}</td>
                    <td className="py-2.5 pr-3 font-medium text-slate-900">{s.full_name}</td>
                    <td className="py-2.5 pr-3 text-slate-600">{s.program}</td>
                    <td className="py-2.5 pr-3">Year {s.year_of_study}</td>
                    <td className="py-2.5 pr-3 font-semibold">{s.cgpa.toFixed(2)}</td>
                    <td className="py-2.5 pr-3"><StatusBadge status={s.academic_status} /></td>
                    <td className="py-2.5"><StatusBadge status={s.registration_status || 'Not Started'} /></td>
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

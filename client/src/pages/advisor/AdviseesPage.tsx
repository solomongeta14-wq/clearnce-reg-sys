import { useEffect, useState } from 'react';
import { Link, useOutletContext } from 'react-router-dom';
import { Search } from 'lucide-react';
import { apiRequest } from '../../api/client';
import type { AdvisorOutletContext } from '../../components/advisor/AdvisorShell';
import { LoadingState } from '../../components/common/LoadingState';
import { StatusBadge } from '../../components/common/StatusBadge';
import { EmptyState } from '../../components/common/EmptyState';

interface AdviseeRow {
  id: number;
  student_id_number: string;
  full_name: string;
  program: string;
  department: string;
  year_of_study: number;
  academic_status: string;
  cgpa: number;
  registration_status: string | null;
}

export function AdviseesPage() {
  const { selectedTermId } = useOutletContext<AdvisorOutletContext>();
  const [advisees, setAdvisees] = useState<AdviseeRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [program, setProgram] = useState('');
  const [status, setStatus] = useState('');

  useEffect(() => {
    setLoading(true);
    const params = new URLSearchParams();
    if (selectedTermId) params.set('termId', String(selectedTermId));
    if (search) params.set('search', search);
    if (program) params.set('program', program);
    if (status) params.set('status', status);

    apiRequest<{ advisees: AdviseeRow[] }>(`/api/advisor/advisees?${params.toString()}`)
      .then((res) => setAdvisees(res.advisees))
      .finally(() => setLoading(false));
  }, [selectedTermId, search, program, status]);

  const programs = Array.from(new Set(advisees.map((a) => a.program)));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">My Advisees</h1>
        <p className="text-sm text-slate-500">Assigned students within your authorized advising scope.</p>
      </div>

      <div className="grid grid-cols-1 gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:grid-cols-3">
        <div className="relative">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name or ID..."
            className="w-full rounded-lg border border-slate-300 py-2 pl-9 pr-3 text-xs focus:border-eu-green focus:outline-none"
          />
        </div>
        <select
          value={program}
          onChange={(e) => setProgram(e.target.value)}
          className="rounded-lg border border-slate-300 px-3 py-2 text-xs"
        >
          <option value="">All Programs</option>
          {programs.map((p) => (
            <option key={p} value={p}>{p}</option>
          ))}
        </select>
        <select
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          className="rounded-lg border border-slate-300 px-3 py-2 text-xs"
        >
          <option value="">All Registration Statuses</option>
          <option value="Not Started">Not Started</option>
          <option value="Draft">Draft</option>
          <option value="Awaiting Approval">Awaiting Approval</option>
          <option value="Advisor Recommended">Advisor Recommended</option>
          <option value="Approved">Approved</option>
          <option value="Rejected">Rejected</option>
        </select>
      </div>

      <section className="rounded-xl border border-slate-200 bg-white p-5">
        {loading ? (
          <LoadingState label="Loading advisees..." />
        ) : advisees.length === 0 ? (
          <EmptyState title="No matching advisees" description="Try adjusting your filters or search query." />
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
                  <th className="py-2 pr-3">Registration</th>
                  <th className="py-2 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {advisees.map((a) => (
                  <tr key={a.id}>
                    <td className="py-2.5 pr-3 font-mono font-semibold">{a.student_id_number}</td>
                    <td className="py-2.5 pr-3 font-medium text-slate-900">{a.full_name}</td>
                    <td className="py-2.5 pr-3 text-slate-600">{a.program}</td>
                    <td className="py-2.5 pr-3">Year {a.year_of_study}</td>
                    <td className="py-2.5 pr-3 font-semibold">{a.cgpa.toFixed(2)}</td>
                    <td className="py-2.5 pr-3"><StatusBadge status={a.academic_status} /></td>
                    <td className="py-2.5 pr-3"><StatusBadge status={a.registration_status || 'Not Started'} /></td>
                    <td className="py-2.5 text-right">
                      <Link
                        to={`/advisor/records?studentId=${a.id}`}
                        className="rounded-lg border border-eu-green px-2.5 py-1 text-xs font-semibold text-eu-green hover:bg-emerald-50"
                      >
                        Academic Profile
                      </Link>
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

import { Menu, LogOut, AlertTriangle, Calendar, Building } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import type { AcademicTerm } from '../../types';

interface ManagementTopNavProps {
  onMenuClick: () => void;
  terms: AcademicTerm[];
  selectedTermId: string;
  onTermChange: (val: string) => void;
  faculties: string[];
  selectedFaculty: string;
  onFacultyChange: (val: string) => void;
  departments: string[];
  selectedDepartment: string;
  onDepartmentChange: (val: string) => void;
  reportingPeriod: string;
  bottlenecksCount: number;
}

export function ManagementTopNav({
  onMenuClick,
  terms,
  selectedTermId,
  onTermChange,
  faculties,
  selectedFaculty,
  onFacultyChange,
  departments,
  selectedDepartment,
  onDepartmentChange,
  reportingPeriod,
  bottlenecksCount,
}: ManagementTopNavProps) {
  const { user, logout } = useAuth();

  return (
    <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/95 backdrop-blur">
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <div className="flex items-center gap-3">
          <button
            onClick={onMenuClick}
            className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden"
            aria-label="Open menu"
          >
            <Menu className="h-5 w-5" />
          </button>
          <div className="hidden items-center gap-2 rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-medium text-slate-700 sm:flex">
            <Building className="h-3.5 w-3.5 text-emerald-600" />
            <span>Main Campus (All Units)</span>
          </div>
          {reportingPeriod && (
            <div className="hidden items-center gap-1.5 rounded-lg bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-700 xl:flex">
              <Calendar className="h-3.5 w-3.5" />
              <span>{reportingPeriod}</span>
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Academic Term Filter"
            value={selectedTermId}
            onChange={(e) => onTermChange(e.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 focus:border-emerald-500 focus:outline-none"
          >
            {terms.map((t) => (
              <option key={t.id} value={String(t.id)}>
                {t.academic_year} - {t.semester}
              </option>
            ))}
          </select>

          <select
            aria-label="Faculty Filter"
            value={selectedFaculty}
            onChange={(e) => onFacultyChange(e.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 focus:border-emerald-500 focus:outline-none"
          >
            <option value="">All Colleges / Faculties</option>
            {faculties.map((f) => (
              <option key={f} value={f}>
                {f}
              </option>
            ))}
          </select>

          <select
            aria-label="Department Filter"
            value={selectedDepartment}
            onChange={(e) => onDepartmentChange(e.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 focus:border-emerald-500 focus:outline-none"
          >
            <option value="">All Departments</option>
            {departments.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>

          {bottlenecksCount > 0 && (
            <span
              className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-1 text-xs font-semibold text-amber-800"
              title="Exceptions requiring executive attention"
            >
              <AlertTriangle className="h-3.5 w-3.5" />
              {bottlenecksCount}
            </span>
          )}

          <div className="ml-1 flex items-center gap-2 border-l border-slate-200 pl-3">
            <div className="hidden text-right sm:block">
              <p className="text-xs font-semibold text-slate-800">{user?.full_name}</p>
              <p className="text-[11px] text-slate-500">University Management</p>
            </div>
            <button
              onClick={logout}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Logout</span>
            </button>
          </div>
        </div>
      </div>
    </header>
  );
}

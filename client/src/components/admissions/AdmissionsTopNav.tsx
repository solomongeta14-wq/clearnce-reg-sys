import { Link } from 'react-router-dom';
import { Menu, LogOut, AlertTriangle, Bell } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

interface AdmissionsTopNavProps {
  onMenuClick: () => void;
  intakeYears: string[];
  selectedIntakeYear: string;
  onIntakeYearChange: (val: string) => void;
  duplicateWarningsCount: number;
}

export function AdmissionsTopNav({
  onMenuClick,
  intakeYears,
  selectedIntakeYear,
  onIntakeYearChange,
  duplicateWarningsCount,
}: AdmissionsTopNavProps) {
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
          <div>
            <p className="text-sm font-semibold text-slate-900">Admissions & Onboarding</p>
            <p className="text-xs text-slate-500">Admitted-student verification & Registrar handoff</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            aria-label="Intake Academic Year"
            value={selectedIntakeYear}
            onChange={(e) => onIntakeYearChange(e.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 focus:border-indigo-500 focus:outline-none"
          >
            <option value="">All Intake Years</option>
            {intakeYears.map((y) => (
              <option key={y} value={y}>
                Intake {y}
              </option>
            ))}
          </select>

          {duplicateWarningsCount > 0 && (
            <Link
              to="/admissions/students"
              className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-1 text-xs font-semibold text-amber-800 hover:bg-amber-200"
              title="Batch or duplicate warnings requiring review"
            >
              <AlertTriangle className="h-3.5 w-3.5" />
              {duplicateWarningsCount} Duplicate Alert{duplicateWarningsCount > 1 ? 's' : ''}
            </Link>
          )}

          <Link
            to="/admissions/notifications"
            className="rounded-lg p-2 text-slate-600 hover:bg-slate-100"
            aria-label="Notifications"
          >
            <Bell className="h-4 w-4" />
          </Link>

          <div className="flex items-center gap-2 border-l border-slate-200 pl-3">
            <div className="hidden text-right sm:block">
              <p className="text-xs font-semibold text-slate-800">{user?.username}</p>
              <p className="text-[11px] text-slate-500">
                {user?.role === 'admissions_supervisor' ? 'Admissions Supervisor' : 'Admissions Officer'}
              </p>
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

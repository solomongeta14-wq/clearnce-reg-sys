import { useState } from 'react';
import { Bell, ChevronDown, ClipboardList, Globe, LogOut, Menu, UserCircle2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useI18n } from '../../i18n/useI18n';
import type { AcademicTerm } from '../../types';

interface AdvisorTopNavProps {
  onMenuClick: () => void;
  terms: AcademicTerm[];
  selectedTermId: number | null;
  onTermChange: (termId: number) => void;
  pendingCount: number;
  unreadCount: number;
}

export function AdvisorTopNav({
  onMenuClick,
  terms,
  selectedTermId,
  onTermChange,
  pendingCount,
  unreadCount
}: AdvisorTopNavProps) {
  const { user, university, logout } = useAuth();
  const { lang, setLanguage } = useI18n();
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-slate-200 bg-white px-4 sm:px-6">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onMenuClick}
          className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-50 lg:hidden"
          aria-label="Open navigation"
        >
          <Menu className="h-5 w-5" />
        </button>
        <div className="hidden sm:block">
          <p className="text-xs font-medium text-slate-500">{university?.name}</p>
          <p className="text-sm font-semibold text-slate-900">Academic Advising Workspace</p>
        </div>
      </div>

      <div className="flex items-center gap-2 sm:gap-3">
        <div className="hidden items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-xs md:flex">
          <Globe className="h-3.5 w-3.5 text-slate-500" />
          <select
            aria-label="Language"
            value={lang}
            onChange={(e) => setLanguage(e.target.value as 'en' | 'am')}
            className="bg-transparent font-medium text-slate-700 focus:outline-none"
          >
            <option value="en">EN</option>
            <option value="am">አማ</option>
          </select>
        </div>

        {terms.length > 0 && (
          <select
            aria-label="Academic Year and Semester"
            value={selectedTermId ?? ''}
            onChange={(e) => onTermChange(Number(e.target.value))}
            className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-slate-700 focus:border-eu-green focus:outline-none"
          >
            {terms.map((term) => (
              <option key={term.id} value={term.id}>
                {term.academic_year} • {term.semester}
              </option>
            ))}
          </select>
        )}

        <Link
          to="/advisor/approvals"
          className="hidden items-center gap-1.5 rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-1.5 text-xs font-semibold text-amber-800 hover:bg-amber-100 sm:inline-flex"
        >
          <ClipboardList className="h-3.5 w-3.5" />
          <span>{pendingCount} Pending</span>
        </Link>

        <Link
          to="/advisor/notifications"
          className="relative rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-50"
          aria-label="Notifications"
        >
          <Bell className="h-4 w-4" />
          {unreadCount > 0 && (
            <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-600 px-1 text-[10px] font-bold text-white">
              {unreadCount}
            </span>
          )}
        </Link>

        <div className="relative">
          <button
            type="button"
            onClick={() => setMenuOpen((prev) => !prev)}
            className="flex items-center gap-2 rounded-lg border border-slate-200 px-2.5 py-1.5 text-left hover:bg-slate-50"
          >
            <UserCircle2 className="h-5 w-5 text-eu-green" />
            <div className="hidden md:block">
              <p className="text-xs font-semibold text-slate-900">{user?.username}</p>
              <p className="text-[11px] capitalize text-slate-500">{user?.role}</p>
            </div>
            <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
          </button>

          {menuOpen && (
            <div className="absolute right-0 mt-2 w-48 rounded-xl border border-slate-200 bg-white py-1.5 shadow-lg">
              <Link
                to="/advisor/profile"
                onClick={() => setMenuOpen(false)}
                className="block px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                Advisor Profile
              </Link>
              <hr className="my-1 border-slate-100" />
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  logout();
                }}
                className="flex w-full items-center gap-2 px-4 py-2 text-xs font-medium text-rose-600 hover:bg-rose-50"
              >
                <LogOut className="h-3.5 w-3.5" />
                Secure Logout
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}

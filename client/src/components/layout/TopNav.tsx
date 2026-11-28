import { useState } from 'react';
import { Bell, Globe, LogOut, Menu, UserCircle2, ChevronDown } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useI18n } from '../../i18n/useI18n';

interface TopNavProps {
  onMenuClick: () => void;
  unreadCount: number;
}

export function TopNav({ onMenuClick, unreadCount }: TopNavProps) {
  const { student, currentTerm, university, logout } = useAuth();
  const { lang, setLanguage, t } = useI18n();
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
          <p className="text-xs font-medium text-slate-500">
            {lang === 'am' ? university?.nameAm : university?.name}
          </p>
          <p className="text-sm font-semibold text-slate-900">
            {currentTerm
              ? `${currentTerm.academic_year} • ${currentTerm.semester}`
              : t.topbar.academicYear}
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2 sm:gap-3">
        <div className="flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-xs">
          <Globe className="h-3.5 w-3.5 text-slate-500" />
          <select
            aria-label={t.topbar.language}
            value={lang}
            onChange={(e) => setLanguage(e.target.value as 'en' | 'am')}
            className="bg-transparent font-medium text-slate-700 focus:outline-none"
          >
            <option value="en">English</option>
            <option value="am">አማርኛ</option>
          </select>
        </div>

        <Link
          to="/notifications"
          className="relative rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-50"
          aria-label={t.topbar.notifications}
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
              <p className="text-xs font-semibold text-slate-900">
                {lang === 'am' ? student?.full_name_am : student?.full_name}
              </p>
              <p className="text-[11px] text-slate-500">{student?.student_id_number}</p>
            </div>
            <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
          </button>

          {menuOpen && (
            <div className="absolute right-0 mt-2 w-52 rounded-xl border border-slate-200 bg-white py-1.5 shadow-lg">
              <Link
                to="/profile"
                onClick={() => setMenuOpen(false)}
                className="block px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                {t.nav.profile}
              </Link>
              <Link
                to="/settings"
                onClick={() => setMenuOpen(false)}
                className="block px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                {t.nav.settings}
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
                {t.topbar.logout}
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}

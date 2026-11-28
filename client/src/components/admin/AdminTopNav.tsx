import { useState } from 'react';
import { AlertTriangle, ChevronDown, LogOut, Menu, UserCircle2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

interface AdminTopNavProps {
  onMenuClick: () => void;
  environment: string;
  alertsCount: number;
}

export function AdminTopNav({ onMenuClick, environment, alertsCount }: AdminTopNavProps) {
  const { user, logout } = useAuth();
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
          <p className="text-xs font-medium text-slate-500">Ethiopian University Portal</p>
          <p className="text-sm font-semibold text-slate-900">System Administration Console</p>
        </div>
      </div>

      <div className="flex items-center gap-2 sm:gap-3">
        <span className="rounded-full border border-indigo-200 bg-indigo-50 px-2.5 py-1 text-[11px] font-bold uppercase text-indigo-800">
          {environment}
        </span>

        {alertsCount > 0 && (
          <Link
            to="/admin/health"
            className="hidden items-center gap-1 rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-1.5 text-xs font-semibold text-amber-800 sm:inline-flex"
          >
            <AlertTriangle className="h-3.5 w-3.5" />
            {alertsCount} Alert(s)
          </Link>
        )}

        <div className="relative">
          <button
            type="button"
            onClick={() => setMenuOpen((prev) => !prev)}
            className="flex items-center gap-2 rounded-lg border border-slate-200 px-2.5 py-1.5 text-left hover:bg-slate-50"
          >
            <UserCircle2 className="h-5 w-5 text-eu-green" />
            <div className="hidden md:block">
              <p className="text-xs font-semibold text-slate-900">{user?.username}</p>
              <p className="text-[11px] text-slate-500">System Admin</p>
            </div>
            <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
          </button>

          {menuOpen && (
            <div className="absolute right-0 mt-2 w-44 rounded-xl border border-slate-200 bg-white py-1.5 shadow-lg">
              <Link
                to="/admin/settings"
                onClick={() => setMenuOpen(false)}
                className="block px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                Settings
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

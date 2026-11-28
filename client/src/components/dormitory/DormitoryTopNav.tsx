import { useState } from 'react';
import { Bell, ChevronDown, LogOut, Menu, UserCircle2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

interface DormitoryTopNavProps {
  onMenuClick: () => void;
  residences: string[];
  selectedResidence: string;
  onResidenceChange: (val: string) => void;
  unreadCount: number;
  pendingCount: number;
}

export function DormitoryTopNav({
  onMenuClick,
  residences,
  selectedResidence,
  onResidenceChange,
  unreadCount,
  pendingCount
}: DormitoryTopNavProps) {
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
          <p className="text-xs font-medium text-slate-500">{user?.campus || 'Main Campus'}</p>
          <p className="text-sm font-semibold text-slate-900">Dormitory Clearance Desk</p>
        </div>
      </div>

      <div className="flex items-center gap-2 sm:gap-3">
        <select
          aria-label="Campus Residence Block"
          value={selectedResidence}
          onChange={(e) => onResidenceChange(e.target.value)}
          className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-slate-700 focus:border-eu-green focus:outline-none"
        >
          <option value="">All Residence Blocks</option>
          {residences.map((r) => (
            <option key={r} value={r}>{r}</option>
          ))}
        </select>

        {pendingCount > 0 && (
          <Link
            to="/dormitory/inspections"
            className="hidden rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-1.5 text-xs font-semibold text-amber-800 sm:inline-block"
          >
            {pendingCount} Inspection(s)
          </Link>
        )}

        <Link
          to="/dormitory/notifications"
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
              <p className="text-[11px] text-slate-500">
                {user?.role === 'residence_supervisor' ? 'Supervisor' : 'Officer'}
              </p>
            </div>
            <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
          </button>

          {menuOpen && (
            <div className="absolute right-0 mt-2 w-44 rounded-xl border border-slate-200 bg-white py-1.5 shadow-lg">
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

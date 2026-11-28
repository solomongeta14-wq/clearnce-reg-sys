import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  ClipboardCheck,
  FileCheck2,
  Users,
  GitCompare,
  Gauge,
  Download,
  Megaphone,
  X,
  Building2,
} from 'lucide-react';

interface ManagementSidebarProps {
  open: boolean;
  onClose: () => void;
  bottlenecksCount?: number;
}

const navItems = [
  { to: '/management', label: 'Executive Overview', icon: LayoutDashboard, end: true },
  { to: '/management/registration', label: 'Registration Analytics', icon: ClipboardCheck },
  { to: '/management/clearance', label: 'Clearance Analytics', icon: FileCheck2 },
  { to: '/management/population', label: 'Student Population', icon: Users },
  { to: '/management/comparison', label: 'College / Dept Comparison', icon: GitCompare },
  { to: '/management/performance', label: 'Operational Performance', icon: Gauge },
  { to: '/management/reports', label: 'Reports & Exports', icon: Download },
  { to: '/management/announcements', label: 'Announcements', icon: Megaphone },
];

export function ManagementSidebar({ open, onClose, bottlenecksCount = 0 }: ManagementSidebarProps) {
  return (
    <>
      {open && (
        <div
          className="fixed inset-0 z-30 bg-slate-900/50 lg:hidden"
          onClick={onClose}
        />
      )}
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-64 flex-col bg-slate-900 text-slate-100 transition-transform duration-200 lg:static lg:translate-x-0 ${
          open ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex h-16 items-center justify-between border-b border-slate-800 px-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-600 text-white">
              <Building2 className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-semibold text-white">University Mgmt</p>
              <p className="text-xs text-slate-400">Executive Portal</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white lg:hidden"
            aria-label="Close sidebar"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                onClick={onClose}
                className={({ isActive }) =>
                  `flex items-center justify-between rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-emerald-600 text-white shadow-sm'
                      : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                  }`
                }
              >
                <span className="flex items-center gap-3">
                  <Icon className="h-4 w-4 shrink-0" />
                  <span>{item.label}</span>
                </span>
                {item.to === '/management' && bottlenecksCount > 0 && (
                  <span className="rounded-full bg-amber-500/20 px-2 py-0.5 text-xs font-semibold text-amber-300">
                    {bottlenecksCount}
                  </span>
                )}
              </NavLink>
            );
          })}
        </nav>

        <div className="border-t border-slate-800 p-4 text-xs text-slate-400">
          <p className="font-medium text-slate-300">Read-Only Executive View</p>
          <p className="mt-0.5">Aggregated & de-identified metrics</p>
        </div>
      </aside>
    </>
  );
}

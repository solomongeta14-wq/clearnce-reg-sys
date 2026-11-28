import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  Users,
  Shield,
  Building2,
  CalendarCog,
  GitBranch,
  BellRing,
  Plug,
  Upload,
  History,
  Activity,
  HardDrive,
  Settings,
  X
} from 'lucide-react';

interface AdminSidebarProps {
  open: boolean;
  onClose: () => void;
  alertsCount: number;
}

export function AdminSidebar({ open, onClose, alertsCount }: AdminSidebarProps) {
  const items = [
    { to: '/admin', label: 'Dashboard', icon: LayoutDashboard, end: true },
    { to: '/admin/users', label: 'User Management', icon: Users },
    { to: '/admin/roles', label: 'Roles & Permissions', icon: Shield },
    { to: '/admin/structure', label: 'University Structure', icon: Building2 },
    { to: '/admin/academic-config', label: 'Academic Configuration', icon: CalendarCog },
    { to: '/admin/clearance-templates', label: 'Clearance Workflow Templates', icon: GitBranch },
    { to: '/admin/notifications-config', label: 'Notification Settings', icon: BellRing },
    { to: '/admin/integrations', label: 'Integrations', icon: Plug, badge: alertsCount },
    { to: '/admin/import-export', label: 'Import / Export Tools', icon: Upload },
    { to: '/admin/audit', label: 'Audit Logs', icon: History },
    { to: '/admin/health', label: 'System Health', icon: Activity },
    { to: '/admin/backups', label: 'Backup Status', icon: HardDrive },
    { to: '/admin/settings', label: 'Settings', icon: Settings }
  ];

  return (
    <>
      {open && (
        <div
          className="fixed inset-0 z-30 bg-slate-900/50 lg:hidden"
          onClick={onClose}
          aria-hidden="true"
        />
      )}
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-72 flex-col bg-eu-green text-white transition-transform duration-200 lg:static lg:translate-x-0 ${
          open ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex h-16 items-center justify-between border-b border-white/15 px-4">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-eu-gold font-bold text-slate-950">
              EU
            </div>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold">Platform Admin</p>
              <p className="truncate text-[11px] text-emerald-200">Technical Administration</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-emerald-100 hover:bg-white/10 lg:hidden"
            aria-label="Close navigation"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
          {items.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                onClick={onClose}
                className={({ isActive }) =>
                  `flex items-center justify-between rounded-lg px-3 py-2 text-xs font-medium transition ${
                    isActive
                      ? 'bg-white text-eu-green shadow-xs'
                      : 'text-emerald-50/90 hover:bg-white/10 hover:text-white'
                  }`
                }
              >
                <span className="flex min-w-0 items-center gap-3">
                  <Icon className="h-4 w-4 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </span>
                {typeof item.badge === 'number' && item.badge > 0 && (
                  <span className="ml-2 rounded-full bg-eu-gold px-2 py-0.5 text-[10px] font-bold text-slate-950">
                    {item.badge}
                  </span>
                )}
              </NavLink>
            );
          })}
        </nav>

        <div className="border-t border-white/15 px-4 py-3 text-[11px] text-emerald-200">
          ICT Directorate • Platform Operations
        </div>
      </aside>
    </>
  );
}

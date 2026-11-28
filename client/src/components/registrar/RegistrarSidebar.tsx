import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  Users,
  UserPlus,
  ClipboardList,
  ClipboardCheck,
  Calendar,
  ShieldCheck,
  GraduationCap,
  FileText,
  BarChart3,
  History,
  X
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

interface RegistrarSidebarProps {
  open: boolean;
  onClose: () => void;
  pendingApprovalsCount: number;
  pendingClearanceCount: number;
}

export function RegistrarSidebar({
  open,
  onClose,
  pendingApprovalsCount,
  pendingClearanceCount
}: RegistrarSidebarProps) {
  const { university, user } = useAuth();

  const items = [
    { to: '/registrar', label: 'Dashboard', icon: LayoutDashboard, end: true },
    { to: '/registrar/students', label: 'Student Records', icon: Users },
    { to: '/registrar/admissions', label: 'Admissions / Onboarding', icon: UserPlus },
    { to: '/registrar/semester', label: 'Semester Registration', icon: ClipboardList },
    { to: '/registrar/approvals', label: 'Registration Approvals', icon: ClipboardCheck, badge: pendingApprovalsCount },
    { to: '/registrar/calendar', label: 'Academic Calendar', icon: Calendar },
    { to: '/registrar/clearance', label: 'Clearance Management', icon: ShieldCheck, badge: pendingClearanceCount },
    { to: '/registrar/graduation', label: 'Graduation Eligibility', icon: GraduationCap },
    { to: '/registrar/documents', label: 'Documents & Certificates', icon: FileText },
    { to: '/registrar/reports', label: 'Reports & Analytics', icon: BarChart3 },
    { to: '/registrar/audit', label: 'Audit History (Authorized)', icon: History }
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
              <p className="truncate text-sm font-semibold">{university?.name || 'Ethiopian University'}</p>
              <p className="truncate text-[11px] text-emerald-200">
                {user?.role === 'registrar_manager' ? 'Registrar Manager' : 'Registrar Office'}
              </p>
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
                  `flex items-center justify-between rounded-lg px-3 py-2.5 text-sm font-medium transition ${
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
                  <span className="ml-2 rounded-full bg-eu-gold px-2 py-0.5 text-[11px] font-bold text-slate-950">
                    {item.badge}
                  </span>
                )}
              </NavLink>
            );
          })}
        </nav>

        <div className="border-t border-white/15 px-4 py-3 text-[11px] text-emerald-200">
          Office of the University Registrar
        </div>
      </aside>
    </>
  );
}

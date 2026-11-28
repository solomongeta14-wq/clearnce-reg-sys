import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  User,
  GraduationCap,
  ClipboardCheck,
  BookOpen,
  CalendarDays,
  ShieldCheck,
  FileText,
  Bell,
  LifeBuoy,
  Settings,
  X
} from 'lucide-react';
import { useI18n } from '../../i18n/useI18n';
import { useAuth } from '../../context/AuthContext';

interface SidebarProps {
  open: boolean;
  onClose: () => void;
  unreadCount: number;
}

export function Sidebar({ open, onClose, unreadCount }: SidebarProps) {
  const { t, lang } = useI18n();
  const { university } = useAuth();

  const items = [
    { to: '/', label: t.nav.overview, icon: LayoutDashboard, end: true },
    { to: '/profile', label: t.nav.profile, icon: User },
    { to: '/records', label: t.nav.records, icon: GraduationCap },
    { to: '/registration/semester', label: t.nav.semesterReg, icon: ClipboardCheck },
    { to: '/registration/courses', label: t.nav.courseReg, icon: BookOpen },
    { to: '/timetable', label: t.nav.timetable, icon: CalendarDays },
    { to: '/clearance', label: t.nav.clearance, icon: ShieldCheck },
    { to: '/documents', label: t.nav.documents, icon: FileText },
    { to: '/notifications', label: t.nav.notifications, icon: Bell, badge: unreadCount },
    { to: '/support', label: t.nav.support, icon: LifeBuoy },
    { to: '/settings', label: t.nav.settings, icon: Settings }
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
        className={`fixed inset-y-0 left-0 z-40 flex w-68 flex-col bg-eu-green text-white transition-transform duration-200 lg:static lg:translate-x-0 ${
          open ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex h-16 items-center justify-between border-b border-white/15 px-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-eu-gold font-bold text-slate-950">
              EU
            </div>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold">
                {lang === 'am' ? university?.nameAm : university?.name || 'Ethiopian University'}
              </p>
              <p className="truncate text-[11px] text-emerald-200">{t.topbar.studentPortal}</p>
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
                <span className="flex items-center gap-3 min-w-0">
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
          {university?.motto || 'Excellence in Knowledge, Integrity in Service'}
        </div>
      </aside>
    </>
  );
}

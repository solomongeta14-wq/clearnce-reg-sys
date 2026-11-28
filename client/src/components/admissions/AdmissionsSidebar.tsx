import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  Layers,
  Users,
  ClipboardList,
  FileCheck,
  AlertCircle,
  BadgeCheck,
  History,
  FileSpreadsheet,
  Bell,
  X,
  GraduationCap,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

interface AdmissionsSidebarProps {
  open: boolean;
  onClose: () => void;
  pendingDocsCount?: number;
  correctionsCount?: number;
}

export function AdmissionsSidebar({
  open,
  onClose,
  pendingDocsCount = 0,
  correctionsCount = 0,
}: AdmissionsSidebarProps) {
  const { user } = useAuth();
  const isSupervisor = user?.role === 'admissions_supervisor';

  const navItems = [
    { to: '/admissions', label: 'Dashboard', icon: LayoutDashboard, end: true },
    { to: '/admissions/batches', label: 'Admission Batches', icon: Layers },
    { to: '/admissions/students', label: 'Admitted Students', icon: Users },
    { to: '/admissions/onboarding', label: 'Onboarding Progress', icon: ClipboardList },
    { to: '/admissions/documents', label: 'Document Verification', icon: FileCheck, badge: pendingDocsCount },
    { to: '/admissions/corrections', label: 'Correction Requests', icon: AlertCircle, badge: correctionsCount },
    {
      to: '/admissions/id-allocation',
      label: isSupervisor ? 'Student ID Allocation' : 'Student ID Allocation (Supervisor)',
      icon: BadgeCheck,
    },
    { to: '/admissions/imports', label: 'Import History', icon: History },
    { to: '/admissions/reports', label: 'Reports', icon: FileSpreadsheet },
    { to: '/admissions/notifications', label: 'Notifications', icon: Bell },
  ];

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
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-600 text-white">
              <GraduationCap className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-semibold text-white">Admissions Office</p>
              <p className="text-xs text-slate-400">Onboarding Portal</p>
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
                  `flex items-center justify-between rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-indigo-600 text-white shadow-sm'
                      : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                  }`
                }
              >
                <span className="flex items-center gap-3">
                  <Icon className="h-4 w-4 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </span>
                {item.badge !== undefined && item.badge > 0 && (
                  <span className="rounded-full bg-amber-500/20 px-2 py-0.5 text-xs font-semibold text-amber-300">
                    {item.badge}
                  </span>
                )}
              </NavLink>
            );
          })}
        </nav>

        <div className="border-t border-slate-800 p-4 text-xs text-slate-400">
          <p className="font-medium text-slate-300">
            {isSupervisor ? 'Supervisor Authority' : 'Admissions Officer'}
          </p>
          <p className="mt-0.5">Pre-registration onboarding & ID control</p>
        </div>
      </aside>
    </>
  );
}

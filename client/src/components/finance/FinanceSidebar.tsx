import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  Inbox,
  Clock,
  Wallet,
  CreditCard,
  AlertTriangle,
  CheckCircle2,
  BarChart3,
  History,
  X
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

interface FinanceSidebarProps {
  open: boolean;
  onClose: () => void;
  pendingCount: number;
  paymentsCount: number;
}

export function FinanceSidebar({ open, onClose, pendingCount, paymentsCount }: FinanceSidebarProps) {
  const { user } = useAuth();

  const items = [
    { to: '/finance', label: 'Dashboard', icon: LayoutDashboard, end: true },
    { to: '/finance/requests', label: 'Financial Clearance Requests', icon: Inbox },
    { to: '/finance/pending', label: 'Pending Verification', icon: Clock, badge: pendingCount },
    { to: '/finance/balances', label: 'Outstanding Balances', icon: Wallet },
    { to: '/finance/payments', label: 'Payment Verification', icon: CreditCard, badge: paymentsCount },
    { to: '/finance/action-required', label: 'Action Required', icon: AlertTriangle },
    { to: '/finance/cleared', label: 'Cleared Records', icon: CheckCircle2 },
    { to: '/finance/reports', label: 'Reports', icon: BarChart3 },
    { to: '/finance/audit', label: 'Audit / Activity', icon: History }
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
              <p className="truncate text-sm font-semibold">Finance Office</p>
              <p className="truncate text-[11px] text-emerald-200">
                {user?.role === 'finance_supervisor' ? 'Finance Supervisor' : 'Finance Officer'}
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
          Accounting Period: FY 2026/2027
        </div>
      </aside>
    </>
  );
}

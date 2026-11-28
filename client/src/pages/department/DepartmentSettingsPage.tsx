import { LogOut } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

export function DepartmentSettingsPage() {
  const { user, logout } = useAuth();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Settings / Logout</h1>
        <p className="text-sm text-slate-500">Manage your department head account and active session.</p>
      </div>

      <section className="max-w-xl space-y-4 rounded-xl border border-slate-200 bg-white p-6">
        <div>
          <p className="text-xs text-slate-500">Account</p>
          <p className="text-sm font-semibold text-slate-900">{user?.username} ({user?.email})</p>
          <p className="text-xs text-slate-500">Department: {user?.department} • {user?.campus || 'Main Campus'}</p>
        </div>
        <div className="border-t border-slate-100 pt-4">
          <button
            type="button"
            onClick={logout}
            className="inline-flex items-center gap-2 rounded-lg bg-rose-600 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-700"
          >
            <LogOut className="h-4 w-4" />
            Secure Logout
          </button>
        </div>
      </section>
    </div>
  );
}

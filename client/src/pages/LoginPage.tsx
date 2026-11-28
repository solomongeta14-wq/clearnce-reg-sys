import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { AlertBanner } from '../components/common/AlertBanner';
import { Lock, UserCheck } from 'lucide-react';

export function LoginPage() {
  const { login, university } = useAuth();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await login(username, password);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sign-in failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-100 p-4">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
        <div className="mb-6 text-center">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-eu-green text-lg font-bold text-eu-gold">
            EU
          </div>
          <h1 className="text-xl font-bold text-slate-900">
            {university?.name || 'Ethiopian University'}
          </h1>
          <p className="mt-1 text-xs text-slate-500">
            Online Registration & Clearance Management System
          </p>
        </div>

        {error && (
          <div className="mb-4">
            <AlertBanner variant="error" message={error} />
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700">Username or Email</label>
            <input
              type="text"
              required
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="e.g. abebe.bikila"
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-eu-green focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700">Password</label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-eu-green focus:outline-none"
            />
          </div>
          <button
            type="submit"
            disabled={submitting}
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-eu-green px-4 py-2.5 text-sm font-semibold text-white hover:bg-eu-green-dark disabled:opacity-50"
          >
            <Lock className="h-4 w-4" />
            {submitting ? 'Signing in...' : 'Sign In'}
          </button>
        </form>

        <div className="mt-6 rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs text-slate-600">
          <p className="mb-1.5 flex items-center gap-1.5 font-semibold text-slate-800">
            <UserCheck className="h-3.5 w-3.5 text-eu-green" />
            Seeded Student Accounts (Password: <code className="font-mono">Student@2026</code>)
          </p>
          <ul className="space-y-1 text-[11px]">
            <li><strong>abebe.bikila</strong> — Current student (Draft registration)</li>
            <li><strong>mekdes.tadesse</strong> — Graduating student (Active clearance & slip)</li>
            <li><strong>dawit.haile</strong> — Student with Academic Hold</li>
            <li><strong>advisor.selam</strong> — Academic Advisor (Password: <code className="font-mono">Staff@2026</code>)</li>
            <li><strong>head.se</strong> / <strong>head.cs</strong> — Department Head (Password: <code className="font-mono">Staff@2026</code>)</li>
            <li><strong>registrar.kifle</strong> / <strong>registrar.manager</strong> — Registrar (Password: <code className="font-mono">Staff@2026</code>)</li>
            <li><strong>lib.officer</strong> / <strong>lib.supervisor</strong> — Library Clearance (Password: <code className="font-mono">Staff@2026</code>)</li>
            <li><strong>fin.officer</strong> / <strong>fin.supervisor</strong> — Finance Office (Password: <code className="font-mono">Staff@2026</code>)</li>
            <li><strong>dorm.officer</strong> / <strong>dorm.supervisor</strong> — Dormitory Clearance (Password: <code className="font-mono">Staff@2026</code>)</li>
            <li><strong>prop.officer</strong> — Property & Store Clearance (Password: <code className="font-mono">Staff@2026</code>)</li>
            <li><strong>sa.officer</strong> / <strong>sa.supervisor</strong> — Student Affairs (Password: <code className="font-mono">Staff@2026</code>)</li>
            <li><strong>sys.admin</strong> — System Administrator (Password: <code className="font-mono">Admin@2026</code>)</li>
            <li><strong>uni.president</strong> — University Management (Password: <code className="font-mono">Staff@2026</code>)</li>
            <li><strong>adm.officer</strong> / <strong>adm.supervisor</strong> — Admissions Office (Password: <code className="font-mono">Staff@2026</code>)</li>
          </ul>
        </div>
      </div>
    </div>
  );
}

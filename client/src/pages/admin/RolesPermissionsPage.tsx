import { useEffect, useState } from 'react';
import { apiRequest } from '../../api/client';
import { LoadingState } from '../../components/common/LoadingState';

interface RoleInfo {
  role: string;
  scope: string;
  authority: string;
}

export function RolesPermissionsPage() {
  const [roles, setRoles] = useState<RoleInfo[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiRequest<{ roles: RoleInfo[] }>('/api/admin/roles')
      .then((res) => setRoles(res.roles))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingState label="Loading role matrix..." />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Roles & Permissions</h1>
        <p className="text-sm text-slate-500">Server-enforced separation of technical administration and academic approval authority.</p>
      </div>

      <section className="rounded-xl border border-slate-200 bg-white p-5">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs sm:text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs text-slate-500">
                <th className="py-2 pr-3">Role Key</th>
                <th className="py-2 pr-3">Authorized Scope</th>
                <th className="py-2">Decision Authority</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {roles.map((r) => (
                <tr key={r.role}>
                  <td className="py-2.5 pr-3 font-mono font-semibold text-eu-green">{r.role}</td>
                  <td className="py-2.5 pr-3">{r.scope}</td>
                  <td className="py-2.5 text-slate-600">{r.authority}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

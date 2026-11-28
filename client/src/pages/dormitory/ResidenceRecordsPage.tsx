import { useEffect, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { Search } from 'lucide-react';
import { apiRequest } from '../../api/client';
import type { DormitoryOutletContext } from '../../components/dormitory/DormitoryShell';
import { LoadingState } from '../../components/common/LoadingState';
import { StatusBadge } from '../../components/common/StatusBadge';
import { EmptyState } from '../../components/common/EmptyState';

interface AllocationRow {
  id: number;
  student_id_number: string;
  full_name: string;
  residence_block: string;
  room_number: string;
  bed_number: string;
  key_code: string;
  key_returned: number;
  property_returned: number;
  inspection_status: string;
}

export function ResidenceRecordsPage() {
  const { selectedResidence } = useOutletContext<DormitoryOutletContext>();
  const [allocations, setAllocations] = useState<AllocationRow[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    const params = new URLSearchParams();
    if (selectedResidence) params.set('residence', selectedResidence);
    if (search) params.set('search', search);
    apiRequest<{ allocations: AllocationRow[] }>(`/api/dormitory/records?${params.toString()}`)
      .then((res) => setAllocations(res.allocations))
      .finally(() => setLoading(false));
  }, [selectedResidence, search]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Room / Residence Records (Authorized)</h1>
        <p className="text-sm text-slate-500">Allocated dormitory rooms, assigned keys, and inspection status.</p>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-4">
        <div className="relative max-w-sm">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search student ID, name, or room..."
            className="w-full rounded-lg border border-slate-300 py-2 pl-9 pr-3 text-xs"
          />
        </div>
      </div>

      <section className="rounded-xl border border-slate-200 bg-white p-5">
        {loading ? (
          <LoadingState label="Loading residence records..." />
        ) : allocations.length === 0 ? (
          <EmptyState title="No residence records" description="No dormitory allocations match your filter." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs text-slate-500">
                  <th className="py-2 pr-3">Student</th>
                  <th className="py-2 pr-3">Residence Block</th>
                  <th className="py-2 pr-3">Room / Bed</th>
                  <th className="py-2 pr-3">Key</th>
                  <th className="py-2">Inspection</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {allocations.map((a) => (
                  <tr key={a.id}>
                    <td className="py-2.5 pr-3">{a.full_name} ({a.student_id_number})</td>
                    <td className="py-2.5 pr-3 text-xs">{a.residence_block}</td>
                    <td className="py-2.5 pr-3">Rm {a.room_number} • Bed {a.bed_number}</td>
                    <td className="py-2.5 pr-3 text-xs">
                      <span className="font-mono">{a.key_code}</span> ({a.key_returned ? 'Returned' : 'With Student'})
                    </td>
                    <td className="py-2.5"><StatusBadge status={a.inspection_status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}

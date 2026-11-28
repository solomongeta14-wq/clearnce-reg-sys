import { useEffect, useState } from 'react';
import { apiRequest } from '../../api/client';
import { LoadingState } from '../../components/common/LoadingState';
import { EmptyState } from '../../components/common/EmptyState';

interface DocRow {
  id: number;
  reference_number: string;
  doc_type: string;
  title: string;
  student_id_number: string;
  full_name: string;
  department: string;
  issued_at: string;
}

export function RegistrarDocumentsPage() {
  const [docs, setDocs] = useState<DocRow[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiRequest<{ documents: DocRow[] }>('/api/registrar/documents')
      .then((res) => setDocs(res.documents))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingState label="Loading issued documents..." />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Documents & Certificates</h1>
        <p className="text-sm text-slate-500">Official registration slips and clearance certificates generated from approved records.</p>
      </div>

      <section className="rounded-xl border border-slate-200 bg-white p-5">
        {docs.length === 0 ? (
          <EmptyState title="No issued documents" description="Documents generated from approved records will appear here." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs text-slate-500">
                  <th className="py-2 pr-3">Reference</th>
                  <th className="py-2 pr-3">Document</th>
                  <th className="py-2 pr-3">Student</th>
                  <th className="py-2 pr-3">Department</th>
                  <th className="py-2">Issued At</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {docs.map((d) => (
                  <tr key={d.id}>
                    <td className="py-2.5 pr-3 font-mono font-semibold">{d.reference_number}</td>
                    <td className="py-2.5 pr-3 font-medium">{d.title}</td>
                    <td className="py-2.5 pr-3">{d.full_name} ({d.student_id_number})</td>
                    <td className="py-2.5 pr-3 text-slate-600">{d.department}</td>
                    <td className="py-2.5 text-xs text-slate-500">{d.issued_at}</td>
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

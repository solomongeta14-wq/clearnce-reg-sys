import { useEffect, useState } from 'react';
import { Download, FileText } from 'lucide-react';
import { apiRequest, getAuthToken } from '../../api/client';
import { useI18n } from '../../i18n/useI18n';
import { LoadingState } from '../../components/common/LoadingState';
import { EmptyState } from '../../components/common/EmptyState';

interface DocItem {
  id: number;
  reference_number: string;
  doc_type: 'registration_slip' | 'clearance_certificate';
  title: string;
  academic_year: string | null;
  semester: string | null;
  issued_at: string;
}

export function DocumentsPage() {
  const { t } = useI18n();
  const [docs, setDocs] = useState<DocItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiRequest<{ documents: DocItem[] }>('/api/student/documents')
      .then((res) => setDocs(res.documents))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingState label={t.common.loading} />;

  const token = getAuthToken();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">{t.nav.documents}</h1>
        <p className="text-sm text-slate-500">Download approved registration slips and official clearance certificates.</p>
      </div>

      <section className="rounded-xl border border-slate-200 bg-white p-5">
        {docs.length === 0 ? (
          <EmptyState
            icon={<FileText className="h-10 w-10" />}
            title="No official documents issued yet"
            description="Approved registration slips and clearance certificates will appear here once issued."
          />
        ) : (
          <div className="divide-y divide-slate-100">
            {docs.map((doc) => (
              <div key={doc.id} className="flex flex-col justify-between gap-3 py-4 sm:flex-row sm:items-center">
                <div>
                  <p className="text-sm font-semibold text-slate-900">{doc.title}</p>
                  <p className="mt-0.5 text-xs text-slate-500">
                    Reference: <span className="font-mono font-semibold">{doc.reference_number}</span> • Issued: {doc.issued_at}
                  </p>
                </div>
                <a
                  href={`/api/student/documents/${doc.id}/download?token=${encodeURIComponent(token || '')}`}
                  className="inline-flex items-center gap-2 self-start rounded-lg bg-eu-green px-4 py-2 text-xs font-semibold text-white hover:bg-eu-green-dark sm:self-auto"
                >
                  <Download className="h-4 w-4" />
                  {t.common.download}
                </a>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

import { AlertTriangle, CheckCircle2, Info, XCircle } from 'lucide-react';

interface AlertBannerProps {
  variant?: 'info' | 'success' | 'warning' | 'error';
  title?: string;
  message: string;
}

const STYLES = {
  info: 'border-blue-200 bg-blue-50 text-blue-900',
  success: 'border-emerald-200 bg-emerald-50 text-emerald-900',
  warning: 'border-amber-200 bg-amber-50 text-amber-900',
  error: 'border-rose-200 bg-rose-50 text-rose-900'
};

const ICONS = {
  info: Info,
  success: CheckCircle2,
  warning: AlertTriangle,
  error: XCircle
};

export function AlertBanner({ variant = 'info', title, message }: AlertBannerProps) {
  const Icon = ICONS[variant];
  return (
    <div className={`animate-fade-in-up flex items-start gap-3 rounded-xl border p-4 text-sm shadow-xs ${STYLES[variant]}`}>
      <Icon className="mt-0.5 h-5 w-5 shrink-0" />
      <div>
        {title && <p className="font-semibold">{title}</p>}
        <p className={title ? 'mt-0.5 text-xs opacity-90' : ''}>{message}</p>
      </div>
    </div>
  );
}

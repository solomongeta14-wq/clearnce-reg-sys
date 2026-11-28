export function LoadingState({ label = 'Loading...' }: { label?: string }) {
  return (
    <div className="animate-fade-in flex flex-col items-center justify-center py-16 text-slate-500">
      <div className="h-8 w-8 animate-spin rounded-full border-3 border-slate-200 border-t-eu-green" />
      <p className="mt-3 text-sm font-medium">{label}</p>
    </div>
  );
}

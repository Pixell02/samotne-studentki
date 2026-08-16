export default function Spinner({ label }: { label?: string }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-10 text-muted">
      <div className="h-8 w-8 animate-spin rounded-full border-2 border-border border-t-brand" />
      {label && <p className="text-sm">{label}</p>}
    </div>
  );
}

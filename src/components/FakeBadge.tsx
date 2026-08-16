import Icon from "@/components/Icon";

// Oznaczenie konta fikcyjnego — widoczne TYLKO dla administratora.
export default function FakeBadge({ className = "" }: { className?: string }) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full bg-brand px-2 py-0.5 text-xs font-semibold text-white ${className}`}
      title="Konto fikcyjne utworzone przez administratora"
    >
      <Icon name="mask" size={13} /> Fikcyjne
    </span>
  );
}

"use client";
// Makieta płatności. NIE pobiera żadnych pieniędzy — tylko potwierdza
// i wywołuje onConfirm, które odblokowuje stan lokalnie.
export default function PayModal({
  title,
  price,
  cta = "Zapłać",
  onConfirm,
  onClose,
}: {
  title: string;
  price: number;
  cta?: string;
  onConfirm: () => void;
  onClose: () => void;
}) {
  return (
    <div className="fixed inset-0 z-[95] grid place-items-center bg-black/75 p-6" onClick={onClose}>
      <div
        className="card w-full max-w-sm rounded-[24px] p-7"
        style={{ animation: "ss-pop .3s ease both" }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-1 text-sm font-semibold text-chip">Płatność</div>
        <h3 className="font-display text-2xl">{title}</h3>
        <div className="my-5 flex items-baseline gap-1">
          <span className="font-display text-5xl">{price}</span>
          <span className="text-lg text-muted-2">zł</span>
        </div>
        <div className="mb-5 rounded-xl border border-dashed border-line bg-surface-2 px-4 py-3 text-[13px] leading-relaxed text-muted">
          To jest <strong className="text-accent">makieta płatności</strong>. Żadne
          pieniądze nie są pobierane — klik tylko odblokowuje treść w tej wersji
          demonstracyjnej.
        </div>
        <div className="grid gap-2.5">
          <button
            onClick={() => {
              onConfirm();
              onClose();
            }}
            className="btn-accent rounded-full py-3 font-semibold"
          >
            {cta} (makieta)
          </button>
          <button onClick={onClose} className="btn-outline rounded-full py-3 text-sm">
            Anuluj
          </button>
        </div>
      </div>
    </div>
  );
}

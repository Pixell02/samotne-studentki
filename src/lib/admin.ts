// Rozpoznawanie administratora po adresie e-mail.
// Lista adminów pochodzi ze zmiennej NEXT_PUBLIC_ADMIN_EMAILS (rozdzielone przecinkami).
//
// Uwaga: to rozpoznanie służy WYŁĄCZNIE do UI (np. odróżnienia kont fikcyjnych).
// Nie chroni danych — o dostępie decydują reguły bezpieczeństwa Firestore.

const ADMIN_EMAILS = (process.env.NEXT_PUBLIC_ADMIN_EMAILS ?? "")
  .split(",")
  .map((s) => s.trim().toLowerCase())
  .filter(Boolean);

export function isAdmin(email?: string | null): boolean {
  return !!email && ADMIN_EMAILS.includes(email.toLowerCase());
}

// Rozpoznawanie administratora po UID (lub e-mailu).
// UID zaszyty na stałe działa też po wdrożeniu bez konfiguracji env.
//
// Uwaga: to rozpoznanie służy WYŁĄCZNIE do UI (np. odróżnienia kont fikcyjnych).
// Nie chroni danych — o dostępie decydują reguły bezpieczeństwa Firestore.

const HARDCODED_ADMIN_UIDS = ["nOv6BMgmZdRLaTwwu8Z1F227wri1"];

const ADMIN_UIDS = [
  ...HARDCODED_ADMIN_UIDS,
  ...(process.env.NEXT_PUBLIC_ADMIN_UIDS ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean),
];

const ADMIN_EMAILS = (process.env.NEXT_PUBLIC_ADMIN_EMAILS ?? "")
  .split(",")
  .map((s) => s.trim().toLowerCase())
  .filter(Boolean);

export function isAdmin(
  user?: { uid?: string | null; email?: string | null } | null
): boolean {
  if (!user) return false;
  if (user.uid && ADMIN_UIDS.includes(user.uid)) return true;
  if (user.email && ADMIN_EMAILS.includes(user.email.toLowerCase())) return true;
  return false;
}

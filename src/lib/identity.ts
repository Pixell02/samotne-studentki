// Widoczna tożsamość profilu z uwzględnieniem trybu anonimowego.
// `revealed` = true tylko dla właściciela (widzi swoje prawdziwe dane).
import type { UserProfile } from "./types";

export function publicName(
  p: Pick<UserProfile, "displayName" | "pseudonym" | "anonymous">,
  revealed = false
): string {
  if (p.anonymous && !revealed) return p.pseudonym?.trim() || "Anonim";
  return p.displayName;
}

// Czy ukryć zdjęcie (tryb anonimowy lub tryb cichy) dla oglądającego.
export function hidePhoto(
  p: Pick<UserProfile, "anonymous" | "quietMode">,
  revealed = false
): boolean {
  return !revealed && (!!p.anonymous || !!p.quietMode);
}

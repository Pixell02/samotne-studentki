// % dopasowania na podstawie wspólnych zainteresowań i zbliżonej energii.
// Wynik w przedziale ~55–98, żeby był wiarygodny wizualnie.
import type { UserProfile } from "./types";

export function sharedInterests(a?: string[], b?: string[]): string[] {
  const setB = new Set(b ?? []);
  return (a ?? []).filter((x) => setB.has(x));
}

export function matchPercent(me: UserProfile, them: UserProfile): number {
  const shared = sharedInterests(me.interests, them.interests).length;
  const energyGap = Math.abs((me.energy ?? 50) - (them.energy ?? 50)); // 0–100
  const energyScore = Math.round((1 - energyGap / 100) * 18); // 0–18
  const base = 55 + shared * 9 + energyScore;
  return Math.max(52, Math.min(98, base));
}

export function matchReasons(me: UserProfile, them: UserProfile): string[] {
  const shared = sharedInterests(me.interests, them.interests);
  const reasons: string[] = [];
  if (shared.length) {
    reasons.push(
      `${shared.length} ${shared.length === 1 ? "wspólne zainteresowanie" : "wspólne zainteresowania"}: ${shared.slice(0, 3).join(", ")}`
    );
  }
  if (Math.abs((me.energy ?? 50) - (them.energy ?? 50)) <= 25) {
    reasons.push("Podobny poziom energii społecznej");
  }
  if (me.location && me.location === them.location) {
    reasons.push(`To samo miasto: ${them.location}`);
  }
  if (reasons.length === 0) reasons.push("Nowa osoba w Twojej okolicy");
  return reasons;
}

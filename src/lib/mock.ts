"use client";
// Stan „makiety" trzymany lokalnie (localStorage) — obserwacje, subskrypcje,
// odblokowania treści płatnych i godzinny limit kart.
// To celowo NIE jest w bazie: płatności są makietą, więc żadne realne
// transakcje ani dane serwerowe nie są tworzone.

import { HOURLY_LIMIT } from "./constants";

function read(key: string): string[] {
  if (typeof window === "undefined") return [];
  try {
    return JSON.parse(localStorage.getItem(key) || "[]");
  } catch {
    return [];
  }
}
function write(key: string, list: string[]) {
  if (typeof window === "undefined") return;
  localStorage.setItem(key, JSON.stringify(list));
}
function toggle(key: string, id: string): boolean {
  const list = read(key);
  const has = list.includes(id);
  write(key, has ? list.filter((x) => x !== id) : [...list, id]);
  return !has; // nowy stan (true = teraz aktywne)
}

/* Obserwowanie */
export const isFollowing = (uid: string) => read("ss_follows").includes(uid);
export const toggleFollow = (uid: string) => toggle("ss_follows", uid);

/* Subskrypcje (makieta płatności) */
export const isSubscribed = (uid: string) => read("ss_subs").includes(uid);
export const toggleSub = (uid: string) => toggle("ss_subs", uid);

/* Odblokowane treści płatne (posty, zdjęcia) */
export const isUnlocked = (id: string) => read("ss_unlocks").includes(id);
export function unlock(id: string) {
  const list = read("ss_unlocks");
  if (!list.includes(id)) write("ss_unlocks", [...list, id]);
}

/* Godzinny limit kart */
function hourKey() {
  return "ss_swipes_" + new Date().toISOString().slice(0, 13); // YYYY-MM-DDTHH — zmienia się co godzinę
}
export function swipesLeft(limit = HOURLY_LIMIT): number {
  if (typeof window === "undefined") return limit;
  const used = Number(localStorage.getItem(hourKey()) || "0");
  return Math.max(0, limit - used);
}
export function consumeSwipe() {
  if (typeof window === "undefined") return;
  const k = hourKey();
  localStorage.setItem(k, String(Number(localStorage.getItem(k) || "0") + 1));
}

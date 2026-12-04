// Testy jednostkowe czystej logiki (bez Firebase).
// Uruchom: node scripts/test-logic.mts
import { matchPercent, matchReasons, sharedInterests } from "../src/lib/match.ts";
import { isAdmin } from "../src/lib/admin.ts";
import {
  INTERESTS,
  QUESTIONS,
  CITIES,
  MAX_INTERESTS,
  DAILY_LIMIT,
  energyLabel,
} from "../src/lib/constants.ts";

let pass = 0;
let fail = 0;
const fails: string[] = [];

function ok(name: string, cond: boolean) {
  if (cond) {
    pass++;
  } else {
    fail++;
    fails.push(name);
    console.log("  ✗ " + name);
  }
}

const ADMIN_UID = "nOv6BMgmZdRLaTwwu8Z1F227wri1";

const A = { uid: "a", displayName: "Ada", interests: ["kino", "psychologia", "kawa"], energy: 30, location: "Wrocław" } as any;
const B = { uid: "b", displayName: "Nina", interests: ["kino", "psychologia", "kawa"], energy: 32, location: "Wrocław" } as any;
const C = { uid: "c", displayName: "Zoe", interests: ["gry", "anime"], energy: 90, location: "Kraków" } as any;

console.log("— constants —");
ok("INTERESTS = 22", INTERESTS.length === 22);
ok("QUESTIONS = 8", QUESTIONS.length === 8);
ok("MAX_INTERESTS = 5", MAX_INTERESTS === 5);
ok("DAILY_LIMIT = 8", DAILY_LIMIT === 8);
ok("CITIES zawiera Warszawę", CITIES.includes("Warszawa"));
ok("CITIES zawiera Zielona Góra", CITIES.includes("Zielona Góra"));
ok("energyLabel(10) = kawa we dwie", energyLabel(10) === "Kawa we dwie");
ok("energyLabel(50) = kameralnie", energyLabel(50) === "Kameralnie");
ok("energyLabel(80) = imprezy", energyLabel(80) === "Lubię imprezy");

console.log("— match —");
ok("sharedInterests A∩B = 3", sharedInterests(A.interests, B.interests).length === 3);
ok("sharedInterests A∩C = 0", sharedInterests(A.interests, C.interests).length === 0);
ok("matchPercent w zakresie 52–98", (() => { const p = matchPercent(A, B); return p >= 52 && p <= 98; })());
ok("matchPercent podobni > różni", matchPercent(A, B) > matchPercent(A, C));
ok("matchPercent nigdy < 52", matchPercent(A, C) >= 52);
ok("matchReasons wymienia wspólne", matchReasons(A, B).some((r) => r.includes("wspólne")));
ok("matchReasons to samo miasto", matchReasons(A, B).some((r) => r.includes("miasto")));

console.log("— admin —");
ok("admin po UID = true", isAdmin({ uid: ADMIN_UID }) === true);
ok("losowy UID = false", isAdmin({ uid: "ktos-inny" }) === false);
ok("null = false", isAdmin(null) === false);
ok("obcy e-mail = false (brak env)", isAdmin({ email: "obcy@example.com" }) === false);

console.log("");
console.log(`Wynik: ${pass} przeszło, ${fail} nie przeszło.`);
if (fail > 0) {
  console.log("Nieudane: " + fails.join(", "));
  process.exit(1);
}

// Test integralności danych w Firestore (Admin SDK, omija reguły).
// Uruchom: node scripts/test-data.mjs
import { readFileSync, readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";
import { initializeApp, cert } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";

const __dirname = dirname(fileURLToPath(import.meta.url));
const projectRoot = resolve(__dirname, "..");
const keyFile = readdirSync(projectRoot).find((f) => /-firebase-adminsdk-.*\.json$/.test(f));
if (!keyFile) {
  console.error("✖ Brak klucza konta usługi w katalogu głównym.");
  process.exit(1);
}
const sa = JSON.parse(readFileSync(resolve(projectRoot, keyFile), "utf8"));
initializeApp({ credential: cert(sa), projectId: sa.project_id });
const db = getFirestore();

let pass = 0, fail = 0;
const fails = [];
function ok(name, cond) {
  if (cond) pass++;
  else { fail++; fails.push(name); console.log("  ✗ " + name); }
}

const users = (await db.collection("users").get()).docs.map((d) => d.data());
const fakes = users.filter((u) => u.fake === true);
const posts = (await db.collection("posts").get()).docs.map((d) => d.data());

console.log("— users —");
ok("są jacyś użytkownicy", users.length > 0);
ok("kont fikcyjnych = 10", fakes.length === 10);
ok("każde fake ma interests[]", fakes.every((f) => Array.isArray(f.interests) && f.interests.length > 0));
ok("każde fake ma answers[]", fakes.every((f) => Array.isArray(f.answers) && f.answers.length > 0));
ok("każde fake ma energy (number)", fakes.every((f) => typeof f.energy === "number"));
ok("każde fake ma location", fakes.every((f) => typeof f.location === "string" && f.location));
ok("fake bez pól anonimowości", fakes.every((u) => u.anonymous === undefined && u.pseudonym === undefined));
ok("fake bez pól prywatności", fakes.every((u) => u.quietMode === undefined && u.hideFromSearch === undefined));
ok("fake bez pola 'university'", fakes.every((u) => u.university === undefined));
ok("pole 'posts' (tablica) usunięte z profili", users.every((u) => u.posts === undefined));

console.log("— posts —");
ok("są posty", posts.length > 0);
ok("każdy post ma authorId", posts.every((p) => typeof p.authorId === "string" && p.authorId));
ok("każdy post ma authorName", posts.every((p) => typeof p.authorName === "string"));
ok("każdy post ma createdAt", posts.every((p) => p.createdAt));
ok("każdy post ma paid (boolean)", posts.every((p) => typeof p.paid === "boolean"));
ok("każdy post ma price (number)", posts.every((p) => typeof p.price === "number"));
ok("każdy post ma autora w users", posts.every((p) => users.some((u) => u.uid === p.authorId)));
ok("min. 1 post płatny", posts.some((p) => p.paid === true));

console.log("");
console.log(`Wynik danych: ${pass} przeszło, ${fail} nie przeszło.`);
console.log(`(users: ${users.length}, fakes: ${fakes.length}, posts: ${posts.length})`);
if (fail > 0) { console.log("Nieudane: " + fails.join(", ")); process.exit(1); }
process.exit(0);

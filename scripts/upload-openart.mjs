/**
 * Wgrywa zdjęcia postaci z OpenArta (scripts/openart/*.webp) do Firebase Storage
 * tego projektu (istniejący service account z katalogu głównego) i wypisuje
 * stabilne URL-e z tokenem pobierania — do wklejenia w seed.mjs.
 *
 * Mapowanie postać → profil (po opisie):
 *   ola  → seed-ania (psychologia)
 *   zuza → seed-magda (prawo)
 *   mila → seed-ola   (grafika)
 *
 * Uruchom: node scripts/upload-openart.mjs
 */
import { readFileSync, readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, resolve, extname, basename } from "node:path";
import { randomUUID } from "node:crypto";
import { initializeApp, cert } from "firebase-admin/app";
import { getStorage } from "firebase-admin/storage";

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = resolve(__dirname, "..");

// service account (ten sam auto-detekt co w seed.mjs)
const keyFile = readdirSync(root).find((f) => /-firebase-adminsdk-.*\.json$/.test(f));
if (!keyFile) { console.error("✖ Brak klucza service account w katalogu głównym."); process.exit(1); }
const sa = JSON.parse(readFileSync(resolve(root, keyFile), "utf8"));
const bucketName = `${sa.project_id}.firebasestorage.app`;

initializeApp({ credential: cert(sa), storageBucket: bucketName });
const bucket = getStorage().bucket();

const MAP = { ola: "seed-ania", zuza: "seed-magda", mila: "seed-ola" };
const personaOf = (name) => basename(name).split(/[-.]/)[0].toLowerCase();

const dir = resolve(__dirname, "openart");
const files = readdirSync(dir).filter((f) => extname(f).toLowerCase() === ".webp").sort();

console.log(`Bucket: ${bucketName} · plików: ${files.length}\n`);
const photosBySeed = {};

for (const file of files) {
  const persona = personaOf(file);
  const seedId = MAP[persona];
  if (!seedId) { console.log(`• pomijam ${file} (brak mapowania dla ${persona})`); continue; }
  const dest = `users/${seedId}/${file}`;
  const token = randomUUID();
  await bucket.upload(resolve(dir, file), {
    destination: dest,
    metadata: {
      contentType: "image/webp",
      cacheControl: "public, max-age=31536000",
      metadata: { firebaseStorageDownloadTokens: token },
    },
  });
  const url =
    `https://firebasestorage.googleapis.com/v0/b/${bucketName}/o/` +
    `${encodeURIComponent(dest)}?alt=media&token=${token}`;
  (photosBySeed[seedId] ??= []).push(url);
  console.log(`✓ ${file} → ${seedId}`);
}

console.log("\n=== URL-e do wklejenia w seed.mjs (pole photos) ===");
console.log(JSON.stringify(photosBySeed, null, 2));
process.exit(0);

/**
 * Seed: dodaje przykładowe profile studentek do kolekcji `users` w Firestore.
 *
 * Wymaga klucza konta usługi (Admin SDK omija reguły bezpieczeństwa):
 *   Firebase Console → Ustawienia projektu → Konta usługi →
 *   „Wygeneruj nowy klucz prywatny" → zapisz jako scripts/serviceAccountKey.json
 *
 * Uruchomienie:
 *   npm run seed
 */
import { readFileSync, readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";
import { initializeApp, cert } from "firebase-admin/app";
import { getFirestore, FieldValue, Timestamp } from "firebase-admin/firestore";
// FieldValue.delete() usuwa nieaktualne pola ze starych dokumentów.

const __dirname = dirname(fileURLToPath(import.meta.url));
const projectRoot = resolve(__dirname, "..");

// Szukamy klucza w kilku miejscach: zmienna środowiskowa → scripts/ →
// katalog główny (także plik pobrany z konsoli: *-firebase-adminsdk-*.json).
function findKeyPath() {
  if (process.env.GOOGLE_APPLICATION_CREDENTIALS) {
    return process.env.GOOGLE_APPLICATION_CREDENTIALS;
  }
  const candidates = [
    resolve(__dirname, "serviceAccountKey.json"),
    resolve(projectRoot, "serviceAccountKey.json"),
  ];
  for (const dir of [projectRoot, __dirname]) {
    for (const f of readdirSync(dir)) {
      if (/-firebase-adminsdk-.*\.json$/.test(f)) candidates.push(resolve(dir, f));
    }
  }
  for (const p of candidates) {
    try {
      readFileSync(p);
      return p;
    } catch {
      /* szukaj dalej */
    }
  }
  return null;
}

const keyPath = findKeyPath();
let serviceAccount;
try {
  serviceAccount = JSON.parse(readFileSync(keyPath, "utf8"));
} catch {
  console.error(
    `\n✖ Nie znaleziono klucza konta usługi.\n` +
      `  Pobierz go: Firebase Console → Ustawienia projektu → Konta usługi →\n` +
      `  „Wygeneruj nowy klucz prywatny" i zapisz jako scripts/serviceAccountKey.json\n`
  );
  process.exit(1);
}
console.log(`Używam klucza: ${keyPath}`);

initializeApp({
  credential: cert(serviceAccount),
  projectId: serviceAccount.project_id,
});
const db = getFirestore();

// Zdjęcia to neutralne portrety-zaślepki (randomuser.me) — tylko do demonstracji.
const portrait = (n) => `https://randomuser.me/api/portraits/women/${n}.jpg`;
const G = [
  "linear-gradient(150deg,#F6DCEF,#C24BAB 55%,#8A1878)",
  "linear-gradient(150deg,#EFDCF4,#8A2FA8 60%,#4A1257)",
  "linear-gradient(150deg,#FBE6DA,#D4713F 60%,#7A3418)",
  "linear-gradient(150deg,#E3E8F7,#4A5BA8 60%,#1E2455)",
];

// Zdjęcia wygenerowane w OpenArt i wgrane do Storage (scripts/upload-openart.mjs).
const OPENART = {
  "seed-ania": [
    "https://firebasestorage.googleapis.com/v0/b/samotne-studentki.firebasestorage.app/o/users%2Fseed-ania%2Fola-1.webp?alt=media&token=b94f9bac-5178-4aa5-8e2a-6112fa0ec3dd",
    "https://firebasestorage.googleapis.com/v0/b/samotne-studentki.firebasestorage.app/o/users%2Fseed-ania%2Fola-2.webp?alt=media&token=e243c6c8-6d42-441a-ae48-2df9695bb27a",
  ],
  "seed-ola": [
    "https://firebasestorage.googleapis.com/v0/b/samotne-studentki.firebasestorage.app/o/users%2Fseed-ola%2Fmila-1.webp?alt=media&token=98611762-7a5f-4486-8a3d-6ccc4e296760",
    "https://firebasestorage.googleapis.com/v0/b/samotne-studentki.firebasestorage.app/o/users%2Fseed-ola%2Fmila-2.webp?alt=media&token=5670942b-6e67-4785-acdb-02d8683a96fc",
  ],
  "seed-magda": [
    "https://firebasestorage.googleapis.com/v0/b/samotne-studentki.firebasestorage.app/o/users%2Fseed-magda%2Fzuza-1.webp?alt=media&token=c270a620-d7f3-4df9-bb70-af47b14ad7a6",
    "https://firebasestorage.googleapis.com/v0/b/samotne-studentki.firebasestorage.app/o/users%2Fseed-magda%2Fzuza-2.webp?alt=media&token=36a4df6f-089c-4e47-8aac-02cc5a703f10",
  ],
};

const women = [
  { id: "seed-ania",     displayName: "Ola",      age: 20, location: "Warszawa",     uni: "Uniwersytet Warszawski",   energy: 30, interests: ["psychologia", "książki", "kawa", "koty", "spacery"],      bio: "Psychologia. Spokojne wieczory z książką, rośliny w pokoju i ciepła herbata. Introwertyczka, ale ciekawa ludzi.", photos: OPENART["seed-ania"] },
  { id: "seed-kasia",    displayName: "Kasia",    age: 21, location: "Kraków",       uni: "Uniwersytet Jagielloński", energy: 55, interests: ["kino", "muzyka", "wspinaczka", "podcasty", "kawa"],        bio: "Filologia angielska. Uwielbiam kino, koncerty i weekendowe wypady w góry." },
  { id: "seed-ola",      displayName: "Mila",     age: 21, location: "Poznań",       uni: "UAM",                      energy: 45, interests: ["fotografia", "kawa", "muzyka", "spacery", "teatr"],          bio: "Grafika. Projektuję do nocy, kocham kawę i dobry design. Zagadaj o fontach i filmach.", photos: OPENART["seed-ola"] },
  { id: "seed-magda",    displayName: "Zuza",     age: 23, location: "Wrocław",      uni: "Uniwersytet Wrocławski",   energy: 40, interests: ["prawo", "kawa", "podcasty", "joga", "planszówki"],          bio: "Prawo. Espresso, otwarty kodeks i rozmowy do późna. Lubię wiedzieć, o której wracam.", photos: OPENART["seed-magda"] },
  { id: "seed-julia",    displayName: "Julia",    age: 19, location: "Gdańsk",       uni: "Gdański Uniwersytet Med.", energy: 60, interests: ["bieganie", "muzyka", "spacery", "gotowanie"],               bio: "Pierwszy rok medycyny. Morze, bieganie i muzyka na słuchawkach." },
  { id: "seed-natalia",  displayName: "Natalia",  age: 24, location: "Łódź",         uni: "Politechnika Łódzka",      energy: 50, interests: ["fotografia", "gotowanie", "ceramika", "spacery", "kino"],    bio: "Architektura. Fotografuję miasto, gotuję za dużo i za smacznie." },
  { id: "seed-wiktoria", displayName: "Wiktoria", age: 22, location: "Zielona Góra", uni: "Uniwersytet Zielonogórski",energy: 75, interests: ["rower", "bieganie", "muzyka", "gotowanie", "spacery"],       bio: "Dietetyka. Aktywnie: rower, siłownia, festiwale. Zagadaj o winobraniu 🍇" },
  { id: "seed-zuzanna",  displayName: "Zuzanna",  age: 21, location: "Lublin",       uni: "UMCS",                     energy: 35, interests: ["koty", "gotowanie", "książki", "spacery", "pieczenie"],      bio: "Weterynaria i wielka miłość do zwierząt. Mam kota i słabość do lodów." },
  { id: "seed-alicja",   displayName: "Alicja",   age: 25, location: "Katowice",     uni: "Politechnika Śląska",      energy: 25, interests: ["programowanie", "gry", "planszówki", "anime", "kawa"],       bio: "Informatyka. Gry, kod i planszówki. Introwertyczka z dużym dystansem." },
  { id: "seed-karolina", displayName: "Karolina", age: 23, location: "Szczecin",     uni: "Uniwersytet Szczeciński",  energy: 50, interests: ["podcasty", "kawa", "fotografia", "muzyka", "spacery"],       bio: "Dziennikarstwo. Podcasty, kajaki i szukanie najlepszej kawy w mieście." },
];

const answerFor = (w) => [
  { q: "Idealna sobota to…", a: "Biblioteka do 15:00, potem naleśniki i zero planów." },
  { q: "Wolę wyjść, kiedy…", a: "Jest mało ludzi i z góry wiem, o której wracam do domu." },
  { q: "Zapytaj mnie o…", a: `${w.interests[0]} i ${w.interests[1]} — mogę o tym godzinami.` },
];

const daysAgo = (n) => Timestamp.fromMillis(Date.now() - n * 864e5);

const postsFor = (w, i) => [
  { id: `${w.id}-p1`, caption: "Pusta sala o 11:00. Najlepszy seans tygodnia.", paid: false, price: 0, likesBase: 84, gradient: G[i % 4], createdAt: daysAgo(2) },
  { id: `${w.id}-p2`, caption: "Wieczór, którego nie pokazuję wszystkim.", paid: true, price: 9, likesBase: 212, gradient: G[(i + 1) % 4], createdAt: daysAgo(4) },
  { id: `${w.id}-p3`, caption: `Trochę o tym, co lubię: ${w.interests[2]}.`, paid: false, price: 0, likesBase: 61, gradient: G[(i + 2) % 4], createdAt: daysAgo(7) },
];

async function run() {
  console.log(`Dodaję ${women.length} profili + posty…`);
  const batch = db.batch();

  women.forEach((w, i) => {
    batch.set(
      db.collection("users").doc(w.id),
      {
        uid: w.id,
        displayName: w.displayName,
        pseudonym: FieldValue.delete(), // usuwamy nieaktualne pole
        anonymous: FieldValue.delete(),
        quietMode: FieldValue.delete(),
        hideFromSearch: FieldValue.delete(),
        age: w.age,
        gender: "kobieta",
        lookingFor: ["mężczyzna"],
        location: w.location,
        bio: w.bio,
        photos: w.photos ?? [portrait(i + 1)],
        interests: w.interests,
        university: FieldValue.delete(), // usuwamy nieaktualne pole
        answers: answerFor(w),
        energy: w.energy,
        posts: FieldValue.delete(), // posty są teraz w osobnej kolekcji
        followersBase: 1200 + i * 37,
        fake: true, // konto fikcyjne utworzone przez administratora
        seed: true, // znacznik danych testowych (łatwo je potem usunąć)
        createdAt: FieldValue.serverTimestamp(),
        updatedAt: FieldValue.serverTimestamp(),
      },
      { merge: true }
    );

    // Posty do publicznej kolekcji "posts"
    postsFor(w, i).forEach((post) => {
      batch.set(db.collection("posts").doc(post.id), {
        authorId: w.id,
        authorName: w.displayName,
        authorPhoto: portrait(i + 1),
        caption: post.caption,
        gradient: post.gradient,
        photoUrl: "",
        paid: post.paid,
        price: post.price,
        likesBase: post.likesBase,
        seed: true,
        createdAt: post.createdAt,
      });
    });
  });

  await batch.commit();
  console.log("✓ Gotowe. Profile i posty są w bazie.");
  process.exit(0);
}

run().catch((err) => {
  console.error("✖ Seed nie powiódł się:", err);
  process.exit(1);
});

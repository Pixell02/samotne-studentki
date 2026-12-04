// Symulacja funkcji z src/lib/db.ts na PRAWDZIWEJ bazie (Admin SDK).
// Odwzorowuje logikę 1:1, przepuszcza przez pełny scenariusz, weryfikuje
// i na końcu sprząta dane testowe (identyfikatory "sim-*").
// Uruchom: node scripts/sim-db.mjs
import { readFileSync, readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";
import { initializeApp, cert } from "firebase-admin/app";
import { getFirestore, FieldValue } from "firebase-admin/firestore";

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = resolve(__dirname, "..");
const keyFile = readdirSync(root).find((f) => /-firebase-adminsdk-.*\.json$/.test(f));
if (!keyFile) { console.error("✖ Brak klucza konta usługi."); process.exit(1); }
const sa = JSON.parse(readFileSync(resolve(root, keyFile), "utf8"));
initializeApp({ credential: cert(sa), projectId: sa.project_id });
const db = getFirestore();
const now = () => FieldValue.serverTimestamp();

let pass = 0, fail = 0;
const fails = [];
function ok(name, cond) {
  if (cond) { pass++; console.log("  ✓ " + name); }
  else { fail++; fails.push(name); console.log("  ✗ " + name); }
}

/* ---- Odwzorowanie funkcji z db.ts (Admin SDK) ---- */
const matchId = (a, b) => [a, b].sort().join("_");
const saveProfile = (uid, data, isNew = false) =>
  db.collection("users").doc(uid).set({ ...data, uid, ...(isNew ? { createdAt: now() } : {}), updatedAt: now() }, { merge: true });
const getProfile = async (uid) => { const s = await db.collection("users").doc(uid).get(); return s.exists ? s.data() : null; };
const getLikedIds = async (uid) => { const s = await db.collection("likes").doc(uid).collection("liked").get(); return new Set(s.docs.map((d) => d.id)); };
async function getCandidates(me) {
  const s = await db.collection("users").limit(50).get();
  const liked = await getLikedIds(me.uid);
  return s.docs.map((d) => d.data()).filter((p) => p.uid !== me.uid && (p.fake || !liked.has(p.uid)));
}
const getAllProfiles = async (meUid) => (await db.collection("users").limit(200).get()).docs.map((d) => d.data()).filter((p) => p.uid !== meUid);
const getFakeProfiles = async () => (await db.collection("users").where("fake", "==", true).get()).docs.map((d) => d.data()).sort((a, b) => a.displayName.localeCompare(b.displayName));
async function likeUser(me, target) {
  await db.collection("likes").doc(me).collection("liked").doc(target).set({ createdAt: now() });
  const t = await db.collection("likes").doc(target).collection("liked").doc(me).get();
  if (!t.exists) return false;
  const id = matchId(me, target);
  await db.collection("matches").doc(id).set({ id, users: [me, target].sort(), createdAt: now() }, { merge: true });
  return true;
}
const passUser = (me, target) => db.collection("likes").doc(me).collection("liked").doc(target).set({ passed: true, createdAt: now() });
async function startConversation(a, b) { const id = matchId(a, b); await db.collection("matches").doc(id).set({ id, users: [a, b].sort(), createdAt: now() }, { merge: true }); return id; }
const getMatch = async (id) => { const s = await db.collection("matches").doc(id).get(); return s.exists ? s.data() : null; };
const watchMatchesQuery = async (uid) => (await db.collection("matches").where("users", "array-contains", uid).get()).docs.map((d) => d.data());
async function sendMessage(mid, senderId, text) {
  const clean = text.trim(); if (!clean) return;
  await db.collection("matches").doc(mid).collection("messages").add({ senderId, text: clean, type: "text", createdAt: now() });
  await db.collection("matches").doc(mid).update({ lastMessage: clean, lastMessageAt: now() });
}
async function sendPhoto(mid, senderId, opts) {
  await db.collection("matches").doc(mid).collection("messages").add({ senderId, text: "", type: "photo", gradient: opts.gradient, paid: opts.paid, price: opts.price, createdAt: now() });
  await db.collection("matches").doc(mid).update({ lastMessage: opts.paid ? "📷 Zdjęcie płatne" : "📷 Zdjęcie", lastMessageAt: now() });
}
const watchMessagesQuery = async (mid) => (await db.collection("matches").doc(mid).collection("messages").orderBy("createdAt", "asc").get()).docs.map((d) => ({ id: d.id, ...d.data() }));
const POST_GRADIENTS = ["g0", "g1", "g2", "g3"];
async function createPost(author, data) {
  const gradient = data.gradient ?? POST_GRADIENTS[Math.floor(Math.random() * POST_GRADIENTS.length)];
  const ref = await db.collection("posts").add({
    authorId: author.uid,
    authorName: author.displayName,
    authorPhoto: author.photos?.[0] ?? "",
    caption: data.caption, gradient, photoUrl: data.photoUrl ?? "",
    paid: data.paid, price: data.price, likesBase: 0, createdAt: now(),
  });
  return ref.id;
}
const deletePost = (id) => db.collection("posts").doc(id).delete();
async function getUserPosts(uid) {
  const s = await db.collection("posts").where("authorId", "==", uid).get();
  return s.docs.map((d) => ({ id: d.id, ...d.data() })).sort((a, b) => (b.createdAt?.toMillis?.() ?? 0) - (a.createdAt?.toMillis?.() ?? 0));
}
const getRecentPosts = async (max = 100) => (await db.collection("posts").orderBy("createdAt", "desc").limit(max).get()).docs.map((d) => ({ id: d.id, ...d.data() }));
async function getLikeState(postId, uid) { const s = await db.collection("posts").doc(postId).collection("likes").get(); return { count: s.size, liked: s.docs.some((d) => d.id === uid) }; }
async function toggleLike(postId, uid) {
  const ref = db.collection("posts").doc(postId).collection("likes").doc(uid);
  const e = await ref.get();
  if (e.exists) { await ref.delete(); return false; }
  await ref.set({ createdAt: now() }); return true;
}
async function getComments(postId) {
  const s = await db.collection("posts").doc(postId).collection("comments").get();
  return s.docs.map((d) => ({ id: d.id, ...d.data() })).sort((a, b) => (a.createdAt?.toMillis?.() ?? 0) - (b.createdAt?.toMillis?.() ?? 0));
}
async function addComment(postId, author, text) {
  const clean = text.trim(); if (!clean) return;
  await db.collection("posts").doc(postId).collection("comments").add({
    authorId: author.uid,
    authorName: author.displayName,
    authorPhoto: author.photos?.[0] ?? "", text: clean, createdAt: now(),
  });
}

/* ---- Sprzątanie ---- */
async function deleteSub(ref) { const s = await ref.get(); for (const d of s.docs) await d.ref.delete(); }
async function cleanup() {
  for (const uid of ["sim-a", "sim-b"]) {
    const ps = await db.collection("posts").where("authorId", "==", uid).get();
    for (const p of ps.docs) { await deleteSub(p.ref.collection("likes")); await deleteSub(p.ref.collection("comments")); await p.ref.delete(); }
    await deleteSub(db.collection("likes").doc(uid).collection("liked"));
    await db.collection("users").doc(uid).delete().catch(() => {});
  }
  await deleteSub(db.collection("matches").doc(matchId("sim-a", "sim-b")).collection("messages"));
  await db.collection("matches").doc(matchId("sim-a", "sim-b")).delete().catch(() => {});
}

/* ---- Scenariusz ---- */
async function run() {
  await cleanup(); // na wypadek pozostałości po poprzednim uruchomieniu

  const A = { uid: "sim-a", displayName: "Ala", interests: ["kino", "kawa"], energy: 40, location: "Wrocław", photos: ["urlA"] };
  const B = { uid: "sim-b", displayName: "Bea", interests: ["kino"], energy: 45, location: "Wrocław", photos: ["urlB"] };

  console.log("— profile —");
  await saveProfile(A.uid, A, true);
  await saveProfile(B.uid, B, true);
  const gotA = await getProfile("sim-a");
  ok("saveProfile+getProfile (imię)", gotA?.displayName === "Ala");
  ok("getProfile ma createdAt/updatedAt", !!gotA?.createdAt && !!gotA?.updatedAt);
  ok("getProfile nieistniejącego = null", (await getProfile("sim-nieistnieje")) === null);

  console.log("— przeglądanie —");
  const cands = await getCandidates(A);
  ok("getCandidates zawiera B", cands.some((p) => p.uid === "sim-b"));
  ok("getCandidates nie zawiera siebie", !cands.some((p) => p.uid === "sim-a"));
  ok("getCandidates zawiera konta fikcyjne", cands.some((p) => p.fake));
  const all = await getAllProfiles("sim-a");
  ok("getAllProfiles bez siebie", !all.some((p) => p.uid === "sim-a"));
  const fakesList = await getFakeProfiles();
  ok("getFakeProfiles = 10", fakesList.length === 10);
  ok("getFakeProfiles posortowane", fakesList.every((f, i) => i === 0 || fakesList[i - 1].displayName.localeCompare(f.displayName) <= 0));

  console.log("— swipe / match —");
  const m1 = await likeUser("sim-a", "sim-b");
  ok("likeUser (jednostronny) = false", m1 === false);
  ok("brak matcha po jednostronnym", (await getMatch(matchId("sim-a", "sim-b"))) === null);
  const candsAfter = await getCandidates(A);
  ok("po polubieniu B znika z kandydatów", !candsAfter.some((p) => p.uid === "sim-b"));
  const m2 = await likeUser("sim-b", "sim-a");
  ok("likeUser (wzajemny) = true", m2 === true);
  const match = await getMatch(matchId("sim-a", "sim-b"));
  ok("match utworzony", !!match);
  ok("match.users posortowane [sim-a,sim-b]", JSON.stringify(match?.users) === JSON.stringify(["sim-a", "sim-b"]));
  ok("watchMatches(A) zawiera match", (await watchMatchesQuery("sim-a")).some((mm) => mm.id === match.id));
  await passUser("sim-a", "sim-x");
  ok("passUser zapisuje passed:true", (await db.collection("likes").doc("sim-a").collection("liked").doc("sim-x").get()).data()?.passed === true);

  console.log("— czat —");
  const cid = await startConversation("sim-a", "sim-b");
  ok("startConversation zwraca id", cid === matchId("sim-a", "sim-b"));
  await sendMessage(cid, "sim-a", "  cześć!  ");
  await sendPhoto(cid, "sim-b", { gradient: "g0", paid: true, price: 12 });
  const msgs = await watchMessagesQuery(cid);
  ok("2 wiadomości", msgs.length === 2);
  ok("tekst przycięty (trim)", msgs[0].text === "cześć!");
  ok("kolejność: tekst przed zdjęciem", msgs[0].type === "text" && msgs[1].type === "photo");
  ok("zdjęcie ma paid/price", msgs[1].paid === true && msgs[1].price === 12);
  const mAfter = await getMatch(cid);
  ok("match.lastMessage = zdjęcie płatne", mAfter.lastMessage === "📷 Zdjęcie płatne");
  const before = (await db.collection("matches").doc(cid).collection("messages").get()).size;
  await sendMessage(cid, "sim-a", "   ");
  ok("pusta wiadomość ignorowana", (await db.collection("matches").doc(cid).collection("messages").get()).size === before);

  console.log("— posty —");
  const p1 = await createPost(A, { caption: "Mój post", paid: false, price: 0 });
  const p2 = await createPost(B, { caption: "Post B", paid: true, price: 9 });
  const aPosts = await getUserPosts("sim-a");
  ok("getUserPosts(A) = 1", aPosts.length === 1);
  ok("post ma autora, tło i likesBase", aPosts[0].authorId === "sim-a" && !!aPosts[0].gradient && aPosts[0].likesBase === 0);
  const bPost = (await getUserPosts("sim-b"))[0];
  ok("post ma authorName z profilu", bPost.authorName === "Bea");
  ok("post ma authorPhoto z profilu", bPost.authorPhoto === "urlB");
  ok("post płatny: paid/price", bPost.paid === true && bPost.price === 9);
  const recent = await getRecentPosts(200);
  ok("getRecentPosts zawiera nowe posty", recent.some((p) => p.id === p1) && recent.some((p) => p.id === p2));

  console.log("— polubienia postów —");
  ok("toggleLike dodaje = true", (await toggleLike(p1, "sim-b")) === true);
  let ls = await getLikeState(p1, "sim-b");
  ok("getLikeState {count:1, liked:true}", ls.count === 1 && ls.liked === true);
  ok("toggleLike ponownie = false", (await toggleLike(p1, "sim-b")) === false);
  ls = await getLikeState(p1, "sim-b");
  ok("getLikeState {count:0, liked:false}", ls.count === 0 && ls.liked === false);

  console.log("— komentarze —");
  await addComment(p1, B, "Świetne!");
  await addComment(p1, B, "   "); // pusty — ignorowany
  const comments = await getComments(p1);
  ok("1 komentarz (pusty pominięty)", comments.length === 1);
  ok("komentarz ma autora i tekst", comments[0].authorId === "sim-b" && comments[0].text === "Świetne!");

  console.log("— usuwanie —");
  await deletePost(p1);
  ok("deletePost usuwa", !(await getUserPosts("sim-a")).some((p) => p.id === p1));

  await cleanup();
  console.log("");
  console.log(`Wynik symulacji: ${pass} przeszło, ${fail} nie przeszło.`);
  if (fail > 0) { console.log("Nieudane: " + fails.join(", ")); process.exit(1); }
  process.exit(0);
}

run().catch(async (e) => { console.error("✖ Błąd symulacji:", e); try { await cleanup(); } catch {} process.exit(1); });

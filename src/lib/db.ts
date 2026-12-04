import {
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  updateDoc,
  deleteDoc,
  serverTimestamp,
  query,
  where,
  orderBy,
  limit,
  addDoc,
  onSnapshot,
  type Unsubscribe,
} from "firebase/firestore";
import { ref, uploadBytes, getDownloadURL } from "firebase/storage";
import { db, storage } from "./firebase";
import type { Comment, Match, Message, Post, UserProfile } from "./types";

/* ---------- Profile ---------- */

export function matchId(a: string, b: string): string {
  return [a, b].sort().join("_");
}

export async function getProfile(uid: string): Promise<UserProfile | null> {
  const snap = await getDoc(doc(db, "users", uid));
  return snap.exists() ? (snap.data() as UserProfile) : null;
}

export async function saveProfile(
  uid: string,
  data: Partial<UserProfile>,
  isNew = false
): Promise<void> {
  const refDoc = doc(db, "users", uid);
  await setDoc(
    refDoc,
    {
      ...data,
      uid,
      ...(isNew ? { createdAt: serverTimestamp() } : {}),
      updatedAt: serverTimestamp(),
    },
    { merge: true }
  );
}

export async function uploadPhoto(uid: string, file: File): Promise<string> {
  const path = `users/${uid}/${Date.now()}-${file.name}`;
  const storageRef = ref(storage, path);
  await uploadBytes(storageRef, file);
  return getDownloadURL(storageRef);
}

/* ---------- Posty (publiczna tablica) ---------- */

const POST_GRADIENTS = [
  "linear-gradient(150deg,#F6DCEF,#C24BAB 55%,#8A1878)",
  "linear-gradient(150deg,#EFDCF4,#8A2FA8 60%,#4A1257)",
  "linear-gradient(150deg,#FBE6DA,#D4713F 60%,#7A3418)",
  "linear-gradient(150deg,#E3E8F7,#4A5BA8 60%,#1E2455)",
];

export async function createPost(
  author: UserProfile,
  data: { caption: string; gradient?: string; photoUrl?: string; paid: boolean; price: number }
): Promise<string> {
  const gradient =
    data.gradient ?? POST_GRADIENTS[Math.floor(Math.random() * POST_GRADIENTS.length)];
  const refDoc = await addDoc(collection(db, "posts"), {
    authorId: author.uid,
    authorName: author.displayName,
    authorPhoto: author.photos?.[0] ?? "",
    caption: data.caption,
    gradient,
    photoUrl: data.photoUrl ?? "",
    paid: data.paid,
    price: data.price,
    likesBase: 0,
    createdAt: serverTimestamp(),
  });
  return refDoc.id;
}

export async function deletePost(postId: string): Promise<void> {
  await deleteDoc(doc(db, "posts", postId));
}

function mapPost(d: { id: string; data: () => Record<string, unknown> }): Post {
  return { id: d.id, ...(d.data() as object) } as Post;
}

// Posty jednego autora (sortowane po dacie po stronie klienta — bez indeksu złożonego).
export async function getUserPosts(uid: string): Promise<Post[]> {
  const snap = await getDocs(query(collection(db, "posts"), where("authorId", "==", uid)));
  const list = snap.docs.map(mapPost);
  list.sort((a, b) => (b.createdAt?.toMillis() ?? 0) - (a.createdAt?.toMillis() ?? 0));
  return list;
}

// Najnowsze posty (do tablicy głównej).
export async function getRecentPosts(max = 100): Promise<Post[]> {
  const snap = await getDocs(
    query(collection(db, "posts"), orderBy("createdAt", "desc"), limit(max))
  );
  return snap.docs.map(mapPost);
}

/* Polubienia postów */
export async function getLikeState(
  postId: string,
  uid: string
): Promise<{ count: number; liked: boolean }> {
  const snap = await getDocs(collection(db, "posts", postId, "likes"));
  return { count: snap.size, liked: snap.docs.some((d) => d.id === uid) };
}

export async function toggleLike(postId: string, uid: string): Promise<boolean> {
  const likeRef = doc(db, "posts", postId, "likes", uid);
  const existing = await getDoc(likeRef);
  if (existing.exists()) {
    await deleteDoc(likeRef);
    return false;
  }
  await setDoc(likeRef, { createdAt: serverTimestamp() });
  return true;
}

/* Komentarze */
export async function getComments(postId: string): Promise<Comment[]> {
  const snap = await getDocs(collection(db, "posts", postId, "comments"));
  const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }) as Comment);
  list.sort((a, b) => (a.createdAt?.toMillis() ?? 0) - (b.createdAt?.toMillis() ?? 0));
  return list;
}

export async function addComment(
  postId: string,
  author: UserProfile,
  text: string
): Promise<void> {
  const clean = text.trim();
  if (!clean) return;
  await addDoc(collection(db, "posts", postId, "comments"), {
    authorId: author.uid,
    authorName: author.displayName,
    authorPhoto: author.photos?.[0] ?? "",
    text: clean,
    createdAt: serverTimestamp(),
  });
}

/* ---------- Przeglądanie / swipe ---------- */

// Pobiera kandydatów do przeglądania (pomijając siebie).
// Filtrowanie po preferencjach robimy po stronie klienta, żeby uniknąć
// wielu indeksów złożonych na start.
export async function getCandidates(me: UserProfile): Promise<UserProfile[]> {
  const q = query(collection(db, "users"), limit(50));
  const snap = await getDocs(q);
  const likedIds = await getLikedIds(me.uid);

  // Konta fikcyjne (AI) pokazujemy ZAWSZE — nie znikają po polubieniu/pominięciu.
  // Prawdziwe konta znikają po ocenieniu (normalny swipe).
  return snap.docs
    .map((d) => d.data() as UserProfile)
    .filter((p) => p.uid !== me.uid && (p.fake || !likedIds.has(p.uid)));
}

async function getLikedIds(uid: string): Promise<Set<string>> {
  const snap = await getDocs(collection(db, "likes", uid, "liked"));
  return new Set(snap.docs.map((d) => d.id));
}

// Konta fikcyjne (AI) — do panelu administratora (czat/posty w ich imieniu).
export async function getFakeProfiles(): Promise<UserProfile[]> {
  const snap = await getDocs(query(collection(db, "users"), where("fake", "==", true)));
  return snap.docs
    .map((d) => d.data() as UserProfile)
    .sort((a, b) => a.displayName.localeCompare(b.displayName));
}

// Wszystkie profile poza własnym — baza dla wyszukiwarki.
// Filtrowanie po kryteriach robimy po stronie klienta (Firestore nie ma
// wyszukiwania po fragmencie tekstu).
export async function getAllProfiles(meUid: string): Promise<UserProfile[]> {
  const snap = await getDocs(query(collection(db, "users"), limit(200)));
  return snap.docs
    .map((d) => d.data() as UserProfile)
    .filter((p) => p.uid !== meUid);
}

// Zapis polubienia. Jeśli druga osoba już nas polubiła → tworzy match.
// Zwraca true, gdy powstał match.
export async function likeUser(me: string, target: string): Promise<boolean> {
  await setDoc(doc(db, "likes", me, "liked", target), {
    createdAt: serverTimestamp(),
  });

  const theyLikedMe = await getDoc(doc(db, "likes", target, "liked", me));
  if (!theyLikedMe.exists()) return false;

  const id = matchId(me, target);
  await setDoc(
    doc(db, "matches", id),
    { id, users: [me, target].sort(), createdAt: serverTimestamp() },
    { merge: true }
  );
  return true;
}

// Rozpoczyna (lub otwiera istniejącą) rozmowę z dowolną osobą — bez wymogu
// wzajemnego dopasowania. Zwraca id konwersacji.
export async function startConversation(a: string, b: string): Promise<string> {
  const id = matchId(a, b);
  await setDoc(
    doc(db, "matches", id),
    { id, users: [a, b].sort(), createdAt: serverTimestamp() },
    { merge: true }
  );
  return id;
}

export async function passUser(me: string, target: string): Promise<void> {
  await setDoc(doc(db, "likes", me, "liked", target), {
    passed: true,
    createdAt: serverTimestamp(),
  });
}

/* ---------- Matche ---------- */

export function watchMatches(
  uid: string,
  cb: (matches: Match[]) => void
): Unsubscribe {
  const q = query(
    collection(db, "matches"),
    where("users", "array-contains", uid)
  );
  return onSnapshot(q, (snap) => {
    const list = snap.docs.map((d) => d.data() as Match);
    list.sort(
      (a, b) => (b.lastMessageAt?.toMillis() ?? 0) - (a.lastMessageAt?.toMillis() ?? 0)
    );
    cb(list);
  });
}

export async function getMatch(id: string): Promise<Match | null> {
  const snap = await getDoc(doc(db, "matches", id));
  return snap.exists() ? (snap.data() as Match) : null;
}

/* ---------- Czat ---------- */

export function watchMessages(
  matchDocId: string,
  cb: (messages: Message[]) => void
): Unsubscribe {
  const q = query(
    collection(db, "matches", matchDocId, "messages"),
    orderBy("createdAt", "asc")
  );
  return onSnapshot(q, (snap) => {
    cb(snap.docs.map((d) => ({ id: d.id, ...d.data() }) as Message));
  });
}

export async function sendMessage(
  matchDocId: string,
  senderId: string,
  text: string
): Promise<void> {
  const clean = text.trim();
  if (!clean) return;
  await addDoc(collection(db, "matches", matchDocId, "messages"), {
    senderId,
    text: clean,
    type: "text",
    createdAt: serverTimestamp(),
  });
  await updateDoc(doc(db, "matches", matchDocId), {
    lastMessage: clean,
    lastMessageAt: serverTimestamp(),
  });
}

// Wysłanie zdjęcia (zaślepka gradientowa). „paid" to makieta płatności.
export async function sendPhoto(
  matchDocId: string,
  senderId: string,
  opts: { gradient: string; paid: boolean; price: number }
): Promise<void> {
  await addDoc(collection(db, "matches", matchDocId, "messages"), {
    senderId,
    text: "",
    type: "photo",
    gradient: opts.gradient,
    paid: opts.paid,
    price: opts.price,
    createdAt: serverTimestamp(),
  });
  await updateDoc(doc(db, "matches", matchDocId), {
    lastMessage: opts.paid ? "📷 Zdjęcie płatne" : "📷 Zdjęcie",
    lastMessageAt: serverTimestamp(),
  });
}

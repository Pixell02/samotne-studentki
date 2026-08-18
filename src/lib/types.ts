import type { Timestamp } from "firebase/firestore";

export type Gender = "kobieta" | "mężczyzna" | "inna";

export interface Answer {
  q: string;
  a: string;
}

export interface Post {
  id: string;
  authorId: string;
  authorName?: string;
  authorPhoto?: string;
  caption: string;
  gradient?: string; // tło-zaślepka, gdy brak zdjęcia
  photoUrl?: string;
  paid: boolean; // treść płatna (makieta)
  price: number; // zł
  likesBase?: number; // bazowa liczba polubień (makieta) + realne z podkolekcji
  createdAt?: Timestamp;
}

export interface Comment {
  id: string;
  authorId: string;
  authorName: string;
  authorPhoto?: string;
  text: string;
  createdAt?: Timestamp;
}

export interface UserProfile {
  uid: string;
  displayName: string;
  pseudonym?: string; // pseudonim widoczny publicznie w trybie anonimowym
  anonymous?: boolean; // tryb anonimowy: ukrywa imię i zdjęcie przed innymi
  age: number;
  gender: Gender;
  lookingFor: Gender[];
  location: string;
  bio: string;
  photos: string[]; // URL-e z Firebase Storage
  interests?: string[]; // zainteresowania (wspólne = temat na start)
  answers?: Answer[]; // odpowiedzi na pytania (zamiast długiego opisu)
  energy?: number; // energia społeczna 0–100 (kawa we dwie → impreza)
  quietMode?: boolean; // tryb cichy: zdjęcia rozmyte do dopasowania
  hideFromSearch?: boolean; // nie pokazuj w wyszukiwarce
  followersBase?: number; // bazowa liczba obserwujących (makieta)
  fake?: boolean; // konto fikcyjne utworzone przez administratora (seed)
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface Match {
  id: string;
  users: string[]; // [uidA, uidB]
  createdAt?: Timestamp;
  lastMessage?: string;
  lastMessageAt?: Timestamp;
}

export interface Message {
  id: string;
  senderId: string;
  text: string;
  type?: "text" | "photo";
  gradient?: string; // dla zdjęć-zaślepek
  paid?: boolean; // zdjęcie płatne (makieta)
  price?: number;
  createdAt?: Timestamp;
}

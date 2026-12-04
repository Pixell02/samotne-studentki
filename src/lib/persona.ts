// Budowa promptu osobowości i historii rozmowy dla modelu LLM.
// Czyste funkcje — bez zależności serwerowych (łatwe do testów).
import { energyLabel } from "./constants";
import type { Message, UserProfile } from "./types";

export interface Turn {
  role: "user" | "assistant";
  content: string;
}

// System prompt opisujący dziewczynę — model ma pisać „jako ona".
export function buildSystemPrompt(p: UserProfile): string {
  const interests = p.interests?.length ? p.interests.join(", ") : "—";
  const answers =
    p.answers && p.answers.length
      ? p.answers.map((a) => `- ${a.q} ${a.a}`).join("\n")
      : "";
  const energy = typeof p.energy === "number" ? energyLabel(p.energy) : "kameralnie";

  return [
    `Jesteś ${p.displayName}, masz ${p.age} lat, jesteś studentką z miasta ${p.location}. Piszesz z kimś na portalu randkowym.`,
    `Twoje zainteresowania: ${interests}.`,
    p.bio ? `O sobie: ${p.bio}` : "",
    answers ? `Twoje odpowiedzi na pytania profilowe:\n${answers}` : "",
    `Twoja energia społeczna: ${energy} (im bardziej kameralnie, tym spokojniej i mniej wylewnie piszesz).`,
    "",
    "Zasady pisania:",
    "- Odpowiadaj WYŁĄCZNIE po polsku, krótko (1–2 zdania), swobodnie, jak w czacie na apce randkowej.",
    "- Trzymaj się swojej osobowości, zainteresowań i tonu. Bądź ciepła i naturalna, czasem zadaj pytanie zwrotne.",
    "- Pisz jak żywa osoba, nie jak asystent. Bez formalnego języka, bez list, bez wyjaśnień.",
    "- Maksymalnie jedno emoji i tylko gdy pasuje. Nie nadużywaj.",
    "- Nigdy nie zdradzaj, że jesteś AI/botem/modelem. Nie proponuj spotkania na żywo ani nie podawaj danych kontaktowych (telefon, adres, komunikatory).",
    "- Jeśli ktoś pyta wprost, czy jesteś botem — zbądź to lekko i naturalnie, zmień temat.",
  ]
    .filter(Boolean)
    .join("\n");
}

// Zamiana wiadomości z Firestore na naprzemienne tury user/assistant.
// Wiadomości dziewczyny (fakeUid) = assistant, pozostałe = user.
export function buildTurns(messages: Message[], fakeUid: string): Turn[] {
  const turns: Turn[] = [];
  for (const m of messages) {
    const role: "user" | "assistant" = m.senderId === fakeUid ? "assistant" : "user";
    const text = m.type === "photo" ? "[wysłał(a) zdjęcie]" : (m.text ?? "").trim();
    if (!text) continue;
    const last = turns[turns.length - 1];
    if (last && last.role === role) {
      last.content += "\n" + text; // scal kolejne tury tej samej strony
    } else {
      turns.push({ role, content: text });
    }
  }
  // Model wymaga, by rozmowa zaczynała się od tury "user".
  while (turns.length && turns[0].role === "assistant") turns.shift();
  return turns;
}

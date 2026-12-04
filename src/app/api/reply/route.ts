import { NextResponse } from "next/server";
import { FieldValue } from "firebase-admin/firestore";
import { adminDb, adminAuth } from "@/lib/firebaseAdmin";
import { buildSystemPrompt, buildTurns, type Turn } from "@/lib/persona";
import type { Match, Message, UserProfile } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Serwer LLM zgodny z API OpenAI (domyślnie lokalna Ollama z Bielikiem).
// Zmieniając te zmienne środowiskowe przełączysz się na vLLM/RunPod/inny serwer
// bez ruszania kodu.
// Uwaga: || (a nie ??), by PUSTA zmienna w .env też wpadała w wartość domyślną.
const LLM_BASE_URL = process.env.LLM_BASE_URL || "http://localhost:11434/v1";
const LLM_MODEL = process.env.LLM_MODEL || "bielik-ola"; // wariant 1.5B wymuszony na CPU (num_gpu 0)
const LLM_API_KEY = process.env.LLM_API_KEY || "ollama"; // Ollama ignoruje klucz

// Wywołanie modelu przez endpoint /chat/completions (format OpenAI).
async function generateReply(system: string, turns: Turn[]): Promise<string> {
  const res = await fetch(`${LLM_BASE_URL}/chat/completions`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${LLM_API_KEY}`,
    },
    body: JSON.stringify({
      model: LLM_MODEL,
      messages: [{ role: "system", content: system }, ...turns],
      max_tokens: 200,
      temperature: 0.8,
      stream: false,
    }),
  });
  if (!res.ok) {
    const detail = await res.text().catch(() => "");
    throw new Error(`LLM ${res.status}: ${detail.slice(0, 300)}`);
  }
  const data = (await res.json()) as {
    choices?: { message?: { content?: string } }[];
  };
  return (data.choices?.[0]?.message?.content ?? "").trim();
}

export async function POST(req: Request) {
  try {
    // 1. Autoryzacja: token Firebase z nagłówka.
    const authz = req.headers.get("authorization") || "";
    const token = authz.startsWith("Bearer ") ? authz.slice(7) : "";
    if (!token) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

    let callerUid: string;
    try {
      callerUid = (await adminAuth.verifyIdToken(token)).uid;
    } catch {
      return NextResponse.json({ error: "invalid_token" }, { status: 401 });
    }

    const { matchId } = await req.json();
    if (!matchId || typeof matchId !== "string") {
      return NextResponse.json({ error: "no_match" }, { status: 400 });
    }

    // 2. Rozmowa i jej uczestnicy.
    const matchSnap = await adminDb.collection("matches").doc(matchId).get();
    if (!matchSnap.exists) return NextResponse.json({ error: "no_match" }, { status: 404 });
    const match = matchSnap.data() as Match;
    if (!match.users?.includes(callerUid)) {
      return NextResponse.json({ error: "forbidden" }, { status: 403 });
    }
    const otherUid = match.users.find((u) => u !== callerUid);
    if (!otherUid) return NextResponse.json({ error: "no_peer" }, { status: 400 });

    // 3. Druga strona musi być kontem fikcyjnym (AI).
    const otherSnap = await adminDb.collection("users").doc(otherUid).get();
    const other = otherSnap.data() as UserProfile | undefined;
    if (!other?.fake) {
      return NextResponse.json({ skipped: "peer_not_ai" }, { status: 200 });
    }

    // 4. Ostatnie wiadomości.
    const msgsSnap = await adminDb
      .collection("matches").doc(matchId).collection("messages")
      .orderBy("createdAt", "asc").limit(30).get();
    const messages = msgsSnap.docs.map((d) => ({ id: d.id, ...d.data() }) as Message);

    // Odpowiadamy tylko, gdy ostatnią wiadomość napisał rozmówca (nie konto AI).
    const last = messages[messages.length - 1];
    if (!last || last.senderId === otherUid) {
      return NextResponse.json({ skipped: "nothing_to_answer" }, { status: 200 });
    }

    // 5. Model — lokalny serwer LLM (Ollama + Bielik) zamiast płatnego API.
    const turns = buildTurns(messages, otherUid);
    if (turns.length === 0) {
      return NextResponse.json({ skipped: "no_turns" }, { status: 200 });
    }

    const reply = await generateReply(buildSystemPrompt(other), turns);
    if (!reply) return NextResponse.json({ skipped: "empty_reply" }, { status: 200 });

    // 6. Zapis jako konto AI.
    await adminDb.collection("matches").doc(matchId).collection("messages").add({
      senderId: otherUid,
      text: reply,
      type: "text",
      ai: true,
      createdAt: FieldValue.serverTimestamp(),
    });
    await adminDb.collection("matches").doc(matchId).update({
      lastMessage: reply,
      lastMessageAt: FieldValue.serverTimestamp(),
    });

    return NextResponse.json({ reply });
  } catch (e) {
    console.error("/api/reply error:", e);
    return NextResponse.json({ error: "server_error" }, { status: 500 });
  }
}

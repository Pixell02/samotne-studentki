"use client";
import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter, useSearchParams } from "next/navigation";
import { useAuth } from "@/lib/AuthContext";
import {
  watchMatches,
  watchMessages,
  getProfile,
  sendMessage,
  sendPhoto,
  startConversation,
  getFakeProfiles,
} from "@/lib/db";
import { sharedInterests } from "@/lib/match";
import { auth } from "@/lib/firebase";
import * as mock from "@/lib/mock";
import Spinner from "@/components/Spinner";
import PayModal from "@/components/PayModal";
import Icon from "@/components/Icon";
import type { Match, Message, UserProfile } from "@/lib/types";

const G = [
  "linear-gradient(150deg,#F6DCEF,#C24BAB 55%,#8A1878)",
  "linear-gradient(150deg,#EFDCF4,#8A2FA8 60%,#4A1257)",
  "linear-gradient(150deg,#FBE6DA,#D4713F 60%,#7A3418)",
];

interface Row {
  match: Match;
  other: UserProfile;
}

export default function MessagesPage() {
  return (
    <Suspense fallback={<Spinner label="Ładowanie…" />}>
      <Messenger />
    </Suspense>
  );
}

function Messenger() {
  const { user, profile: me, adminView } = useAuth();
  const router = useRouter();
  const searchParams = useSearchParams();

  const [rows, setRows] = useState<Row[]>([]);
  const [loadingRows, setLoadingRows] = useState(true);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [other, setOther] = useState<UserProfile | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [text, setText] = useState("");
  const [search, setSearch] = useState("");
  const [paidPhoto, setPaidPhoto] = useState(false);
  const [subscribed, setSubscribed] = useState(false);
  const [pay, setPay] = useState<null | { id: string; price: number }>(null);
  const [tick, setTick] = useState(0);
  const [fakes, setFakes] = useState<UserProfile[]>([]);
  const [boxUid, setBoxUid] = useState(""); // "" = własna skrzynka
  const [replying, setReplying] = useState(false); // konto AI „pisze…"
  const bottomRef = useRef<HTMLDivElement>(null);
  const cache = useRef<Map<string, UserProfile>>(new Map());

  // Konta AI do wyboru — tylko dla admina.
  useEffect(() => {
    if (adminView) getFakeProfiles().then(setFakes);
  }, [adminView]);

  // Tożsamość, jako która działamy (admin może działać jako konto AI).
  const activeBox = adminView ? boxUid : "";
  const actorUid = activeBox || user?.uid || "";
  const actorProfile = activeBox ? fakes.find((f) => f.uid === activeBox) ?? me : me;

  /* Lista rozmów na żywo (skrzynki actorUid) */
  useEffect(() => {
    if (!actorUid) return;
    setLoadingRows(true);
    const unsub = watchMatches(actorUid, async (matches) => {
      const resolved = await Promise.all(
        matches.map(async (m) => {
          const otherUid = m.users.find((u) => u !== actorUid)!;
          let prof = cache.current.get(otherUid) ?? null;
          if (!prof) {
            prof = await getProfile(otherUid);
            if (prof) cache.current.set(otherUid, prof);
          }
          return prof ? { match: m, other: prof } : null;
        })
      );
      setRows(resolved.filter(Boolean) as Row[]);
      setLoadingRows(false);
    });
    return unsub;
  }, [actorUid]);

  /* Aktywna rozmowa z ?c= */
  useEffect(() => {
    const c = searchParams.get("c");
    if (c) setActiveId(c);
  }, [searchParams]);

  /* Wiadomości + profil rozmówcy dla aktywnej rozmowy */
  useEffect(() => {
    if (!actorUid || !activeId) {
      setMessages([]);
      setOther(null);
      return;
    }
    const parts = activeId.split("_");
    if (!parts.includes(actorUid)) {
      setMessages([]);
      setOther(null);
      return;
    }
    const otherUid = parts.find((u) => u !== actorUid)!;
    startConversation(actorUid, otherUid);
    getProfile(otherUid).then((p) => {
      setOther(p);
      if (p) setSubscribed(mock.isSubscribed(p.uid));
    });
    return watchMessages(activeId, setMessages);
  }, [actorUid, activeId]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, replying]);

  function openThread(id: string) {
    setActiveId(id);
    router.replace(`/app/matches?c=${id}`, { scroll: false });
  }

  const shared = useMemo(
    () => (actorProfile && other ? sharedInterests(actorProfile.interests, other.interests) : []),
    [actorProfile, other]
  );
  const icebreakers = useMemo(() => {
    const list = [
      "Cześć! Wpadłaś mi w oko — co ostatnio dobrego oglądałaś?",
      "Twoja idealna sobota brzmi jak mój wtorek.",
      "Polecisz jedną książkę albo film, których nikt nie zna?",
    ];
    if (shared[0]) list.unshift(`Widzę, że oboje lubimy ${shared[0]}. Jak to się u Ciebie zaczęło?`);
    return list;
  }, [shared]);

  const filteredRows = rows.filter((r) =>
    r.other.displayName.toLowerCase().includes(search.trim().toLowerCase())
  );

  // Auto-odpowiedź konta AI (model Claude Haiku przez /api/reply).
  // Tylko gdy piszesz do konta fikcyjnego jako Ty (nie w trybie impersonacji admina).
  async function maybeAiReply() {
    if (!user || !activeId || !other?.fake || actorUid !== user.uid) return;
    setReplying(true);
    try {
      const token = await auth.currentUser?.getIdToken();
      await new Promise((r) => setTimeout(r, 1200)); // naturalne opóźnienie
      await fetch("/api/reply", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ matchId: activeId }),
      });
    } catch (e) {
      console.error("auto-reply:", e);
    } finally {
      setReplying(false);
    }
  }

  async function handleSend(e: React.FormEvent) {
    e.preventDefault();
    if (!actorUid || !activeId || !text.trim()) return;
    const t = text;
    setText("");
    await sendMessage(activeId, actorUid, t);
    maybeAiReply();
  }
  async function attachPhoto() {
    if (!actorUid || !activeId) return;
    await sendPhoto(activeId, actorUid, {
      gradient: G[messages.length % G.length],
      paid: paidPhoto,
      price: 12,
    });
    setPaidPhoto(false);
    maybeAiReply();
  }

  if (loadingRows) return <Spinner label="Wczytywanie rozmów…" />;

  return (
    <div className="px-4 py-5 sm:px-8">
      {/* Panel admina: skrzynka konta AI */}
      {adminView && fakes.length > 0 && (
        <div className="mb-3 flex flex-wrap items-center gap-2 rounded-2xl border border-dashed border-line bg-surface-2 px-4 py-2.5 text-[13px]">
          <span className="text-chip">🎭 Skrzynka:</span>
          <select
            value={boxUid}
            onChange={(e) => {
              setBoxUid(e.target.value);
              setActiveId(null);
              cache.current.clear();
            }}
            className="min-w-0 rounded-lg border border-line bg-input px-2.5 py-1.5 text-[13px] text-foreground outline-none"
          >
            <option value="">Ja ({me?.displayName})</option>
            {fakes.map((f) => (
              <option key={f.uid} value={f.uid}>
                {f.displayName} (konto AI)
              </option>
            ))}
          </select>
          {activeBox && (
            <span className="text-muted-2">
              Piszesz jako <strong className="text-foreground">{actorProfile?.displayName}</strong> — wiadomości wychodzą z tego konta.
            </span>
          )}
        </div>
      )}

      <div className="card grid h-[calc(100vh-8rem)] overflow-hidden rounded-[24px] lg:grid-cols-[300px_1fr_300px]">
        {/* LISTA */}
        <div className={`flex-col border-r border-border ${activeId ? "hidden lg:flex" : "flex"}`}>
          <div className="px-5 pb-3 pt-5">
            <div className="mb-3 text-lg font-semibold">Wiadomości</div>
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Szukaj"
              className="field w-full text-sm"
            />
          </div>
          <div className="no-scrollbar min-h-0 flex-1 overflow-y-auto">
            {filteredRows.length === 0 ? (
              <p className="px-5 py-8 text-center text-[13px] text-muted-2">
                {rows.length === 0 ? "Brak rozmów" : "Nic nie pasuje"}
              </p>
            ) : (
              filteredRows.map(({ match, other: o }) => {
                const on = activeId === match.id;
                return (
                  <button
                    key={match.id}
                    onClick={() => openThread(match.id)}
                    className={`flex w-full items-center gap-3 border-b border-border/60 px-4 py-3.5 text-left transition ${
                      on ? "border-l-[3px] border-l-brand bg-surface-2" : "hover:bg-surface-2/50"
                    }`}
                  >
                    <div className="relative h-10 w-10 flex-none overflow-hidden rounded-full bg-gradient-to-br from-[#F3DDEC] to-[#C24BAB]">
                      {o.photos?.[0] && <Image src={o.photos[0]} alt="" fill className="object-cover" unoptimized />}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="text-[14.5px] font-semibold">{o.displayName}</div>
                      <div className="truncate text-[13px] text-muted-2">
                        {match.lastMessage || "Napisz pierwsza 👋"}
                      </div>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* KONWERSACJA */}
        <div className={`min-h-0 flex-col ${activeId ? "flex" : "hidden lg:flex"}`}>
          {!activeId ? (
            <EmptyCenter hasRows={rows.length > 0} />
          ) : !other ? (
            <div className="grid flex-1 place-items-center">
              <Spinner label="Otwieram rozmowę…" />
            </div>
          ) : (
            <>
              <div className="flex items-center gap-3 border-b border-border px-5 py-3.5">
                <button onClick={() => openThread("")} className="text-muted hover:text-foreground lg:hidden">←</button>
                <div className="relative h-10 w-10 overflow-hidden rounded-full bg-gradient-to-br from-[#F3DDEC] to-[#C24BAB]">
                  {other.photos?.[0] && <Image src={other.photos[0]} alt="" fill className="object-cover" unoptimized />}
                </div>
                <span className="font-semibold">{other.displayName}</span>
                <Link href={`/app/u/${other.uid}`} className="btn-outline ml-auto rounded-full px-3.5 py-1.5 text-[12.5px]">
                  Zobacz profil
                </Link>
              </div>

              <div className="no-scrollbar flex min-h-0 flex-1 flex-col gap-2.5 overflow-y-auto px-5 py-5">
                {messages.length === 0 && (
                  <p className="mt-10 text-center text-sm text-muted">Zacznij rozmowę — przywitaj się 👋</p>
                )}
                {messages.map((m) => {
                  const mine = m.senderId === actorUid;
                  if (m.type === "photo") {
                    const locked = !mine && m.paid && !subscribed && !mock.isUnlocked(m.id) && tick >= 0;
                    return (
                      <div key={m.id} className={`max-w-[70%] ${mine ? "self-end" : "self-start"}`}>
                        <div className="relative w-52 overflow-hidden rounded-2xl border border-border">
                          <div className="h-64" style={{ background: m.gradient ?? G[0], filter: locked ? "blur(20px)" : "none", transform: locked ? "scale(1.15)" : "none" }} />
                          {mine && m.paid && (
                            <span className="absolute left-2.5 top-2.5 rounded-full bg-background/80 px-2.5 py-1 text-[11px] text-accent">płatne · {m.price} zł</span>
                          )}
                          {locked && (
                            <div className="absolute inset-0 grid content-center justify-items-center gap-2.5 bg-background/35 p-4 text-center">
                              <span className="text-[12.5px] text-white">Zdjęcie prywatne od {other.displayName}</span>
                              <button onClick={() => setPay({ id: m.id, price: m.price ?? 12 })} className="btn-accent rounded-full px-4 py-2 text-[12.5px] font-semibold">Odblokuj za {m.price} zł</button>
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  }
                  return (
                    <div key={m.id} className={`max-w-[70%] px-4 py-2.5 text-[14.5px] leading-relaxed ${mine ? "self-end rounded-[18px_18px_6px_18px] bg-brand text-white" : "self-start rounded-[18px_18px_18px_6px] bg-surface-2 text-foreground"}`}>
                      {m.text}
                    </div>
                  );
                })}
                {replying && (
                  <div className="self-start rounded-[18px_18px_18px_6px] bg-surface-2 px-4 py-2.5 text-sm text-muted-2">
                    pisze…
                  </div>
                )}
                <div ref={bottomRef} />
              </div>

              <div className="border-t border-border p-3.5">
                <div className="mb-2.5 flex items-center gap-2">
                  <button onClick={attachPhoto} className="btn-outline flex items-center gap-1.5 rounded-full px-3.5 py-2 text-[12.5px]"><Icon name="camera" size={15} /> Dodaj zdjęcie</button>
                  <button onClick={() => setPaidPhoto((v) => !v)} className={`rounded-full border px-3.5 py-2 text-[12.5px] transition ${paidPhoto ? "border-accent bg-[#33400F] text-accent" : "border-line text-muted"}`}>Wyślij jako płatne · 12 zł</button>
                </div>
                <form onSubmit={handleSend} className="flex items-center gap-2.5">
                  <input value={text} onChange={(e) => setText(e.target.value)} placeholder="Napisz coś…" className="field flex-1" />
                  <button type="submit" disabled={!text.trim()} className="btn-primary rounded-2xl px-6 py-3.5 text-sm font-semibold disabled:opacity-50">Wyślij</button>
                </form>
              </div>
            </>
          )}
        </div>

        {/* PANEL BOCZNY */}
        <aside className="hidden min-h-0 overflow-y-auto border-l border-border bg-background/40 p-5 lg:block">
          {other ? (
            <>
              <div className="mb-3.5 text-[12.5px] font-semibold uppercase tracking-wide text-chip">Nie wiesz, co napisać?</div>
              <div className="grid gap-2">
                {icebreakers.map((t, i) => (
                  <button key={i} onClick={() => setText(t)} className="rounded-2xl border border-border bg-surface-2 px-4 py-3 text-left text-[13.5px] leading-relaxed text-foreground/90 transition hover:border-brand">{t}</button>
                ))}
              </div>

              {!mock.isSubscribed(other.uid) && (
                <div className="mt-4 rounded-[16px] border border-border bg-surface-2 p-4">
                  <div className="text-[13.5px] font-semibold">Prywatne zdjęcia</div>
                  <p className="mb-3 mt-1 text-[12.5px] leading-relaxed text-muted-2">
                    {other.displayName} wysyła zdjęcia płatne. Subskrybenci odblokowują je bez dopłat.
                  </p>
                  <Link href={`/app/u/${other.uid}`} className="btn-accent block rounded-full py-2.5 text-center text-[13px] font-semibold">
                    Subskrybuj za 29 zł / mies.
                  </Link>
                </div>
              )}

              {shared.length > 0 && (
                <div className="mt-4 rounded-[16px] bg-surface-2 p-4">
                  <div className="mb-2.5 text-[13.5px] font-semibold">Wspólne: {shared.length}</div>
                  <div className="flex flex-wrap gap-1.5">
                    {shared.map((t) => <span key={t} className="rounded-lg bg-background/50 px-2.5 py-1 text-[12px] text-chip">{t}</span>)}
                  </div>
                </div>
              )}

              <p className="mt-4 text-[12.5px] leading-relaxed text-muted-2">
                Nigdy nie podawaj adresu ani danych do przelewu osobom poznanym online.
              </p>
            </>
          ) : (
            <p className="mt-8 text-center text-[13px] text-muted-2">
              Wybierz rozmowę, aby zobaczyć podpowiedzi.
            </p>
          )}
        </aside>
      </div>

      {pay && (
        <PayModal
          title="Odblokuj zdjęcie"
          price={pay.price}
          cta="Odblokuj"
          onConfirm={() => {
            mock.unlock(pay.id);
            setTick((t) => t + 1);
          }}
          onClose={() => setPay(null)}
        />
      )}
    </div>
  );
}

function EmptyCenter({ hasRows }: { hasRows: boolean }) {
  return (
    <div className="grid flex-1 place-items-center px-6 text-center">
      <div>
        <div className="mb-3 flex justify-center text-brand"><Icon name="chat" size={40} /></div>
        {hasRows ? (
          <>
            <h2 className="font-display text-2xl">Wybierz rozmowę</h2>
            <p className="mx-auto mt-2 max-w-xs text-sm text-muted">
              Kliknij osobę z listy po lewej, aby otworzyć czat.
            </p>
          </>
        ) : (
          <>
            <h2 className="font-display text-2xl">Nie masz jeszcze rozmów</h2>
            <p className="mx-auto mt-2 max-w-xs text-sm text-muted">
              Wejdź w „Odkrywaj”, otwórz czyjś profil i napisz pierwsza — rozmowy
              pojawią się tutaj.
            </p>
            <Link href="/app" className="btn-primary mt-4 inline-block rounded-full px-6 py-2.5 text-sm font-semibold">
              Przejdź do Odkrywaj
            </Link>
          </>
        )}
      </div>
    </div>
  );
}

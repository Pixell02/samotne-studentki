"use client";
import { useCallback, useEffect, useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/AuthContext";
import { getCandidates, likeUser, passUser } from "@/lib/db";
import { isAdmin } from "@/lib/admin";
import { matchPercent, matchReasons } from "@/lib/match";
import { publicName, hidePhoto } from "@/lib/identity";
import { swipesLeft, useSwipe } from "@/lib/mock";
import { DAILY_LIMIT, energyLabel } from "@/lib/constants";
import Spinner from "@/components/Spinner";
import FakeBadge from "@/components/FakeBadge";
import Icon from "@/components/Icon";
import type { UserProfile } from "@/lib/types";

const GRADIENTS = [
  "linear-gradient(150deg,#F6DCEF,#C24BAB 55%,#8A1878)",
  "linear-gradient(150deg,#EFDCF4,#8A2FA8 60%,#4A1257)",
  "linear-gradient(150deg,#FBE6DA,#D4713F 60%,#7A3418)",
  "linear-gradient(150deg,#E3E8F7,#4A5BA8 60%,#1E2455)",
];

export default function DiscoverCards() {
  const { user, profile } = useAuth();
  const router = useRouter();
  const admin = isAdmin(user?.email);
  const [deck, setDeck] = useState<UserProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [matchWith, setMatchWith] = useState<UserProfile | null>(null);
  const [photoIndex, setPhotoIndex] = useState(0);
  const [exit, setExit] = useState<"l" | "r" | null>(null);
  const [left, setLeft] = useState(DAILY_LIMIT);

  const load = useCallback(async () => {
    if (!profile) return;
    setLoading(true);
    setDeck(await getCandidates(profile));
    setLoading(false);
  }, [profile]);

  useEffect(() => {
    load();
    setLeft(swipesLeft());
  }, [load]);

  const current = deck[0];

  function decide(like: boolean) {
    if (!profile || !current || left <= 0) return;
    const target = current;
    setExit(like ? "r" : "l");
    useSwipe();
    setLeft(swipesLeft());
    setTimeout(async () => {
      setDeck((prev) => prev.slice(1));
      setPhotoIndex(0);
      setExit(null);
      if (like) {
        const matched = await likeUser(profile.uid, target.uid);
        if (matched) setMatchWith(target);
      } else {
        await passUser(profile.uid, target.uid);
      }
    }, 240);
  }

  if (loading) return <Spinner label="Szukam osób w pobliżu…" />;

  if (left <= 0) {
    return (
      <Empty
        icon="clock"
        title="Na dziś limit wykorzystany"
        text={`Dzienny limit to ${DAILY_LIMIT} kart — żeby przeglądanie nie zamieniło się w scrollowanie. Wróć jutro albo skorzystaj z wyszukiwarki.`}
      />
    );
  }

  if (!current) {
    return (
      <Empty
        icon="spark"
        title="To na razie wszyscy"
        text="Zajrzyj później — codziennie dołączają nowe osoby."
        action={
          <button onClick={load} className="btn-outline rounded-full px-6 py-2.5 text-sm">
            Odśwież
          </button>
        }
      />
    );
  }

  const photos = current.photos?.length ? current.photos : [];
  const gradient = GRADIENTS[current.age % GRADIENTS.length];
  const pct = profile ? matchPercent(profile, current) : 0;
  const reasons = profile ? matchReasons(profile, current) : [];
  const blurred = hidePhoto(current) && photos.length > 0;
  const name = publicName(current);

  return (
    <div className="grid items-start gap-6 lg:grid-cols-[1fr_minmax(320px,380px)_1fr]">
      {/* Lewy panel: dlaczego ta osoba */}
      <aside className="order-2 lg:order-1 lg:pt-6">
        <div className="card rounded-[20px] p-6">
          <div className="mb-3.5 text-[13px] font-semibold uppercase tracking-wide text-chip">
            Dlaczego ta osoba
          </div>
          {reasons.map((r, i) => (
            <div key={i} className="flex items-start gap-2.5 border-b border-border py-2.5 last:border-0">
              <span className="mt-2 h-1.5 w-1.5 flex-none rounded-full bg-accent" />
              <span className="text-[14.5px] leading-snug text-foreground/90">{r}</span>
            </div>
          ))}
          <div className="mt-4 text-[13.5px] text-muted-2">
            Dopasowanie <strong className="text-base text-foreground">{pct}%</strong>
          </div>
        </div>
      </aside>

      {/* Środek: karta */}
      <div className="order-1 flex flex-col items-center lg:order-2">
        <div
          className="card relative w-full max-w-md overflow-hidden rounded-[28px] shadow-2xl transition-all duration-200"
          style={{
            transform:
              exit === "l"
                ? "translateX(-140%) rotate(-14deg)"
                : exit === "r"
                  ? "translateX(140%) rotate(14deg)"
                  : "none",
            opacity: exit ? 0 : 1,
          }}
        >
          <div className="relative aspect-[3/4] w-full" style={{ background: gradient }}>
            {photos[photoIndex] && (
              <Image
                src={photos[photoIndex]}
                alt={name}
                fill
                className="object-cover"
                style={{ filter: blurred ? "blur(18px)" : "none" }}
                sizes="(max-width: 448px) 100vw, 448px"
                unoptimized
              />
            )}
            {blurred && (
              <div className="absolute inset-0 grid place-items-center">
                <span className="rounded-full bg-background/75 px-3.5 py-2 text-[12.5px] text-white">
                  {current.anonymous ? "Tryb anonimowy — zdjęcie ukryte" : "Tryb cichy — zdjęcie po dopasowaniu"}
                </span>
              </div>
            )}

            {photos.length > 1 && !blurred && (
              <>
                <div className="absolute inset-x-3 top-3 z-10 flex gap-1">
                  {photos.map((_, i) => (
                    <div key={i} className={`h-1 flex-1 rounded-full ${i === photoIndex ? "bg-white" : "bg-white/40"}`} />
                  ))}
                </div>
                <button aria-label="Poprzednie zdjęcie" onClick={() => setPhotoIndex((i) => Math.max(0, i - 1))} className="absolute left-0 top-0 z-10 h-full w-1/3" />
                <button aria-label="Następne zdjęcie" onClick={() => setPhotoIndex((i) => Math.min(photos.length - 1, i + 1))} className="absolute right-0 top-0 z-10 h-full w-1/3" />
              </>
            )}

            <div className="absolute left-4 top-4 z-10 rounded-full bg-background/80 px-3 py-1.5 text-xs font-semibold text-chip">
              {pct}% zgodności
            </div>
            {admin && current.fake && (
              <div className="absolute right-3 top-3 z-20">
                <FakeBadge />
              </div>
            )}

            <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 to-transparent p-5 pt-16">
              <div className="flex items-baseline gap-2">
                <span className="text-2xl font-semibold text-white">{name}</span>
                <span className="text-base text-white/70">{current.age} · {current.location}</span>
              </div>
              {current.bio && (
                <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-white/90">{current.bio}</p>
              )}
              {current.interests && current.interests.length > 0 && (
                <div className="mt-2.5 flex flex-wrap gap-1.5">
                  {current.interests.slice(0, 4).map((t) => (
                    <span key={t} className="rounded-lg bg-black/45 px-2.5 py-1 text-[12px] text-white/90">{t}</span>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="mt-6 flex items-center gap-5">
          <button onClick={() => decide(false)} className="btn-outline grid h-14 w-14 place-items-center rounded-full text-xl" aria-label="Pomiń">✕</button>
          <button onClick={() => decide(true)} className="btn-primary grid h-[68px] w-[68px] place-items-center rounded-full text-2xl" aria-label="Polub">♥</button>
        </div>
      </div>

      {/* Prawy panel: limit + energia */}
      <aside className="order-3 lg:pt-6">
        <div className="card rounded-[20px] p-6">
          <div className="mb-2 text-[13px] font-semibold uppercase tracking-wide text-chip">Dzisiejszy limit</div>
          <div className="font-display text-5xl leading-none">
            {left}
            <span className="text-2xl text-muted-2"> / {DAILY_LIMIT}</span>
          </div>
          <p className="mt-3 text-[14px] leading-relaxed text-muted">
            Limit jest po to, żeby przeglądanie nie zamieniło się w scrollowanie.
          </p>
        </div>
        <div className="mt-4 rounded-[20px] border border-border bg-surface-2 p-6">
          <div className="mb-2.5 text-sm font-semibold">
            Energia społeczna · {energyLabel(current.energy ?? 50)}
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-background/60">
            <div className="h-full rounded-full bg-accent" style={{ width: `${current.energy ?? 50}%` }} />
          </div>
          <div className="mt-2 flex justify-between text-[12px] text-muted-2">
            <span>kawa we dwie</span>
            <span>impreza</span>
          </div>
          <button
            onClick={() => router.push(`/app/u/${current.uid}`)}
            className="btn-outline mt-4 w-full rounded-full py-2.5 text-sm"
          >
            Zobacz cały profil
          </button>
        </div>
      </aside>

      {matchWith && <MatchModal name={matchWith.displayName} onClose={() => setMatchWith(null)} />}
    </div>
  );
}

function Empty({
  icon,
  title,
  text,
  action,
}: {
  icon: "clock" | "spark";
  title: string;
  text: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center gap-4 px-6 py-24 text-center">
      <div className="text-brand">
        <Icon name={icon} size={44} />
      </div>
      <h2 className="font-display text-2xl">{title}</h2>
      <p className="max-w-sm text-sm text-muted">{text}</p>
      {action}
    </div>
  );
}

export function MatchModal({ name, onClose }: { name: string; onClose: () => void }) {
  return (
    <div className="fixed inset-0 z-[90] grid place-items-center bg-black/75 p-6">
      <div
        className="w-full max-w-sm rounded-[28px] border border-border p-10 text-center shadow-2xl"
        style={{
          background:
            "radial-gradient(760px 560px at 50% -18%, rgba(154,43,196,.26) 0%, rgba(154,43,196,.10) 45%, transparent 80%), #1B1019",
          animation: "ss-pop .32s ease both",
        }}
      >
        <div className="mx-auto mb-5 grid h-16 w-16 place-items-center rounded-full bg-accent text-2xl text-background">♥</div>
        <h3 className="font-display mb-2 text-4xl">Jest iskra</h3>
        <p className="mb-6 text-[15px] leading-relaxed text-muted">
          {name} też Cię polubiła. Otwórz rozmowę i napisz pierwsza.
        </p>
        <div className="grid gap-2.5">
          <a href="/app/matches" className="btn-primary rounded-full py-3.5 font-semibold">Otwórz czat</a>
          <button onClick={onClose} className="btn-outline rounded-full py-3.5 text-sm">Później</button>
        </div>
      </div>
    </div>
  );
}

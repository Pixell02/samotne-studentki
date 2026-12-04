"use client";
import { use, useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/AuthContext";
import { getProfile, startConversation, getUserPosts } from "@/lib/db";
import { matchPercent, sharedInterests } from "@/lib/match";
import { energyLabel } from "@/lib/constants";
import * as mock from "@/lib/mock";
import Spinner from "@/components/Spinner";
import FakeBadge from "@/components/FakeBadge";
import PayModal from "@/components/PayModal";
import PostCard from "@/components/PostCard";
import PostComposer from "@/components/PostComposer";
import ProfileEditModal from "@/components/ProfileEditModal";
import Icon from "@/components/Icon";
import type { Post, UserProfile } from "@/lib/types";

const G = [
  "linear-gradient(150deg,#F6DCEF,#C24BAB 55%,#8A1878)",
  "linear-gradient(150deg,#EFDCF4,#8A2FA8 60%,#4A1257)",
  "linear-gradient(150deg,#FBE6DA,#D4713F 60%,#7A3418)",
  "linear-gradient(150deg,#E3E8F7,#4A5BA8 60%,#1E2455)",
];

export default function ProfilePage({ params }: { params: Promise<{ uid: string }> }) {
  const { uid } = use(params);
  const { user, profile: me, adminView: admin, logout } = useAuth();
  const router = useRouter();

  const [p, setP] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [tick, setTick] = useState(0); // wymusza odczyt localStorage po zmianach
  const [pay, setPay] = useState<null | { title: string; price: number; cta: string; onOk: () => void }>(null);
  const [posts, setPosts] = useState<Post[]>([]);
  const [editing, setEditing] = useState(false);

  useEffect(() => {
    getProfile(uid).then((prof) => {
      setP(prof);
      setLoading(false);
    });
    getUserPosts(uid).then(setPosts);
  }, [uid]);

  async function reloadPosts() {
    setPosts(await getUserPosts(uid));
  }

  if (loading) return <Spinner label="Wczytywanie profilu…" />;
  if (!p) {
    return (
      <div className="px-6 py-24 text-center">
        <p className="text-muted">Nie znaleziono profilu.</p>
        <Link href="/app" className="btn-outline mt-4 inline-block rounded-full px-6 py-2.5 text-sm">Wróć</Link>
      </div>
    );
  }

  const doFollow = () => {
    mock.toggleFollow(p!.uid);
    setTick((t) => t + 1);
  };
  const doUnsub = () => {
    mock.toggleSub(p!.uid);
    setTick((t) => t + 1);
  };

  const mine = user?.uid === p.uid;
  const pct = me ? matchPercent(me, p) : 0;
  const shared = me ? sharedInterests(me.interests, p.interests) : [];
  const following = mock.isFollowing(p.uid) && tick >= 0;
  const subscribed = mock.isSubscribed(p.uid);
  const followers = (p.followersBase ?? 1200) + (following ? 1 : 0);

  async function writeMessage() {
    if (!me || mine) return;
    const id = await startConversation(me.uid, p!.uid);
    router.push(`/app/chat/${id}`);
  }

  function handleDeleted(id: string) {
    setPosts((prev) => prev.filter((x) => x.id !== id));
  }

  return (
    <div className="px-5 py-8 sm:px-8">
      <button onClick={() => router.back()} className="btn-outline mb-6 rounded-full px-4 py-2 text-[13.5px]">← Wróć</button>

      <div className="grid gap-10 md:grid-cols-[360px_1fr]">
        {/* Lewa kolumna */}
        <div className="md:sticky md:top-20 md:self-start">
          <div className="relative aspect-[4/5] overflow-hidden rounded-[22px]" style={{ background: G[p.age % 4] }}>
            {p.photos?.[0] && (
              <Image src={p.photos[0]} alt={p.displayName} fill className="object-cover" unoptimized />
            )}
            {admin && p.fake && <div className="absolute left-3 top-3"><FakeBadge /></div>}
          </div>

          {p.photos && p.photos.length > 1 && (
            <div className="mt-2 grid grid-cols-3 gap-2">
              {p.photos.slice(1, 4).map((src, i) => (
                <div key={i} className="relative aspect-square overflow-hidden rounded-xl bg-surface-2">
                  <Image src={src} alt="" fill className="object-cover" unoptimized />
                </div>
              ))}
            </div>
          )}

          {mine ? (
            <div className="mt-4 grid gap-2.5">
              <button onClick={() => setEditing(true)} className="btn-primary rounded-full py-3.5 font-semibold">Edytuj profil</button>
              <button
                onClick={async () => { await logout(); router.replace("/"); }}
                className="btn-outline rounded-full py-3 text-[14.5px]"
              >
                Wyloguj się
              </button>
            </div>
          ) : (
            <div className="mt-4 grid gap-2.5">
              <button onClick={writeMessage} className="btn-primary rounded-full py-3.5 font-semibold">Napisz wiadomość</button>
              <button
                onClick={doFollow}
                className={`rounded-full border py-3 text-[14.5px] font-medium transition ${following ? "border-brand bg-surface-2 text-chip" : "btn-outline"}`}
              >
                {following ? "Obserwujesz ✓" : "Obserwuj"}
              </button>
            </div>
          )}

          {/* Subskrypcja (makieta) */}
          {!mine && (
            <div className={`mt-4 rounded-[20px] border p-6 ${subscribed ? "border-[#4A5B10] bg-gradient-to-br from-[#2A2413] to-[#1C1512]" : "card"}`}>
              <div className="flex items-baseline justify-between">
                <span className="font-semibold">{subscribed ? "Subskrypcja aktywna" : `Subskrybuj ${p.displayName}`}</span>
                <span className="text-[13px] text-muted">29 zł / mies.</span>
              </div>
              <div className="my-4 grid gap-2">
                {["Wszystkie posty, także prywatne", "Zdjęcia w czacie bez dopłat", "Twoje wiadomości wyżej w skrzynce"].map((perk) => (
                  <div key={perk} className="flex items-start gap-2 text-[13.5px] leading-snug text-muted">
                    <span className="mt-1.5 h-1.5 w-1.5 flex-none rounded-full bg-accent" />
                    {perk}
                  </div>
                ))}
              </div>
              {subscribed ? (
                <button onClick={doUnsub} className="w-full rounded-full border border-[#4A5B10] py-3 text-sm font-semibold text-accent">Zarządzaj subskrypcją</button>
              ) : (
                <button
                  onClick={() => setPay({ title: `Subskrypcja: ${p.displayName}`, price: 29, cta: "Subskrybuj", onOk: () => { mock.toggleSub(p.uid); setTick((t) => t + 1); } })}
                  className="btn-accent w-full rounded-full py-3 text-sm font-semibold"
                >
                  Subskrybuj za 29 zł / mies.
                </button>
              )}
            </div>
          )}
        </div>

        {/* Prawa kolumna */}
        <div>
          <div className="flex items-baseline gap-3">
            <h1 className="font-display text-5xl">{p.displayName}</h1>
            <span className="text-lg text-muted-2">{p.age} · {p.location}</span>
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            <span className="rounded-full bg-[#33400F] px-3 py-1.5 text-[12.5px] font-semibold text-accent">{pct}% zgodności</span>
            <span className="inline-flex items-center gap-1 rounded-full bg-surface-2 px-3 py-1.5 text-[12.5px] text-chip"><Icon name="location" size={13} /> {p.location}</span>
            {p.fake && admin && <span className="rounded-full bg-surface-2 px-3 py-1.5 text-[12.5px] text-chip">konto fikcyjne</span>}
          </div>

          {/* Wspólne zainteresowania */}
          {p.interests && p.interests.length > 0 && (
            <div className="card mt-8 rounded-[20px] p-6">
              <div className="mb-4 text-[12.5px] font-semibold uppercase tracking-wide text-chip">Zainteresowania</div>
              <div className="flex flex-wrap gap-2">
                {p.interests.map((t) => (
                  <span key={t} className={`rounded-[10px] px-3.5 py-1.5 text-[13.5px] ${shared.includes(t) ? "bg-[#33400F] text-accent" : "bg-surface-2 text-chip"}`}>{t}</span>
                ))}
              </div>
              {shared.length > 0 && (
                <p className="mt-3 text-[13px] text-muted-2">Wspólne z Tobą: {shared.join(", ")}</p>
              )}
            </div>
          )}

          {/* Odpowiedzi */}
          {p.answers && p.answers.length > 0 && (
            <div className="mt-5 grid gap-4">
              {p.answers.map((a, i) => (
                <div key={i} className="card rounded-[20px] p-6">
                  <div className="font-display mb-2 text-xl text-muted-2">{a.q}</div>
                  <p className="text-[17px] leading-snug">{a.a}</p>
                </div>
              ))}
            </div>
          )}

          {/* Energia */}
          {typeof p.energy === "number" && (
            <div className="mt-5 rounded-[20px] bg-surface-2 p-6">
              <div className="mb-3 text-[12.5px] font-semibold uppercase tracking-wide text-chip">Energia społeczna · {energyLabel(p.energy)}</div>
              <div className="h-2 overflow-hidden rounded-full bg-background/50">
                <div className="h-full rounded-full bg-accent" style={{ width: `${p.energy}%` }} />
              </div>
            </div>
          )}

          {/* Posty */}
          <div className="mt-10 flex items-baseline justify-between">
            <h2 className="font-display text-3xl">Posty</h2>
            <span className="text-[13px] text-muted-2">{posts.length} postów · {followers} obserwujących</span>
          </div>

          {mine && (
            <div className="mt-4">
              <PostComposer onPublished={reloadPosts} />
            </div>
          )}

          <div className="mt-4 grid gap-4">
            {posts.length === 0 ? (
              <p className="card rounded-[20px] px-6 py-10 text-center text-sm text-muted">
                {mine ? "Nie masz jeszcze postów. Opublikuj pierwszy powyżej." : "Brak postów."}
              </p>
            ) : (
              posts.map((post) => <PostCard key={post.id} post={post} onDeleted={handleDeleted} />)
            )}
          </div>
        </div>
      </div>

      {pay && (
        <PayModal
          title={pay.title}
          price={pay.price}
          cta={pay.cta}
          onConfirm={pay.onOk}
          onClose={() => setPay(null)}
        />
      )}

      {editing && mine && (
        <ProfileEditModal
          profile={p}
          onClose={() => setEditing(false)}
          onSaved={() => getProfile(uid).then(setP)}
        />
      )}
    </div>
  );
}

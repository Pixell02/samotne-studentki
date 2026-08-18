"use client";
import { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useAuth } from "@/lib/AuthContext";
import { getAllProfiles, likeUser } from "@/lib/db";
import { isAdmin } from "@/lib/admin";
import { matchPercent, sharedInterests } from "@/lib/match";
import { publicName, hidePhoto } from "@/lib/identity";
import { INTERESTS, CITIES } from "@/lib/constants";
import Spinner from "@/components/Spinner";
import FakeBadge from "@/components/FakeBadge";
import { MatchModal } from "@/components/DiscoverCards";
import type { Gender, UserProfile } from "@/lib/types";

type AccountType = "all" | "fake" | "real";
type EnergyBand = "" | "low" | "mid" | "high";

interface Filters {
  name: string;
  location: string;
  gender: Gender | "";
  lookingFor: Gender | "";
  ageMin: number;
  ageMax: number;
  interests: string[];
  energy: EnergyBand;
  withAnswers: boolean;
  account: AccountType;
}

const EMPTY: Filters = {
  name: "",
  location: "",
  gender: "",
  lookingFor: "",
  ageMin: 18,
  ageMax: 99,
  interests: [],
  energy: "",
  withAnswers: false,
  account: "all",
};

const GENDERS: Gender[] = ["kobieta", "mężczyzna", "inna"];
const GRADIENTS = [
  "linear-gradient(150deg,#F6DCEF,#C24BAB)",
  "linear-gradient(150deg,#EFDCF4,#8A2FA8)",
  "linear-gradient(150deg,#FBE6DA,#D4713F)",
  "linear-gradient(150deg,#E3E8F7,#4A5BA8)",
  "linear-gradient(150deg,#F9E1EC,#A8265C)",
  "linear-gradient(150deg,#E4F1E6,#3F7A52)",
];

export default function DiscoverSearch() {
  const { user, profile } = useAuth();
  const admin = isAdmin(user?.email);

  const [all, setAll] = useState<UserProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [f, setF] = useState<Filters>(EMPTY);
  const [open, setOpen] = useState(false); // rozwinięcie filtrów na telefonie
  const [liked, setLiked] = useState<Set<string>>(new Set());
  const [matchWith, setMatchWith] = useState<UserProfile | null>(null);

  useEffect(() => {
    if (!profile) return;
    getAllProfiles(profile.uid).then((list) => {
      setAll(list.filter((p) => !p.hideFromSearch));
      setLoading(false);
    });
  }, [profile]);

  const results = useMemo(() => {
    const name = f.name.trim().toLowerCase();
    const loc = f.location.trim().toLowerCase();
    const list = all.filter((p) => {
      if (name && !p.displayName.toLowerCase().includes(name)) return false;
      if (loc && !p.location.toLowerCase().includes(loc)) return false;
      if (f.gender && p.gender !== f.gender) return false;
      if (f.lookingFor && !(p.lookingFor ?? []).includes(f.lookingFor)) return false;
      if (p.age < f.ageMin || p.age > f.ageMax) return false;
      if (f.interests.length && !f.interests.every((i) => (p.interests ?? []).includes(i)))
        return false;
      const e = p.energy ?? 50;
      if (f.energy === "low" && e >= 34) return false;
      if (f.energy === "mid" && (e < 34 || e >= 67)) return false;
      if (f.energy === "high" && e < 67) return false;
      if (f.withAnswers && !(p.answers && p.answers.length)) return false;
      if (f.account === "fake" && !p.fake) return false;
      if (f.account === "real" && p.fake) return false;
      return true;
    });
    if (profile) list.sort((a, b) => matchPercent(profile, b) - matchPercent(profile, a));
    return list;
  }, [all, f, profile]);

  const activeCount = useMemo(() => {
    let c = 0;
    if (f.name.trim()) c++;
    if (f.location.trim()) c++;
    if (f.gender) c++;
    if (f.lookingFor) c++;
    if (f.ageMin !== 18 || f.ageMax !== 99) c++;
    c += f.interests.length;
    if (f.energy) c++;
    if (f.withAnswers) c++;
    if (f.account !== "all") c++;
    return c;
  }, [f]);

  async function handleLike(target: UserProfile) {
    if (!profile) return;
    setLiked((prev) => new Set(prev).add(target.uid));
    const matched = await likeUser(profile.uid, target.uid);
    if (matched) setMatchWith(target);
  }

  function set<K extends keyof Filters>(key: K, value: Filters[K]) {
    setF((prev) => ({ ...prev, [key]: value }));
  }
  function toggleInterest(v: string) {
    setF((prev) => ({
      ...prev,
      interests: prev.interests.includes(v)
        ? prev.interests.filter((x) => x !== v)
        : [...prev.interests, v],
    }));
  }

  if (loading) return <Spinner label="Wczytywanie profili…" />;

  return (
    <div className="grid items-start gap-6 md:grid-cols-[272px_1fr]">
      {/* Panel filtrów — zwijany na telefonie, własne przewijanie na desktopie */}
      <aside className="card no-scrollbar rounded-[22px] p-5 sm:p-6 md:sticky md:top-20 md:max-h-[calc(100vh-6rem)] md:overflow-y-auto">
        <div className="flex items-center justify-between">
          <button
            onClick={() => setOpen((v) => !v)}
            className="flex items-center gap-2 text-base font-semibold md:cursor-default"
          >
            Filtry
            {activeCount > 0 && (
              <span className="rounded-full bg-brand px-2 py-0.5 text-[11px] font-semibold text-white">{activeCount}</span>
            )}
            <span className={`text-muted-2 transition md:hidden ${open ? "rotate-180" : ""}`}>▾</span>
          </button>
          <button onClick={() => setF(EMPTY)} className="text-[13px] text-chip hover:underline">Wyczyść</button>
        </div>

        <div className={`mt-5 gap-4 sm:grid-cols-2 md:grid-cols-1 ${open ? "grid" : "hidden"} md:grid`}>
          <Field label="Imię">
            <input value={f.name} onChange={(e) => set("name", e.target.value)} placeholder="np. Ania" className="field text-sm" />
          </Field>
          <Field label="Miasto">
            <select value={f.location} onChange={(e) => set("location", e.target.value)} className="field w-full min-w-0 text-sm">
              <option value="">dowolne</option>
              {CITIES.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </Field>
          <Field label="Płeć">
            <select value={f.gender} onChange={(e) => set("gender", e.target.value as Gender | "")} className="field w-full min-w-0 text-sm capitalize">
              <option value="">dowolna</option>
              {GENDERS.map((g) => <option key={g} value={g}>{g}</option>)}
            </select>
          </Field>
          <Field label="Szuka">
            <select value={f.lookingFor} onChange={(e) => set("lookingFor", e.target.value as Gender | "")} className="field w-full min-w-0 text-sm capitalize">
              <option value="">dowolnie</option>
              {GENDERS.map((g) => <option key={g} value={g}>{g}</option>)}
            </select>
          </Field>

          <div className="sm:col-span-2 md:col-span-1">
            <span className="mb-2 block text-[12.5px] font-semibold text-muted">Wiek: {f.ageMin} – {f.ageMax}</span>
            <div className="flex items-center gap-2">
              <input type="number" min={18} max={99} value={f.ageMin} onChange={(e) => set("ageMin", Number(e.target.value))} className="field w-full min-w-0 text-sm" />
              <span className="text-muted-2">–</span>
              <input type="number" min={18} max={99} value={f.ageMax} onChange={(e) => set("ageMax", Number(e.target.value))} className="field w-full min-w-0 text-sm" />
            </div>
          </div>

          <div className="sm:col-span-2 md:col-span-1">
            <span className="mb-2 block text-[12.5px] font-semibold text-muted">Zainteresowania</span>
            <div className="flex flex-wrap gap-1.5">
              {INTERESTS.slice(0, 12).map((l) => {
                const on = f.interests.includes(l);
                return (
                  <button key={l} onClick={() => toggleInterest(l)} className={`rounded-full border px-2.5 py-1 text-[12.5px] transition ${on ? "border-brand bg-brand text-white" : "border-line bg-surface-2 text-muted"}`}>{l}</button>
                );
              })}
            </div>
          </div>

          <div className="sm:col-span-2 md:col-span-1">
            <span className="mb-2 block text-[12.5px] font-semibold text-muted">Energia społeczna</span>
            <div className="flex flex-wrap gap-1.5">
              {([["", "dowolna"], ["low", "spokój"], ["mid", "średnia"], ["high", "impreza"]] as [EnergyBand, string][]).map(([val, label]) => (
                <button key={val} onClick={() => set("energy", val)} className={`rounded-full border px-2.5 py-1 text-[12.5px] transition ${f.energy === val ? "border-brand bg-brand text-white" : "border-line bg-surface-2 text-muted"}`}>{label}</button>
              ))}
            </div>
          </div>

          <label className="flex cursor-pointer items-center gap-2.5 sm:col-span-2 md:col-span-1">
            <span className={`grid h-5 w-9 items-center rounded-full px-0.5 ${f.withAnswers ? "bg-brand" : "bg-surface-2"}`}>
              <span className={`h-4 w-4 rounded-full bg-white transition ${f.withAnswers ? "translate-x-4" : ""}`} />
            </span>
            <input type="checkbox" checked={f.withAnswers} onChange={(e) => set("withAnswers", e.target.checked)} className="hidden" />
            <span className="text-[14px]">Tylko z odpowiedziami</span>
          </label>

          {admin && (
            <div className="sm:col-span-2 md:col-span-1">
              <span className="mb-2 block text-[12.5px] font-semibold text-muted">Typ konta (admin)</span>
              <div className="flex flex-wrap gap-1.5">
                {([["all", "Wszystkie"], ["real", "Prawdziwe"], ["fake", "Fikcyjne"]] as [AccountType, string][]).map(([val, label]) => (
                  <button key={val} onClick={() => set("account", val)} className={`rounded-full border px-3 py-1.5 text-[13px] transition ${f.account === val ? "border-brand bg-brand text-white" : "border-line bg-surface-2 text-muted"}`}>{label}</button>
                ))}
              </div>
            </div>
          )}
        </div>
      </aside>

      {/* Wyniki */}
      <div>
        <div className="mb-5 flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
          <h2 className="font-display text-2xl md:text-3xl">
            {results.length} {results.length === 1 ? "osoba pasuje" : "osób pasuje do filtrów"}
          </h2>
          <span className="text-[13px] text-muted-2">Sortowanie: najwyższa zgodność</span>
        </div>

        {results.length === 0 ? (
          <p className="card rounded-2xl px-6 py-16 text-center text-sm text-muted">Brak profili spełniających kryteria. Poluzuj filtry.</p>
        ) : (
          <ul className="grid grid-cols-2 gap-4 lg:grid-cols-3">
            {results.map((p, i) => {
              const pct = profile ? matchPercent(profile, p) : 0;
              const shared = profile ? sharedInterests(profile.interests, p.interests) : [];
              return (
                <li key={p.uid} className="card overflow-hidden rounded-[20px] transition hover:-translate-y-0.5">
                  <Link href={`/app/u/${p.uid}`} className="block">
                    <div className="relative aspect-[4/5] w-full" style={{ background: GRADIENTS[i % GRADIENTS.length] }}>
                      {p.photos?.[0] && (
                        <Image src={p.photos[0]} alt={publicName(p)} fill className="object-cover" style={{ filter: hidePhoto(p) ? "blur(16px)" : "none" }} sizes="(max-width: 1024px) 50vw, 300px" unoptimized />
                      )}
                      <span className="absolute left-2.5 top-2.5 rounded-full bg-background/80 px-2.5 py-1 text-[11.5px] font-semibold text-chip">{pct}%</span>
                      {admin && p.fake && <div className="absolute right-2.5 top-2.5"><FakeBadge /></div>}
                    </div>
                    <div className="p-4">
                      <div className="flex items-baseline gap-1.5">
                        <span className="font-semibold">{publicName(p)}</span>
                        <span className="text-[13.5px] text-muted-2">{p.age} · {p.location}</span>
                      </div>
                      <div className="mt-2 flex flex-wrap gap-1">
                        {(p.interests ?? []).slice(0, 2).map((t) => (
                          <span key={t} className={`rounded-md px-2 py-0.5 text-[11.5px] ${shared.includes(t) ? "bg-[#33400F] text-accent" : "bg-surface-2 text-chip"}`}>{t}</span>
                        ))}
                      </div>
                    </div>
                  </Link>
                  <div className="px-4 pb-4">
                    <button onClick={() => handleLike(p)} disabled={liked.has(p.uid)} className="btn-primary w-full rounded-full py-2 text-sm font-semibold disabled:opacity-50">
                      {liked.has(p.uid) ? "Polubiono ✓" : "♥ Polub"}
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      {matchWith && <MatchModal name={matchWith.displayName} onClose={() => setMatchWith(null)} />}
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-2 block text-[12.5px] font-semibold text-muted">{label}</span>
      {children}
    </label>
  );
}

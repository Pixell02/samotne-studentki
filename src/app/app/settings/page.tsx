"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/AuthContext";
import { saveProfile } from "@/lib/db";
import Spinner from "@/components/Spinner";
import { INTERESTS, QUESTIONS, MAX_INTERESTS, CITIES, energyLabel } from "@/lib/constants";
import type { Gender } from "@/lib/types";

const GENDERS: Gender[] = ["kobieta", "mężczyzna", "inna"];

export default function SettingsPage() {
  const { user, profile, logout, refreshProfile } = useAuth();
  const router = useRouter();

  const [displayName, setDisplayName] = useState("");
  const [pseudonym, setPseudonym] = useState("");
  const [anonymous, setAnonymous] = useState(false);
  const [location, setLocation] = useState("");
  const [bio, setBio] = useState("");
  const [lookingFor, setLookingFor] = useState<Gender[]>([]);
  const [interests, setInterests] = useState<string[]>([]);
  const [answers, setAnswers] = useState<string[]>(["", "", ""]);
  const [energy, setEnergy] = useState(50);
  const [quietMode, setQuietMode] = useState(false);
  const [hideFromSearch, setHideFromSearch] = useState(false);
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!profile) return;
    setDisplayName(profile.displayName);
    setPseudonym(profile.pseudonym ?? "");
    setAnonymous(!!profile.anonymous);
    setLocation(profile.location);
    setBio(profile.bio);
    setLookingFor(profile.lookingFor);
    setInterests(profile.interests ?? []);
    setEnergy(profile.energy ?? 50);
    setQuietMode(!!profile.quietMode);
    setHideFromSearch(!!profile.hideFromSearch);
    setAnswers(QUESTIONS.map((q) => profile.answers?.find((a) => a.q === q)?.a ?? ""));
  }, [profile]);

  function toggleLookingFor(g: Gender) {
    setLookingFor((p) => (p.includes(g) ? p.filter((x) => x !== g) : [...p, g]));
  }
  function toggleInterest(v: string) {
    setInterests((p) => {
      if (p.includes(v)) return p.filter((x) => x !== v);
      if (p.length >= MAX_INTERESTS) return p;
      return [...p, v];
    });
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!user) return;
    setBusy(true);
    setSaved(false);
    const builtAnswers = QUESTIONS.map((q, i) => ({ q, a: answers[i].trim() })).filter((a) => a.a);
    await saveProfile(user.uid, {
      displayName,
      pseudonym,
      anonymous,
      location,
      bio,
      lookingFor,
      interests,
      answers: builtAnswers,
      energy,
      quietMode,
      hideFromSearch,
    });
    await refreshProfile();
    setBusy(false);
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  }

  async function handleLogout() {
    await logout();
    router.replace("/");
  }

  if (!profile) return <Spinner label="Ładowanie…" />;

  return (
    <div className="mx-auto max-w-lg px-5 py-10">
      <h1 className="font-display mb-6 text-4xl">Profil i ustawienia</h1>

      <form onSubmit={handleSave} className="card flex flex-col gap-5 rounded-[22px] p-6">
        <L label="Imię"><input value={displayName} onChange={(e) => setDisplayName(e.target.value)} className="field" /></L>
        <L label="Pseudonim (widoczny w trybie anonimowym)"><input value={pseudonym} onChange={(e) => setPseudonym(e.target.value)} placeholder="np. Cichy_Czytelnik" className="field" /></L>
        <L label="Miasto">
          <select value={location} onChange={(e) => setLocation(e.target.value)} className="field">
            <option value="">Wybierz miasto</option>
            {CITIES.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        </L>

        <L label="O mnie">
          <textarea rows={2} maxLength={300} value={bio} onChange={(e) => setBio(e.target.value)} className="field resize-none" />
        </L>

        <div>
          <span className="mb-2 block text-sm font-medium text-muted">Szukam</span>
          <div className="flex gap-2">
            {GENDERS.map((g) => (
              <button key={g} type="button" onClick={() => toggleLookingFor(g)} className={`rounded-full border px-4 py-2 text-sm capitalize transition ${lookingFor.includes(g) ? "border-brand bg-brand text-white" : "border-line bg-surface-2 text-muted"}`}>{g}</button>
            ))}
          </div>
        </div>

        <div>
          <span className="mb-2 block text-sm font-medium text-muted">Zainteresowania ({interests.length}/{MAX_INTERESTS})</span>
          <div className="flex flex-wrap gap-1.5">
            {INTERESTS.map((l) => {
              const on = interests.includes(l);
              const full = !on && interests.length >= MAX_INTERESTS;
              return (
                <button key={l} type="button" onClick={() => toggleInterest(l)} disabled={full} className={`rounded-full border px-3 py-1.5 text-[13px] transition ${on ? "border-brand bg-brand text-white" : full ? "border-line bg-surface-2 text-muted-2 opacity-40" : "border-line bg-surface-2 text-muted"}`}>{l}</button>
              );
            })}
          </div>
        </div>

        <div>
          <div className="mb-2 flex justify-between text-sm">
            <span className="font-medium text-muted">Energia społeczna</span>
            <span className="text-muted-2">{energyLabel(energy)}</span>
          </div>
          <input type="range" min={0} max={100} value={energy} onChange={(e) => setEnergy(Number(e.target.value))} className="w-full accent-[#C336AE]" />
        </div>

        <div className="grid gap-3">
          {QUESTIONS.map((q, i) => (
            <L key={q} label={q}>
              <input value={answers[i]} onChange={(e) => setAnswers((a) => a.map((x, j) => (j === i ? e.target.value : x)))} className="field" placeholder="Twoja odpowiedź…" />
            </L>
          ))}
        </div>

        <div className="grid gap-2.5">
          <Check checked={anonymous} onChange={setAnonymous} label="Tryb anonimowy (pseudonim zamiast imienia, ukryte zdjęcie)" />
          <Check checked={quietMode} onChange={setQuietMode} label="Tryb cichy (zdjęcie rozmyte do dopasowania)" />
          <Check checked={hideFromSearch} onChange={setHideFromSearch} label="Nie pokazuj mnie w wyszukiwarce" />
        </div>

        <button type="submit" disabled={busy} className="btn-primary rounded-full py-3 font-semibold disabled:opacity-60">
          {busy ? "Zapisywanie…" : "Zapisz zmiany"}
        </button>
        {saved && <p className="text-sm text-accent">Zapisano ✓</p>}
      </form>

      <button onClick={handleLogout} className="btn-outline mt-4 w-full rounded-full py-3 text-sm">Wyloguj się</button>
    </div>
  );
}

function L({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="flex flex-col gap-1.5 text-sm">
      <span className="font-medium text-muted">{label}</span>
      {children}
    </label>
  );
}

function Check({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button type="button" onClick={() => onChange(!checked)} className="flex items-center gap-3 text-left text-[14px]">
      <span className={`grid h-5 w-5 flex-none place-items-center rounded-md text-xs ${checked ? "bg-brand text-white" : "border border-line"}`}>{checked ? "✓" : ""}</span>
      {label}
    </button>
  );
}

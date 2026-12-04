"use client";
import { useState } from "react";
import { useAuth } from "@/lib/AuthContext";
import { saveProfile } from "@/lib/db";
import { INTERESTS, QUESTIONS, MAX_INTERESTS, CITIES, energyLabel } from "@/lib/constants";
import type { Gender, UserProfile } from "@/lib/types";

const GENDERS: Gender[] = ["kobieta", "mężczyzna", "inna"];

export default function ProfileEditModal({
  profile,
  onClose,
  onSaved,
}: {
  profile: UserProfile;
  onClose: () => void;
  onSaved: () => void;
}) {
  const { refreshProfile } = useAuth();
  const [displayName, setDisplayName] = useState(profile.displayName);
  const [location, setLocation] = useState(profile.location);
  const [bio, setBio] = useState(profile.bio);
  const [lookingFor, setLookingFor] = useState<Gender[]>(profile.lookingFor ?? []);
  const [interests, setInterests] = useState<string[]>(profile.interests ?? []);
  const [energy, setEnergy] = useState(profile.energy ?? 50);
  const [answers, setAnswers] = useState<string[]>(
    QUESTIONS.map((q) => profile.answers?.find((a) => a.q === q)?.a ?? "")
  );
  const [busy, setBusy] = useState(false);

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

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    const builtAnswers = QUESTIONS.map((q, i) => ({ q, a: answers[i].trim() })).filter((a) => a.a);
    await saveProfile(profile.uid, {
      displayName,
      location,
      bio,
      lookingFor,
      interests,
      answers: builtAnswers,
      energy,
    });
    await refreshProfile();
    onSaved();
    onClose();
  }

  return (
    <div className="fixed inset-0 z-[80] grid place-items-center bg-black/75 p-4" onClick={onClose}>
      <form
        onSubmit={save}
        onClick={(e) => e.stopPropagation()}
        className="card no-scrollbar max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-[24px] p-6"
      >
        <div className="mb-5 flex items-center justify-between">
          <h2 className="font-display text-2xl">Edytuj profil</h2>
          <button type="button" onClick={onClose} className="text-muted-2 hover:text-foreground">✕</button>
        </div>

        <div className="flex flex-col gap-5">
          <L label="Imię"><input value={displayName} onChange={(e) => setDisplayName(e.target.value)} className="field" /></L>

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

          <div className="flex gap-2.5">
            <button type="button" onClick={onClose} className="btn-outline flex-1 rounded-full py-3 text-sm">Anuluj</button>
            <button type="submit" disabled={busy} className="btn-primary flex-1 rounded-full py-3 text-sm font-semibold disabled:opacity-60">
              {busy ? "Zapisywanie…" : "Zapisz zmiany"}
            </button>
          </div>
        </div>
      </form>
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

"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { useAuth } from "@/lib/AuthContext";
import { saveProfile, uploadPhoto } from "@/lib/db";
import Spinner from "@/components/Spinner";
import { INTERESTS, QUESTIONS, MAX_INTERESTS, CITIES } from "@/lib/constants";
import type { Gender } from "@/lib/types";

const GENDERS: Gender[] = ["kobieta", "mężczyzna", "inna"];
const STEP_TITLES = ["Podstawy", "Co lubisz", "Dwa pytania", "Zdjęcie i tryb cichy"];

export default function OnboardingPage() {
  const { user, profile, loading, refreshProfile } = useAuth();
  const router = useRouter();

  const [step, setStep] = useState(1);
  // krok 1
  const [displayName, setDisplayName] = useState("");
  const [pseudonym, setPseudonym] = useState("");
  const [anonymous, setAnonymous] = useState(false);
  const [age, setAge] = useState(20);
  const [gender, setGender] = useState<Gender>("kobieta");
  const [lookingFor, setLookingFor] = useState<Gender[]>(["mężczyzna"]);
  const [location, setLocation] = useState("");
  // krok 2
  const [interests, setInterests] = useState<string[]>([]);
  // krok 3
  const [answers, setAnswers] = useState<string[]>(["", "", ""]);
  // krok 4
  const [energy, setEnergy] = useState(45);
  const [quietMode, setQuietMode] = useState(true);
  const [hideFromSearch, setHideFromSearch] = useState(false);
  const [files, setFiles] = useState<File[]>([]);
  const [previews, setPreviews] = useState<string[]>([]);

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (loading) return;
    if (!user) router.replace("/login");
    else if (profile) router.replace("/app");
  }, [user, profile, loading, router]);

  function onPickFiles(e: React.ChangeEvent<HTMLInputElement>) {
    const picked = Array.from(e.target.files ?? []).slice(0, 6);
    setFiles(picked);
    setPreviews(picked.map((f) => URL.createObjectURL(f)));
  }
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

  async function finish() {
    if (!user) return;
    setBusy(true);
    setError("");
    try {
      const photos = await Promise.all(files.map((f) => uploadPhoto(user.uid, f)));
      const builtAnswers = QUESTIONS.map((q, i) => ({ q, a: answers[i].trim() })).filter(
        (a) => a.a
      );
      await saveProfile(
        user.uid,
        {
          displayName,
          pseudonym,
          anonymous,
          age,
          gender,
          lookingFor,
          location,
          interests,
          answers: builtAnswers,
          energy,
          quietMode,
          hideFromSearch,
          bio: answers[0]?.trim() || "",
          photos,
          followersBase: 0,
        },
        true
      );
      await refreshProfile();
      router.replace("/app");
    } catch {
      setError("Nie udało się zapisać profilu. Spróbuj ponownie.");
      setBusy(false);
    }
  }

  function next() {
    if (step === 1 && !displayName.trim()) {
      setError("Podaj imię.");
      return;
    }
    setError("");
    if (step === 4) finish();
    else setStep((s) => s + 1);
  }

  if (loading || !user || profile) return <Spinner label="Ładowanie…" />;

  return (
    <main className="mx-auto grid max-w-5xl gap-10 px-6 py-12 md:grid-cols-[300px_1fr]">
      {/* Sidebar */}
      <div className="md:sticky md:top-6 md:self-start">
        <span className="text-[12.5px] font-semibold uppercase tracking-wider text-chip">
          Krok {step} z 4
        </span>
        <h2 className="font-display mt-3 text-4xl">{STEP_TITLES[step - 1]}</h2>
        <p className="mt-3 text-[15px] leading-relaxed text-muted">
          Kilka szybkich kroków. Zainteresowania i odpowiedzi zastępują długi opis.
        </p>
        <div className="mt-6 grid gap-2">
          {STEP_TITLES.map((t, i) => {
            const n = i + 1;
            const on = step === n;
            return (
              <button
                key={t}
                onClick={() => setStep(n)}
                className={`flex items-center gap-3 rounded-xl px-4 py-3 text-left text-[14.5px] transition ${
                  on ? "bg-surface-2 text-foreground" : "text-muted-2 hover:text-foreground"
                }`}
              >
                <span
                  className={`grid h-6 w-6 place-items-center rounded-full text-[11.5px] font-semibold ${
                    on ? "bg-brand text-white" : "bg-surface-2 text-muted-2"
                  }`}
                >
                  {n}
                </span>
                {t}
              </button>
            );
          })}
        </div>
      </div>

      {/* Panel kroku */}
      <div className="card rounded-[24px] p-8">
        <div className="mb-8 h-1.5 overflow-hidden rounded-full bg-surface-2">
          <div
            className="h-full rounded-full bg-gradient-to-r from-[#9A2BC4] to-[#E1479F] transition-all"
            style={{ width: `${step * 25}%` }}
          />
        </div>

        {step === 1 && (
          <div className="grid max-w-lg gap-5">
            <Field label="Imię">
              <input value={displayName} onChange={(e) => setDisplayName(e.target.value)} className="field" />
            </Field>
            <Field label="Pseudonim (opcjonalnie — widoczny w trybie anonimowym)">
              <input value={pseudonym} onChange={(e) => setPseudonym(e.target.value)} placeholder="np. Cichy_Czytelnik" className="field" />
            </Field>
            <div className="grid grid-cols-2 gap-4">
              <Field label="Wiek">
                <input type="number" min={18} max={99} value={age} onChange={(e) => setAge(Number(e.target.value))} className="field" />
              </Field>
              <Field label="Miasto">
                <select value={location} onChange={(e) => setLocation(e.target.value)} className="field">
                  <option value="">Wybierz miasto</option>
                  {CITIES.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
              </Field>
            </div>
            <Field label="Płeć">
              <ChipRow options={GENDERS} selected={[gender]} onToggle={(g) => setGender(g as Gender)} />
            </Field>
            <Field label="Szukam">
              <ChipRow options={GENDERS} selected={lookingFor} onToggle={(g) => toggleLookingFor(g as Gender)} />
            </Field>
          </div>
        )}

        {step === 2 && (
          <div>
            <h3 className="text-xl font-semibold">Wybierz {MAX_INTERESTS} rzeczy, które lubisz</h3>
            <p className="mb-6 mt-1 text-[14.5px] text-muted-2">
              Zamiast pisania o sobie. Wybrano: {interests.length} z {MAX_INTERESTS}.
            </p>
            <div className="flex max-w-2xl flex-wrap gap-2.5">
              {INTERESTS.map((l) => {
                const on = interests.includes(l);
                const full = !on && interests.length >= MAX_INTERESTS;
                return (
                  <button
                    key={l}
                    onClick={() => toggleInterest(l)}
                    disabled={full}
                    className={`rounded-full border px-4 py-2 text-[13.5px] font-medium transition ${
                      on
                        ? "border-brand bg-brand text-white"
                        : full
                          ? "border-line bg-surface-2 text-muted-2 opacity-40"
                          : "border-line bg-surface-2 text-muted hover:border-brand"
                    }`}
                  >
                    {l}
                  </button>
                );
              })}
            </div>
            <div className="mt-8 max-w-2xl rounded-2xl border border-dashed border-line bg-surface-2 px-5 py-4">
              <div className="text-sm font-semibold">Dlaczego tak?</div>
              <p className="mt-1 text-[14px] leading-relaxed text-muted">
                Wspólne zainteresowania dają gotowy temat na start i liczą się do %
                dopasowania.
              </p>
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="max-w-2xl">
            <h3 className="text-xl font-semibold">Odpowiedz na pytania</h3>
            <p className="mb-6 mt-1 text-[14.5px] text-muted-2">Jednym zdaniem. Możesz zostawić puste.</p>
            <div className="grid gap-5">
              {QUESTIONS.map((q, i) => (
                <div key={q} className="rounded-2xl border border-border p-5">
                  <div className="font-display mb-3 text-xl text-muted-2">{q}</div>
                  <input
                    value={answers[i]}
                    onChange={(e) =>
                      setAnswers((a) => a.map((x, j) => (j === i ? e.target.value : x)))
                    }
                    className="field"
                    placeholder="Twoja odpowiedź…"
                  />
                </div>
              ))}
            </div>
          </div>
        )}

        {step === 4 && (
          <div className="max-w-2xl">
            <h3 className="text-xl font-semibold">Zdjęcie, energia i prywatność</h3>
            <p className="mb-6 mt-1 text-[14.5px] text-muted-2">Zdjęcie możesz dodać teraz albo później.</p>

            <div className="grid gap-6 sm:grid-cols-[180px_1fr]">
              <label className="grid aspect-[3/4] cursor-pointer place-items-center rounded-2xl border border-dashed border-line bg-surface-2 p-4 text-center">
                {previews[0] ? (
                  <Image src={previews[0]} alt="" width={180} height={240} className="h-full w-full rounded-xl object-cover" unoptimized />
                ) : (
                  <span className="text-[13px] leading-relaxed text-muted-2">Kliknij, aby dodać zdjęcie</span>
                )}
                <input type="file" accept="image/*" multiple onChange={onPickFiles} className="hidden" />
              </label>

              <div className="grid gap-3">
                <div>
                  <div className="mb-2 flex justify-between text-[13px]">
                    <span className="font-medium text-muted">Energia społeczna</span>
                    <span className="text-muted-2">
                      {energy < 34 ? "kawa we dwie" : energy < 67 ? "kameralnie" : "imprezy"}
                    </span>
                  </div>
                  <input type="range" min={0} max={100} value={energy} onChange={(e) => setEnergy(Number(e.target.value))} className="w-full accent-[#C336AE]" />
                </div>
                <Toggle checked={anonymous} onChange={setAnonymous} title="Tryb anonimowy" body="Inni widzą Twój pseudonim zamiast imienia i nie widzą zdjęcia. Odsłaniasz się, gdy wyłączysz tryb." />
                <Toggle checked={quietMode} onChange={setQuietMode} title="Tryb cichy" body="Zdjęcie rozmyte, dopóki nie będzie obopólnego dopasowania." />
                <Toggle checked={hideFromSearch} onChange={setHideFromSearch} title="Nie pokazuj mnie w wyszukiwarce" body="Trafiasz tylko do kart dopasowanych osób." />
              </div>
            </div>
          </div>
        )}

        {error && <p className="mt-5 text-sm text-red-400">{error}</p>}

        <div className="mt-8 flex items-center gap-3 border-t border-border pt-6">
          {step > 1 && (
            <button onClick={() => setStep((s) => s - 1)} className="btn-outline rounded-full px-5 py-3 text-sm">
              Wstecz
            </button>
          )}
          <button onClick={next} disabled={busy} className="btn-primary rounded-full px-6 py-3 text-sm font-semibold disabled:opacity-60">
            {busy ? "Zapisywanie…" : step === 4 ? "Gotowe, pokaż karty" : "Dalej"}
          </button>
          <span className="ml-auto text-[13px] text-muted-2">Możesz to później zmienić</span>
        </div>
      </div>
    </main>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-2 block text-[13px] font-medium text-muted">{label}</span>
      {children}
    </label>
  );
}

function ChipRow({
  options,
  selected,
  onToggle,
}: {
  options: string[];
  selected: string[];
  onToggle: (v: string) => void;
}) {
  return (
    <div className="flex gap-2">
      {options.map((o) => (
        <button
          key={o}
          type="button"
          onClick={() => onToggle(o)}
          className={`rounded-full border px-4 py-2 text-sm capitalize transition ${
            selected.includes(o)
              ? "border-brand bg-brand text-white"
              : "border-line bg-surface-2 text-muted"
          }`}
        >
          {o}
        </button>
      ))}
    </div>
  );
}

function Toggle({
  checked,
  onChange,
  title,
  body,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  title: string;
  body: string;
}) {
  return (
    <button
      type="button"
      onClick={() => onChange(!checked)}
      className={`flex gap-3 rounded-2xl border p-4 text-left transition ${
        checked ? "border-brand bg-surface-2" : "border-border bg-surface-2/40"
      }`}
    >
      <span
        className={`mt-0.5 grid h-5 w-5 flex-none place-items-center rounded-md text-xs ${
          checked ? "bg-brand text-white" : "border border-line"
        }`}
      >
        {checked ? "✓" : ""}
      </span>
      <span>
        <span className="block text-[15px] font-semibold">{title}</span>
        <span className="mt-0.5 block text-[13.5px] leading-relaxed text-muted">{body}</span>
      </span>
    </button>
  );
}

"use client";
import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { FirebaseError } from "firebase/app";
import { useAuth } from "@/lib/AuthContext";
import { getProfile } from "@/lib/db";
import { auth } from "@/lib/firebase";
import logo from "../../public/serce.png";

const ERROR_PL: Record<string, string> = {
  "auth/invalid-email": "Nieprawidłowy adres e-mail.",
  "auth/email-already-in-use": "Ten e-mail jest już zajęty.",
  "auth/weak-password": "Hasło musi mieć co najmniej 6 znaków.",
  "auth/invalid-credential": "Błędny e-mail lub hasło.",
  "auth/user-not-found": "Nie znaleziono konta.",
  "auth/wrong-password": "Błędne hasło.",
  "auth/too-many-requests": "Zbyt wiele prób. Spróbuj później.",
};

export default function AuthForm({ mode }: { mode: "login" | "register" }) {
  const { login, register } = useAuth();
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const isRegister = mode === "register";

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      if (isRegister) {
        await register(email, password);
        router.replace("/onboarding");
      } else {
        await login(email, password);
        // uid jest już dostępny po zalogowaniu — sprawdzamy, czy profil istnieje
        const profile = await getProfile(auth.currentUser!.uid);
        router.replace(profile ? "/app" : "/onboarding");
      }
    } catch (err) {
      const code = err instanceof FirebaseError ? err.code : "";
      setError(ERROR_PL[code] ?? "Coś poszło nie tak. Spróbuj ponownie.");
      setBusy(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center px-6">
      <div className="w-full max-w-sm">
        <Link
          href="/"
          className="btn-outline mb-4 inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-[13.5px]"
        >
          ← Wróć
        </Link>
        <div className="card rounded-[26px] p-8">
          <Link href="/" className="mb-6 flex justify-center">
            <Image src={logo} alt="Samotne Studentki" height={52} />
          </Link>
        <h1 className="font-display mb-1 text-center text-3xl">
          {isRegister ? "Załóż profil" : "Zaloguj się"}
        </h1>
        <p className="mb-6 text-center text-sm text-muted">
          {isRegister
            ? "Kilka sekund i jesteś w środku."
            : "Miło Cię znów widzieć."}
        </p>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <label className="flex flex-col gap-1.5 text-sm">
            <span className="font-medium text-muted">E-mail</span>
            <input
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="field"
            />
          </label>
          <label className="flex flex-col gap-1.5 text-sm">
            <span className="font-medium text-muted">Hasło</span>
            <input
              type="password"
              required
              minLength={6}
              autoComplete={isRegister ? "new-password" : "current-password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="field"
            />
          </label>

          {error && <p className="text-sm text-red-400">{error}</p>}

          <button
            type="submit"
            disabled={busy}
            className="btn-primary mt-2 rounded-full py-3 font-semibold disabled:opacity-60"
          >
            {busy ? "Chwila…" : isRegister ? "Zarejestruj się" : "Zaloguj się"}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-muted">
          {isRegister ? "Masz już konto? " : "Nie masz konta? "}
          <Link
            href={isRegister ? "/login" : "/register"}
            className="font-medium text-chip hover:underline"
          >
            {isRegister ? "Zaloguj się" : "Załóż konto"}
          </Link>
        </p>
        </div>
      </div>
    </main>
  );
}

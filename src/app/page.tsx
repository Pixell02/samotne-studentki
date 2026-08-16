"use client";
import Link from "next/link";
import Image from "next/image";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import logo from "../../public/serce.png";
import { useAuth } from "@/lib/AuthContext";

const steps = [
  {
    n: "1",
    title: "Uzupełnij profil",
    body: "Kilka pól i zdjęcia (opcjonalnie). Bez pisania elaboratu o sobie.",
  },
  {
    n: "2",
    title: "Przeglądaj lub szukaj",
    body: "Karty do przewijania albo wyszukiwarka po mieście, wieku i preferencjach.",
  },
  {
    n: "3",
    title: "Dopasowanie i czat",
    body: "Gdy sympatia jest wzajemna, otwiera się rozmowa na żywo.",
  },
];

export default function Landing() {
  const { user, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading && user) router.replace("/app");
  }, [user, loading, router]);

  return (
    <main>
      {/* Górny pasek */}
      <header className="sticky top-0 z-50 border-b border-border bg-background/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center gap-4 px-6 py-3.5">
          <div className="flex items-center gap-2">
            <Image src={logo} alt="" height={26} />
            <span className="text-[15px] font-semibold tracking-tight">
              samotne studentki
            </span>
          </div>
          <div className="ml-auto flex items-center gap-2">
            <Link href="/login" className="rounded-full px-4 py-2 text-sm text-muted hover:text-foreground">
              Zaloguj się
            </Link>
            <Link href="/register" className="btn-primary rounded-full px-5 py-2 text-sm font-semibold">
              Załóż profil
            </Link>
          </div>
        </div>
      </header>

      {/* HERO */}
      <section className="mx-auto grid max-w-6xl items-center gap-12 px-6 pb-10 pt-16 md:grid-cols-[1.05fr_.95fr]">
        <div>
          <div className="inline-flex items-center gap-2 rounded-full bg-surface-2 py-1.5 pl-2 pr-3.5 text-[12.5px] font-medium text-chip">
            <span className="grid h-5 w-5 place-items-center rounded-full bg-accent text-[11px] text-background">
              ♥
            </span>
            portal randkowy dla introwertyków
          </div>

          <h1 className="font-display mt-5 text-5xl leading-[0.98] sm:text-6xl md:text-[76px]">
            Poznaj skryte studentki<span className="text-brand">.</span>
          </h1>

          <p className="mt-6 max-w-lg text-[17px] leading-relaxed text-muted">
            Bez wymuszonego small talku. Zakładasz profil, przeglądasz osoby
            z Twojego miasta i rozmawiasz dopiero z tymi, które też Cię polubiły.
          </p>

          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Link
              href="/register"
              className="btn-primary rounded-full px-7 py-3.5 text-center text-[15px] font-semibold"
            >
              Załóż profil w 2 minuty
            </Link>
            <Link
              href="/login"
              className="btn-outline rounded-full px-6 py-3.5 text-center text-[15px] font-medium"
            >
              Mam już konto
            </Link>
          </div>

          <div className="mt-8 flex items-center gap-3.5">
            <div className="flex">
              <span className="h-8 w-8 rounded-full border-2 border-background bg-gradient-to-br from-[#F5D9EC] to-[#C24BAB]" />
              <span className="-ml-2.5 h-8 w-8 rounded-full border-2 border-background bg-gradient-to-br from-[#E9D6F2] to-[#8A2FA8]" />
              <span className="-ml-2.5 h-8 w-8 rounded-full border-2 border-background bg-gradient-to-br from-[#FBE2D3] to-[#D4713F]" />
              <span className="-ml-2.5 grid h-8 w-8 place-items-center rounded-full border-2 border-background bg-accent text-[10px] font-semibold text-background">
                +4k
              </span>
            </div>
            <span className="text-[13.5px] text-muted-2">
              tysiące osób z miast akademickich
            </span>
          </div>
        </div>

        {/* Dekoracyjne karty */}
        <div className="relative hidden h-[500px] md:block">
          <div className="absolute right-8 top-12 h-[380px] w-[290px] rotate-[7deg] rounded-3xl border border-border bg-surface-2" />
          <div className="card absolute right-14 top-8 h-[380px] w-[290px] -rotate-[4deg] rounded-3xl" />
          <div className="card absolute right-20 top-3 w-[306px] overflow-hidden rounded-[28px] shadow-2xl">
            <div className="relative grid h-60 place-items-end bg-gradient-to-br from-[#F6DCEF] via-[#C24BAB] to-[#8A1878] p-4">
              <span className="rounded-full bg-background/80 px-3 py-1 text-[11.5px] font-semibold text-chip">
                zdjęcie profilowe
              </span>
            </div>
            <div className="p-5">
              <div className="flex items-baseline gap-2">
                <span className="text-xl font-semibold">Ada</span>
                <span className="text-[15px] text-muted-2">21 · Wrocław</span>
              </div>
              <p className="mt-2 text-sm leading-relaxed text-muted">
                „Wolę kino o 11:00 w tygodniu, kiedy sala jest pusta.”
              </p>
              <div className="mt-3 flex flex-wrap gap-1.5">
                <span className="tag">kino</span>
                <span className="tag">psychologia</span>
                <span className="rounded-lg bg-[#33400F] px-2.5 py-1 text-xs text-accent">
                  3 wspólne
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* KROKI */}
      <section className="mx-auto max-w-6xl px-6 py-16">
        <div className="grid items-start gap-12 md:grid-cols-[340px_1fr]">
          <h2 className="font-display text-4xl leading-tight md:text-[46px]">
            Trzy kroki,<br />zero small talku
          </h2>
          <div className="grid gap-6 sm:grid-cols-3">
            {steps.map((s) => (
              <div key={s.n} className="card rounded-[20px] p-6">
                <div className="grid h-9 w-9 place-items-center rounded-[10px] bg-accent text-sm font-bold text-background">
                  {s.n}
                </div>
                <h3 className="mt-4 text-[17px] font-semibold">{s.title}</h3>
                <p className="mt-2 text-[14.5px] leading-relaxed text-muted">{s.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="mx-auto max-w-6xl px-6 pb-24 pt-6">
        <div className="flex flex-col items-start gap-8 rounded-[28px] border border-border bg-gradient-to-br from-[#2E1B29] to-[#231525] p-12 sm:flex-row sm:items-center">
          <div className="flex-1">
            <h2 className="font-display text-3xl leading-tight md:text-[40px]">
              Zacznij poznawać właściwe osoby
            </h2>
            <p className="mt-3 max-w-xl text-base leading-relaxed text-muted">
              Załóż profil za darmo i zobacz, kto z Twojego miasta lubi to samo, co Ty.
            </p>
          </div>
          <Link
            href="/register"
            className="btn-accent rounded-full px-8 py-4 text-[15px] font-semibold"
          >
            Zaczynam
          </Link>
        </div>
      </section>

      <footer className="border-t border-border">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-6 px-6 py-8 text-[13px] text-muted-2">
          <Image src={logo} alt="" height={20} />
          <span>samotne studentki — portal randkowy dla introwertyków</span>
          <span className="ml-auto">© {new Date().getFullYear()} · aplikacja demonstracyjna</span>
        </div>
      </footer>
    </main>
  );
}

"use client";
import { useEffect } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import { useAuth } from "@/lib/AuthContext";
import Spinner from "@/components/Spinner";
import logo from "../../../public/serce.png";

const NAV = [
  { href: "/app/home", label: "Tablica" },
  { href: "/app", label: "Odkrywaj" },
  { href: "/app/matches", label: "Wiadomości" },
];

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const { user, profile, loading, isAdminUser, adminView, toggleAdminView } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (loading) return;
    if (!user) router.replace("/login");
    else if (!profile) router.replace("/onboarding");
  }, [user, profile, loading, router]);

  if (loading || !user || !profile) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Spinner label="Ładowanie…" />
      </div>
    );
  }

  const initials = profile.displayName.slice(0, 2).toUpperCase();
  const profileHref = `/app/u/${profile.uid}`;
  const navItems = [
    ...NAV,
    { href: profileHref, label: "Profil" },
  ];

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-50 border-b border-border bg-background/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center gap-4 px-5 py-3">
          <Link href="/app" className="flex items-center gap-2">
            <Image src={logo} alt="" height={26} />
            <span className="hidden text-[15px] font-semibold tracking-tight sm:inline">
              samotne studentki
            </span>
          </Link>

          <nav className="ml-auto flex items-center gap-1">
            {navItems.map((item) => {
              const active =
                item.href === "/app" || item.href === profileHref
                  ? pathname === item.href
                  : pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`rounded-full px-4 py-2 text-[13.5px] transition ${
                    active
                      ? "bg-surface-2 font-semibold text-chip"
                      : "text-muted hover:text-foreground"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <div className="flex items-center gap-2.5 border-l border-border pl-4">
            {isAdminUser && (
              <button
                onClick={toggleAdminView}
                title="Przełącz widok administratora"
                className={`rounded-full border px-3 py-1.5 text-[12px] font-semibold transition ${
                  adminView
                    ? "border-accent bg-[#33400F] text-accent"
                    : "border-line bg-surface-2 text-muted"
                }`}
              >
                {adminView ? "Widok: Admin" : "Widok: Zwykły"}
              </button>
            )}
            <div className="grid h-9 w-9 place-items-center rounded-full bg-gradient-to-br from-[#F2D6EA] to-[#C336AE] text-xs font-semibold text-white">
              {initials}
            </div>
            <div className="hidden leading-tight sm:block">
              <div className="text-[13px]">{profile.displayName}</div>
              {isAdminUser && (
                <div className="text-[11px] text-accent">{adminView ? "admin" : "podgląd użytkownika"}</div>
              )}
            </div>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl">{children}</main>
    </div>
  );
}

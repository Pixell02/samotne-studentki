"use client";
import { useEffect } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import { useAuth } from "@/lib/AuthContext";
import { isAdmin } from "@/lib/admin";
import Spinner from "@/components/Spinner";
import logo from "../../../public/serce.png";

const NAV = [
  { href: "/app/home", label: "Tablica" },
  { href: "/app", label: "Odkrywaj" },
  { href: "/app/matches", label: "Wiadomości" },
  { href: "/app/settings", label: "Profil" },
];

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const { user, profile, loading } = useAuth();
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
            {NAV.map((item) => {
              const active =
                item.href === "/app"
                  ? pathname === "/app"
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
            <div className="grid h-9 w-9 place-items-center rounded-full bg-gradient-to-br from-[#F2D6EA] to-[#C336AE] text-xs font-semibold text-white">
              {initials}
            </div>
            <div className="hidden leading-tight sm:block">
              <div className="text-[13px]">{profile.displayName}</div>
              {isAdmin(user.email) && (
                <div className="text-[11px] text-accent">admin</div>
              )}
            </div>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl">{children}</main>
    </div>
  );
}

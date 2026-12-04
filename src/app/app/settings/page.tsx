"use client";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/AuthContext";
import Spinner from "@/components/Spinner";

// Ustawienia scalone z profilem (edycja przez „Edytuj profil").
// Ta trasa tylko przekierowuje na własny profil.
export default function SettingsRedirect() {
  const { user, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (loading) return;
    router.replace(user ? `/app/u/${user.uid}` : "/login");
  }, [user, loading, router]);

  return (
    <div className="grid min-h-[60vh] place-items-center">
      <Spinner label="Otwieram profil…" />
    </div>
  );
}

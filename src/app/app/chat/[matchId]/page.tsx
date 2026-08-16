"use client";
import { use, useEffect } from "react";
import { useRouter } from "next/navigation";
import Spinner from "@/components/Spinner";

// Czat został scalony z listą w /app/matches. Ta trasa tylko przekierowuje,
// zachowując działanie starych linków /app/chat/[matchId].
export default function ChatRedirect({
  params,
}: {
  params: Promise<{ matchId: string }>;
}) {
  const { matchId } = use(params);
  const router = useRouter();

  useEffect(() => {
    router.replace(`/app/matches?c=${matchId}`);
  }, [matchId, router]);

  return (
    <div className="grid min-h-[60vh] place-items-center">
      <Spinner label="Otwieram rozmowę…" />
    </div>
  );
}

"use client";
import { useState } from "react";
import Image from "next/image";
import { useAuth } from "@/lib/AuthContext";
import { createPost } from "@/lib/db";

const G = [
  "linear-gradient(150deg,#F6DCEF,#C24BAB 55%,#8A1878)",
  "linear-gradient(150deg,#EFDCF4,#8A2FA8 60%,#4A1257)",
  "linear-gradient(150deg,#FBE6DA,#D4713F 60%,#7A3418)",
  "linear-gradient(150deg,#E3E8F7,#4A5BA8 60%,#1E2455)",
];

export default function PostComposer({ onPublished }: { onPublished?: () => void }) {
  const { profile } = useAuth();
  const [caption, setCaption] = useState("");
  const [paid, setPaid] = useState(false);
  const [busy, setBusy] = useState(false);

  if (!profile) return null;

  async function publish() {
    if (!profile || busy) return;
    setBusy(true);
    await createPost(profile, {
      caption: caption.trim() || "Bez opisu",
      gradient: G[Math.floor(Math.random() * G.length)],
      paid,
      price: paid ? 9 : 0,
    });
    setCaption("");
    setPaid(false);
    setBusy(false);
    onPublished?.();
  }

  const initials = profile.displayName.slice(0, 2).toUpperCase();

  return (
    <div className="card rounded-[22px] p-4">
      <div className="flex items-center gap-3">
        <div className="relative grid h-10 w-10 flex-none place-items-center overflow-hidden rounded-full bg-gradient-to-br from-[#F2D6EA] to-[#C336AE] text-xs font-semibold text-white">
          {profile.photos?.[0] ? (
            <Image src={profile.photos[0]} alt="" fill className="object-cover" unoptimized />
          ) : (
            initials
          )}
        </div>
        <input
          value={caption}
          onChange={(e) => setCaption(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") publish();
          }}
          placeholder={`Co słychać, ${profile.displayName}?`}
          className="field flex-1"
        />
      </div>
      <div className="mt-3 flex items-center gap-2">
        <button
          onClick={() => setPaid((v) => !v)}
          className={`rounded-full border px-4 py-2 text-[13px] transition ${
            paid ? "border-accent bg-[#33400F] text-accent" : "border-line text-muted"
          }`}
        >
          Post płatny · 9 zł
        </button>
        <button
          onClick={publish}
          disabled={busy}
          className="btn-primary ml-auto rounded-full px-6 py-2.5 text-sm font-semibold disabled:opacity-60"
        >
          {busy ? "Publikowanie…" : "Opublikuj"}
        </button>
      </div>
    </div>
  );
}

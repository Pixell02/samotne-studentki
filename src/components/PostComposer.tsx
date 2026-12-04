"use client";
import { useEffect, useState } from "react";
import Image from "next/image";
import { useAuth } from "@/lib/AuthContext";
import { createPost, getFakeProfiles } from "@/lib/db";
import type { UserProfile } from "@/lib/types";

export default function PostComposer({ onPublished }: { onPublished?: () => void }) {
  const { profile, adminView } = useAuth();
  const [caption, setCaption] = useState("");
  const [busy, setBusy] = useState(false);
  const [fakes, setFakes] = useState<UserProfile[]>([]);
  const [asUid, setAsUid] = useState(""); // "" = własne konto

  // Konta AI do wyboru — tylko dla admina.
  useEffect(() => {
    if (adminView) getFakeProfiles().then(setFakes);
  }, [adminView]);

  if (!profile) return null;

  const author =
    asUid && adminView ? fakes.find((f) => f.uid === asUid) ?? profile : profile;

  async function publish() {
    if (busy) return;
    setBusy(true);
    await createPost(author, {
      caption: caption.trim() || "Bez opisu",
      paid: false,
      price: 0,
    });
    setCaption("");
    setBusy(false);
    onPublished?.();
  }

  const initials = author.displayName.slice(0, 2).toUpperCase();

  return (
    <div className="card rounded-[22px] p-4">
      {adminView && fakes.length > 0 && (
        <div className="mb-3 flex items-center gap-2 rounded-xl border border-dashed border-line bg-surface-2 px-3 py-2 text-[12.5px]">
          <span className="text-chip">🎭 Publikuj jako:</span>
          <select
            value={asUid}
            onChange={(e) => setAsUid(e.target.value)}
            className="ml-auto min-w-0 rounded-lg border border-line bg-input px-2 py-1 text-[12.5px] text-foreground outline-none"
          >
            <option value="">Ja ({profile.displayName})</option>
            {fakes.map((f) => (
              <option key={f.uid} value={f.uid}>
                {f.displayName} (konto AI)
              </option>
            ))}
          </select>
        </div>
      )}

      <div className="flex items-center gap-3">
        <div className="relative grid h-10 w-10 flex-none place-items-center overflow-hidden rounded-full bg-gradient-to-br from-[#F2D6EA] to-[#C336AE] text-xs font-semibold text-white">
          {author.photos?.[0] ? (
            <Image src={author.photos[0]} alt="" fill className="object-cover" unoptimized />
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
          placeholder={`Co słychać, ${author.displayName}?`}
          className="field flex-1"
        />
      </div>
      <div className="mt-3 flex items-center gap-2">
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

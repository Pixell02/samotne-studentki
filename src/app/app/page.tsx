"use client";
import { useState } from "react";
import DiscoverCards from "@/components/DiscoverCards";
import DiscoverSearch from "@/components/DiscoverSearch";

type Mode = "cards" | "search";

export default function DiscoverPage() {
  const [mode, setMode] = useState<Mode>("cards");

  return (
    <div className="px-5 py-8 sm:px-8">
      <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-4xl md:text-[42px]">Odkrywaj</h1>
          <p className="mt-2 text-sm text-muted-2">
            Przeglądaj karty albo znajdź kogoś przez wyszukiwarkę.
          </p>
        </div>

        <div className="flex gap-1.5 rounded-full bg-surface-2 p-1.5">
          <button
            onClick={() => setMode("cards")}
            className={`rounded-full px-4 py-2 text-[13.5px] font-semibold transition ${
              mode === "cards" ? "card text-foreground shadow" : "text-chip"
            }`}
          >
            Karty
          </button>
          <button
            onClick={() => setMode("search")}
            className={`rounded-full px-4 py-2 text-[13.5px] font-semibold transition ${
              mode === "search" ? "card text-foreground shadow" : "text-chip"
            }`}
          >
            Wyszukiwarka
          </button>
        </div>
      </div>

      {mode === "cards" ? <DiscoverCards /> : <DiscoverSearch />}
    </div>
  );
}

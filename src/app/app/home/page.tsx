"use client";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { FirebaseError } from "firebase/app";
import { useAuth } from "@/lib/AuthContext";
import { getRecentPosts } from "@/lib/db";
import * as mock from "@/lib/mock";
import Spinner from "@/components/Spinner";
import PostCard from "@/components/PostCard";
import PostComposer from "@/components/PostComposer";
import Icon from "@/components/Icon";
import type { Post } from "@/lib/types";

export default function HomePage() {
  const { user } = useAuth();
  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);
  const [followingAnyone, setFollowingAnyone] = useState(false);
  const [error, setError] = useState<"" | "perm" | "other">("");

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const all = await getRecentPosts(150);
      const visible = all.filter(
        (p) => p.authorId === user?.uid || mock.isFollowing(p.authorId)
      );
      setPosts(visible);
      setFollowingAnyone(all.some((p) => mock.isFollowing(p.authorId)));
      setError("");
    } catch (e) {
      console.error("Nie udało się wczytać tablicy:", e);
      setPosts([]);
      setError(e instanceof FirebaseError && e.code === "permission-denied" ? "perm" : "other");
    } finally {
      setLoading(false); // ładowanie zawsze się kończy — brak wiecznego spinnera
    }
  }, [user]);

  useEffect(() => {
    load();
  }, [load]);

  function handleDeleted(id: string) {
    setPosts((prev) => prev.filter((p) => p.id !== id));
  }

  return (
    <div className="mx-auto max-w-xl px-4 py-8 sm:px-6">
      <div className="mb-6">
        <h1 className="font-display text-4xl">Tablica</h1>
        <p className="mt-2 text-sm text-muted-2">
          Twoje posty i najnowsze wpisy osób, które obserwujesz.
        </p>
      </div>

      <div className="mb-5">
        <PostComposer onPublished={load} />
      </div>

      {loading ? (
        <Spinner label="Wczytywanie tablicy…" />
      ) : error ? (
        <EmptyBox
          icon={<Icon name="alert" size={40} />}
          title="Nie udało się wczytać tablicy"
          text={
            error === "perm"
              ? "Brak uprawnień do postów. Opublikuj reguły z pliku firestore.rules w konsoli Firebase, a potem odśwież."
              : "Coś poszło nie tak. Spróbuj odświeżyć."
          }
          action={
            <button onClick={load} className="btn-outline mt-4 rounded-full px-6 py-2.5 text-sm">
              Odśwież
            </button>
          }
        />
      ) : posts.length === 0 ? (
        <EmptyBox
          icon={<Icon name="inbox" size={40} />}
          title="Tablica jest pusta"
          text={
            followingAnyone
              ? "Obserwowane osoby nie dodały jeszcze postów. Opublikuj coś powyżej albo zajrzyj później."
              : "Opublikuj pierwszy post powyżej, albo wejdź w czyjś profil i kliknij „Obserwuj”, żeby zobaczyć tu jego wpisy."
          }
          action={
            <Link href="/app" className="btn-outline mt-4 inline-block rounded-full px-6 py-2.5 text-sm">
              Znajdź osoby w Odkrywaj
            </Link>
          }
        />
      ) : (
        <div className="grid gap-5">
          {posts.map((p) => (
            <PostCard key={p.id} post={p} onDeleted={handleDeleted} />
          ))}
        </div>
      )}
    </div>
  );
}

function EmptyBox({
  icon,
  title,
  text,
  action,
}: {
  icon: React.ReactNode;
  title: string;
  text: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="card rounded-[22px] px-6 py-16 text-center">
      <div className="mb-3 flex justify-center text-brand">{icon}</div>
      <h2 className="font-display text-2xl">{title}</h2>
      <p className="mx-auto mt-2 max-w-xs text-sm text-muted">{text}</p>
      {action}
    </div>
  );
}

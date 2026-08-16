"use client";
import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useAuth } from "@/lib/AuthContext";
import { getLikeState, toggleLike, getComments, addComment, deletePost } from "@/lib/db";
import * as mock from "@/lib/mock";
import PayModal from "@/components/PayModal";
import Icon from "@/components/Icon";
import type { Comment, Post } from "@/lib/types";

const FALLBACK = "linear-gradient(150deg,#F6DCEF,#C24BAB 55%,#8A1878)";

export default function PostCard({
  post,
  onDeleted,
}: {
  post: Post;
  onDeleted?: (id: string) => void;
}) {
  const { user, profile } = useAuth();
  const mine = user?.uid === post.authorId;

  const [likeCount, setLikeCount] = useState(post.likesBase ?? 0);
  const [liked, setLiked] = useState(false);
  const [comments, setComments] = useState<Comment[]>([]);
  const [showComments, setShowComments] = useState(false);
  const [commentText, setCommentText] = useState("");
  const [tick, setTick] = useState(0);
  const [pay, setPay] = useState(false);

  const locked =
    post.paid &&
    !mine &&
    !mock.isSubscribed(post.authorId) &&
    !mock.isUnlocked(post.id) &&
    tick >= 0;

  useEffect(() => {
    if (!user) return;
    getLikeState(post.id, user.uid).then(({ count, liked }) => {
      setLikeCount((post.likesBase ?? 0) + count);
      setLiked(liked);
    });
  }, [user, post.id, post.likesBase]);

  async function loadComments() {
    setComments(await getComments(post.id));
  }
  async function openComments() {
    const next = !showComments;
    setShowComments(next);
    if (next) await loadComments();
  }

  async function handleLike() {
    if (!user) return;
    const nowLiked = await toggleLike(post.id, user.uid);
    setLiked(nowLiked);
    setLikeCount((c) => c + (nowLiked ? 1 : -1));
  }

  async function handleComment(e: React.FormEvent) {
    e.preventDefault();
    if (!profile || !commentText.trim()) return;
    const t = commentText;
    setCommentText("");
    await addComment(post.id, profile, t);
    await loadComments();
  }

  async function handleDelete() {
    await deletePost(post.id);
    onDeleted?.(post.id);
  }

  const when = post.createdAt?.toDate?.()
    ? post.createdAt.toDate().toLocaleDateString("pl-PL", { day: "numeric", month: "short" })
    : "";

  return (
    <article className="card overflow-hidden rounded-[22px]">
      {/* Nagłówek autora */}
      <div className="flex items-center gap-3 px-4 py-3">
        <Link href={`/app/u/${post.authorId}`} className="relative h-9 w-9 overflow-hidden rounded-full bg-gradient-to-br from-[#F3DDEC] to-[#C24BAB]">
          {post.authorPhoto && <Image src={post.authorPhoto} alt="" fill className="object-cover" unoptimized />}
        </Link>
        <div className="min-w-0 flex-1">
          <Link href={`/app/u/${post.authorId}`} className="text-sm font-semibold hover:underline">
            {post.authorName ?? "Ktoś"}
          </Link>
          {when && <div className="text-[12px] text-muted-2">{when}</div>}
        </div>
        {mine && (
          <button onClick={handleDelete} className="text-[12px] text-muted-2 hover:text-red-400">Usuń</button>
        )}
      </div>

      {/* Obraz / zaślepka */}
      <div className="relative">
        {post.photoUrl ? (
          <div className="relative aspect-[4/5] w-full bg-surface-2">
            <Image src={post.photoUrl} alt="" fill className="object-cover" style={{ filter: locked ? "blur(24px)" : "none" }} unoptimized />
          </div>
        ) : (
          <div className="aspect-[4/5] w-full" style={{ background: post.gradient || FALLBACK, filter: locked ? "blur(24px)" : "none", transform: locked ? "scale(1.1)" : "none" }} />
        )}
        {post.paid && mine && (
          <span className="absolute left-3 top-3 rounded-full bg-background/80 px-2.5 py-1 text-[11px] text-accent">płatny · {post.price} zł</span>
        )}
        {locked && (
          <div className="absolute inset-0 grid content-center justify-items-center gap-2.5 bg-background/40 p-6 text-center">
            <span className="text-[13px] text-white">Post tylko dla subskrybentów</span>
            <button onClick={() => setPay(true)} className="btn-accent rounded-full px-5 py-2 text-[13px] font-semibold">
              Odblokuj za {post.price} zł
            </button>
          </div>
        )}
      </div>

      {/* Akcje */}
      <div className="px-4 pt-3">
        <div className="flex items-center gap-4">
          <button onClick={handleLike} className={`flex items-center gap-1.5 text-sm ${liked ? "text-brand" : "text-muted hover:text-foreground"}`}>
            <Icon name="heart" size={18} filled={liked} /> {likeCount}
          </button>
          <button onClick={openComments} className="flex items-center gap-1.5 text-sm text-muted hover:text-foreground">
            <Icon name="chat" size={18} /> {comments.length || "Komentarze"}
          </button>
        </div>
        {post.caption && <p className="mt-2 text-[14.5px] leading-snug">{post.caption}</p>}
      </div>

      {/* Komentarze */}
      {showComments && (
        <div className="mt-3 border-t border-border px-4 py-3">
          <div className="grid gap-3">
            {comments.length === 0 && <p className="text-[13px] text-muted-2">Brak komentarzy. Bądź pierwsza.</p>}
            {comments.map((c) => (
              <div key={c.id} className="flex gap-2.5">
                <Link href={`/app/u/${c.authorId}`} className="relative mt-0.5 h-7 w-7 flex-none overflow-hidden rounded-full bg-gradient-to-br from-[#F3DDEC] to-[#C24BAB]">
                  {c.authorPhoto && <Image src={c.authorPhoto} alt="" fill className="object-cover" unoptimized />}
                </Link>
                <div>
                  <Link href={`/app/u/${c.authorId}`} className="text-[13px] font-semibold hover:underline">{c.authorName}</Link>
                  <p className="text-[13.5px] leading-snug text-foreground/90">{c.text}</p>
                </div>
              </div>
            ))}
          </div>
          <form onSubmit={handleComment} className="mt-3 flex items-center gap-2">
            <input value={commentText} onChange={(e) => setCommentText(e.target.value)} placeholder="Dodaj komentarz…" className="field flex-1 text-sm" />
            <button type="submit" disabled={!commentText.trim()} className="btn-primary rounded-full px-4 py-2.5 text-sm font-semibold disabled:opacity-50">Wyślij</button>
          </form>
        </div>
      )}

      {pay && (
        <PayModal
          title="Odblokuj post"
          price={post.price}
          cta="Odblokuj"
          onConfirm={() => {
            mock.unlock(post.id);
            setTick((t) => t + 1);
          }}
          onClose={() => setPay(false)}
        />
      )}
    </article>
  );
}

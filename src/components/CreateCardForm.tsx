"use client";

import Link from "next/link";
import { useState } from "react";
import { api, ClientApiError } from "@/lib/client/api";
import { copyText, local } from "@/lib/client/storage";
import { LIMITS } from "@/lib/schema";

type Created = { id: string; title: string; adminKey: string };

export function CreateCardForm() {
  const [title, setTitle] = useState("");
  const [recipient, setRecipient] = useState("");
  const [coverMessage, setCoverMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [created, setCreated] = useState<Created | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim() || busy) return;
    setBusy(true);
    setError(null);
    try {
      const { card, adminKey } = await api.createCard({
        title,
        recipient: recipient || undefined,
        coverMessage: coverMessage || undefined,
      });
      // 만든 사람의 브라우저는 바로 관리자로 인식되게 저장해 둔다.
      local.setAdminKey(card.id, adminKey);
      setCreated({ id: card.id, title: card.title, adminKey });
    } catch (err) {
      setError(err instanceof ClientApiError ? err.message : "잠시 후 다시 시도해 주세요.");
    } finally {
      setBusy(false);
    }
  }

  if (created) return <CreatedPanel created={created} />;

  return (
    <form onSubmit={submit} className="flex flex-col gap-5">
      <Field label="카드 제목" required hint={`${title.length}/${LIMITS.cardTitle}`}>
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          maxLength={LIMITS.cardTitle}
          required
          autoFocus
          placeholder="예: 디자인팀 2026 크리스마스"
          className="input"
        />
      </Field>
      <Field label="받는 사람" hint="선택">
        <input
          value={recipient}
          onChange={(e) => setRecipient(e.target.value)}
          maxLength={LIMITS.cardRecipient}
          placeholder="예: 디자인팀 여러분께"
          className="input"
        />
      </Field>
      <Field label="표지 문구" hint={`선택 · ${coverMessage.length}/${LIMITS.cardCover}`}>
        <textarea
          value={coverMessage}
          onChange={(e) => setCoverMessage(e.target.value)}
          maxLength={LIMITS.cardCover}
          rows={2}
          placeholder="예: 올 한 해도 고마웠어요. 서로에게 따뜻한 한마디를 남겨 주세요."
          className="input resize-none"
        />
      </Field>

      {error && (
        <p role="alert" className="text-sm text-xred">
          {error}
        </p>
      )}

      <button
        type="submit"
        disabled={!title.trim() || busy}
        className="rounded-full bg-xred px-6 py-3 font-semibold text-white shadow-md transition hover:bg-xred-dark disabled:cursor-not-allowed disabled:opacity-50"
      >
        {busy ? "만드는 중…" : "카드 만들기"}
      </button>
    </form>
  );
}

function Field({
  label,
  hint,
  required,
  children,
}: {
  label: string;
  hint?: string;
  required?: boolean;
  children: React.ReactNode;
}) {
  return (
    <label className="flex flex-col gap-1.5">
      <span className="flex items-baseline justify-between text-sm font-medium text-ink">
        <span>
          {label}
          {required && <span className="ml-0.5 text-xred">*</span>}
        </span>
        {hint && <span className="text-xs font-normal text-ink-soft">{hint}</span>}
      </span>
      {children}
    </label>
  );
}

function CreatedPanel({ created }: { created: Created }) {
  const origin = typeof window === "undefined" ? "" : window.location.origin;
  const shareUrl = `${origin}/c/${created.id}`;
  const adminUrl = `${origin}/c/${created.id}#admin=${created.adminKey}`;

  return (
    <div className="flex flex-col gap-5 animate-fade-up">
      <div className="text-center">
        <p className="text-3xl" aria-hidden>
          🎄
        </p>
        <h2 className="mt-2 font-serif text-xl font-bold text-xgreen">카드를 만들었어요</h2>
        <p className="mt-1 text-sm text-ink-soft">{created.title}</p>
      </div>

      <LinkRow
        label="공유 링크"
        description="팀원들에게 이 링크를 보내 주세요. 링크를 가진 사람은 누구나 글을 남길 수 있어요."
        url={shareUrl}
      />
      <LinkRow
        label="관리자 링크"
        description="메모 삭제와 작성 마감에 쓰여요. 이 화면을 닫으면 다시 볼 수 없으니 따로 보관하고, 다른 사람에게 보내지 마세요."
        url={adminUrl}
        warning
      />

      <Link
        href={`/c/${created.id}`}
        className="rounded-full bg-xgreen px-6 py-3 text-center font-semibold text-white shadow-md transition hover:bg-xgreen-dark"
      >
        카드로 가기
      </Link>
    </div>
  );
}

function LinkRow({ label, description, url, warning }: { label: string; description: string; url: string; warning?: boolean }) {
  const [copied, setCopied] = useState(false);
  return (
    <div className={`rounded-xl border p-4 ${warning ? "border-xred/40 bg-xred/5" : "border-gold/50 bg-white/60"}`}>
      <div className="flex items-center justify-between gap-2">
        <span className={`text-sm font-semibold ${warning ? "text-xred" : "text-xgreen"}`}>{label}</span>
        <button
          type="button"
          onClick={async () => {
            if (await copyText(url)) {
              setCopied(true);
              setTimeout(() => setCopied(false), 1800);
            }
          }}
          className="rounded-full border border-ink/20 bg-white px-3 py-1 text-xs font-medium text-ink transition hover:bg-paper-deep"
        >
          {copied ? "복사했어요 ✓" : "복사"}
        </button>
      </div>
      <p className="mt-2 break-all rounded-md bg-white/80 px-2 py-1.5 font-mono text-xs text-ink">{url}</p>
      <p className="mt-2 text-xs leading-relaxed text-ink-soft">{description}</p>
    </div>
  );
}

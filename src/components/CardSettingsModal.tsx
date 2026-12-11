"use client";

import { useState } from "react";
import { api, ClientApiError } from "@/lib/client/api";
import { LIMITS, type PublicCard } from "@/lib/schema";
import { Modal } from "./Modal";

/** 관리자: 제목·받는 사람·표지 문구 고치기 */
export function CardSettingsModal({
  card,
  adminKey,
  onClose,
  onSaved,
}: {
  card: PublicCard;
  adminKey: string;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [title, setTitle] = useState(card.title);
  const [recipient, setRecipient] = useState(card.recipient ?? "");
  const [coverMessage, setCoverMessage] = useState(card.coverMessage ?? "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim() || busy) return;
    setBusy(true);
    setError(null);
    try {
      await api.updateCard(card.id, { title, recipient, coverMessage }, adminKey);
      onSaved();
    } catch (err) {
      setError(err instanceof ClientApiError ? err.message : "잠시 후 다시 시도해 주세요.");
      setBusy(false);
    }
  }

  return (
    <Modal label="카드 정보 수정" onClose={onClose}>
      <form onSubmit={submit} className="flex flex-col gap-4 p-6">
        <h2 className="font-serif text-xl font-bold text-xred">카드 정보 수정</h2>
        <label className="flex flex-col gap-1.5 text-sm font-medium">
          카드 제목
          <input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={LIMITS.cardTitle} required className="input" />
        </label>
        <label className="flex flex-col gap-1.5 text-sm font-medium">
          받는 사람
          <input value={recipient} onChange={(e) => setRecipient(e.target.value)} maxLength={LIMITS.cardRecipient} className="input" />
        </label>
        <label className="flex flex-col gap-1.5 text-sm font-medium">
          표지 문구
          <textarea
            value={coverMessage}
            onChange={(e) => setCoverMessage(e.target.value)}
            maxLength={LIMITS.cardCover}
            rows={2}
            className="input resize-none"
          />
        </label>
        {error && (
          <p role="alert" className="text-sm text-xred">
            {error}
          </p>
        )}
        <div className="mt-2 flex gap-2">
          <button type="button" onClick={onClose} className="flex-1 rounded-full border border-ink/20 bg-white py-2.5 font-medium">
            취소
          </button>
          <button
            type="submit"
            disabled={!title.trim() || busy}
            className="flex-1 rounded-full bg-xgreen py-2.5 font-semibold text-white hover:bg-xgreen-dark disabled:opacity-50"
          >
            {busy ? "저장하는 중…" : "저장"}
          </button>
        </div>
      </form>
    </Modal>
  );
}

"use client";

import { useState } from "react";
import { api, ClientApiError } from "@/lib/client/api";
import { local } from "@/lib/client/storage";
import { NOTE_FONT, NOTE_PALETTE, STICKER_EMOJI, STICKER_SPOTS } from "@/lib/design";
import {
  LIMITS,
  NOTE_COLORS,
  NOTE_FONTS,
  STICKERS,
  type NoteColor,
  type NoteFont,
  type PublicNote,
  type StickerId,
} from "@/lib/schema";
import { Modal } from "./Modal";
import { NoteView } from "./NoteView";

/**
 * 인사말 쓰기(위 미리보기 + 아래 입력).
 * initial을 주면 내 메모 고치기: 작성 토큰으로 내용만 바꾸고 위치는 그대로 둔다.
 */
export function ComposeModal({
  cardId,
  initial,
  editToken,
  onClose,
  onCreated,
  onSaved,
}: {
  cardId: string;
  initial?: PublicNote;
  editToken?: string;
  onClose: () => void;
  onCreated?: (note: PublicNote, editToken: string) => void;
  onSaved?: (note: PublicNote) => void;
}) {
  const editing = !!initial;
  const [author, setAuthor] = useState(() => initial?.author ?? local.getNickname());
  const [body, setBody] = useState(initial?.body ?? "");
  const [color, setColor] = useState<NoteColor>(initial?.color ?? "cream");
  const [font, setFont] = useState<NoteFont>(initial?.font ?? "pen");
  const [stickers, setStickers] = useState<StickerId[]>(() => initial?.stickers.map((s) => s.id) ?? []);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const placedStickers = stickers.map((id, i) => ({ id, ...STICKER_SPOTS[i] }));
  const canSubmit = author.trim().length > 0 && body.trim().length > 0 && !busy;

  function toggleSticker(id: StickerId) {
    setStickers((prev) =>
      prev.includes(id) ? prev.filter((s) => s !== id) : prev.length >= LIMITS.stickersPerNote ? prev : [...prev, id],
    );
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!canSubmit) return;
    setBusy(true);
    setError(null);
    try {
      const content = { author, body, color, font, stickers: placedStickers };
      if (initial) {
        const { note } = await api.updateNote(cardId, initial.id, content, { editToken });
        onSaved?.(note);
      } else {
        const created = await api.createNote(cardId, content);
        local.setNickname(author.trim());
        onCreated?.(created.note, created.editToken);
      }
    } catch (err) {
      setError(err instanceof ClientApiError ? err.message : "잠시 후 다시 시도해 주세요.");
      setBusy(false);
    }
  }

  return (
    <Modal label={editing ? "인사말 고치기" : "인사말 남기기"} onClose={onClose}>
      <form onSubmit={submit} className="flex flex-col gap-5 p-5 sm:p-6">
        <div className="flex items-center justify-between">
          <h2 className="font-serif text-xl font-bold text-xred">{editing ? "인사말 고치기" : "인사말 남기기"}</h2>
          <button type="button" onClick={onClose} aria-label="닫기" className="rounded-full px-2 text-2xl leading-none text-ink-soft hover:text-ink">
            ×
          </button>
        </div>

        {/* 미리보기 */}
        <div className="flex justify-center rounded-xl bg-paper-deep/60 py-6">
          <div className="rotate-[-2deg]">
            <NoteView
              note={{
                author: author.trim() || "이름",
                body: body.trim() || "메리 크리스마스! 따뜻한 한마디를 남겨 주세요.",
                color,
                font,
                stickers: placedStickers,
              }}
            />
          </div>
        </div>

        <label className="flex flex-col gap-1.5">
          <span className="flex justify-between text-sm font-medium">
            <span>
              이름 / 닉네임<span className="ml-0.5 text-xred">*</span>
            </span>
            <span className="text-xs font-normal text-ink-soft">
              {author.length}/{LIMITS.author}
            </span>
          </span>
          <input
            value={author}
            onChange={(e) => setAuthor(e.target.value)}
            maxLength={LIMITS.author}
            required
            autoFocus={!author}
            placeholder="예: 김산타"
            className="input"
          />
        </label>

        <label className="flex flex-col gap-1.5">
          <span className="flex justify-between text-sm font-medium">
            <span>
              인사말<span className="ml-0.5 text-xred">*</span>
            </span>
            <span className={`text-xs font-normal ${body.length >= LIMITS.body ? "text-xred" : "text-ink-soft"}`}>
              {body.length}/{LIMITS.body}
            </span>
          </span>
          <textarea
            value={body}
            onChange={(e) => setBody(e.target.value)}
            maxLength={LIMITS.body}
            required
            autoFocus={!!author}
            rows={4}
            placeholder="올 한 해 고마웠던 일, 내년에 바라는 일을 적어 주세요."
            className="input resize-none"
          />
        </label>

        <fieldset className="flex flex-col gap-2">
          <legend className="mb-1.5 text-sm font-medium">메모지 색</legend>
          <div className="flex flex-wrap gap-2.5">
            {NOTE_COLORS.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setColor(c)}
                aria-pressed={color === c}
                aria-label={NOTE_PALETTE[c].label}
                title={NOTE_PALETTE[c].label}
                className={`h-9 w-9 rounded-full border transition ${
                  color === c ? "scale-110 border-ink ring-2 ring-xgreen ring-offset-2 ring-offset-paper" : "border-ink/20"
                }`}
                style={{ background: NOTE_PALETTE[c].paper }}
              />
            ))}
          </div>
        </fieldset>

        <fieldset className="flex flex-col gap-2">
          <legend className="mb-1.5 text-sm font-medium">글꼴</legend>
          <div className="grid grid-cols-3 gap-2">
            {NOTE_FONTS.map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => setFont(f)}
                aria-pressed={font === f}
                className={`rounded-lg border px-2 py-2 text-center transition ${
                  font === f ? "border-xgreen bg-xgreen/10 text-xgreen" : "border-ink/15 bg-white hover:bg-paper-deep/50"
                }`}
              >
                <span className="block text-lg leading-tight" style={{ fontFamily: NOTE_FONT[f].family, fontSize: f === "pen" ? 24 : 17 }}>
                  메리 크리스마스
                </span>
                <span className="text-[11px] text-ink-soft">{NOTE_FONT[f].label}</span>
              </button>
            ))}
          </div>
        </fieldset>

        <fieldset className="flex flex-col gap-2">
          <legend className="mb-1.5 flex w-full justify-between text-sm font-medium">
            <span>스티커</span>
          </legend>
          <p className="-mt-1 text-xs text-ink-soft">
            최대 {LIMITS.stickersPerNote}개 · {stickers.length}개 선택
          </p>
          <div className="grid grid-cols-8 gap-1.5">
            {STICKERS.map((id) => {
              const selected = stickers.includes(id);
              const full = !selected && stickers.length >= LIMITS.stickersPerNote;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => toggleSticker(id)}
                  disabled={full}
                  aria-pressed={selected}
                  aria-label={STICKER_EMOJI[id].label}
                  title={STICKER_EMOJI[id].label}
                  className={`aspect-square rounded-lg text-2xl transition ${
                    selected ? "bg-gold/30 ring-2 ring-gold" : "bg-white hover:bg-paper-deep/60"
                  } ${full ? "opacity-35" : ""}`}
                >
                  {STICKER_EMOJI[id].emoji}
                </button>
              );
            })}
          </div>
        </fieldset>

        {error && (
          <p role="alert" className="rounded-lg bg-xred/10 px-3 py-2 text-sm text-xred">
            {error}
          </p>
        )}

        <div className="sticky bottom-0 -mx-5 -mb-5 flex gap-2 border-t border-ink/10 bg-paper px-5 py-4 sm:-mx-6 sm:-mb-6 sm:px-6">
          <button type="button" onClick={onClose} className="flex-1 rounded-full border border-ink/20 bg-white py-3 font-medium text-ink">
            취소
          </button>
          <button
            type="submit"
            disabled={!canSubmit}
            className="flex-[2] rounded-full bg-xred py-3 font-semibold text-white shadow-md transition hover:bg-xred-dark disabled:cursor-not-allowed disabled:opacity-50"
          >
            {busy ? "저장하는 중…" : editing ? "고치기" : "카드에 붙이기"}
          </button>
        </div>
      </form>
    </Modal>
  );
}

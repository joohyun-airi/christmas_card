"use client";

import type { PublicNote } from "@/lib/schema";
import { Modal } from "./Modal";
import { NoteView } from "./NoteView";

const timeFormat = new Intl.DateTimeFormat("ko-KR", {
  month: "long",
  day: "numeric",
  hour: "numeric",
  minute: "2-digit",
});

/** 메모를 크게 펼쳐 읽기 */
export function NoteDetail({ note, mine, onClose }: { note: PublicNote; mine: boolean; onClose: () => void }) {
  return (
    <Modal label={`${note.author}의 메모`} onClose={onClose} bare>
      <div className="animate-fade-up flex w-full max-w-[460px] flex-col items-center gap-4 px-5 pb-8 pt-10 sm:pb-0">
        <NoteView note={note} variant="detail" mine={mine} />
        <div className="flex w-full max-w-[420px] items-center justify-between text-sm text-paper">
          <span>{timeFormat.format(new Date(note.createdAt))}</span>
          <button
            type="button"
            onClick={onClose}
            autoFocus
            className="rounded-full bg-paper px-4 py-1.5 font-medium text-ink shadow transition hover:bg-white"
          >
            닫기
          </button>
        </div>
      </div>
    </Modal>
  );
}

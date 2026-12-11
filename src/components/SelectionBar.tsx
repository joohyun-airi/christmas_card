"use client";

import type { PublicNote } from "@/lib/schema";

/** 메모를 선택했을 때 화면 아래에 뜨는 도구 막대 */
export function SelectionBar({
  note,
  mine,
  canEdit,
  canDelete,
  onView,
  onEdit,
  onDelete,
  onDone,
}: {
  note: PublicNote;
  mine: boolean;
  canEdit: boolean;
  canDelete: boolean;
  onView: () => void;
  onEdit: () => void;
  onDelete: () => void;
  onDone: () => void;
}) {
  const btn = "rounded-full px-3.5 py-2 text-sm font-medium transition";
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-[9000] flex justify-center p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
      <div className="animate-fade-up pointer-events-auto flex w-full max-w-xl flex-col gap-2 rounded-2xl border border-ink/10 bg-paper/95 p-3 shadow-[0_10px_30px_rgba(58,42,32,0.25)] backdrop-blur">
        <p className="px-1 text-xs text-ink-soft">
          <span className="font-semibold text-ink">{mine ? "내 메모" : `${note.author}님의 메모`}</span> · 끌어서 옮기고, ↻로 돌리고, ⤡로 크기를 바꿔요
        </p>
        <div className="flex flex-wrap items-center gap-1.5">
          <button type="button" onClick={onView} className={`${btn} bg-white text-ink hover:bg-paper-deep`}>
            크게 보기
          </button>
          {canEdit && (
            <button type="button" onClick={onEdit} className={`${btn} bg-white text-ink hover:bg-paper-deep`}>
              수정
            </button>
          )}
          {canDelete && (
            <button type="button" onClick={onDelete} className={`${btn} bg-white text-xred hover:bg-xred/10`}>
              삭제
            </button>
          )}
          <button type="button" onClick={onDone} className={`${btn} ml-auto bg-xgreen px-5 text-white hover:bg-xgreen-dark`}>
            완료
          </button>
        </div>
      </div>
    </div>
  );
}

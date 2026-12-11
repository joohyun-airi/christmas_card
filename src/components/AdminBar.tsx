"use client";

import { useState } from "react";
import { copyText } from "@/lib/client/storage";
import type { PublicCard } from "@/lib/schema";

/** 관리자 링크로 들어온 브라우저에만 보이는 막대 */
export function AdminBar({
  card,
  adminKey,
  onEditCard,
  onToggleLock,
}: {
  card: PublicCard;
  adminKey: string;
  onEditCard: () => void;
  onToggleLock: () => void;
}) {
  const [copied, setCopied] = useState(false);
  const btn = "rounded-full border px-3 py-1.5 text-xs font-medium transition sm:text-sm";
  return (
    <section
      aria-label="관리자 도구"
      className="flex flex-wrap items-center gap-x-3 gap-y-2 rounded-xl border border-xgreen/30 bg-xgreen/[0.06] px-3 py-2.5"
    >
      <p className="mr-auto text-xs text-xgreen sm:text-sm">
        <span className="font-semibold">관리자 모드</span> · 모든 메모를 옮기거나 지울 수 있어요
      </p>
      <button type="button" onClick={onEditCard} className={`${btn} border-xgreen/40 bg-white text-xgreen hover:bg-xgreen/10`}>
        카드 정보 수정
      </button>
      <button
        type="button"
        onClick={onToggleLock}
        className={`${btn} ${card.locked ? "border-xgreen bg-xgreen text-white hover:bg-xgreen-dark" : "border-xred/40 bg-white text-xred hover:bg-xred/10"}`}
      >
        {card.locked ? "작성 다시 열기" : "작성 마감"}
      </button>
      <button
        type="button"
        onClick={async () => {
          if (await copyText(`${window.location.origin}/c/${card.id}#admin=${adminKey}`)) {
            setCopied(true);
            setTimeout(() => setCopied(false), 1800);
          }
        }}
        className={`${btn} border-ink/15 bg-white text-ink-soft hover:bg-paper-deep`}
      >
        {copied ? "복사했어요 ✓" : "관리자 링크 복사"}
      </button>
    </section>
  );
}

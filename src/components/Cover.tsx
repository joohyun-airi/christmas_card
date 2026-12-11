"use client";

import { useState } from "react";
import type { PublicCard } from "@/lib/schema";

const OPEN_MS = 1300;

/**
 * 닫힌 카드 표지. "카드 열기"를 누르면 표지가 왼쪽 접힌 선을 축으로 3D로 넘어가며
 * 안쪽 면이 드러나고, 약 1.3초 뒤 보드로 바뀐다. 움직임 줄이기 설정이면 바로 연다.
 */
export function Cover({
  card,
  noteCount,
  onOpen,
}: {
  card: PublicCard;
  noteCount: number;
  onOpen: () => void;
}) {
  const [opening, setOpening] = useState(false);

  function open() {
    if (opening) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      onOpen();
      return;
    }
    setOpening(true);
    setTimeout(onOpen, OPEN_MS);
  }

  return (
    <main className="flex flex-1 items-center justify-center overflow-hidden px-4 py-10">
      {/* 등장 애니메이션(바깥)과 여는 연출(안쪽)을 다른 요소에 두어 서로 덮어쓰지 않게 한다. */}
      <div className="animate-fade-up w-full max-w-sm">
        <div
          className="relative aspect-[3/4] w-full [perspective:1800px]"
          style={{
            transition:
              "opacity 450ms ease-in 850ms, transform 1300ms cubic-bezier(.5,0,.2,1)",
            opacity: opening ? 0 : 1,
            // 열리면서 카드가 오른쪽으로 살짝 밀려 펼친 책처럼 가운데에 온다.
            transform: opening ? "translateX(18%) scale(1.06)" : "none",
          }}
        >
          {/* 안쪽 면 */}
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 rounded-2xl bg-board p-8 text-center shadow-[0_20px_50px_rgba(58,42,32,0.25)]">
            <span className="text-5xl" aria-hidden>
              🎄
            </span>
            <p
              className="text-4xl text-xred"
              style={{ fontFamily: "var(--font-pen-src)" }}
            >
              메리 크리스마스!
            </p>
            <p className="text-sm text-ink-soft">
              {noteCount > 0
                ? `${noteCount}개의 인사가 기다리고 있어요`
                : "첫 번째 인사를 남겨 주세요"}
            </p>
          </div>

          {/* 앞 표지 (접힌 선 = 왼쪽 가장자리) */}
          <div
            className="absolute inset-0 origin-left rounded-2xl bg-xred p-3 shadow-[0_20px_50px_rgba(142,29,23,0.35)]"
            style={{
              transformStyle: "preserve-3d",
              transition: "transform 1100ms cubic-bezier(.6,.05,.3,1)",
              transform: opening ? "rotateY(-170deg)" : "rotateY(0deg)",
            }}
          >
            {/* 표지 앞면 */}
            <div className="absolute inset-3 flex flex-col items-center justify-between rounded-xl border-2 border-gold/80 px-6 py-10 text-center text-paper [backface-visibility:hidden]">
              <div
                aria-hidden
                className="text-lg tracking-[0.6em] text-gold-soft"
              >
                ❄ ✦ ❄
              </div>
              <div>
                <p className="text-xs tracking-[0.35em] text-gold-soft">
                  MERRY CHRISTMAS
                </p>
                <h1 className="mt-4 font-serif text-3xl font-bold leading-snug">
                  {card.title}
                </h1>
                {card.recipient && (
                  <p className="mt-4 font-serif text-lg text-gold-soft">
                    To. {card.recipient}
                  </p>
                )}
                {card.coverMessage && (
                  <p className="mt-5 text-sm leading-relaxed text-paper/90">
                    {card.coverMessage}
                  </p>
                )}
              </div>
              <div className="flex flex-col items-center gap-3">
                <button
                  type="button"
                  onClick={open}
                  autoFocus
                  disabled={opening}
                  className="rounded-full bg-gold px-8 py-3 font-semibold text-xred-dark shadow-md transition hover:bg-gold-soft"
                >
                  카드 열기
                </button>
                <p className="text-xs text-paper/75">
                  {noteCount > 0
                    ? `${noteCount}개의 인사가 기다리고 있어요`
                    : "첫 번째 인사를 남겨 주세요"}
                </p>
              </div>
            </div>
            {/* 표지 안쪽(넘어간 뒤 보이는 면) */}
            <div className="absolute inset-0 rounded-2xl bg-paper-deep [backface-visibility:hidden] [transform:rotateY(180deg)]" />
          </div>
        </div>
      </div>
    </main>
  );
}

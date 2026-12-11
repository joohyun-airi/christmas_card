"use client";

import { useEffect } from "react";

export default function Error({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-4 px-6 py-16 text-center">
      <span className="text-5xl" aria-hidden>
        🎁
      </span>
      <h1 className="font-serif text-2xl font-bold text-xred">잠시 문제가 생겼어요</h1>
      <p className="text-sm text-ink-soft">잠시 뒤 다시 시도해 주세요.</p>
      <button
        type="button"
        onClick={() => retry()}
        className="mt-2 rounded-full bg-xgreen px-6 py-2.5 text-sm font-semibold text-white hover:bg-xgreen-dark"
      >
        다시 시도
      </button>
    </main>
  );
}

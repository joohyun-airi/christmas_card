"use client";

import { useEffect } from "react";

/** 화면 가운데(모바일은 아래에서 올라오는) 대화상자. Esc·바깥 클릭으로 닫힌다. */
export function Modal({
  label,
  onClose,
  children,
  bare = false,
}: {
  label: string;
  onClose: () => void;
  children: React.ReactNode;
  bare?: boolean;
}) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
    };
  }, [onClose]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={label}
      className="fixed inset-0 z-[10000] flex items-end justify-center bg-ink/45 backdrop-blur-[2px] sm:items-center sm:p-6"
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
    >
      {bare ? (
        children
      ) : (
        <div className="animate-fade-up max-h-[92dvh] w-full overflow-y-auto rounded-t-2xl bg-paper shadow-2xl sm:max-w-lg sm:rounded-2xl">
          {children}
        </div>
      )}
    </div>
  );
}

"use client";

import { useState } from "react";
import { Modal } from "./Modal";

export function ConfirmDialog({
  title,
  body,
  confirmLabel,
  danger = false,
  onConfirm,
  onClose,
}: {
  title: string;
  body: string;
  confirmLabel: string;
  danger?: boolean;
  onConfirm: () => Promise<void>;
  onClose: () => void;
}) {
  const [busy, setBusy] = useState(false);
  return (
    <Modal label={title} onClose={busy ? () => {} : onClose}>
      <div className="flex flex-col gap-3 p-6">
        <h2 className="font-serif text-lg font-bold text-ink">{title}</h2>
        <p className="text-sm leading-relaxed text-ink-soft">{body}</p>
        <div className="mt-3 flex gap-2">
          <button type="button" onClick={onClose} disabled={busy} className="flex-1 rounded-full border border-ink/20 bg-white py-2.5 font-medium">
            취소
          </button>
          <button
            type="button"
            autoFocus
            disabled={busy}
            onClick={async () => {
              setBusy(true);
              try {
                await onConfirm();
              } finally {
                setBusy(false);
              }
            }}
            className={`flex-1 rounded-full py-2.5 font-semibold text-white disabled:opacity-60 ${danger ? "bg-xred hover:bg-xred-dark" : "bg-xgreen hover:bg-xgreen-dark"}`}
          >
            {busy ? "처리 중…" : confirmLabel}
          </button>
        </div>
      </div>
    </Modal>
  );
}

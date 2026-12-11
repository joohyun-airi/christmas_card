"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { api, ClientApiError } from "@/lib/client/api";
import { local } from "@/lib/client/storage";
import type { PublicNote } from "@/lib/schema";
import { AdminBar } from "./AdminBar";
import { AmbienceControls } from "./AmbienceControls";
import { Board, type Placement } from "./Board";
import { CardSettingsModal } from "./CardSettingsModal";
import { ComposeModal } from "./ComposeModal";
import { ConfirmDialog } from "./ConfirmDialog";
import { Cover } from "./Cover";
import { NoteDetail } from "./NoteDetail";
import { NoteView } from "./NoteView";
import { SelectionBar } from "./SelectionBar";
import { useCard } from "./useCard";

type Dialog =
  | { kind: "compose" }
  | { kind: "edit"; note: PublicNote }
  | { kind: "delete"; note: PublicNote }
  | { kind: "settings" }
  | { kind: "lock" };

const errorMessage = (err: unknown) =>
  err instanceof ClientApiError ? err.message : "잠시 후 다시 시도해 주세요.";

export function CardApp({ id }: { id: string }) {
  const { state, reload } = useCard(id);
  const [opened, setOpened] = useState(false);
  const [view, setView] = useState<"board" | "list">("board");
  const [tokens, setTokens] = useState<Record<string, string>>({});
  const [adminKey, setAdminKey] = useState<string | null>(null);
  const [dialog, setDialog] = useState<Dialog | null>(null);
  const [detailId, setDetailId] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [highlightId, setHighlightId] = useState<string | null>(null);
  /** 서버 저장을 기다리는 동안 보여 줄 위치(낙관적 반영) */
  const [pending, setPending] = useState<Record<string, Placement>>({});
  const [toast, setToast] = useState<string | null>(null);

  // 브라우저 저장소 값은 마운트 뒤에 읽는다(서버 렌더와 어긋나지 않게).
  // 관리자 키는 useCard가 URL 해시에서 먼저 저장하므로 카드를 받은 뒤 다시 읽는다.
  const loaded = state.status === "ready";
  const serverSaysAdmin = state.status === "ready" && state.data.isAdmin;
  useEffect(() => {
    /* eslint-disable react-hooks/set-state-in-effect -- localStorage는 클라이언트에서만 읽을 수 있다 */
    setTokens(local.getTokens(id));
    setAdminKey(local.getAdminKey(id));
    if (local.wasOpened(id)) setOpened(true);
    /* eslint-enable react-hooks/set-state-in-effect */
  }, [id, loaded, serverSaysAdmin]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3200);
    return () => clearTimeout(t);
  }, [toast]);

  const closeDialog = useCallback(() => setDialog(null), []);
  const closeDetail = useCallback(() => setDetailId(null), []);

  // Esc로 선택 해제 (대화상자가 없을 때만)
  useEffect(() => {
    if (!selectedId || dialog || detailId) return;
    const onKey = (e: KeyboardEvent) =>
      e.key === "Escape" && setSelectedId(null);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [selectedId, dialog, detailId]);

  const myNoteIds = useMemo(() => new Set(Object.keys(tokens)), [tokens]);
  const data = state.status === "ready" ? state.data : null;
  const notes = useMemo(
    () =>
      (data?.notes ?? []).map((n) =>
        pending[n.id] ? { ...n, ...pending[n.id] } : n,
      ),
    [data, pending],
  );

  if (state.status === "loading")
    return <CenterMessage title="카드를 펼치는 중…" />;
  if (state.status === "notfound")
    return (
      <CenterMessage
        title="카드를 찾을 수 없어요"
        body="링크가 정확한지 확인해 주세요. 만든 지 90일이 지난 카드는 사라져요."
      >
        <Link
          href="/"
          className="rounded-full bg-xred px-6 py-2.5 font-semibold text-white"
        >
          새 카드 만들기
        </Link>
      </CenterMessage>
    );
  if (state.status === "error" || !data)
    return (
      <CenterMessage
        title="카드를 불러오지 못했어요"
        body={state.status === "error" ? state.message : undefined}
      >
        <button
          type="button"
          onClick={() => void reload()}
          className="rounded-full bg-xred px-6 py-2.5 font-semibold text-white"
        >
          다시 시도
        </button>
      </CenterMessage>
    );

  const { card, isAdmin } = data;
  const admin = isAdmin && !!adminKey;
  const mine = (n: PublicNote) => myNoteIds.has(n.id);
  const canEdit = (n: PublicNote) => mine(n) && !card.locked;
  const canDelete = (n: PublicNote) => admin || canEdit(n);
  const authFor = (n: PublicNote) => ({
    editToken: tokens[n.id],
    adminKey: admin ? adminKey : undefined,
  });

  const detail = notes.find((n) => n.id === detailId) ?? null;
  const selected = notes.find((n) => n.id === selectedId) ?? null;

  // 눈·캐롤 버튼은 표지와 보드에서 같은 자리에 두어, 카드를 열어도 음악이 끊기지 않게 한다.
  if (!opened)
    return (
      <>
        <AmbienceControls />
        <Cover
          card={card}
          noteCount={notes.length}
          onOpen={() => {
            local.markOpened(id);
            setOpened(true);
          }}
        />
      </>
    );

  async function commitPlacement(noteId: string, placement: Placement) {
    const note = notes.find((n) => n.id === noteId);
    if (!note) return;
    setPending((p) => ({ ...p, [noteId]: placement }));
    try {
      await api.updateNote(id, noteId, placement, authFor(note));
      await reload();
    } catch (err) {
      setToast(errorMessage(err));
    } finally {
      setPending((p) => {
        const next = { ...p };
        delete next[noteId];
        return next;
      });
    }
  }

  async function deleteNote(note: PublicNote) {
    try {
      await api.deleteNote(id, note.id, authFor(note));
      local.removeToken(id, note.id);
      setTokens(local.getTokens(id));
      setSelectedId(null);
      setDialog(null);
      setToast("메모를 지웠어요.");
      await reload();
    } catch (err) {
      setToast(errorMessage(err));
    }
  }

  async function toggleLock() {
    if (!adminKey) return;
    try {
      await api.updateCard(id, { locked: !card.locked }, adminKey);
      setDialog(null);
      setSelectedId(null);
      setToast(
        card.locked ? "다시 작성할 수 있게 열었어요." : "작성을 마감했어요.",
      );
      await reload();
    } catch (err) {
      setToast(errorMessage(err));
    }
  }

  return (
    <>
      <AmbienceControls />
      <main className="animate-fade-up mx-auto flex w-full max-w-[1680px] flex-1 flex-col gap-4 px-3 pb-36 pt-5 sm:px-6">
        <header className="flex flex-wrap items-end justify-between gap-x-6 gap-y-2 pl-1 pr-24">
          <div>
            <p className="text-xs tracking-[0.3em] text-gold">
              MERRY CHRISTMAS
            </p>
            <h1 className="font-serif text-2xl font-bold text-xred sm:text-3xl">
              {card.title}
            </h1>
            {card.recipient && (
              <p className="mt-0.5 font-serif text-ink-soft">
                To. {card.recipient}
              </p>
            )}
          </div>
          <p className="text-sm text-ink-soft">
            {notes.length > 0
              ? `${notes.length}개의 인사가 모였어요`
              : "아직 인사가 없어요"}
          </p>
        </header>

        {admin && adminKey && (
          <AdminBar
            card={card}
            adminKey={adminKey}
            onEditCard={() => setDialog({ kind: "settings" })}
            onToggleLock={() => setDialog({ kind: "lock" })}
          />
        )}

        {card.locked && (
          <p className="rounded-lg bg-xgreen/10 px-4 py-2 text-center text-sm text-xgreen">
            작성이 마감된 카드예요. 남겨진 인사를 읽어 보세요.
          </p>
        )}

        <div className="flex items-center justify-between gap-3 px-1">
          <div
            role="tablist"
            aria-label="보기 방식"
            className="inline-flex rounded-full border border-ink/15 bg-white/70 p-0.5 text-sm"
          >
            {(["board", "list"] as const).map((v) => (
              <button
                key={v}
                type="button"
                role="tab"
                aria-selected={view === v}
                onClick={() => {
                  setView(v);
                  setSelectedId(null);
                }}
                className={`rounded-full px-3.5 py-1 transition ${view === v ? "bg-xgreen text-white" : "text-ink-soft hover:text-ink"}`}
              >
                {v === "board" ? "보드" : "목록"}
              </button>
            ))}
          </div>
          {view === "board" && notes.length > 0 && (
            <p className="text-right text-xs text-ink-soft">
              메모를 누르면 크게 볼 수 있어요
              {myNoteIds.size > 0 || admin ? " · 내 메모는 눌러서 옮기기" : ""}
            </p>
          )}
        </div>

        {view === "board" ? (
          <Board
            notes={notes}
            myNoteIds={myNoteIds}
            highlightId={highlightId}
            selectedId={selectedId}
            canManipulate={canDelete}
            onNoteClick={(n) => {
              if (canDelete(n)) {
                setSelectedId(n.id);
              } else {
                setSelectedId(null);
                setDetailId(n.id);
              }
            }}
            onBackgroundClick={() => setSelectedId(null)}
            onCommit={(noteId, placement) =>
              void commitPlacement(noteId, placement)
            }
          />
        ) : notes.length === 0 ? (
          <p className="py-16 text-center text-ink-soft">
            아직 메모가 없어요. 첫 번째 인사를 남겨 주세요!
          </p>
        ) : (
          <ul className="grid grid-cols-1 justify-items-center gap-x-6 gap-y-12 pt-4 sm:grid-cols-2 lg:grid-cols-3">
            {[...notes]
              .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
              .map((note) => (
                <li
                  key={note.id}
                  className="flex w-full flex-col items-center gap-4"
                >
                  <div
                    className="flex w-full justify-center"
                    style={{ transform: `rotate(${note.rotation / 3}deg)` }}
                  >
                    <NoteView note={note} variant="list" mine={mine(note)} />
                  </div>
                  {(canEdit(note) || canDelete(note)) && (
                    <div className="flex gap-2 text-sm">
                      {canEdit(note) && (
                        <button
                          type="button"
                          onClick={() => setDialog({ kind: "edit", note })}
                          className="rounded-full border border-ink/15 bg-white px-3 py-1"
                        >
                          수정
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => setDialog({ kind: "delete", note })}
                        className="rounded-full border border-xred/30 bg-white px-3 py-1 text-xred"
                      >
                        삭제
                      </button>
                    </div>
                  )}
                </li>
              ))}
          </ul>
        )}

        {selected ? (
          <SelectionBar
            note={selected}
            mine={mine(selected)}
            canEdit={canEdit(selected)}
            canDelete={canDelete(selected)}
            onView={() => setDetailId(selected.id)}
            onEdit={() => setDialog({ kind: "edit", note: selected })}
            onDelete={() => setDialog({ kind: "delete", note: selected })}
            onDone={() => setSelectedId(null)}
          />
        ) : (
          !card.locked && (
            <div className="pointer-events-none fixed inset-x-0 bottom-0 z-[9000] flex justify-center p-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
              <button
                type="button"
                onClick={() => setDialog({ kind: "compose" })}
                className="pointer-events-auto rounded-full bg-xred px-7 py-3.5 font-semibold text-white shadow-[0_10px_25px_rgba(142,29,23,0.4)] transition hover:bg-xred-dark"
              >
                ✍️ 인사말 남기기
              </button>
            </div>
          )
        )}

        {toast && (
          <div
            role="status"
            className="animate-fade-up fixed left-1/2 top-4 z-[11000] -translate-x-1/2 rounded-full bg-ink px-5 py-2.5 text-sm text-white shadow-lg"
          >
            {toast}
          </div>
        )}

        {dialog?.kind === "compose" && (
          <ComposeModal
            cardId={id}
            onClose={closeDialog}
            onCreated={(note, editToken) => {
              local.setToken(id, note.id, editToken);
              setTokens(local.getTokens(id));
              setDialog(null);
              setHighlightId(note.id);
              void reload().then(() => {
                requestAnimationFrame(() =>
                  document
                    .getElementById(`note-${note.id}`)
                    ?.scrollIntoView({
                      behavior: "smooth",
                      block: "center",
                      inline: "center",
                    }),
                );
              });
            }}
          />
        )}

        {dialog?.kind === "edit" && (
          <ComposeModal
            cardId={id}
            initial={dialog.note}
            editToken={tokens[dialog.note.id]}
            onClose={closeDialog}
            onSaved={() => {
              setDialog(null);
              setToast("메모를 고쳤어요.");
              void reload();
            }}
          />
        )}

        {dialog?.kind === "delete" && (
          <ConfirmDialog
            title="이 메모를 지울까요?"
            body={
              mine(dialog.note)
                ? "지운 메모는 되돌릴 수 없어요."
                : `${dialog.note.author}님이 쓴 메모예요. 관리자 권한으로 지우며, 되돌릴 수 없어요.`
            }
            confirmLabel="지우기"
            danger
            onConfirm={() => deleteNote(dialog.note)}
            onClose={closeDialog}
          />
        )}

        {dialog?.kind === "settings" && adminKey && (
          <CardSettingsModal
            card={card}
            adminKey={adminKey}
            onClose={closeDialog}
            onSaved={() => {
              setDialog(null);
              setToast("카드 정보를 바꿨어요.");
              void reload();
            }}
          />
        )}

        {dialog?.kind === "lock" && (
          <ConfirmDialog
            title={card.locked ? "작성을 다시 열까요?" : "작성을 마감할까요?"}
            body={
              card.locked
                ? "링크를 가진 사람이 다시 인사말을 남기고 자기 메모를 고칠 수 있어요."
                : "마감하면 새 인사말을 쓸 수 없고, 쓴 사람도 자기 메모를 고치거나 지울 수 없어요. 언제든 다시 열 수 있어요."
            }
            confirmLabel={card.locked ? "다시 열기" : "마감하기"}
            onConfirm={toggleLock}
            onClose={closeDialog}
          />
        )}

        {detail && (
          <NoteDetail note={detail} mine={mine(detail)} onClose={closeDetail} />
        )}
      </main>
    </>
  );
}

function CenterMessage({
  title,
  body,
  children,
}: {
  title: string;
  body?: string;
  children?: React.ReactNode;
}) {
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-3 px-6 py-16 text-center">
      <span className="text-5xl" aria-hidden>
        🎄
      </span>
      <h1 className="font-serif text-2xl font-bold text-xred">{title}</h1>
      {body && (
        <p className="max-w-sm text-sm leading-relaxed text-ink-soft">{body}</p>
      )}
      {children && <div className="mt-3">{children}</div>}
    </main>
  );
}

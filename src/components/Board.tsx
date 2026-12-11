"use client";

import { useLayoutEffect, useRef, useState } from "react";
import { BOARD, type PublicNote } from "@/lib/schema";
import { NoteView } from "./NoteView";

export type Placement = Pick<PublicNote, "x" | "y" | "rotation" | "scale">;

const NOTE_W = BOARD.noteWidth / BOARD.width;
const NOTE_H = BOARD.noteHeight / BOARD.height;
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const round = (v: number, digits: number) => Math.round(v * 10 ** digits) / 10 ** digits;

/** 서버 스키마 범위에 맞추고, 메모가 보드 밖으로 나가지 않게 한다. */
export function clampPlacement(p: Placement): Placement {
  const scale = clamp(p.scale, 0.8, 1.3);
  return {
    scale: round(scale, 3),
    rotation: round(clamp(p.rotation, -15, 15), 1),
    x: round(clamp(p.x, (NOTE_W * scale) / 2, 1 - (NOTE_W * scale) / 2), 4),
    y: round(clamp(p.y, (NOTE_H * scale) / 2, 1 - (NOTE_H * scale) / 2), 4),
  };
}

type BoardProps = {
  notes: PublicNote[];
  myNoteIds: Set<string>;
  highlightId: string | null;
  selectedId: string | null;
  canManipulate: (note: PublicNote) => boolean;
  onNoteClick: (note: PublicNote) => void;
  onBackgroundClick: () => void;
  onCommit: (noteId: string, placement: Placement) => void;
};

export function Board({ notes, myNoteIds, highlightId, selectedId, canManipulate, onNoteClick, onBackgroundClick, onCommit }: BoardProps) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0);

  useLayoutEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    // 보드 전체가 화면 폭에 들어오게 줄인다. 작은 화면에서는 메모를 눌러 크게 읽는다(또는 목록 보기).
    const update = () => setScale(el.clientWidth / BOARD.width);
    update();
    const observer = new ResizeObserver(update);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={wrapRef} className="w-full overflow-hidden rounded-2xl border-2 border-gold/60 shadow-inner">
      <div className="relative" style={{ width: BOARD.width * scale, height: BOARD.height * scale }}>
        <div
          className="board-surface absolute left-0 top-0 origin-top-left"
          style={{ width: BOARD.width, height: BOARD.height, transform: `scale(${scale})`, visibility: scale ? "visible" : "hidden" }}
          onClick={(e) => {
            if (e.target === e.currentTarget) onBackgroundClick();
          }}
        >
          {notes.length === 0 && (
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-3 text-ink-soft">
              <span className="text-7xl" aria-hidden>
                🎄
              </span>
              <p className="font-serif text-3xl">아직 메모가 없어요</p>
              <p className="text-xl">첫 번째 인사를 남겨 주세요!</p>
            </div>
          )}

          {scale > 0 &&
            notes.map((note) => (
              <NoteItem
                key={note.id}
                note={note}
                boardScale={scale}
                mine={myNoteIds.has(note.id)}
                highlight={note.id === highlightId}
                selected={note.id === selectedId}
                manipulable={canManipulate(note)}
                onClick={onNoteClick}
                onCommit={onCommit}
              />
            ))}
        </div>
      </div>
    </div>
  );
}

type Gesture = {
  kind: "move" | "rotate" | "scale";
  pointerId: number;
  startX: number;
  startY: number;
  start: Placement;
  cx: number;
  cy: number;
  startAngle: number;
  startDist: number;
  moved: boolean;
};

function NoteItem({
  note,
  boardScale,
  mine,
  highlight,
  selected,
  manipulable,
  onClick,
  onCommit,
}: {
  note: PublicNote;
  boardScale: number;
  mine: boolean;
  highlight: boolean;
  selected: boolean;
  manipulable: boolean;
  onClick: (note: PublicNote) => void;
  onCommit: (noteId: string, placement: Placement) => void;
}) {
  const elRef = useRef<HTMLDivElement>(null);
  const gesture = useRef<Gesture | null>(null);
  const suppressClick = useRef(false);
  const [live, setLive] = useState<Placement | null>(null);
  const liveRef = useRef<Placement | null>(null);

  const p: Placement = live ?? note;
  const active = selected && manipulable;
  // 핸들은 보드·메모 배율과 상관없이 화면에서 일정한 크기로 보이게 되돌려 키운다.
  const unit = 1 / (boardScale * p.scale);

  function begin(kind: Gesture["kind"], e: React.PointerEvent) {
    if (!active || (e.pointerType === "mouse" && e.button !== 0)) return;
    e.stopPropagation();
    e.preventDefault();
    const rect = elRef.current!.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    gesture.current = {
      kind,
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      start: { x: note.x, y: note.y, rotation: note.rotation, scale: note.scale },
      cx,
      cy,
      startAngle: Math.atan2(e.clientY - cy, e.clientX - cx),
      startDist: Math.max(Math.hypot(e.clientX - cx, e.clientY - cy), 1),
      moved: false,
    };
    (e.currentTarget as Element).setPointerCapture(e.pointerId);
  }

  function onPointerMove(e: React.PointerEvent) {
    const g = gesture.current;
    if (!g || g.pointerId !== e.pointerId) return;
    const dx = e.clientX - g.startX;
    const dy = e.clientY - g.startY;
    if (!g.moved && Math.hypot(dx, dy) < 4) return;
    g.moved = true;
    const next = { ...g.start };
    if (g.kind === "move") {
      next.x = g.start.x + dx / boardScale / BOARD.width;
      next.y = g.start.y + dy / boardScale / BOARD.height;
    } else if (g.kind === "rotate") {
      let delta = Math.atan2(e.clientY - g.cy, e.clientX - g.cx) - g.startAngle;
      if (delta > Math.PI) delta -= 2 * Math.PI;
      if (delta < -Math.PI) delta += 2 * Math.PI;
      next.rotation = g.start.rotation + (delta * 180) / Math.PI;
    } else {
      next.scale = (g.start.scale * Math.hypot(e.clientX - g.cx, e.clientY - g.cy)) / g.startDist;
    }
    const clamped = clampPlacement(next);
    liveRef.current = clamped;
    setLive(clamped);
  }

  function onPointerEnd(e: React.PointerEvent) {
    const g = gesture.current;
    if (!g || g.pointerId !== e.pointerId) return;
    gesture.current = null;
    if (g.moved && liveRef.current) {
      suppressClick.current = true;
      onCommit(note.id, liveRef.current); // 부모가 같은 값을 낙관적으로 들고 있으므로 깜빡이지 않는다.
    }
    liveRef.current = null;
    setLive(null);
  }

  const gestureHandlers = { onPointerMove, onPointerUp: onPointerEnd, onPointerCancel: onPointerEnd };

  return (
    <div
      ref={elRef}
      id={`note-${note.id}`}
      role="button"
      tabIndex={0}
      aria-label={`${note.author}: ${note.body}`}
      aria-pressed={selected}
      onClick={() => {
        if (suppressClick.current) {
          suppressClick.current = false;
          return;
        }
        onClick(note);
      }}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onClick(note);
        }
      }}
      onPointerDown={(e) => begin("move", e)}
      {...gestureHandlers}
      className={`absolute rounded-[3px] outline-none focus-visible:ring-4 focus-visible:ring-xgreen/50 ${
        active ? "cursor-grab touch-none active:cursor-grabbing" : manipulable ? "cursor-pointer" : "cursor-zoom-in"
      }`}
      style={{
        left: p.x * BOARD.width - BOARD.noteWidth / 2,
        top: p.y * BOARD.height - BOARD.noteHeight / 2,
        zIndex: selected ? 100000 : note.z,
        transform: `rotate(${p.rotation}deg) scale(${p.scale})`,
        outline: selected ? `${2 * unit}px dashed var(--color-xgreen)` : undefined,
        outlineOffset: selected ? 6 * unit : undefined,
      }}
    >
      <div key={highlight ? "hl" : "n"} className={highlight ? "animate-note-pop" : ""}>
        <NoteView note={note} mine={mine} />
      </div>

      {active && (
        <>
          {/* 회전 핸들 */}
          <span aria-hidden className="absolute left-1/2 bg-xgreen" style={{ width: 2 * unit, height: 28 * unit, top: -34 * unit, transform: "translateX(-50%)" }} />
          <span
            role="presentation"
            title="돌리기"
            onPointerDown={(e) => begin("rotate", e)}
            {...gestureHandlers}
            className="absolute left-1/2 flex cursor-alias touch-none items-center justify-center rounded-full border-white bg-xgreen text-white shadow"
            style={{ width: 30 * unit, height: 30 * unit, top: -60 * unit, transform: "translateX(-50%)", borderWidth: 2 * unit, fontSize: 18 * unit }}
          >
            ↻
          </span>
          {/* 크기 핸들 */}
          <span
            role="presentation"
            title="크기"
            onPointerDown={(e) => begin("scale", e)}
            {...gestureHandlers}
            className="absolute flex cursor-nwse-resize touch-none items-center justify-center rounded-md border-white bg-xgreen text-white shadow"
            style={{ width: 26 * unit, height: 26 * unit, right: -14 * unit, bottom: -14 * unit, borderWidth: 2 * unit, fontSize: 15 * unit }}
          >
            ⤡
          </span>
        </>
      )}
    </div>
  );
}

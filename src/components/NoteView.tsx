import { NOTE_FONT, NOTE_PALETTE, STICKER_EMOJI, stickerPosition, noteFontSize } from "@/lib/design";
import { BOARD, type PublicNote } from "@/lib/schema";

export type NoteContent = Pick<PublicNote, "author" | "body" | "color" | "font" | "stickers">;

/**
 * 메모 한 장.
 * - board: 보드 위 220×180 고정 크기, 긴 글은 글자 크기를 줄이고 넘치면 흐리게 자른다.
 * - detail: 크게 펼쳐 읽는 형태, 높이 자동.
 * - list: 목록 보기용. detail보다 조금 작고 최소 높이가 없다.
 */
export function NoteView({
  note,
  variant = "board",
  mine = false,
}: {
  note: NoteContent;
  variant?: "board" | "detail" | "list";
  mine?: boolean;
}) {
  const palette = NOTE_PALETTE[note.color];
  const font = NOTE_FONT[note.font];
  const board = variant === "board";
  const list = variant === "list";
  const fontSize = board ? noteFontSize(note.body, note.font) : Math.round((list ? 16 : 18) * font.sizeFactor);

  return (
    <div
      className={`note-shadow relative flex flex-col rounded-[3px] text-left ${board ? "" : "w-full max-w-[420px]"}`}
      style={{
        background: palette.paper,
        color: palette.ink,
        width: board ? BOARD.noteWidth : undefined,
        height: board ? BOARD.noteHeight : undefined,
        minHeight: board || list ? undefined : 260,
        padding: board ? "22px 16px 12px" : list ? "30px 24px 22px" : "40px 32px 24px",
      }}
    >
      {/* 테이프 */}
      <span
        aria-hidden
        className="absolute left-1/2 -translate-x-1/2 rotate-[-2deg]"
        style={{ top: board ? -9 : -12, width: board ? 64 : 96, height: board ? 18 : 24, background: palette.tape }}
      />
      {mine && (
        <span
          className="absolute left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-xgreen font-semibold text-white shadow"
          style={{ bottom: board ? -11 : -13, fontSize: board ? 11 : 12, padding: board ? "1px 8px" : "2px 10px" }}
        >
          내 메모
        </span>
      )}

      <p
        className={`flex-1 whitespace-pre-wrap ${board ? "overflow-hidden" : ""}`}
        style={{
          fontFamily: font.family,
          fontSize,
          lineHeight: note.font === "pen" ? 1.15 : 1.45,
          maskImage: board ? "linear-gradient(to bottom, black 80%, transparent)" : undefined,
        }}
      >
        {note.body}
      </p>
      <p
        className="mt-1 truncate text-right font-semibold"
        style={{ fontFamily: font.family, fontSize: board ? (note.font === "pen" ? 19 : 13) : note.font === "pen" ? 26 : 16 }}
      >
        — {note.author}
      </p>

      {note.stickers.map((s, i) => (
        <span
          key={`${s.id}-${i}`}
          aria-hidden
          className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 select-none"
          style={{
            left: `${stickerPosition(s).x * 100}%`,
            top: `${stickerPosition(s).y * 100}%`,
            fontSize: board ? 30 : 44,
            lineHeight: 1,
            filter: "drop-shadow(0 2px 2px rgba(0,0,0,0.15))",
          }}
        >
          {STICKER_EMOJI[s.id].emoji}
        </span>
      ))}
    </div>
  );
}

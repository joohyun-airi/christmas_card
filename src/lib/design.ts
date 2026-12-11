import type { NoteColor, NoteFont, StickerId } from "./schema";

/** 메모지 색: 배경, 테이프, 이름표 색 */
export const NOTE_PALETTE: Record<
  NoteColor,
  { label: string; paper: string; tape: string; ink: string }
> = {
  cream: {
    label: "크림",
    paper: "#FFF8E8",
    tape: "rgba(201,162,39,0.45)",
    ink: "#3A2A20",
  },
  red: {
    label: "레드",
    paper: "#F8D9D4",
    tape: "rgba(179,38,30,0.35)",
    ink: "#4A1712",
  },
  green: {
    label: "그린",
    paper: "#D8EAD9",
    tape: "rgba(31,93,58,0.35)",
    ink: "#173524",
  },
  gold: {
    label: "골드",
    paper: "#F6E6B4",
    tape: "rgba(179,38,30,0.30)",
    ink: "#3F3110",
  },
  sky: {
    label: "하늘",
    paper: "#DCEAF4",
    tape: "rgba(255,255,255,0.65)",
    ink: "#1C3346",
  },
  pink: {
    label: "핑크",
    paper: "#F9E0EA",
    tape: "rgba(201,162,39,0.40)",
    ink: "#4A1D2E",
  },
};

/** 글꼴: CSS 변수(layout.tsx의 next/font)와 글자 크기 보정 */
export const NOTE_FONT: Record<
  NoteFont,
  { label: string; family: string; sizeFactor: number }
> = {
  pen: { label: "손글씨", family: "var(--font-pen-src)", sizeFactor: 1.3 },
  serif: { label: "명조", family: "var(--font-serif-kr)", sizeFactor: 1 },
  sans: { label: "고딕", family: "var(--font-sans-kr)", sizeFactor: 0.95 },
};

export const STICKER_EMOJI: Record<
  StickerId,
  { emoji: string; label: string }
> = {
  tree: { emoji: "🎄", label: "트리" },
  snowman: { emoji: "⛄", label: "눈사람" },
  gift: { emoji: "🎁", label: "선물" },
  sock: { emoji: "🧦", label: "양말" },
  reindeer: { emoji: "🦌", label: "루돌프" },
  star: { emoji: "⭐", label: "별" },
  bell: { emoji: "🔔", label: "종" },
  candy: { emoji: "🍬", label: "사탕" },
  santa: { emoji: "🎅", label: "산타" },
  snowflake: { emoji: "❄️", label: "눈송이" },
  ribbon: { emoji: "🎀", label: "리본" },
  cookie: { emoji: "🍪", label: "쿠키" },
  candle: { emoji: "🕯️", label: "촛불" },
  mitten: { emoji: "🧤", label: "장갑" },
  sparkles: { emoji: "✨", label: "반짝" },
  glowstar: { emoji: "🌟", label: "빛나는 별" },
};

/**
 * 스티커를 붙이는 기본 자리(메모 안 0~1, 스티커 중심). 추가하는 순서대로 쓴다.
 * 중심을 메모 테두리 위에 두어 스티커의 절반이 바깥으로 나가게 한다: 본문(위 여백 22px)과 이름을 가리지 않는다.
 */
export const STICKER_SPOTS = [
  { x: 0.97, y: 0.0 }, // 오른쪽 위 모서리
  { x: 0.03, y: 1.0 }, // 왼쪽 아래 모서리
  { x: 0.03, y: 0.0 }, // 왼쪽 위 모서리
] as const;

/** 본문 길이에 맞춰 글자 크기를 줄여 220×180 메모에 최대한 들어가게 한다. */
export function noteFontSize(body: string, font: NoteFont) {
  const len = [...body].length + (body.match(/\n/g)?.length ?? 0) * 12;
  const base =
    len <= 30 ? 21 : len <= 70 ? 17 : len <= 130 ? 14 : len <= 200 ? 12 : 10.5;
  return Math.round(base * NOTE_FONT[font].sizeFactor * 10) / 10;
}

/** 예전 기본 자리(메모 안쪽): 이미 저장된 메모의 스티커가 글자를 가리지 않게 새 자리로 옮겨 그린다. */
const LEGACY_STICKER_SPOTS = [
  { x: 0.94, y: 0.06 },
  { x: 0.06, y: 0.94 },
  { x: 0.06, y: 0.07 },
] as const;

export function stickerPosition(s: { x: number; y: number }) {
  const legacy = LEGACY_STICKER_SPOTS.findIndex(
    (p) => Math.abs(p.x - s.x) < 0.005 && Math.abs(p.y - s.y) < 0.005,
  );
  return legacy >= 0 ? STICKER_SPOTS[legacy] : s;
}

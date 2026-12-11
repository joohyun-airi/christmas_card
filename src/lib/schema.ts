import { z } from "zod";

/** 클라이언트와 서버가 함께 쓰는 상수와 입력 스키마 */

export const LIMITS = {
  cardTitle: 40,
  cardRecipient: 30,
  cardCover: 80,
  author: 20,
  body: 300,
  stickersPerNote: 3,
  notesPerCard: 200,
} as const;

export const NOTE_COLORS = ["cream", "red", "green", "gold", "sky", "pink"] as const;
export const NOTE_FONTS = ["pen", "serif", "sans"] as const;
export const STICKERS = [
  "tree",
  "snowman",
  "gift",
  "sock",
  "reindeer",
  "star",
  "bell",
  "candy",
  "santa",
  "snowflake",
  "ribbon",
  "cookie",
  "candle",
  "mitten",
  "sparkles",
  "glowstar",
] as const;

export type NoteColor = (typeof NOTE_COLORS)[number];
export type NoteFont = (typeof NOTE_FONTS)[number];
export type StickerId = (typeof STICKERS)[number];

/** 보드 논리 크기와 메모 기본 크기(px). 좌표는 보드 대비 0~1 비율로 저장한다. */
export const BOARD = { width: 1600, height: 1000, noteWidth: 220, noteHeight: 180 } as const;

const text = (max: number) => z.string().trim().min(1).max(max);
const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .optional()
    .transform((v) => (v ? v : undefined));

const unit = z.number().finite().min(0).max(1);

export const stickerSchema = z.object({
  id: z.enum(STICKERS),
  x: unit,
  y: unit,
});

export const createCardSchema = z.object({
  title: text(LIMITS.cardTitle),
  recipient: optionalText(LIMITS.cardRecipient),
  coverMessage: optionalText(LIMITS.cardCover),
});

export const updateCardSchema = z
  .object({
    title: text(LIMITS.cardTitle),
    recipient: z.string().trim().max(LIMITS.cardRecipient),
    coverMessage: z.string().trim().max(LIMITS.cardCover),
    locked: z.boolean(),
  })
  .partial()
  .refine((v) => Object.keys(v).length > 0, "바꿀 항목이 없습니다.");

const placement = {
  x: unit,
  y: unit,
  rotation: z.number().finite().min(-15).max(15),
  scale: z.number().finite().min(0.8).max(1.3),
};

const content = {
  author: text(LIMITS.author),
  body: text(LIMITS.body),
  color: z.enum(NOTE_COLORS),
  font: z.enum(NOTE_FONTS),
  stickers: z.array(stickerSchema).max(LIMITS.stickersPerNote),
};

export const createNoteSchema = z.object({
  ...content,
  // 위치를 주지 않으면 서버가 빈 자리를 찾아 배치한다.
  x: placement.x.optional(),
  y: placement.y.optional(),
  rotation: placement.rotation.optional(),
  scale: placement.scale.optional(),
});

export const NOTE_PLACEMENT_FIELDS = ["x", "y", "rotation", "scale"] as const;

export const updateNoteSchema = z
  .object({ ...content, ...placement })
  .partial()
  .refine((v) => Object.keys(v).length > 0, "바꿀 항목이 없습니다.");

export type CreateCardInput = z.infer<typeof createCardSchema>;
export type UpdateCardInput = z.infer<typeof updateCardSchema>;
export type CreateNoteInput = z.infer<typeof createNoteSchema>;
export type UpdateNoteInput = z.infer<typeof updateNoteSchema>;

/** API가 내보내는 공개 형태 */
export type PublicCard = {
  id: string;
  title: string;
  recipient?: string;
  coverMessage?: string;
  locked: boolean;
  createdAt: string;
};

export type PublicNote = {
  id: string;
  author: string;
  body: string;
  color: NoteColor;
  font: NoteFont;
  stickers: z.infer<typeof stickerSchema>[];
  x: number;
  y: number;
  rotation: number;
  scale: number;
  z: number;
  createdAt: string;
  updatedAt: string;
};

export type CardResponse = {
  card: PublicCard;
  notes: PublicNote[];
  ver: number;
  isAdmin: boolean;
};

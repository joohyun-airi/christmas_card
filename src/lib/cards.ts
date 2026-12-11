import "server-only";
import { ApiError, forbidden, notFound } from "./http";
import {
  BOARD,
  LIMITS,
  NOTE_PLACEMENT_FIELDS,
  type CardResponse,
  type CreateCardInput,
  type CreateNoteInput,
  type PublicCard,
  type PublicNote,
  type UpdateCardInput,
  type UpdateNoteInput,
} from "./schema";
import { getStore } from "./store";
import { ID_PATTERN, matchesHash, newCardId, newNoteId, newSecret, sha256 } from "./tokens";

/** 카드는 만든 날로부터 90일 뒤 메모와 함께 자동 삭제된다. */
const RETENTION_DAYS = 90;

type StoredCard = PublicCard & { adminKeyHash: string };
type StoredNote = PublicNote & { editTokenHash: string };

export type Credentials = { adminKey?: string | null; editToken?: string | null };

const keys = {
  card: (id: string) => `card:${id}`,
  notes: (id: string) => `card:${id}:notes`,
  ver: (id: string) => `card:${id}:ver`,
};

function expiresAt(card: StoredCard) {
  return Math.floor(Date.parse(card.createdAt) / 1000) + RETENTION_DAYS * 24 * 3600;
}

function toPublicCard(stored: StoredCard): PublicCard {
  const card: Partial<StoredCard> = { ...stored };
  delete card.adminKeyHash;
  return card as PublicCard;
}

function toPublicNote(stored: StoredNote): PublicNote {
  const note: Partial<StoredNote> = { ...stored };
  delete note.editTokenHash;
  return note as PublicNote;
}

/** 변경을 알리고(ver +1) 모든 키의 만료 시각을 카드 기준으로 맞춘다. */
async function bump(card: StoredCard) {
  const store = getStore();
  const ver = await store.incr(keys.ver(card.id));
  const at = expiresAt(card);
  await Promise.all([
    store.expireAt(keys.card(card.id), at),
    store.expireAt(keys.notes(card.id), at),
    store.expireAt(keys.ver(card.id), at),
  ]);
  return ver;
}

async function loadCard(id: string): Promise<StoredCard> {
  if (!ID_PATTERN.test(id)) throw notFound();
  const card = await getStore().get<StoredCard>(keys.card(id));
  if (!card) throw notFound();
  return card;
}

async function loadNote(cardId: string, noteId: string): Promise<StoredNote> {
  if (!ID_PATTERN.test(noteId)) throw new ApiError(404, "not_found", "메모를 찾을 수 없어요.");
  const note = await getStore().hget<StoredNote>(keys.notes(cardId), noteId);
  if (!note) throw new ApiError(404, "not_found", "메모를 찾을 수 없어요.");
  return note;
}

const isAdmin = (card: StoredCard, creds: Credentials) => matchesHash(creds.adminKey, card.adminKeyHash);

// ─── 카드 ────────────────────────────────────────────────────────────────

export async function createCard(input: CreateCardInput) {
  const adminKey = newSecret();
  const card: StoredCard = {
    id: newCardId(),
    title: input.title,
    recipient: input.recipient,
    coverMessage: input.coverMessage,
    locked: false,
    createdAt: new Date().toISOString(),
    adminKeyHash: sha256(adminKey),
  };
  await getStore().set(keys.card(card.id), card);
  await bump(card);
  return { card: toPublicCard(card), adminKey };
}

export async function getCardView(id: string, creds: Credentials): Promise<CardResponse> {
  const card = await loadCard(id);
  const store = getStore();
  const [notes, ver] = await Promise.all([
    store.hgetall<StoredNote>(keys.notes(id)),
    store.get<number>(keys.ver(id)),
  ]);
  return {
    card: toPublicCard(card),
    notes: Object.values(notes)
      .map(toPublicNote)
      .sort((a, b) => a.z - b.z),
    ver: ver ?? 0,
    isAdmin: isAdmin(card, creds),
  };
}

/** 폴링용: Redis 명령 1회로 버전 숫자만 읽는다. 키가 없으면 카드도 없다. */
export async function getVersion(id: string) {
  if (!ID_PATTERN.test(id)) throw notFound();
  const ver = await getStore().get<number>(keys.ver(id));
  if (ver === null) throw notFound();
  return ver;
}

export async function updateCard(id: string, input: UpdateCardInput, creds: Credentials) {
  const card = await loadCard(id);
  if (!isAdmin(card, creds)) throw forbidden("관리자 링크로 들어와야 카드를 고칠 수 있어요.");
  const next: StoredCard = {
    ...card,
    ...input,
    recipient: input.recipient === undefined ? card.recipient : input.recipient || undefined,
    coverMessage: input.coverMessage === undefined ? card.coverMessage : input.coverMessage || undefined,
  };
  await getStore().set(keys.card(id), next);
  const ver = await bump(next);
  return { card: toPublicCard(next), ver };
}

// ─── 메모 ────────────────────────────────────────────────────────────────

const NOTE_W = BOARD.noteWidth / BOARD.width;
const NOTE_H = BOARD.noteHeight / BOARD.height;

function overlap(ax: number, ay: number, as: number, b: PublicNote) {
  const dx = Math.min(ax + (NOTE_W * as) / 2, b.x + (NOTE_W * b.scale) / 2) - Math.max(ax - (NOTE_W * as) / 2, b.x - (NOTE_W * b.scale) / 2);
  const dy = Math.min(ay + (NOTE_H * as) / 2, b.y + (NOTE_H * b.scale) / 2) - Math.max(ay - (NOTE_H * as) / 2, b.y - (NOTE_H * b.scale) / 2);
  return dx > 0 && dy > 0 ? dx * dy : 0;
}

/** 기존 메모와 가장 덜 겹치는 자리(메모 중심, 0~1)를 고른다. 동점이면 무작위. */
export function findSpot(notes: PublicNote[], scale = 1) {
  const marginX = (NOTE_W * scale) / 2 + 0.01;
  const marginY = (NOTE_H * scale) / 2 + 0.02;
  const candidates: { x: number; y: number; cost: number }[] = [];
  for (let x = marginX; x <= 1 - marginX + 1e-9; x += 0.04) {
    for (let y = marginY; y <= 1 - marginY + 1e-9; y += 0.05) {
      const cost = notes.reduce((sum, n) => sum + overlap(x, y, scale, n), 0);
      candidates.push({ x, y, cost });
    }
  }
  const best = Math.min(...candidates.map((c) => c.cost));
  const pool = candidates.filter((c) => c.cost <= best + 1e-6);
  const pick = pool[Math.floor(Math.random() * pool.length)];
  const jitter = () => (Math.random() - 0.5) * 0.01;
  return {
    x: round(clamp(pick.x + jitter(), marginX, 1 - marginX)),
    y: round(clamp(pick.y + jitter(), marginY, 1 - marginY)),
  };
}

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const round = (v: number, digits = 4) => Math.round(v * 10 ** digits) / 10 ** digits;

export async function createNote(cardId: string, input: CreateNoteInput) {
  const card = await loadCard(cardId);
  if (card.locked) throw new ApiError(403, "locked", "작성이 마감된 카드예요.");

  const store = getStore();
  const existing = Object.values(await store.hgetall<StoredNote>(keys.notes(cardId)));
  if (existing.length >= LIMITS.notesPerCard) {
    throw new ApiError(409, "card_full", `카드 하나에는 메모를 ${LIMITS.notesPerCard}개까지 붙일 수 있어요.`);
  }

  const scale = input.scale ?? 1;
  const spot = input.x !== undefined && input.y !== undefined ? { x: input.x, y: input.y } : findSpot(existing, scale);
  const editToken = newSecret();
  const now = new Date().toISOString();
  const note: StoredNote = {
    id: newNoteId(),
    author: input.author,
    body: input.body,
    color: input.color,
    font: input.font,
    stickers: input.stickers,
    x: spot.x,
    y: spot.y,
    rotation: input.rotation ?? round((Math.random() - 0.5) * 12, 1),
    scale,
    z: existing.reduce((max, n) => Math.max(max, n.z), 0) + 1,
    createdAt: now,
    updatedAt: now,
    editTokenHash: sha256(editToken),
  };
  await store.hset(keys.notes(cardId), note.id, note);
  const ver = await bump(card);
  return { note: toPublicNote(note), editToken, ver };
}

/**
 * 작성자(작성 토큰)는 자기 메모의 모든 항목을, 관리자는 위치·회전·크기만 바꿀 수 있다.
 * 마감된 카드는 관리자만 손댈 수 있다.
 */
export async function updateNote(cardId: string, noteId: string, input: UpdateNoteInput, creds: Credentials) {
  const card = await loadCard(cardId);
  const note = await loadNote(cardId, noteId);
  const owner = matchesHash(creds.editToken, note.editTokenHash);
  const admin = isAdmin(card, creds);

  if (!owner && !admin) throw forbidden("내가 쓴 메모만 고칠 수 있어요.");
  if (!owner) {
    const contentFields = Object.keys(input).filter((k) => !(NOTE_PLACEMENT_FIELDS as readonly string[]).includes(k));
    if (contentFields.length > 0) throw forbidden("관리자는 메모 위치만 바꿀 수 있어요.");
  }
  if (card.locked && !admin) throw new ApiError(403, "locked", "작성이 마감된 카드예요.");

  const store = getStore();
  const moved = NOTE_PLACEMENT_FIELDS.some((k) => input[k] !== undefined);
  let z = note.z;
  if (moved) {
    const all = Object.values(await store.hgetall<StoredNote>(keys.notes(cardId)));
    const top = all.reduce((max, n) => Math.max(max, n.z), 0);
    if (note.z < top) z = top + 1;
  }

  const next: StoredNote = { ...note, ...input, z, updatedAt: new Date().toISOString() };
  await store.hset(keys.notes(cardId), noteId, next);
  const ver = await bump(card);
  return { note: toPublicNote(next), ver };
}

export async function deleteNote(cardId: string, noteId: string, creds: Credentials) {
  const card = await loadCard(cardId);
  const note = await loadNote(cardId, noteId);
  const owner = matchesHash(creds.editToken, note.editTokenHash);
  const admin = isAdmin(card, creds);

  if (!owner && !admin) throw forbidden("내가 쓴 메모만 지울 수 있어요.");
  if (card.locked && !admin) throw new ApiError(403, "locked", "작성이 마감된 카드예요.");

  await getStore().hdel(keys.notes(cardId), noteId);
  await bump(card);
}

export function credentialsFrom(request: Request): Credentials {
  return {
    adminKey: request.headers.get("x-admin-key"),
    editToken: request.headers.get("x-edit-token"),
  };
}

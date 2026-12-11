import "server-only";
import { createHash, timingSafeEqual } from "node:crypto";
import { customAlphabet } from "nanoid";

const BASE62 = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz";

/** 카드 ID 12자 ≈ 71비트: 링크를 모르면 찾을 수 없게 한다. */
export const newCardId = customAlphabet(BASE62, 12);
export const newNoteId = customAlphabet(BASE62, 10);
/** 관리자 키·작성 토큰 24자 ≈ 143비트 */
export const newSecret = customAlphabet(BASE62, 24);

export const ID_PATTERN = /^[0-9A-Za-z]{10,12}$/;

export function sha256(value: string) {
  return createHash("sha256").update(value).digest("hex");
}

/** 평문 비밀값이 저장된 해시와 같은지 상수 시간으로 비교한다. */
export function matchesHash(secret: string | null | undefined, hash: string) {
  if (!secret || secret.length > 64) return false;
  const a = Buffer.from(sha256(secret), "hex");
  const b = Buffer.from(hash, "hex");
  return a.length === b.length && timingSafeEqual(a, b);
}

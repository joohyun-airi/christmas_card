import "server-only";
import { ApiError } from "./http";
import { getStore } from "./store";

type Rule = { name: string; limit: number; windowSeconds: number; message: string };

// 한도는 IP 단위다. 사무실은 수십 명이 한 IP로 나가므로, 한 번에 다 같이 써도 막히지 않을 만큼 넉넉하게 잡는다.
// 메모 폭주는 카드당 메모 200개 상한이 함께 막아 준다.
export const RULES = {
  createCard: { name: "card", limit: 20, windowSeconds: 3600, message: "카드는 한 시간에 20개까지 만들 수 있어요." },
  createNote: { name: "note", limit: 60, windowSeconds: 60, message: "지금 쓰는 사람이 많아요. 잠시 후 다시 써 주세요." },
  mutate: { name: "mutate", limit: 600, windowSeconds: 60, message: "요청이 너무 많아요. 잠시 후 다시 시도해 주세요." },
} satisfies Record<string, Rule>;

/** 고정 창(fixed window) 카운터. 한도를 넘으면 429를 던진다. 카운터는 창이 끝나면 사라진다. */
export async function enforceRateLimit(rule: Rule, client: string) {
  const window = Math.floor(Date.now() / 1000 / rule.windowSeconds);
  const key = `rl:${rule.name}:${client}:${window}`;
  const store = getStore();
  const count = await store.incr(key);
  if (count === 1) await store.expire(key, rule.windowSeconds);
  if (count > rule.limit) {
    const retryAfter = rule.windowSeconds - (Math.floor(Date.now() / 1000) % rule.windowSeconds);
    throw new ApiError(429, "rate_limited", rule.message, undefined, { "Retry-After": String(retryAfter) });
  }
}

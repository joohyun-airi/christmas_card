import { createCard } from "@/lib/cards";
import { clientKey, handle, ok, readJson } from "@/lib/http";
import { enforceRateLimit, RULES } from "@/lib/ratelimit";
import { createCardSchema } from "@/lib/schema";

/** 카드 만들기 → 공유용 카드 ID와 관리자 키(이번 한 번만 보여 줌) */
export const POST = handle(async (request: Request) => {
  await enforceRateLimit(RULES.createCard, clientKey(request));
  const input = await readJson(request, createCardSchema);
  const { card, adminKey } = await createCard(input);
  return ok({ card, adminKey }, 201);
});

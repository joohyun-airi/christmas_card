import { connection, type NextRequest } from "next/server";
import { credentialsFrom, getCardView, updateCard } from "@/lib/cards";
import { clientKey, handle, ok, readJson } from "@/lib/http";
import { enforceRateLimit, RULES } from "@/lib/ratelimit";
import { updateCardSchema } from "@/lib/schema";

/** 카드 + 메모 전체 + 버전. X-Admin-Key가 맞으면 isAdmin: true */
export const GET = handle(async (request: NextRequest, ctx: RouteContext<"/api/cards/[id]">) => {
  await connection();
  const { id } = await ctx.params;
  return ok(await getCardView(id, credentialsFrom(request)));
});

/** 관리자: 제목·받는 대상·표지 문구 수정, 작성 마감(locked) */
export const PATCH = handle(async (request: NextRequest, ctx: RouteContext<"/api/cards/[id]">) => {
  const { id } = await ctx.params;
  await enforceRateLimit(RULES.mutate, clientKey(request));
  const input = await readJson(request, updateCardSchema);
  return ok(await updateCard(id, input, credentialsFrom(request)));
});

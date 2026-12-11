import type { NextRequest } from "next/server";
import { createNote } from "@/lib/cards";
import { clientKey, handle, ok, readJson } from "@/lib/http";
import { enforceRateLimit, RULES } from "@/lib/ratelimit";
import { createNoteSchema } from "@/lib/schema";

/** 메모 붙이기 → 메모와 작성 토큰(브라우저에 보관해 본인 수정·삭제에 사용) */
export const POST = handle(async (request: NextRequest, ctx: RouteContext<"/api/cards/[id]/notes">) => {
  const { id } = await ctx.params;
  await enforceRateLimit(RULES.createNote, clientKey(request));
  const input = await readJson(request, createNoteSchema);
  return ok(await createNote(id, input), 201);
});

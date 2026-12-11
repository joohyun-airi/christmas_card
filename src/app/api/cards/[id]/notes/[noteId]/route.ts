import type { NextRequest } from "next/server";
import { credentialsFrom, deleteNote, updateNote } from "@/lib/cards";
import { clientKey, handle, noContent, ok, readJson } from "@/lib/http";
import { enforceRateLimit, RULES } from "@/lib/ratelimit";
import { updateNoteSchema } from "@/lib/schema";

type Ctx = RouteContext<"/api/cards/[id]/notes/[noteId]">;

/** 작성자(X-Edit-Token): 모든 항목 / 관리자(X-Admin-Key): 위치·회전·크기만 */
export const PATCH = handle(async (request: NextRequest, ctx: Ctx) => {
  const { id, noteId } = await ctx.params;
  await enforceRateLimit(RULES.mutate, clientKey(request));
  const input = await readJson(request, updateNoteSchema);
  return ok(await updateNote(id, noteId, input, credentialsFrom(request)));
});

/** 작성자 또는 관리자 */
export const DELETE = handle(async (request: NextRequest, ctx: Ctx) => {
  const { id, noteId } = await ctx.params;
  await enforceRateLimit(RULES.mutate, clientKey(request));
  await deleteNote(id, noteId, credentialsFrom(request));
  return noContent();
});

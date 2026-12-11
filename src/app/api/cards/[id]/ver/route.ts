import { connection, type NextRequest } from "next/server";
import { getVersion } from "@/lib/cards";
import { handle, ok } from "@/lib/http";

/** 5초 폴링용. 숫자가 바뀌었을 때만 클라이언트가 카드 전체를 다시 받는다. */
export const GET = handle(async (_request: NextRequest, ctx: RouteContext<"/api/cards/[id]/ver">) => {
  await connection();
  const { id } = await ctx.params;
  return ok({ ver: await getVersion(id) });
});

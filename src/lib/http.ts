import "server-only";
import type { z } from "zod";
import { sha256 } from "./tokens";

const NO_STORE = { "Cache-Control": "no-store" };

export function ok<T>(data: T, status = 200) {
  return Response.json(data, { status, headers: NO_STORE });
}

export function noContent() {
  return new Response(null, { status: 204, headers: NO_STORE });
}

export type ErrorCode =
  | "bad_request"
  | "invalid_input"
  | "forbidden"
  | "not_found"
  | "locked"
  | "card_full"
  | "rate_limited"
  | "server_error";

export class ApiError extends Error {
  constructor(
    public status: number,
    public code: ErrorCode,
    message: string,
    public details?: unknown,
    public headers?: Record<string, string>,
  ) {
    super(message);
  }
}

export const notFound = () => new ApiError(404, "not_found", "카드를 찾을 수 없어요.");
export const forbidden = (message = "권한이 없어요.") => new ApiError(403, "forbidden", message);

/** 핸들러를 감싸 ApiError와 예기치 못한 오류를 같은 JSON 형식으로 바꾼다. */
export function handle<A extends unknown[]>(fn: (...args: A) => Promise<Response>) {
  return async (...args: A): Promise<Response> => {
    try {
      return await fn(...args);
    } catch (err) {
      if (err instanceof ApiError) {
        return Response.json(
          { error: { code: err.code, message: err.message, details: err.details } },
          { status: err.status, headers: { ...NO_STORE, ...err.headers } },
        );
      }
      console.error(err);
      return Response.json(
        { error: { code: "server_error", message: "잠시 후 다시 시도해 주세요." } },
        { status: 500, headers: NO_STORE },
      );
    }
  };
}

const MAX_BODY_BYTES = 8 * 1024;

/** JSON 본문을 읽고 스키마로 검증한다. 크기·형식이 틀리면 400. */
export async function readJson<S extends z.ZodType>(request: Request, schema: S): Promise<z.output<S>> {
  const raw = await request.text();
  if (raw.length > MAX_BODY_BYTES) {
    throw new ApiError(413, "bad_request", "요청이 너무 커요.");
  }
  let data: unknown;
  try {
    data = JSON.parse(raw || "{}");
  } catch {
    throw new ApiError(400, "bad_request", "JSON 형식이 아니에요.");
  }
  const parsed = schema.safeParse(data);
  if (!parsed.success) {
    throw new ApiError(
      400,
      "invalid_input",
      "입력값을 확인해 주세요.",
      parsed.error.issues.map((i) => ({ path: i.path.join("."), message: i.message })),
    );
  }
  return parsed.data;
}

/** 속도 제한용 클라이언트 식별자. IP 원문은 저장하지 않고 해시 앞부분만 쓴다. */
/**
 * 속도 제한용 접속자 키(IP를 해시해 16자만 쓴다. IP 원문은 저장하지 않는다).
 * Vercel은 x-vercel-forwarded-for·x-real-ip·x-forwarded-for를 실제 접속 IP로 덮어쓰므로 사용자가 바꿀 수 없다.
 * 그 밖의 환경(로컬 등)에서는 x-forwarded-for의 첫 값을 쓴다.
 */
export function clientKey(request: Request) {
  const h = request.headers;
  const ip =
    h.get("x-vercel-forwarded-for")?.split(",")[0]?.trim() ||
    h.get("x-real-ip")?.trim() ||
    h.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    "local";
  return sha256(ip).slice(0, 16);
}

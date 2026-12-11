import type {
  CardResponse,
  CreateCardInput,
  CreateNoteInput,
  PublicCard,
  PublicNote,
  UpdateCardInput,
  UpdateNoteInput,
} from "@/lib/schema";

export class ClientApiError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
  ) {
    super(message);
  }
}

type Auth = { adminKey?: string | null; editToken?: string | null };

async function request<T>(method: string, path: string, body?: unknown, auth: Auth = {}): Promise<T> {
  const headers: Record<string, string> = {};
  if (body !== undefined) headers["content-type"] = "application/json";
  if (auth.adminKey) headers["x-admin-key"] = auth.adminKey;
  if (auth.editToken) headers["x-edit-token"] = auth.editToken;

  let res: Response;
  try {
    res = await fetch(path, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
      cache: "no-store",
    });
  } catch {
    throw new ClientApiError(0, "network", "인터넷 연결을 확인해 주세요.");
  }
  if (res.status === 204) return undefined as T;
  const data = await res.json().catch(() => null);
  if (!res.ok) {
    throw new ClientApiError(
      res.status,
      data?.error?.code ?? "unknown",
      data?.error?.message ?? "잠시 후 다시 시도해 주세요.",
    );
  }
  return data as T;
}

const card = (id: string) => `/api/cards/${encodeURIComponent(id)}`;

export const api = {
  createCard: (input: CreateCardInput) =>
    request<{ card: PublicCard; adminKey: string }>("POST", "/api/cards", input),
  getCard: (id: string, adminKey?: string | null) => request<CardResponse>("GET", card(id), undefined, { adminKey }),
  getVersion: (id: string) => request<{ ver: number }>("GET", `${card(id)}/ver`),
  updateCard: (id: string, input: UpdateCardInput, adminKey: string) =>
    request<{ card: PublicCard; ver: number }>("PATCH", card(id), input, { adminKey }),
  createNote: (id: string, input: CreateNoteInput) =>
    request<{ note: PublicNote; editToken: string; ver: number }>("POST", `${card(id)}/notes`, input),
  updateNote: (id: string, noteId: string, input: UpdateNoteInput, auth: Auth) =>
    request<{ note: PublicNote; ver: number }>("PATCH", `${card(id)}/notes/${encodeURIComponent(noteId)}`, input, auth),
  deleteNote: (id: string, noteId: string, auth: Auth) =>
    request<void>("DELETE", `${card(id)}/notes/${encodeURIComponent(noteId)}`, undefined, auth),
};

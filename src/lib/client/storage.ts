/** 브라우저 localStorage 헬퍼. 개인 기기에만 남는 값(닉네임, 작성 토큰, 관리자 키)을 다룬다. */

const KEY = {
  nickname: "xmas:nickname",
  tokens: (cardId: string) => `xmas:${cardId}:tokens`,
  admin: (cardId: string) => `xmas:${cardId}:admin`,
  opened: (cardId: string) => `xmas:${cardId}:opened`,
};

function read(key: string, storage: Storage | undefined = globalThis.localStorage): string | null {
  try {
    return storage?.getItem(key) ?? null;
  } catch {
    return null; // 사생활 보호 모드 등
  }
}

function write(key: string, value: string | null, storage: Storage | undefined = globalThis.localStorage) {
  try {
    if (value === null) storage?.removeItem(key);
    else storage?.setItem(key, value);
  } catch {
    /* 저장할 수 없으면 조용히 넘어간다 */
  }
}

export const local = {
  getNickname: () => read(KEY.nickname) ?? "",
  setNickname: (name: string) => write(KEY.nickname, name),

  getTokens(cardId: string): Record<string, string> {
    try {
      return JSON.parse(read(KEY.tokens(cardId)) ?? "{}");
    } catch {
      return {};
    }
  },
  setToken(cardId: string, noteId: string, token: string) {
    write(KEY.tokens(cardId), JSON.stringify({ ...local.getTokens(cardId), [noteId]: token }));
  },
  removeToken(cardId: string, noteId: string) {
    const tokens = local.getTokens(cardId);
    delete tokens[noteId];
    write(KEY.tokens(cardId), JSON.stringify(tokens));
  },

  getAdminKey: (cardId: string) => read(KEY.admin(cardId)),
  setAdminKey: (cardId: string, key: string | null) => write(KEY.admin(cardId), key),

  /** 같은 탭 세션에서 이미 표지를 열었으면 다시 보여 주지 않는다. */
  wasOpened: (cardId: string) => read(KEY.opened(cardId), globalThis.sessionStorage) === "1",
  markOpened: (cardId: string) => write(KEY.opened(cardId), "1", globalThis.sessionStorage),
};

/** URL 해시 `#admin=KEY` 를 읽어 저장하고 주소창에서 지운다. */
export function captureAdminKeyFromHash(cardId: string) {
  const match = window.location.hash.match(/admin=([0-9A-Za-z]{24})/);
  if (!match) return;
  local.setAdminKey(cardId, match[1]);
  history.replaceState(null, "", window.location.pathname + window.location.search);
}

export async function copyText(text: string) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const el = document.createElement("textarea");
    el.value = text;
    el.style.position = "fixed";
    el.style.opacity = "0";
    document.body.appendChild(el);
    el.select();
    const ok = document.execCommand("copy");
    el.remove();
    return ok;
  }
}

"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { api, ClientApiError } from "@/lib/client/api";
import { captureAdminKeyFromHash, local } from "@/lib/client/storage";
import type { CardResponse } from "@/lib/schema";

const POLL_MS = 5000;

export type CardState =
  | { status: "loading" }
  | { status: "ready"; data: CardResponse }
  | { status: "notfound" }
  | { status: "error"; message: string };

/**
 * 카드 데이터를 불러오고 5초마다 버전만 확인해, 바뀌었을 때만 전체를 다시 받는다.
 * 탭이 숨겨져 있으면 확인하지 않고, 다시 보이면 바로 확인한다.
 */
export function useCard(id: string) {
  const [state, setState] = useState<CardState>({ status: "loading" });
  const verRef = useRef<number | null>(null);

  const load = useCallback(async () => {
    try {
      const data = await api.getCard(id, local.getAdminKey(id));
      verRef.current = data.ver;
      setState({ status: "ready", data });
    } catch (err) {
      if (err instanceof ClientApiError && err.status === 404) {
        setState({ status: "notfound" });
      } else {
        const message = err instanceof ClientApiError ? err.message : "카드를 불러오지 못했어요.";
        // 이미 보고 있던 카드가 있으면 그대로 두고 다음 폴링에서 다시 시도한다.
        setState((prev) => (prev.status === "ready" ? prev : { status: "error", message }));
      }
    }
  }, [id]);

  useEffect(() => {
    captureAdminKeyFromHash(id);
    // load()는 네트워크 응답(await) 뒤에만 상태를 바꾼다: 외부 시스템 구독과 같은 패턴.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load();
    // 카드를 보던 중에 관리자 링크(#admin=…)를 붙여 넣어도 바로 관리자로 바뀌게 한다.
    const onHash = () => {
      if (!window.location.hash.includes("admin=")) return;
      captureAdminKeyFromHash(id);
      void load();
    };
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, [id, load]);

  useEffect(() => {
    let checking = false;
    const check = async () => {
      if (checking || document.visibilityState !== "visible") return;
      checking = true;
      try {
        const { ver } = await api.getVersion(id);
        if (ver !== verRef.current) await load();
      } catch {
        /* 다음 주기에 다시 */
      } finally {
        checking = false;
      }
    };
    const timer = setInterval(check, POLL_MS);
    const onVisible = () => {
      if (document.visibilityState === "visible") void check();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [id, load]);

  return { state, reload: load };
}

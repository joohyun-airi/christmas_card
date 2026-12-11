"use client";

import { useEffect, useRef, useState } from "react";
import { CarolPlayer } from "@/lib/client/carol";
import { Snow } from "./Snow";

const SNOW_KEY = "xmas:snow";

/** 오른쪽 위 고정 버튼: 눈 켜기/끄기, 캐롤 재생/정지. 눈은 기본으로 켜고(움직임 줄이기 설정이면 끔), 캐롤은 기본 정지. */
export function AmbienceControls() {
  const [snow, setSnow] = useState(false);
  const [music, setMusic] = useState(false);
  const player = useRef<CarolPlayer | null>(null);

  useEffect(() => {
    let saved: string | null = null;
    try {
      saved = localStorage.getItem(SNOW_KEY);
    } catch {}
    const reduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- 브라우저 설정은 마운트 뒤에만 읽을 수 있다
    setSnow(saved === null ? !reduced : saved === "1");
    return () => player.current?.dispose();
  }, []);

  function toggleSnow() {
    const next = !snow;
    setSnow(next);
    try {
      localStorage.setItem(SNOW_KEY, next ? "1" : "0");
    } catch {}
  }

  async function toggleMusic() {
    player.current ??= new CarolPlayer();
    if (player.current.playing) {
      player.current.stop();
      setMusic(false);
    } else {
      try {
        await player.current.start();
        setMusic(true);
      } catch {
        setMusic(false);
      }
    }
  }

  const btn =
    "flex h-10 w-10 items-center justify-center rounded-full border text-lg shadow-sm backdrop-blur transition hover:scale-105";
  return (
    <>
      {snow && <Snow />}
      <div className="fixed right-3 top-3 z-[9500] flex gap-2">
        <button
          type="button"
          onClick={toggleSnow}
          aria-pressed={snow}
          aria-label={snow ? "눈 내리기 끄기" : "눈 내리기 켜기"}
          title={snow ? "눈 끄기" : "눈 켜기"}
          className={`${btn} ${snow ? "border-xgreen/40 bg-white/90 text-xgreen" : "border-ink/15 bg-white/60 text-ink-soft opacity-70"}`}
        >
          ❄
        </button>
        <button
          type="button"
          onClick={() => void toggleMusic()}
          aria-pressed={music}
          aria-label={music ? "캐롤 끄기" : "캐롤 듣기"}
          title={music ? "캐롤 끄기" : "캐롤 듣기"}
          className={`${btn} ${music ? "border-xred/40 bg-xred text-white" : "border-ink/15 bg-white/60 text-ink-soft"}`}
        >
          {music ? "♫" : "♪"}
        </button>
      </div>
    </>
  );
}

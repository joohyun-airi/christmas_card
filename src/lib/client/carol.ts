/**
 * 캐롤 BGM: 퍼블릭 도메인 곡 "Jingle Bells"(1857) 후렴을 Web Audio로 오르골처럼 직접 합성한다.
 * 녹음 파일을 쓰지 않으므로 음원 저작권·다운로드 용량 문제가 없다.
 * 브라우저 자동 재생 정책 때문에 반드시 사용자 클릭 안에서 start()를 불러야 한다.
 */

const BPM = 116;
const BEAT = 60 / BPM;
const MASTER_VOLUME = 0.16;

type Ev = { beat: number; midi: number; beats: number; kind: "bell" | "bass" };

// [MIDI 음, 박자]  E5=76 F5=77 G5=79 C5=72 D5=74 — 한 줄이 한 마디(4박)
// prettier-ignore
const PHRASE_A: [number, number][] = [
  [76, 1], [76, 1], [76, 2],
  [76, 1], [76, 1], [76, 2],
  [76, 1], [79, 1], [72, 1.5], [74, 0.5],
  [76, 4],
  [77, 1], [77, 1], [77, 1.5], [77, 0.5],
  [77, 1], [76, 1], [76, 1], [76, 0.5], [76, 0.5],
  [76, 1], [74, 1], [74, 1], [76, 1],
  [74, 2], [79, 2],
];
// 둘째 프레이즈: 앞 여섯 마디는 같고 끝 두 마디만 다르다.
// prettier-ignore
const PHRASE_B: [number, number][] = [
  ...PHRASE_A.slice(0, 20),
  [79, 1], [79, 1], [77, 1], [74, 1],
  [72, 4],
];
// 마디마다 1·3박에 근음·5음 (C C C C | F C D G | C C C C | F C G C)
const CHORDS = [
  "C",
  "C",
  "C",
  "C",
  "F",
  "C",
  "D",
  "G",
  "C",
  "C",
  "C",
  "C",
  "F",
  "C",
  "G",
  "C",
] as const;
const BASS: Record<(typeof CHORDS)[number], [number, number]> = {
  C: [48, 55],
  F: [53, 48],
  D: [50, 57],
  G: [55, 50],
};
const REST_BEATS = 4;

function buildScore() {
  const events: Ev[] = [];
  let beat = 0;
  for (const [midi, beats] of [...PHRASE_A, ...PHRASE_B]) {
    events.push({ beat, midi, beats, kind: "bell" });
    beat += beats;
  }
  CHORDS.forEach((chord, bar) => {
    const [root, fifth] = BASS[chord];
    events.push({ beat: bar * 4, midi: root, beats: 2, kind: "bass" });
    events.push({ beat: bar * 4 + 2, midi: fifth, beats: 2, kind: "bass" });
  });
  events.sort((a, b) => a.beat - b.beat);
  return { events, loopBeats: beat + REST_BEATS };
}

const SCORE = buildScore();
const freq = (midi: number) => 440 * 2 ** ((midi - 69) / 12);

export class CarolPlayer {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private timer: ReturnType<typeof setInterval> | null = null;
  private loopStart = 0;
  private cursor = 0;

  get playing() {
    return this.timer !== null;
  }

  async start() {
    if (this.playing) return;
    if (!this.ctx) {
      const Ctx =
        window.AudioContext ??
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      this.ctx = new Ctx();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0;
      this.master.connect(this.ctx.destination);
    }
    const ctx = this.ctx;
    await ctx.resume();
    this.master!.gain.cancelScheduledValues(ctx.currentTime);
    this.master!.gain.setTargetAtTime(MASTER_VOLUME, ctx.currentTime, 0.2);
    this.loopStart = ctx.currentTime + 0.15;
    this.cursor = 0;
    this.timer = setInterval(() => this.schedule(), 120);
    this.schedule();
  }

  stop() {
    if (this.timer) clearInterval(this.timer);
    this.timer = null;
    const ctx = this.ctx;
    if (!ctx || !this.master) return;
    this.master.gain.cancelScheduledValues(ctx.currentTime);
    this.master.gain.setTargetAtTime(0, ctx.currentTime, 0.12);
    setTimeout(() => {
      if (!this.playing) void ctx.suspend();
    }, 700);
  }

  dispose() {
    this.stop();
    void this.ctx?.close();
    this.ctx = null;
  }

  /** 앞으로 0.6초 안에 울릴 음을 미리 예약한다(타이머가 늦어도 박자가 흔들리지 않게). */
  private schedule() {
    const ctx = this.ctx;
    if (!ctx) return;
    const horizon = ctx.currentTime + 0.6;
    for (;;) {
      const ev = SCORE.events[this.cursor];
      const when = this.loopStart + ev.beat * BEAT;
      if (when > horizon) break;
      if (when >= ctx.currentTime - 0.05)
        this.play(ev, Math.max(when, ctx.currentTime));
      this.cursor++;
      if (this.cursor >= SCORE.events.length) {
        this.cursor = 0;
        this.loopStart += SCORE.loopBeats * BEAT;
      }
    }
  }

  private play(ev: Ev, when: number) {
    const ctx = this.ctx!;
    const f = freq(ev.midi);
    const out = ctx.createGain();
    out.connect(this.master!);

    // 오르골: 사인파 + 배음, 짧은 어택 후 길게 사라짐
    const partials =
      ev.kind === "bell"
        ? [
            { ratio: 1, gain: 0.5, type: "sine" as OscillatorType },
            { ratio: 2, gain: 0.16, type: "sine" as OscillatorType },
            { ratio: 3.01, gain: 0.05, type: "sine" as OscillatorType },
          ]
        : [{ ratio: 1, gain: 0.28, type: "triangle" as OscillatorType }];
    const decay =
      ev.kind === "bell"
        ? Math.max(0.9, ev.beats * BEAT * 1.8)
        : ev.beats * BEAT * 1.1;

    out.gain.setValueAtTime(0.0001, when);
    out.gain.exponentialRampToValueAtTime(1, when + 0.006);
    out.gain.exponentialRampToValueAtTime(0.0001, when + decay);

    for (const p of partials) {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = p.type;
      osc.frequency.value = f * p.ratio;
      g.gain.value = p.gain;
      osc.connect(g).connect(out);
      osc.start(when);
      osc.stop(when + decay + 0.05);
    }
  }
}

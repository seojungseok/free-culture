// Route all effects through one volume control and peak compressor.
let bus: GainNode | null = null,
  noiseBank: AudioBuffer | null = null;
let level = 80;
export const volume = () => level;
export function setVolume(value: number) {
  level = Math.max(0, Math.min(100, value));
  if (bus && _ctx)
    bus.gain.setTargetAtTime(level / 40, _ctx.currentTime, 0.016);
  try {
    localStorage.setItem("party-volume", String(level));
  } catch {}
}
let _ctx: AudioContext | null = null;
let _muted = false;
const active = new Set<AudioScheduledSourceNode>();
function track(n: AudioScheduledSourceNode) {
  active.add(n);
  n.onended = () => {
    active.delete(n);
    n.disconnect();
  };
}
export function silence() {
  for (const n of active) {
    try {
      n.stop();
    } catch {}
  }
  active.clear();
}
function noise(
  freq: number,
  end: number,
  dur: number,
  vol: number,
  delay = 0,
  quality = 1.6,
) {
  const c = ctx();
  if (!c || _muted || document.hidden) return;
  const t = c.currentTime + delay;
  const source = c.createBufferSource(),
    filter = c.createBiquadFilter(),
    amp = c.createGain();
  source.buffer = noiseBank;
  filter.type = "bandpass";
  filter.Q.value = quality;
  filter.frequency.setValueAtTime(freq, t);
  filter.frequency.exponentialRampToValueAtTime(end, t + dur);
  amp.gain.setValueAtTime(0.0001, t);
  amp.gain.linearRampToValueAtTime(vol, t + Math.min(0.055, dur * 0.09));
  amp.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  source.connect(filter).connect(amp).connect(bus!);
  track(source);
  source.start(t, Math.random() * 0.8, dur);
}

if (typeof window !== "undefined") {
  try {
    const saved = Number(localStorage.getItem("party-volume"));
    if (saved > 0 && saved <= 100) level = saved;
    _muted = localStorage.getItem("game-muted") === "1";
  } catch {
    /* ignore */
  }
}

function ctx(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (!_ctx) {
    const AC =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AC) return null;
    try {
      _ctx = new AC({ latencyHint: "interactive" });
      bus = _ctx.createGain();
      bus.gain.value = level / 40;
      const limit = _ctx.createDynamicsCompressor();
      limit.threshold.value = -12;
      limit.knee.value = 7;
      limit.ratio.value = 10;
      limit.attack.value = 0.003;
      limit.release.value = 0.15;
      bus.connect(limit).connect(_ctx.destination);
      noiseBank = _ctx.createBuffer(1, _ctx.sampleRate * 2, _ctx.sampleRate);
      const data = noiseBank.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    } catch {
      return null;
    }
  }
  if (_ctx.state === "suspended") _ctx.resume().catch(() => {});
  return _ctx;
}

export function isMuted() {
  return _muted;
}
export function toggleMuted() {
  _muted = !_muted;
  if (_muted) silence();
  try {
    localStorage.setItem("game-muted", _muted ? "1" : "0");
  } catch {
    /* ignore */
  }
  if (!_muted) ctx(); // 켤 때 오디오 컨텍스트 준비(사용자 제스처 내)
  return _muted;
}

function tone(
  freq: number,
  dur: number,
  type: OscillatorType = "sine",
  vol = 0.12,
  when = 0,
) {
  const c = ctx();
  if (!c || _muted || document.hidden) return;
  const t0 = c.currentTime + when;
  const osc = c.createOscillator();
  const g = c.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.linearRampToValueAtTime(vol, t0 + 0.008);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g).connect(bus!);
  track(osc);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

export const sfx = {
  reveal: () => {
    noise(440, 140, 0.24, 0.34);
    tone(116, 0.32, "sine", 0.22);
    noise(3200, 680, 0.165, 0.29, 0.085);
    tone(235, 0.21, "triangle", 0.11, 0.11);
  },
  card: () => {
    noise(1150, 5100, 0.118, 0.23);
    noise(3500, 370, 0.095, 0.25, 0.06);
  },
  bounce: () => {
    noise(1540, 240, 0.08, 0.32);
    tone(190, 0.09, "triangle", 0.12);
  },
  safe: () => {
    tone(670, 0.155, "sine", 0.13);
    noise(2200, 5700, 0.13, 0.12);
  },
  miss: () => {
    tone(146, 0.23, "triangle", 0.2);
    noise(640, 160, 0.21, 0.23);
  },
  prime: () => {
    if (!_muted) ctx();
  },
  ocean: () => {
    noise(320, 115, 0.81, 0.29);
    tone(89, 0.43, "sine", 0.082);
    tone(157, 0.19, "sine", 0.04, 0.13);
  },
  tooth: () => {
    noise(2400, 540, 0.085, 0.2);
    tone(427, 0.072, "triangle", 0.082);
    noise(620, 110, 0.36, 0.17, 0.065);
  },
  snap: (impact = 0.094) => {
    silence();
    noise(360, 1600, 0.135, 0.21);
    noise(3000, 190, 0.17, 0.48, impact, 0.68);
    tone(93, 0.35, "sine", 0.19, impact + 0.016);
    noise(560, 120, 0.62, 0.34, impact + 0.076);
  },
  crawl: (animal: string) => {
    if (animal === "snake") {
      noise(1800, 5500, 0.46, 0.104, 0, 2.4);
      noise(3900, 1800, 0.32, 0.07, 0.112);
      return;
    }
    const n = animal === "centipede" ? 9 : animal === "roach" ? 5 : 3;
    for (let i = 0; i < n; i++)
      noise(
        2900 + Math.random() * 1600,
        animal === "ant" ? 2100 : 730,
        0.046,
        0.102,
        (i * 0.23) / n,
        2,
      );
    if (animal === "roach") noise(630, 2550, 0.24, 0.089);
  },
  crack: () => {
    noise(5100, 1450, 0.109, 0.26);
    noise(3300, 440, 0.19, 0.22, 0.056);
    tone(933, 0.17, "sine", 0.047, 0.03);
  },
  clack: () => {
    noise(1350, 490, 0.074, 0.18);
    noise(1850, 585, 0.065, 0.12, 0.05);
  },
  pump: () => noise(580, 1850, 0.31, 0.16),
  splash: () => {
    noise(3600, 260, 0.24, 0.34);
    tone(128, 0.17, "triangle", 0.113);
  },

  tick: () => tone(1150, 0.035, "square", 0.05),
  click: () => tone(560, 0.05, "triangle", 0.08),
  pop: () => {
    tone(760, 0.06, "triangle", 0.11);
    tone(1180, 0.05, "sine", 0.06, 0.03);
  },
  whoosh: () => {
    noise(210, 2400, 0.55, 0.31);
    tone(180, 0.45, "sine", 0.04, 0.02);
  },
  suspense: () => tone(130, 0.11, "sawtooth", 0.07),
  count: () => tone(680, 0.09, "square", 0.09),
  go: () => tone(980, 0.22, "triangle", 0.14),
  // 짧은 승리 아르페지오
  win: () =>
    [523, 659, 784, 1047].forEach((f, i) =>
      tone(f, 0.17, "triangle", 0.12, i * 0.085),
    ),
  // 낮은 '펑' — 폭탄/독박
  boom: () => {
    noise(1150, 80, 0.83, 0.62, 0, 0.63);
    tone(82, 0.58, "sine", 0.21, 0.02);
    tone(150, 0.2, "triangle", 0.1, 0);
  },
  roll: () => noise(1300 + Math.random() * 450, 480, 0.052, 0.325),
  // 두근 — 심장박동(뱀 사냥 긴장)
  heartbeat: () => {
    tone(84, 0.16, "sine", 0.23);
    tone(169, 0.12, "triangle", 0.088);
    noise(270, 90, 0.125, 0.24);
    tone(68, 0.16, "sine", 0.17, 0.14);
    tone(147, 0.13, "triangle", 0.073, 0.14);
  },
  // 쉭 — 뱀 숨소리
  hiss: () => noise(1800, 4900, 0.38, 0.11),
  // 콰악 — 무는 소리
  bite: () => {
    tone(200, 0.05, "square", 0.22);
    tone(85, 0.28, "sawtooth", 0.24, 0.02);
  },
  // 기억력 게임 패드 음(4색)
  pad: (i: number) => tone([330, 415, 494, 622][i % 4], 0.24, "sine", 0.16),
};

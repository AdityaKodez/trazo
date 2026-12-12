type AudioContextCtor = typeof AudioContext;

let audioCtx: AudioContext | null = null;
let noiseBufferCache: AudioBuffer | null = null;

function ensureAudioContext(): AudioContext | null {
  if (audioCtx || typeof window === "undefined") return audioCtx;
  const Ctor: AudioContextCtor | undefined =
    "AudioContext" in window
      ? window.AudioContext
      : (window as Window & { webkitAudioContext?: AudioContextCtor }).webkitAudioContext;
  if (!Ctor) return null;
  try {
    audioCtx = new Ctor();
    return audioCtx;
  } catch {
    return null;
  }
}

export function unlockAudioContext(): void {
  const ctx = ensureAudioContext();
  if (ctx?.state === "suspended") void ctx.resume().catch(() => undefined);
}

function createSoundChannel(url: string, volume: number, pitchMin: number, pitchSpan: number) {
  let rawBytes: ArrayBuffer | null = null;
  let fetchPromise: Promise<ArrayBuffer | null> | null = null;
  let decodedBuffer: AudioBuffer | null = null;
  let decodePromise: Promise<AudioBuffer | null> | null = null;
  let activeSource: AudioBufferSourceNode | null = null;
  let playbackSeq = 0;

  const fetchRaw = (): Promise<ArrayBuffer | null> => {
    if (rawBytes) return Promise.resolve(rawBytes);
    if (fetchPromise) return fetchPromise;
    fetchPromise = fetch(url)
      .then((res) => (res.ok ? res.arrayBuffer() : Promise.reject(new Error(url))))
      .then((data) => ((rawBytes = data), data))
      .catch(() => ((fetchPromise = null), null));
    return fetchPromise;
  };

  const loadBuffer = (ctx: AudioContext): Promise<AudioBuffer | null> => {
    if (decodedBuffer) return Promise.resolve(decodedBuffer);
    if (decodePromise) return decodePromise;
    decodePromise = fetchRaw()
      .then((bytes) => (bytes ? ctx.decodeAudioData(bytes.slice(0)) : null))
      .then((decoded) => {
        if (decoded) {
          decodedBuffer = decoded;
          rawBytes = null;
        } else {
          decodePromise = null;
        }
        return decoded;
      })
      .catch(() => ((decodePromise = null), null));
    return decodePromise;
  };

  const schedule = (ctx: AudioContext, buffer: AudioBuffer, delaySec: number) => {
    if (activeSource) {
      try {
        activeSource.stop();
      } catch {}
      activeSource = null;
    }
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.playbackRate.value = pitchMin + Math.random() * pitchSpan;
    const gain = ctx.createGain();
    gain.gain.value = volume;
    source.connect(gain).connect(ctx.destination);
    source.onended = () => {
      if (activeSource === source) activeSource = null;
    };
    activeSource = source;
    source.start(ctx.currentTime + Math.max(0, delaySec));
  };

  return {
    preload() {
      if (typeof window !== "undefined" && !decodedBuffer && !rawBytes && !fetchPromise) {
        void fetchRaw();
      }
    },
    play(delayMs = 0) {
      const ctx = ensureAudioContext();
      if (!ctx) return;
      const seq = ++playbackSeq;
      const startedAt = performance.now();
      const ready = ctx.state === "suspended" ? ctx.resume().catch(() => undefined) : Promise.resolve();
      const pending = decodedBuffer
        ? ready.then(() => decodedBuffer)
        : Promise.all([ready, loadBuffer(ctx)]).then(([, buf]) => buf);
      void pending.then((buffer) => {
        if (!buffer || seq !== playbackSeq) return;
        schedule(ctx, buffer, Math.max(0, delayMs / 1000 - (performance.now() - startedAt) / 1000));
      });
    },
  };
}

const shakeChannel = createSoundChannel("/sounds/sticker-shake.mp3", 0.55, 0.97, 0.06);
const copyChannel = createSoundChannel("/sounds/copy-confirm.mp3", 0.34, 0.985, 0.03);

export const playLocateShakeSound = (delayMs = 180) => shakeChannel.play(delayMs);
export const preloadCopySound = () => copyChannel.preload();
export const playCopySound = () => copyChannel.play(0);

function getNoiseBuffer(ctx: AudioContext): AudioBuffer {
  if (noiseBufferCache?.sampleRate === ctx.sampleRate) return noiseBufferCache;
  const length = Math.floor(ctx.sampleRate * 0.08);
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) data[i] = Math.random() * 2 - 1;
  return (noiseBufferCache = buffer);
}

function withAudio(fn: (ctx: AudioContext) => void): void {
  const ctx = ensureAudioContext();
  if (!ctx) return;
  if (ctx.state === "running") {
    fn(ctx);
  } else if (ctx.state === "suspended") {
    void ctx.resume().then(() => {
      if (ctx.state === "running") fn(ctx);
    }).catch(() => undefined);
  }
}

function playEnvelope(gain: GainNode, start: number, peak: number, attack: number, decay: number) {
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.linearRampToValueAtTime(peak, start + attack);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + decay);
}

function playTone(
  ctx: AudioContext,
  type: OscillatorType,
  start: number,
  f0: number,
  f1: number,
  rampDur: number,
  peak: number,
  attack: number,
  decay: number,
  stopDur: number,
) {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(f0, start);
  osc.frequency.exponentialRampToValueAtTime(f1, start + rampDur);
  playEnvelope(gain, start, peak, attack, decay);
  osc.connect(gain).connect(ctx.destination);
  osc.start(start);
  osc.stop(start + stopDur);
}

function playFilteredNoise(
  ctx: AudioContext,
  filterType: BiquadFilterType,
  start: number,
  f0: number,
  f1: number | null,
  rampDur: number,
  q: number | null,
  peak: number,
  attack: number,
  decay: number,
  stopDur: number,
) {
  const noise = ctx.createBufferSource();
  noise.buffer = getNoiseBuffer(ctx);
  const filter = ctx.createBiquadFilter();
  filter.type = filterType;
  filter.frequency.setValueAtTime(f0, start);
  if (f1 !== null) filter.frequency.exponentialRampToValueAtTime(f1, start + rampDur);
  if (q !== null) filter.Q.value = q;
  const gain = ctx.createGain();
  playEnvelope(gain, start, peak, attack, decay);
  noise.connect(filter).connect(gain).connect(ctx.destination);
  noise.start(start);
  noise.stop(start + stopDur);
}

export function playStickerPeelSound(): void {
  withAudio((ctx) => {
    const now = ctx.currentTime;
    const j = 0.96 + Math.random() * 0.08;
    playFilteredNoise(ctx, "bandpass", now, 1600 * j, 3200 * j, 0.055, 1.4, 0.045, 0.012, 0.06, 0.065);
    playTone(ctx, "triangle", now, 280 * j, 430 * j, 0.05, 0.05, 0.008, 0.055, 0.06);
  });
}

export function playStickerPlaceSound(): void {
  withAudio((ctx) => {
    const now = ctx.currentTime;
    const j = 0.95 + Math.random() * 0.1;
    playTone(ctx, "sine", now, 290 * j, 145 * j, 0.065, 0.085, 0.006, 0.07, 0.075);
    playFilteredNoise(ctx, "lowpass", now, 1400 * j, null, 0, null, 0.032, 0.005, 0.035, 0.04);
  });
}

export function playStickerResetSound(): void {
  withAudio((ctx) => {
    const now = ctx.currentTime;
    [440, 554.37].forEach((freq, idx) => {
      playTone(ctx, "triangle", now + idx * 0.055, freq, freq * 1.03, 0.09, 0.048, 0.01, 0.11, 0.12);
    });
  });
}

const DICE_CLACKS = [
  [0.015, 520, 1750, 0.042],
  [0.105, 640, 2100, 0.05],
  [0.21, 470, 1550, 0.044],
  [0.325, 590, 1900, 0.036],
  [0.425, 390, 1350, 0.052],
] as const;

export function playDiceRollSound(): void {
  withAudio((ctx) => {
    const now = ctx.currentTime;
    for (const [offset, freq, band, gain] of DICE_CLACKS) {
      const start = now + offset;
      const j = 0.94 + Math.random() * 0.12;
      playFilteredNoise(ctx, "bandpass", start, band * j, null, 0, 2.6, gain * 0.65, 0.004, 0.028, 0.032);
      playTone(ctx, "triangle", start, freq * j, freq * 0.62 * j, 0.032, gain, 0.004, 0.036, 0.04);
    }
  });
}

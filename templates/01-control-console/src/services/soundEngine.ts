// Short, non-tonal mechanical transients. No oscillators, recorded assets or network.
const impulses = {
  key: { duration: 0.032, cutoff: 3550, peak: 0.078 },
  theme: { duration: 0.14, cutoff: 370, peak: 0.14 },
  tick: { duration: 0.014, cutoff: 1850, peak: 0.042 },
} as const;

export function createSoundEngine() {
  let context: AudioContext | undefined;
  let lastTick = -Infinity;
  function dispose() {
    const old = context;
    context = undefined;
    lastTick = -Infinity;
    if (old && old.state !== "closed") void old.close().catch(() => {});
  }
  async function enable() {
    if (!globalThis.AudioContext) throw new Error("Web Audio unavailable");
    const audio = (context ??= new AudioContext({
      latencyHint: "interactive",
    }));
    if (audio.state !== "running") await audio.resume();
  }
  function play(kind: keyof typeof impulses) {
    const audio = context;
    if (!audio || audio.state !== "running") return;
    const now = audio.currentTime;
    if (kind === "tick") {
      if (now - lastTick < 0.055) return;
      lastTick = now;
    }
    const { duration, cutoff, peak } = impulses[kind];
    const sample = audio.createBuffer(
      1,
      Math.ceil(audio.sampleRate * duration),
      audio.sampleRate,
    );
    const data = sample.getChannelData(0);
    for (let i = 0; i < data.length; i++) {
      const x = i / data.length;
      const attack =
        kind === "theme" ? Math.min(1, x * 7) : Math.min(1, x * 80);
      data[i] = (Math.random() * 2 - 1) * peak * attack * Math.exp(-6 * x);
    }
    const noise = audio.createBufferSource();
    noise.buffer = sample;
    const filter = audio.createBiquadFilter();
    filter.type = kind === "theme" ? "lowpass" : "bandpass";
    filter.frequency.value = cutoff;
    filter.Q.value = 0.75;
    noise.connect(filter).connect(audio.destination);
    noise.onended = () => {
      noise.disconnect();
      filter.disconnect();
    };
    noise.start(now);
  }
  return { enable, play, dispose };
}

// Short, non-tonal mechanical transients. No files, oscillators or network.
const cues = {
  pack: [0.035, 2200, 0.08],
  step: [0.018, 3500, 0.07],
  arrive: [0.062, 1450, 0.09],
  limit: [0.075, 2900, 0.09],
  stop: [0.13, 560, 0.22],
};
export function feedback() {
  let context: AudioContext | undefined;
  function close() {
    if (context) void context.close().catch(() => {});
    context = undefined;
  }
  function open() {
    if (typeof AudioContext === "undefined") return false;
    try {
      context ??= new AudioContext();
      void context.resume().catch(() => {});
      return true;
    } catch {
      return false;
    }
  }
  function play(event: keyof typeof cues) {
    const ctx = context;
    if (!ctx || ctx.state === "closed") return;
    try {
      const [duration, hz, gain] = cues[event],
        n = Math.ceil(ctx.sampleRate * duration);
      const b = ctx.createBuffer(1, n, ctx.sampleRate),
        wave = b.getChannelData(0);
      for (let i = 0; i < n; i++)
        wave[i] = (2 * Math.random() - 1) * Math.exp((-6 * i) / n) * gain;
      const source = ctx.createBufferSource(),
        filter = ctx.createBiquadFilter();
      source.buffer = b;
      filter.type = "lowpass";
      filter.frequency.value = hz;
      filter.Q.value = 0.6;
      source.connect(filter).connect(ctx.destination);
      source.onended = () => {
        source.disconnect();
        filter.disconnect();
      };
      source.start();
    } catch {
      /* Feedback must never block robot commands. */
    }
  }
  return { open, close, play };
}

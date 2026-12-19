// A small radio driver, shared across syllables. Keep the dry game sounds centred.
const receivers = new WeakMap();
function speaker(ctx) {
  if (!receivers.has(ctx)) {
    const high = ctx.createBiquadFilter(),
      low = ctx.createBiquadFilter();
    high.type = 'highpass';
    high.frequency.value = 164;
    low.type = 'lowpass';
    low.frequency.value = 3580;
    const cone = ctx.createWaveShaper(),
      pan = ctx.createStereoPanner();
    cone.curve = Float32Array.from({ length: 513 }, (_, i) => Math.tanh((i - 256) / 128) * 0.58);
    high.connect(cone).connect(low).connect(pan).connect(ctx.destination);
    receivers.set(ctx, { high, pan });
  }
  const { high, pan } = receivers.get(ctx);
  pan.pan.setTargetAtTime(innerWidth / innerHeight < 1.1 ? 0 : 0.32, ctx.currentTime, 0.025);
  return high;
}
// A pitched carrier with two vowel resonances. Keep a dry fundamental
// so the voice carries on phone speakers even when a harmonic misses a band.
export function syllable(ctx, letter, n, t, tone = 1, part = '', question = false) {
  const pitch = [215, 245, 202, 261, 228, 193, 181][n % 7] * tone * (part.length === 1 ? 0.95 : 1);
  const formants = { a: [800, 1230], e: [530, 1820], i: [360, 2190], o: [510, 940], u: [350, 850] }[
    letter
  ] || [660, 1370];
  const voice = ctx.createOscillator(),
    env = ctx.createGain();
  voice.type = 'sawtooth';
  voice.frequency.setValueAtTime(pitch * 0.88, t);
  voice.frequency.linearRampToValueAtTime(pitch, t + 0.018);
  voice.frequency.exponentialRampToValueAtTime(
    pitch * (question ? 1.34 : n % 3 ? 1.08 : 0.76),
    t + 0.098,
  );
  for (const frequency of formants) {
    const band = ctx.createBiquadFilter();
    band.type = 'bandpass';
    band.frequency.value = frequency;
    band.Q.value = 3;
    voice.connect(band).connect(env);
  }
  const dry = ctx.createGain();
  dry.gain.value = 0.19;
  voice.connect(dry).connect(env);
  env.gain.setValueAtTime(0, t);
  env.gain.linearRampToValueAtTime(0.16, t + 0.009);
  env.gain.linearRampToValueAtTime(0.115, t + 0.058);
  env.gain.exponentialRampToValueAtTime(0.0001, t + 0.11);
  env.connect(speaker(ctx));
  voice.start(t);
  voice.stop(t + 0.115);
  return voice;
}

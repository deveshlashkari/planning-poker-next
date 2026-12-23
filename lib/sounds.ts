/**
 * Room sounds, synthesised with Web Audio so there are no files to load.
 * Every sound uses the same C major pentatonic notes, so they fit together.
 */

const NOTE = { G4: 392, C5: 523.25, D5: 587.33, E5: 659.25, G5: 783.99, C6: 1046.5, E6: 1318.5, G6: 1568 };

/** Soft mallet note: a warm fundamental plus a short woody overtone. */
function mallet(ctx: BaseAudioContext, out: AudioNode, freq: number, at: number, volume: number, length: number) {
  for (const [ratio, level, decay] of [
    [1, 1, length],
    [4, 0.18, length * 0.25],
  ]) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.frequency.value = freq * ratio;
    gain.gain.setValueAtTime(0, at);
    gain.gain.linearRampToValueAtTime(volume * level, at + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + decay);
    osc.connect(gain).connect(out);
    osc.start(at);
    osc.stop(at + decay);
  }
}

/** One card being flicked over: a very short burst of filtered noise. */
function cardFlick(ctx: BaseAudioContext, out: AudioNode, at: number, volume: number, pitch: number) {
  const length = 0.07;
  const buffer = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * length), ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) {
    data[i] = (Math.random() * 2 - 1) * (1 - i / data.length) ** 3;
  }
  const noise = ctx.createBufferSource();
  const filter = ctx.createBiquadFilter();
  const gain = ctx.createGain();
  noise.buffer = buffer;
  filter.type = "bandpass";
  filter.frequency.value = pitch;
  filter.Q.value = 0.8;
  gain.gain.value = volume;
  noise.connect(filter).connect(gain).connect(out);
  noise.start(at);
}

/** Countdown: the note climbs with each digit, so 1 leads into the reveal. */
export function countdownSound(ctx: BaseAudioContext, out: AudioNode, at: number, digit: number) {
  const freq = digit >= 3 ? NOTE.G4 : digit === 2 ? NOTE.C5 : NOTE.E5;
  mallet(ctx, out, freq, at, 0.4, 0.45);
}

/** Reveal: cards flick over, then a warm chime. Everyone agreeing earns a brighter run on top. */
export function revealSound(ctx: BaseAudioContext, out: AudioNode, at: number, consensus: boolean) {
  // Same 0.09s rhythm as the cards turning over in PlayerGrid
  for (let i = 0; i < 6; i++) {
    cardFlick(ctx, out, at + i * 0.09, 0.5, 1800 + i * 250);
  }
  const chime = at + 0.5;
  [NOTE.C5, NOTE.E5, NOTE.G5, NOTE.C6].forEach((freq, i) => {
    mallet(ctx, out, freq, chime + i * 0.07, 0.26, 1.3);
  });
  if (!consensus) return;
  [NOTE.G5, NOTE.C6, NOTE.E6, NOTE.G6].forEach((freq, i) => {
    mallet(ctx, out, freq, chime + 0.42 + i * 0.09, 0.2, 1.5);
  });
}

/** Confirms that sounds were turned on. */
export function soundOnSound(ctx: BaseAudioContext, out: AudioNode, at: number) {
  mallet(ctx, out, NOTE.G5, at, 0.28, 0.35);
  mallet(ctx, out, NOTE.C6, at + 0.09, 0.28, 0.5);
}

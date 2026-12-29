// Soft ambient pad loop + click / firework sounds, generated with WebAudio.
// No audio files needed. Everything is created after a user gesture.

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let ambientNodes: OscillatorNode[] = [];
let muted = false;

function ensure(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (!ctx) {
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = muted ? 0 : 0.9;
    master.connect(ctx.destination);
  }
  if (ctx.state === "suspended") void ctx.resume();
  return ctx;
}

export function startAmbience() {
  const ac = ensure();
  if (!ac || !master || ambientNodes.length) return;
  const notes = [130.81, 164.81, 196.0, 261.63]; // C major pad
  const gain = ac.createGain();
  gain.gain.value = 0.045;
  const filter = ac.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.value = 900;
  gain.connect(filter);
  filter.connect(master);
  notes.forEach((f, i) => {
    const osc = ac.createOscillator();
    osc.type = i % 2 ? "sine" : "triangle";
    osc.frequency.value = f;
    osc.detune.value = (i - 1.5) * 4;
    osc.connect(gain);
    osc.start();
    ambientNodes.push(osc);
  });
  // gentle breathing LFO on the pad volume
  const lfo = ac.createOscillator();
  lfo.frequency.value = 0.08;
  const lfoGain = ac.createGain();
  lfoGain.gain.value = 0.015;
  lfo.connect(lfoGain);
  lfoGain.connect(gain.gain);
  lfo.start();
  ambientNodes.push(lfo);
}

export function setMuted(m: boolean) {
  muted = m;
  if (ctx && master) master.gain.setTargetAtTime(m ? 0 : 0.9, ctx.currentTime, 0.1);
}

export function playClick() {
  const ac = ensure();
  if (!ac || !master) return;
  const osc = ac.createOscillator();
  const g = ac.createGain();
  osc.type = "sine";
  osc.frequency.setValueAtTime(880, ac.currentTime);
  osc.frequency.exponentialRampToValueAtTime(1320, ac.currentTime + 0.08);
  g.gain.setValueAtTime(0.12, ac.currentTime);
  g.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + 0.12);
  osc.connect(g);
  g.connect(master);
  osc.start();
  osc.stop(ac.currentTime + 0.13);
}

export function playFirework() {
  const ac = ensure();
  if (!ac || !master) return;
  const dur = 0.5;
  const buffer = ac.createBuffer(1, ac.sampleRate * dur, ac.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) {
    data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / data.length, 2);
  }
  const src = ac.createBufferSource();
  src.buffer = buffer;
  const filter = ac.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.setValueAtTime(2400, ac.currentTime);
  filter.frequency.exponentialRampToValueAtTime(180, ac.currentTime + dur);
  const g = ac.createGain();
  g.gain.value = 0.35;
  src.connect(filter);
  filter.connect(g);
  g.connect(master);
  src.start();
}

import { AlarmSound } from "@/types";

const SAMPLE_RATE = 22050;

function writeString(view: DataView, offset: number, str: string) {
  for (let i = 0; i < str.length; i++) {
    view.setUint8(offset + i, str.charCodeAt(i));
  }
}

function buildWav(samples: Float32Array): ArrayBuffer {
  const numSamples = samples.length;
  const buffer = new ArrayBuffer(44 + numSamples * 2);
  const view = new DataView(buffer);

  writeString(view, 0, "RIFF");
  view.setUint32(4, 36 + numSamples * 2, true);
  writeString(view, 8, "WAVE");
  writeString(view, 12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, SAMPLE_RATE, true);
  view.setUint32(28, SAMPLE_RATE * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeString(view, 36, "data");
  view.setUint32(40, numSamples * 2, true);

  for (let i = 0; i < numSamples; i++) {
    const s = Math.max(-1, Math.min(1, samples[i]));
    view.setInt16(44 + i * 2, s < 0 ? s * 0x8000 : s * 0x7fff, true);
  }

  return buffer;
}

function sine(freq: number, t: number, amp = 1) {
  return amp * Math.sin(2 * Math.PI * freq * t);
}

function envelope(t: number, attack: number, decay: number, duration: number): number {
  if (t < attack) return t / attack;
  if (t < attack + decay) return 1 - ((t - attack) / decay) * 0.3;
  if (t > duration - 0.05) return Math.max(0, (duration - t) / 0.05);
  return 0.7;
}

function generateCampainha(duration = 2.0): Float32Array {
  const n = Math.floor(SAMPLE_RATE * duration);
  const out = new Float32Array(n);
  const pulseLen = 0.25;
  const gapLen = 0.12;
  const cycle = pulseLen + gapLen;

  for (let i = 0; i < n; i++) {
    const t = i / SAMPLE_RATE;
    const posInCycle = t % cycle;
    if (posInCycle < pulseLen) {
      const env = envelope(posInCycle, 0.01, 0.05, pulseLen);
      out[i] = env * (0.6 * sine(880, t) + 0.3 * sine(1320, t) + 0.1 * sine(2200, t));
    }
  }
  return out;
}

function generateDigital(duration = 2.0): Float32Array {
  const n = Math.floor(SAMPLE_RATE * duration);
  const out = new Float32Array(n);
  const beepLen = 0.08;
  const gapLen = 0.06;
  const cycle = beepLen + gapLen;

  for (let i = 0; i < n; i++) {
    const t = i / SAMPLE_RATE;
    const posInCycle = t % cycle;
    if (posInCycle < beepLen) {
      const env = posInCycle < 0.005 ? posInCycle / 0.005 : posInCycle > beepLen - 0.005 ? (beepLen - posInCycle) / 0.005 : 1;
      const sqWave = Math.sign(sine(1200, t));
      out[i] = 0.5 * env * sqWave;
    }
  }
  return out;
}

function generateSuave(duration = 3.0): Float32Array {
  const n = Math.floor(SAMPLE_RATE * duration);
  const out = new Float32Array(n);

  for (let i = 0; i < n; i++) {
    const t = i / SAMPLE_RATE;
    const globalEnv = Math.min(1, t / 0.5) * Math.max(0, 1 - (t - (duration - 0.5)) / 0.5);
    const mod = 0.5 + 0.5 * Math.sin(2 * Math.PI * 0.8 * t);
    out[i] = 0.6 * globalEnv * mod * (0.7 * sine(440, t) + 0.3 * sine(550, t));
  }
  return out;
}

function generateClassico(duration = 2.5): Float32Array {
  const n = Math.floor(SAMPLE_RATE * duration);
  const out = new Float32Array(n);
  const half = 0.3;

  for (let i = 0; i < n; i++) {
    const t = i / SAMPLE_RATE;
    const cycle = t % (half * 2);
    const freq = cycle < half ? 800 : 600;
    const env = cycle < 0.02 ? cycle / 0.02 : cycle > half - 0.02 && cycle < half ? (half - cycle) / 0.02 : cycle < half + 0.02 ? (cycle - half) / 0.02 : cycle > half * 2 - 0.02 ? (half * 2 - cycle) / 0.02 : 1;
    out[i] = 0.55 * env * sine(freq, t);
  }
  return out;
}

function generateUrgente(duration = 2.5): Float32Array {
  const n = Math.floor(SAMPLE_RATE * duration);
  const out = new Float32Array(n);
  const sweepLen = 0.4;
  const gapLen = 0.08;
  const cycle = sweepLen + gapLen;

  for (let i = 0; i < n; i++) {
    const t = i / SAMPLE_RATE;
    const posInCycle = t % cycle;
    if (posInCycle < sweepLen) {
      const progress = posInCycle / sweepLen;
      const freq = 400 + 800 * progress;
      const env = Math.min(1, posInCycle / 0.02) * Math.min(1, (sweepLen - posInCycle) / 0.02);
      out[i] = 0.6 * env * sine(freq, t);
    }
  }
  return out;
}

export function generateTone(sound: AlarmSound): ArrayBuffer {
  let samples: Float32Array;
  switch (sound) {
    case "campainha": samples = generateCampainha(); break;
    case "digital":   samples = generateDigital(); break;
    case "suave":     samples = generateSuave(); break;
    case "classico":  samples = generateClassico(); break;
    case "urgente":   samples = generateUrgente(); break;
    default:          samples = generateCampainha();
  }
  return buildWav(samples);
}

export function toneToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  let binary = "";
  const chunkSize = 8192;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

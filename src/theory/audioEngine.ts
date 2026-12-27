/**
 * Sintetizador de piano acústico/eléctrico cálido en Web Audio API.
 * No requiere archivos externos ni claves; funciona tras la primera interacción.
 */

class PianoAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private activeTimeouts: number[] = [];

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0.72;

      // Soft compressor so chords never clip
      const comp = this.ctx.createDynamicsCompressor();
      comp.threshold.value = -14;
      comp.knee.value = 20;
      comp.ratio.value = 4;
      comp.attack.value = 0.005;
      comp.release.value = 0.2;

      this.masterGain.connect(comp);
      comp.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  public stopAll(): void {
    for (const id of this.activeTimeouts) {
      window.clearTimeout(id);
    }
    this.activeTimeouts = [];
  }

  private midiToFreq(midi: number): number {
    return 440 * Math.pow(2, (midi - 69) / 12);
  }

  public playNote(midi: number, durationSec = 1.15, velocity = 0.55, delaySec = 0): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;

    const now = ctx.currentTime + delaySec;
    const freq = this.midiToFreq(midi);

    // Warm layered harmonics resembling a felt/upright studio piano
    const osc1 = ctx.createOscillator();
    osc1.type = 'triangle';
    osc1.frequency.setValueAtTime(freq, now);

    const osc2 = ctx.createOscillator();
    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(freq * 2, now);

    const osc3 = ctx.createOscillator();
    osc3.type = 'sine';
    osc3.frequency.setValueAtTime(freq * 3, now);

    const g1 = ctx.createGain();
    const g2 = ctx.createGain();
    const g3 = ctx.createGain();
    g1.gain.value = 0.65;
    g2.gain.value = 0.22;
    g3.gain.value = 0.08;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(Math.min(4200, freq * 6.5), now);
    filter.frequency.exponentialRampToValueAtTime(Math.max(480, freq * 2.1), now + durationSec * 0.9);
    filter.Q.value = 0.7;

    const env = ctx.createGain();
    const peak = Math.max(0.05, Math.min(0.45, velocity * 0.42));
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(peak, now + 0.014);
    env.gain.exponentialRampToValueAtTime(peak * 0.48, now + 0.24);
    env.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

    osc1.connect(g1);
    osc2.connect(g2);
    osc3.connect(g3);
    g1.connect(filter);
    g2.connect(filter);
    g3.connect(filter);
    filter.connect(env);
    env.connect(this.masterGain);

    osc1.start(now);
    osc2.start(now);
    osc3.start(now);

    const stopTime = now + durationSec + 0.05;
    osc1.stop(stopTime);
    osc2.stop(stopTime);
    osc3.stop(stopTime);
  }

  public playChord(
    midiNotes: number[],
    options: { arpeggiated?: boolean; durationSec?: number; velocity?: number; stepMs?: number } = {}
  ): void {
    const { arpeggiated = false, durationSec = 1.6, velocity = 0.46, stepMs = 110 } = options;
    const perNoteVel = Math.min(0.48, velocity * (1.25 / Math.sqrt(Math.max(1, midiNotes.length))));
    midiNotes.forEach((m, idx) => {
      const delay = arpeggiated ? (idx * stepMs) / 1000 : idx * 0.012;
      this.playNote(m, durationSec, perNoteVel, delay);
    });
  }

  public playScale(
    midiNotes: number[],
    bpm = 112,
    onNote?: (index: number | null) => void
  ): void {
    this.stopAll();
    const stepMs = Math.round((60 / bpm) * 580);
    midiNotes.forEach((midi, idx) => {
      const tid = window.setTimeout(() => {
        onNote?.(idx);
        this.playNote(midi, (stepMs / 1000) * 1.45, 0.52);
      }, idx * stepMs);
      this.activeTimeouts.push(tid);
    });

    const endTid = window.setTimeout(() => {
      onNote?.(null);
    }, midiNotes.length * stepMs + 320);
    this.activeTimeouts.push(endTid);
  }

  public playInterval(
    baseMidi: number,
    targetMidi: number,
    mode: 'melodic' | 'harmonic' = 'melodic'
  ): void {
    this.stopAll();
    if (mode === 'harmonic') {
      this.playNote(baseMidi, 1.5, 0.46, 0);
      this.playNote(targetMidi, 1.5, 0.46, 0.01);
    } else {
      this.playNote(baseMidi, 0.9, 0.52, 0);
      this.playNote(targetMidi, 1.1, 0.52, 0.62);
    }
  }

  public playProgression(
    voicings: number[][],
    bpm = 84,
    options: { arpeggiated?: boolean; onStep?: (index: number | null) => void } = {}
  ): void {
    this.stopAll();
    const { arpeggiated = false, onStep } = options;
    const beatMs = Math.round((60 / bpm) * 1000 * 1.85);

    voicings.forEach((notes, idx) => {
      const isLast = idx === voicings.length - 1;
      const dur = isLast ? (beatMs / 1000) * 1.7 : (beatMs / 1000) * 1.12;
      const tid = window.setTimeout(() => {
        onStep?.(idx);
        this.playChord(notes, {
          arpeggiated,
          durationSec: dur,
          velocity: isLast ? 0.52 : 0.46,
          stepMs: 90,
        });
      }, idx * beatMs);
      this.activeTimeouts.push(tid);
    });

    const endTid = window.setTimeout(() => {
      onStep?.(null);
    }, voicings.length * beatMs + 600);
    this.activeTimeouts.push(endTid);
  }
}

export const audioEngine = new PianoAudioEngine();

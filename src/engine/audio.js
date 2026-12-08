// Zvuk: syntéza v prohlížeči (WebAudio) – žádné nahrávky, vše se generuje.
// Efekty a hudba jsou popsané v src/sounds.js.
import { SFX, SONGS } from '../sounds.js';

const NOTE_INDEX = { C: 0, 'C#': 1, D: 2, 'D#': 3, E: 4, F: 5, 'F#': 6, G: 7, 'G#': 8, A: 9, 'A#': 10, B: 11 };

/** 'A4' → 440 Hz */
export function noteFreq(name) {
  const m = /^([A-G]#?)(-?\d)$/.exec(name);
  if (!m) return 0;
  const semis = NOTE_INDEX[m[1]] + (Number(m[2]) + 1) * 12 - 69;
  return 440 * Math.pow(2, semis / 12);
}

/** 'C5:2 -:2 k:1' → [{ n: 'C5', d: 2 }, …] (délka v šestnáctinách) */
export function parseNotes(str) {
  return str.trim().split(/\s+/).map((tok) => {
    const [n, d] = tok.split(':');
    return { n, d: Number(d || 1) };
  });
}

export class AudioEngine {
  constructor(muted = false) {
    this.ctx = null;
    this.muted = muted;
    this.songName = null;
    this.song = null;
    this.timer = null;
  }

  /** Musí se zavolat po prvním dotyku/klávese (pravidla prohlížečů). */
  unlock() {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    if (!this.ctx) {
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.muted ? 0 : 0.8;
      this.master.connect(this.ctx.destination);
      this.musicBus = this.ctx.createGain();
      this.musicBus.gain.value = 0.32;
      this.musicBus.connect(this.master);
      this.sfxBus = this.ctx.createGain();
      this.sfxBus.gain.value = 0.55;
      this.sfxBus.connect(this.master);
      this.waves = {
        pulse12: this.pulseWave(0.125),
        pulse25: this.pulseWave(0.25),
        pulse50: this.pulseWave(0.5),
      };
      const len = this.ctx.sampleRate;
      this.noiseBuf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const d = this.noiseBuf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    }
    if (this.ctx.state === 'suspended') this.ctx.resume();
    if (this.songName && !this.timer) this.playSong(this.songName, true);
  }

  pulseWave(duty) {
    const N = 32;
    const real = new Float32Array(N), imag = new Float32Array(N);
    for (let n = 1; n < N; n++) real[n] = (2 / (n * Math.PI)) * Math.sin(n * Math.PI * duty);
    return this.ctx.createPeriodicWave(real, imag);
  }

  setMuted(m) {
    this.muted = m;
    if (this.master) this.master.gain.setTargetAtTime(m ? 0 : 0.8, this.ctx.currentTime, 0.02);
  }

  get now() {
    return this.ctx ? this.ctx.currentTime : 0;
  }

  /** Jeden tón. f2 = cílová frekvence (klouzání). */
  tone({ wave = 'pulse25', f, f2, t = this.now, dur = 0.1, vol = 0.3, attack = 0.004, bus = this.sfxBus }) {
    if (!this.ctx || !f) return;
    const o = this.ctx.createOscillator();
    if (this.waves[wave]) o.setPeriodicWave(this.waves[wave]);
    else o.type = wave;
    o.frequency.setValueAtTime(f, t);
    if (f2) o.frequency.exponentialRampToValueAtTime(Math.max(20, f2), t + dur);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(bus);
    o.start(t);
    o.stop(t + dur + 0.02);
  }

  /** Šum (bicí, šustění, dav). */
  noise({ t = this.now, dur = 0.1, vol = 0.2, freq = 3000, q = 0.8, type = 'bandpass', bus = this.sfxBus }) {
    if (!this.ctx) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    const f = this.ctx.createBiquadFilter();
    f.type = type;
    f.frequency.value = freq;
    f.Q.value = q;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f).connect(g).connect(bus);
    src.start(t, Math.random() * 0.5);
    src.stop(t + dur + 0.02);
  }

  sfx(name, opts) {
    if (!this.ctx || this.muted) return;
    const fn = SFX[name];
    if (fn) fn(this, this.now, opts);
  }

  // ── Hudba: jednoduchý sekvencer s plánováním dopředu ─────────────────────
  playSong(name, force = false) {
    if (!SONGS[name]) name = 'now';
    if (this.songName === name && this.timer && !force) return;
    this.stopSong();
    this.songName = name;
    if (!this.ctx) return; // spustí se po odemknutí
    const def = SONGS[name];
    const step = 60 / def.bpm / 4; // šestnáctina
    const tracks = def.tracks.map((tr) => ({ ...tr, notes: parseNotes(tr.notes), i: 0, t: this.now + 0.08 }));
    const length = Math.max(...tracks.map((tr) => tr.notes.reduce((s, n) => s + n.d, 0)));
    this.song = { def, tracks, step, length };
    const schedule = () => {
      const horizon = this.now + 0.15;
      let finished = true;
      for (const tr of tracks) {
        while (tr.t < horizon) {
          if (tr.i >= tr.notes.length) {
            if (!def.loop) break;
            tr.i = 0;
          }
          const n = tr.notes[tr.i++];
          this.playNote(tr, n, tr.t, n.d * step);
          tr.t += n.d * step;
        }
        if (def.loop || tr.i < tr.notes.length) finished = false;
      }
      if (finished) {
        clearInterval(this.timer);
        this.timer = null;
        if (def.then) setTimeout(() => this.songName === name && this.playSong(def.then), Math.max(0, (Math.max(...tracks.map((t) => t.t)) - this.now) * 1000));
      }
    };
    schedule();
    this.timer = setInterval(schedule, 40);
  }

  playNote(tr, n, t, dur) {
    if (n.n === '-') return;
    const bus = this.musicBus;
    if (tr.wave === 'drums') {
      if (n.n === 'k') this.tone({ wave: 'sine', f: 150, f2: 45, t, dur: 0.14, vol: tr.vol * 1.6, bus });
      else if (n.n === 's') this.noise({ t, dur: 0.12, vol: tr.vol, freq: 1800, q: 0.7, bus });
      else if (n.n === 'h') this.noise({ t, dur: 0.035, vol: tr.vol * 0.5, freq: 8000, q: 1, type: 'highpass', bus });
      return;
    }
    const f = noteFreq(n.n);
    this.tone({ wave: tr.wave, f, t, dur: Math.max(0.05, dur * (tr.legato ?? 0.85)), vol: tr.vol, attack: 0.006, bus });
  }

  stopSong() {
    if (this.timer) clearInterval(this.timer);
    this.timer = null;
    this.song = null;
  }
}

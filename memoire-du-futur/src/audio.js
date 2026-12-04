// src/audio.js — moteur sonore entièrement procédural (WebAudio). Aucun fichier audio.
//
// Trois musiques, enchaînées en fondu :
//   'futur'     actes I et II : électro futuriste (basse pulsée, arpège, nappe, pouls), La = 440 Hz
//   'ambient'   acte III : ambient génératif accordé La = 432 Hz (nappes lentes + carillons)
//   'canon'     acte IV : Canon de Pachelbel (domaine public) accordé La = 432 Hz
//
// Plus la « nappe du musée » (bourdon + note propre à chaque galerie, en 432 Hz),
// les pas, les événements, et l'atténuation de la musique pendant les voix.

const A440 = 440;
const A432 = 432;
const SEMI = { C: -9, 'C#': -8, D: -7, 'D#': -6, E: -5, F: -4, 'F#': -3, G: -2, 'G#': -1, A: 0, 'A#': 1, B: 2 };

/** Fréquence d'une note (« F#4 ») pour un diapason donné. */
export function freq(name, a4 = A432) {
  const m = /^([A-G]#?)(-?\d)$/.exec(name);
  if (!m) return a4;
  return a4 * Math.pow(2, (SEMI[m[1]] + (parseInt(m[2], 10) - 4) * 12) / 12);
}

/** Note tenue de chaque galerie : gamme pentatonique de ré, en 432 Hz. */
const SALLE_NOTE = { hall: 'A3', climat: 'D4', corps: 'E4', esprit: 'F#4', horizons: 'A4' };

/* ------------------------------------------------------------------ */
/* Partitions                                                          */
/* ------------------------------------------------------------------ */

// 'futur' : la mineur, i – VI – III – VII, deux mesures par accord, 100 BPM.
const FUTUR = {
  bpm: 100,
  chords: [
    { root: 'A2', tones: ['A3', 'C4', 'E4'], arp: ['A4', 'C5', 'E5', 'A5'] },
    { root: 'F2', tones: ['F3', 'A3', 'C4'], arp: ['F4', 'A4', 'C5', 'F5'] },
    { root: 'C3', tones: ['G3', 'C4', 'E4'], arp: ['C5', 'E5', 'G5', 'C6'] },
    { root: 'G2', tones: ['G3', 'B3', 'D4'], arp: ['G4', 'B4', 'D5', 'G5'] },
  ],
  arpOrder: [0, 1, 2, 3, 2, 1, 2, 0],
};

// 'ambient' : ré majeur, quatre accords de huit secondes qui se chevauchent.
const AMBIENT = {
  chordDur: 8,
  chords: [
    ['D3', 'A3', 'E4', 'F#4'],   // Ré (add9)
    ['B2', 'F#3', 'D4', 'A4'],   // si m7
    ['G2', 'D3', 'B3', 'F#4'],   // Sol maj7
    ['A2', 'E3', 'D4', 'A4'],    // La sus4
  ],
  bells: ['D5', 'E5', 'F#5', 'A5', 'B5', 'D6', 'E6'],
};

// 'canon' : la basse obstinée et trois variations du premier violon.
// Une note de mélodie par accord (variations A et B), deux par accord (C) :
// chaque note tombe sur un accord qui la contient, comme dans l'original.
const CANON = {
  chordDur: 1.8,
  bass: ['D3', 'A2', 'B2', 'F#2', 'G2', 'D2', 'G2', 'A2'],
  chords: [
    ['F#3', 'A3', 'D4'], ['E3', 'A3', 'C#4'], ['F#3', 'B3', 'D4'], ['F#3', 'A3', 'C#4'],
    ['G3', 'B3', 'D4'], ['F#3', 'A3', 'D4'], ['G3', 'B3', 'D4'], ['E3', 'A3', 'C#4'],
  ],
  variations: [
    ['F#5', 'E5', 'D5', 'C#5', 'B4', 'A4', 'B4', 'C#5'],
    ['D5', 'C#5', 'B4', 'A4', 'G4', 'F#4', 'G4', 'E4'],
    ['D5', 'F#5', 'A5', 'G5', 'F#5', 'D5', 'F#5', 'E5', 'D5', 'B4', 'D5', 'A4', 'G4', 'B4', 'A4', 'G4'],
  ],
};

export class AmbientAudio {
  constructor() {
    this.ctx = null;
    this.started = false;
    this.muted = false;
    this.currentSalle = null;
    this.tracks = new Map();     // nom → piste en cours (ou en fondu sortant)
    this.current = null;
    this.intensity = 0.5;
    this._stepPhase = 0;
    this._lastStep = 0;
  }

  /** Crée le contexte audio. À appeler depuis un geste utilisateur (clic, touche). */
  start() {
    if (this.started) { this.ctx?.state === 'suspended' && this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    try { this.ctx = new AC(); } catch { return; }
    const ctx = this.ctx;

    this.master = ctx.createGain();
    this.master.gain.value = 0.0001;
    this.master.connect(ctx.destination);
    this.master.gain.exponentialRampToValueAtTime(0.7, ctx.currentTime + 1.2);

    // Compresseur léger sur le bus maître : rien ne couvre la voix
    this.comp = ctx.createDynamicsCompressor();
    this.comp.threshold.value = -18;
    this.comp.ratio.value = 4;
    this.comp.connect(this.master);

    // Réverbération par convolution sur bruit décroissant
    this.reverb = ctx.createConvolver();
    this.reverb.buffer = this._impulse(3.2, 2.6);
    const rev = ctx.createGain();
    rev.gain.value = 0.34;
    this.reverb.connect(rev).connect(this.comp);
    this.revSend = ctx.createGain();
    this.revSend.connect(this.reverb);

    // Écho rythmique (croche pointée à 100 BPM) pour l'arpège futuriste
    this.delay = ctx.createDelay(1.5);
    this.delay.delayTime.value = 0.45;
    const fb = ctx.createGain(); fb.gain.value = 0.32;
    const dl = ctx.createGain(); dl.gain.value = 0.5;
    this.delay.connect(fb).connect(this.delay);
    this.delay.connect(dl).connect(this.comp);

    // Bus musique → atténuation voix → compresseur
    this.duckGain = ctx.createGain();
    this.duckGain.connect(this.comp);
    this.duckGain.connect(this.revSend);
    this.musicBus = ctx.createGain();
    this.musicBus.connect(this.duckGain);

    // Bruit blanc réutilisé (charleston, souffles, pas)
    this.noise = this._noiseBuffer(1.0);

    this._timer = setInterval(() => this._schedule(), 120);
    this.started = true;
  }

  _impulse(seconds, decay) {
    const ctx = this.ctx, rate = ctx.sampleRate, len = Math.floor(rate * seconds);
    const buf = ctx.createBuffer(2, len, rate);
    for (let ch = 0; ch < 2; ch++) {
      const d = buf.getChannelData(ch);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, decay);
    }
    return buf;
  }

  _noiseBuffer(seconds) {
    const len = Math.floor(this.ctx.sampleRate * seconds);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    return buf;
  }

  /* ================================================================ */
  /* Musiques                                                          */
  /* ================================================================ */

  /**
   * Enchaîne vers une musique en fondu croisé.
   * @param {'futur'|'ambient'|'canon'|null} name
   * @param {number} fade durée du fondu en secondes
   */
  playTrack(name, fade = 3) {
    if (!this.started) return;
    if (this.current?.name === name) return;
    const t = this.ctx.currentTime;
    if (this.current) {
      const old = this.current;
      old.stopping = true;
      old.gain.gain.cancelScheduledValues(t);
      old.gain.gain.setValueAtTime(old.gain.gain.value, t);
      old.gain.gain.linearRampToValueAtTime(0.0001, t + fade);
      setTimeout(() => { this.tracks.delete(old.name + old.id); old.gain.disconnect(); }, (fade + 1.5) * 1000);
    }
    this.current = null;
    if (!name) return;
    const levels = { futur: 0.9, ambient: 1.0, canon: 0.95 };
    const g = this.ctx.createGain();
    g.gain.value = 0.0001;
    g.connect(this.musicBus);
    g.gain.linearRampToValueAtTime(levels[name] ?? 1, t + fade);
    const track = { name, id: Math.random(), gain: g, next: t + 0.15, step: 0, stopping: false };
    this.tracks.set(name + track.id, track);
    this.current = track;
    this._schedule();
  }

  /** Intensité de la musique futuriste (0 calme → 1 pleine). */
  setIntensity(x) { this.intensity = Math.max(0, Math.min(1, x)); }

  _schedule() {
    if (!this.ctx || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    const horizon = now + 0.7;
    this.tracks.forEach((tr) => {
      if (tr.stopping) return;
      // Après une mise en veille, on reprend au présent au lieu de rattraper le retard
      if (tr.next < now - 0.25) tr.next = now + 0.05;
      while (tr.next < horizon) {
        if (tr.name === 'futur') this._futurStep(tr);
        else if (tr.name === 'ambient') this._ambientStep(tr);
        else if (tr.name === 'canon') this._canonStep(tr);
        else break;
      }
    });
  }

  // --- Électro futuriste : un pas = une double-croche ---
  _futurStep(tr) {
    const t = tr.next, s = tr.step;
    const sixteenth = 60 / FUTUR.bpm / 4;
    const chord = FUTUR.chords[Math.floor(s / 32) % FUTUR.chords.length];
    const I = this.intensity;

    if (s % 32 === 0) chord.tones.forEach((n) => this._pad(freq(n, A440), t, sixteenth * 32, tr.gain, 0.018, 'sawtooth', 1100));
    if (s % 2 === 0) this._bass(freq(chord.root, A440), t, sixteenth * 1.8, tr.gain, s % 8 === 0 ? 0.12 : 0.085);
    if (I > 0.15) {
      const n = chord.arp[FUTUR.arpOrder[s % FUTUR.arpOrder.length]];
      this._pluck(freq(n, A440), t, 0.16, tr.gain, 0.03 * (0.5 + I * 0.5), 700 + I * 2800);
    }
    if (I > 0.45 && s % 4 === 0) this._kick(t, tr.gain, 0.16 * I);
    if (I > 0.6 && s % 4 === 2) this._hat(t, tr.gain, 0.022);

    tr.step++;
    tr.next += sixteenth;
  }

  // --- Ambient 432 : un pas = une demi-seconde ---
  _ambientStep(tr) {
    const t = tr.next, s = tr.step;
    const perChord = AMBIENT.chordDur * 2;
    if (s % perChord === 0) {
      const chord = AMBIENT.chords[Math.floor(s / perChord) % AMBIENT.chords.length];
      chord.forEach((n, i) => this._pad(freq(n), t, AMBIENT.chordDur + 3, tr.gain, 0.03 - i * 0.004, i % 2 ? 'triangle' : 'sine', 1600, 3));
    }
    // Carillons : clairsemés, jamais deux fois la même suite
    if (Math.random() < 0.22) {
      const n = AMBIENT.bells[Math.floor(Math.random() * AMBIENT.bells.length)];
      this._bell(freq(n), t + Math.random() * 0.2, tr.gain, 0.03 + Math.random() * 0.02);
    }
    tr.step++;
    tr.next += 0.5;
  }

  // --- Canon 432 : un pas = un accord ---
  _canonStep(tr) {
    const t = tr.next, s = tr.step;
    const d = CANON.chordDur;
    const i = s % 8;
    this._pad(freq(CANON.bass[i]), t, d, tr.gain, 0.05, 'triangle', 900, 0.08, 0.4);
    CANON.chords[i].forEach((n) => this._pad(freq(n), t, d, tr.gain, 0.014, 'sine', 1400, 0.35, 0.8));
    // Les deux premiers tours : basse et accords seuls, puis le violon entre
    const cycle = Math.floor(s / 8);
    if (cycle >= 1) {
      const v = CANON.variations[(cycle - 1) % CANON.variations.length];
      const perChord = v.length / 8;
      for (let k = 0; k < perChord; k++) {
        this._string(freq(v[i * perChord + k]), t + (k * d) / perChord, d / perChord, tr.gain, 0.03);
      }
    }
    tr.step++;
    tr.next += d;
  }

  /* --- Instruments --- */

  _pad(f, t, dur, out, level, type = 'sine', cutoff = 1400, attack = 1.2, release = 1.5) {
    const ctx = this.ctx;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(level, t + attack);
    g.gain.setValueAtTime(level, t + Math.max(attack, dur - Math.min(1.2, dur * 0.3)));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur + release);
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass'; lp.frequency.value = cutoff;
    [0, 5].forEach((det) => {
      const o = ctx.createOscillator();
      o.type = type; o.frequency.value = f; o.detune.value = det;
      o.connect(lp);
      o.start(t); o.stop(t + dur + release + 0.1);
    });
    lp.connect(g).connect(out);
  }

  _bass(f, t, dur, out, level) {
    const ctx = this.ctx;
    const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f;
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = 6;
    lp.frequency.setValueAtTime(180, t);
    lp.frequency.exponentialRampToValueAtTime(900, t + 0.02);
    lp.frequency.exponentialRampToValueAtTime(200, t + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(level, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(lp).connect(g).connect(out);
    o.start(t); o.stop(t + dur + 0.05);
  }

  _pluck(f, t, dur, out, level, cutoff) {
    const ctx = this.ctx;
    const o = ctx.createOscillator(); o.type = 'square'; o.frequency.value = f;
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = cutoff;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(level, t + 0.005);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(lp).connect(g);
    g.connect(out);
    g.connect(this.delay);
    o.start(t); o.stop(t + dur + 0.05);
  }

  _kick(t, out, level) {
    const ctx = this.ctx;
    const o = ctx.createOscillator(); o.type = 'sine';
    o.frequency.setValueAtTime(120, t);
    o.frequency.exponentialRampToValueAtTime(42, t + 0.14);
    const g = ctx.createGain();
    g.gain.setValueAtTime(level, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.28);
    o.connect(g).connect(out);
    o.start(t); o.stop(t + 0.3);
  }

  _hat(t, out, level) {
    const ctx = this.ctx;
    const src = ctx.createBufferSource(); src.buffer = this.noise;
    const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 7000;
    const g = ctx.createGain();
    g.gain.setValueAtTime(level, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.05);
    src.connect(hp).connect(g).connect(out);
    src.start(t, Math.random() * 0.9, 0.06);
  }

  /** Cloche : partiels inharmoniques, longue résonance, placée dans l'espace stéréo. */
  _bell(f, t, out, level) {
    const ctx = this.ctx;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(level, t + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 3.8);
    let node = g;
    if (ctx.createStereoPanner) {
      const p = ctx.createStereoPanner(); p.pan.value = (Math.random() - 0.5) * 1.2;
      g.connect(p); node = p;
    }
    node.connect(out);
    [[1, 1], [2.76, 0.28], [5.4, 0.08]].forEach(([mul, amp]) => {
      const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = f * mul;
      const og = ctx.createGain(); og.gain.value = amp;
      o.connect(og).connect(g);
      o.start(t); o.stop(t + 4);
    });
  }

  /** Corde synthétique : deux scies désaccordées, attaque douce, vibrato. */
  _string(f, t, dur, out, level) {
    const ctx = this.ctx;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(level, t + Math.min(0.12, dur * 0.3));
    g.gain.setValueAtTime(level, t + dur * 0.75);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.25);
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2200;
    const vib = ctx.createOscillator(); vib.frequency.value = 5;
    const vg = ctx.createGain(); vg.gain.value = f * 0.005;
    vib.connect(vg);
    [-6, 6].forEach((det) => {
      const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; o.detune.value = det;
      vg.connect(o.frequency);
      o.connect(lp);
      o.start(t); o.stop(t + dur + 0.3);
    });
    vib.start(t); vib.stop(t + dur + 0.3);
    lp.connect(g).connect(out);
  }

  /* ================================================================ */
  /* Nappe du musée (432 Hz)                                           */
  /* ================================================================ */

  startMuseumBed() {
    if (!this.started || this.bed) return;
    const ctx = this.ctx;
    const g = ctx.createGain(); g.gain.value = 0.0001;
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 380; lp.Q.value = 1;
    g.connect(lp).connect(this.comp);
    lp.connect(this.revSend);
    const oscs = [['A1', 'sine', 1], ['D2', 'triangle', 0.6], ['A2', 'sine', 0.35]].map(([n, type, amp], i) => {
      const o = ctx.createOscillator(); o.type = type; o.frequency.value = freq(n); o.detune.value = (i - 1) * 4;
      const og = ctx.createGain(); og.gain.value = amp;
      o.connect(og).connect(g); o.start();
      return o;
    });
    const lfo = ctx.createOscillator(); lfo.frequency.value = 0.06;
    const lg = ctx.createGain(); lg.gain.value = 160;
    lfo.connect(lg).connect(lp.frequency); lfo.start();
    g.gain.linearRampToValueAtTime(0.06, ctx.currentTime + 4);

    // Note de salle
    const roomGain = ctx.createGain(); roomGain.gain.value = 0;
    const roomOsc = ctx.createOscillator(); roomOsc.type = 'sine'; roomOsc.frequency.value = freq(SALLE_NOTE.hall);
    const vib = ctx.createOscillator(); vib.frequency.value = 0.18;
    const vg = ctx.createGain(); vg.gain.value = 1.4;
    vib.connect(vg).connect(roomOsc.frequency);
    roomOsc.connect(roomGain); roomGain.connect(this.comp); roomGain.connect(this.revSend);
    roomOsc.start(); vib.start();

    this.bed = { g, oscs: [...oscs, lfo, roomOsc, vib], roomGain, roomOsc };
    this.currentSalle = null;
  }

  stopMuseumBed() {
    if (!this.bed) return;
    const { g, oscs, roomGain } = this.bed;
    const t = this.ctx.currentTime;
    g.gain.setTargetAtTime(0.0001, t, 0.6);
    roomGain.gain.setTargetAtTime(0.0001, t, 0.6);
    oscs.forEach((o) => o.stop(t + 3));
    this.bed = null;
  }

  /** La note de salle glisse vers celle de la galerie traversée. */
  setSalle(salleId) {
    if (!this.bed) return;
    const key = salleId || 'hall';
    if (key === this.currentSalle) return;
    this.currentSalle = key;
    const t = this.ctx.currentTime;
    const f = freq(SALLE_NOTE[key] || SALLE_NOTE.hall);
    const o = this.bed.roomOsc.frequency;
    o.cancelScheduledValues(t);
    o.setValueAtTime(o.value, t);
    o.exponentialRampToValueAtTime(f, t + 1.6);
    const g = this.bed.roomGain.gain;
    g.cancelScheduledValues(t);
    g.setTargetAtTime(key === 'hall' ? 0.01 : 0.028, t, 0.8);
  }

  /* ================================================================ */
  /* Événements                                                        */
  /* ================================================================ */

  _ok() { return this.started && !this.muted && this.ctx.state === 'running'; }

  /** Un pas sur la pierre, tous les ~1,55 m parcourus. */
  step(distance) {
    if (!this._ok() || distance <= 0) return;
    this._stepPhase += distance;
    if (this._stepPhase < 1.55) return;
    this._stepPhase = 0;
    const ctx = this.ctx, t = ctx.currentTime;
    if (t - this._lastStep < 0.18) return;
    this._lastStep = t;
    const src = ctx.createBufferSource(); src.buffer = this.noise;
    const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 170 + Math.random() * 90; bp.Q.value = 1.4;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.07, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.1);
    src.connect(bp).connect(g);
    g.connect(this.comp); g.connect(this.revSend);
    src.start(t, Math.random() * 0.8, 0.12);
  }

  _notes(names, { gap = 0.075, level = 0.12, dur = 0.85, type = 'sine', a4 = A432 } = {}) {
    if (!this._ok()) return;
    const t0 = this.ctx.currentTime;
    names.forEach((n, i) => {
      const t = t0 + i * gap;
      const o = this.ctx.createOscillator(); o.type = type; o.frequency.value = freq(n, a4);
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(level, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g); g.connect(this.comp); g.connect(this.revSend);
      o.start(t); o.stop(t + dur + 0.05);
    });
  }

  /** Souvenir restauré : arpège majeur ascendant (ré, 432 Hz). */
  ping() { this._notes(['D5', 'F#5', 'A5', 'D6'], { level: 0.12 }); }
  /** Réponse manquée : deux notes graves descendantes, sans agressivité. */
  miss() { this._notes(['A3', 'F#3'], { gap: 0.14, level: 0.085, dur: 0.6, type: 'triangle' }); }
  /** Ouverture du musée : accord de cinq notes tenues. */
  fanfare() { this._notes(['D4', 'F#4', 'A4', 'D5', 'F#5'], { gap: 0.11, level: 0.1, dur: 2.6 }); }
  /** Étape du tutoriel validée : deux notes claires. */
  success() { this._notes(['A5', 'D6'], { gap: 0.09, level: 0.07, dur: 0.6 }); }
  /** Dernière minute : tic discret. */
  tick() { this._notes(['A6'], { level: 0.03, dur: 0.09, type: 'square' }); }

  /** Pépiement du drone compagnon. */
  chirp() {
    if (!this._ok()) return;
    const ctx = this.ctx, t = ctx.currentTime;
    [0, 0.1].forEach((d, i) => {
      const o = ctx.createOscillator(); o.type = 'sine';
      o.frequency.setValueAtTime(i ? 1500 : 1100, t + d);
      o.frequency.exponentialRampToValueAtTime(i ? 2400 : 1700, t + d + 0.07);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t + d);
      g.gain.exponentialRampToValueAtTime(0.035, t + d + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, t + d + 0.09);
      o.connect(g).connect(this.comp);
      o.start(t + d); o.stop(t + d + 0.1);
    });
  }

  /** Souffle filtré qui monte ou descend (vortex). */
  whoosh(dur = 2, up = true) {
    if (!this._ok()) return;
    const ctx = this.ctx, t = ctx.currentTime;
    const src = ctx.createBufferSource(); src.buffer = this.noise; src.loop = true;
    const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 2;
    bp.frequency.setValueAtTime(up ? 300 : 3200, t);
    bp.frequency.exponentialRampToValueAtTime(up ? 3200 : 260, t + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.12, t + dur * 0.7);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(bp).connect(g); g.connect(this.comp); g.connect(this.revSend);
    src.start(t); src.stop(t + dur + 0.1);
  }

  /** Impact sourd (flash de fin du vortex, arrivée dans le musée). */
  impact() {
    if (!this._ok()) return;
    const ctx = this.ctx, t = ctx.currentTime;
    const o = ctx.createOscillator(); o.type = 'sine';
    o.frequency.setValueAtTime(90, t);
    o.frequency.exponentialRampToValueAtTime(28, t + 1.2);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.32, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 1.6);
    o.connect(g); g.connect(this.comp); g.connect(this.revSend);
    o.start(t); o.stop(t + 1.7);
  }

  /* ================================================================ */
  /* Contrôle                                                          */
  /* ================================================================ */

  /** Baisse la musique pendant qu'un personnage parle. */
  duck(on) {
    if (!this.started) return;
    const t = this.ctx.currentTime;
    this.duckGain.gain.cancelScheduledValues(t);
    this.duckGain.gain.setTargetAtTime(on ? 0.4 : 1, t, 0.25);
  }

  /** Baisse temporaire de la musique (menu pause). */
  setMusicLevel(level) {
    if (!this.started) return;
    const t = this.ctx.currentTime;
    this.musicBus.gain.cancelScheduledValues(t);
    this.musicBus.gain.setTargetAtTime(level, t, 0.2);
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.master) {
      const t = this.ctx.currentTime;
      this.master.gain.cancelScheduledValues(t);
      this.master.gain.setTargetAtTime(this.muted ? 0.0001 : 0.7, t, 0.25);
    }
    return this.muted;
  }

  /** Met en veille quand l'onglet est caché. */
  setSuspended(suspended) {
    if (!this.ctx) return;
    if (suspended && this.ctx.state === 'running') this.ctx.suspend();
    if (!suspended && this.ctx.state === 'suspended') this.ctx.resume();
  }
}

/** Instance unique partagée par tous les actes. */
export const audio = new AmbientAudio();

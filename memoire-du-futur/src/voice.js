// src/voice.js — synthèse vocale partagée par tous les personnages.
// - une voix française et un timbre (hauteur, débit) par personnage ;
// - la musique baisse pendant qu'on parle ;
// - tout se tait quand l'onglet est caché.
// Chaque réplique est aussi affichée à l'écran par l'appelant : la voix est un plus.
import { audio } from './audio.js';

const hasSpeech = typeof speechSynthesis !== 'undefined';
let voices = [];

function refresh() {
  if (!hasSpeech) return;
  const all = speechSynthesis.getVoices();
  const fr = all.filter((v) => v.lang && v.lang.toLowerCase().startsWith('fr'));
  voices = fr.length ? fr : all;
}
refresh();
if (hasSpeech) speechSynthesis.addEventListener?.('voiceschanged', refresh);

/** Timbre de chaque personnage. `voix` : rang de la voix française à utiliser si plusieurs existent. */
const PROFILS = {
  conservateur: { rate: 0.94, pitch: 0.88, voix: 0 },
  drone:        { rate: 1.15, pitch: 1.7,  voix: 0 },
  climat:       { rate: 1.0,  pitch: 1.12, voix: 1 },
  corps:        { rate: 0.98, pitch: 0.82, voix: 2 },
  esprit:       { rate: 1.04, pitch: 1.2,  voix: 1 },
  horizons:     { rate: 1.0,  pitch: 1.0,  voix: 3 },
};

let speaking = false;
function setDuck(on) {
  if (speaking === on) return;
  speaking = on;
  audio.duck(on);
}

/**
 * Fait parler un personnage. Interrompt la réplique en cours.
 * @param {string} text
 * @param {string} [qui] clé de PROFILS
 */
export function speak(text, qui = 'conservateur') {
  if (!hasSpeech || !text) return;
  try {
    speechSynthesis.cancel();
    const p = PROFILS[qui] || PROFILS.conservateur;
    const u = new SpeechSynthesisUtterance(text);
    u.lang = 'fr-FR';
    u.rate = p.rate; u.pitch = p.pitch; u.volume = 1;
    if (voices.length) u.voice = voices[p.voix % voices.length];
    u.onstart = () => setDuck(true);
    u.onend = () => setDuck(false);
    u.onerror = () => setDuck(false);
    speechSynthesis.speak(u);
  } catch (_) { setDuck(false); }
}

export function stopSpeaking() {
  if (!hasSpeech) return;
  try { speechSynthesis.cancel(); } catch (_) {}
  setDuck(false);
}

document.addEventListener('visibilitychange', () => { if (document.hidden) stopSpeaking(); });

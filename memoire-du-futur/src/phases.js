// src/phases.js — machine à états du parcours narratif.
// vortex → contexte → restauration (chrono) → ouverture (musée public)

export const PHASE = {
  VORTEX: 'vortex',
  CONTEXTE: 'contexte',
  RESTAURATION: 'restauration',
  OUVERTURE: 'ouverture',
  ACCESSIBLE: 'accessible',
};

const listeners = new Set();

export const run = {
  phase: PHASE.VORTEX,
  visiteur: '',          // nom saisi
  tempsRestant: 300,     // 5 minutes, en secondes
  dureeTotale: 300,
  restaures: new Set(),  // ids d'œuvres restaurées
  tentatives: 0,
  bonnes: 0,
  termine: false,
  paused: false,
  zen: false,
};

export function onPhase(fn) { listeners.add(fn); return () => listeners.delete(fn); }
export function emitPhase(evt) { listeners.forEach((fn) => fn(evt)); }

export function setPhase(p) {
  if (run.phase === p) return;
  run.phase = p;
  emitPhase({ type: 'phase', phase: p });
}

export function resetRun() {
  run.phase = PHASE.VORTEX;
  run.tempsRestant = run.dureeTotale;
  run.restaures.clear();
  run.tentatives = 0;
  run.bonnes = 0;
  run.termine = false;
  run.paused = false;
  run.zen = false;
  emitPhase({ type: 'reset' });
}

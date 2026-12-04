// src/state.js — état minimal avec reset propre.
const listeners = new Set();

export const state = {
  stage: 'intro',
  saved: new Set(),
  memories: new Map(),
  total: 0,
  decayRate: 0.009,
};

export function emit(evt) { listeners.forEach((fn) => fn(evt)); }
export function onEvent(fn) { listeners.add(fn); return () => listeners.delete(fn); }

export function initArtworks(oeuvres) {
  state.total = oeuvres.length;
  oeuvres.forEach((o) => state.memories.set(o.id, 1));
}

export function saveArtwork(id) {
  if (state.saved.has(id)) return false;
  state.saved.add(id);
  state.memories.set(id, 1);
  emit({ type: 'saved', id, count: state.saved.size });
  return true;
}

export function resetAll(oeuvres) {
  state.saved.clear();
  oeuvres.forEach((o) => state.memories.set(o.id, 1));
  emit({ type: 'reset' });
}

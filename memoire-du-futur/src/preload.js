// src/preload.js — préchargement progressif en tâche de fond.
// Objectif : quand l'utilisateur quitte le vortex puis le briefing, les textures
// des 12 œuvres et la musique sont déjà en mémoire. L'entrée dans le musée doit
// être instantanée.
//
// Astuce : on cède la main au moteur de rendu entre chaque œuvre pour ne pas
// bloquer les animations du briefing (requestIdleCallback → requestAnimationFrame).

import { paintArtwork } from './artwork-visuals.js';

/** Un petit yield non-bloquant : libère la main au navigateur. */
function yieldToEngine() {
  return new Promise((resolve) => {
    if (typeof requestIdleCallback === 'function') {
      requestIdleCallback(resolve, { timeout: 80 });
    } else {
      requestAnimationFrame(() => resolve());
    }
  });
}

/**
 * Précharge toutes les textures d'œuvres en tâche de fond. Chaque œuvre est
 * peinte puis stockée dans un cache consultable par ID.
 * @param {object} THREE module three.js
 * @param {Array} oeuvres liste des œuvres
 * @param {Array} salles liste des salles (pour les couleurs)
 * @returns {Promise<Map<string, THREE.Texture>>} cache id → texture
 */
export async function preloadArtworks(THREE, oeuvres, salles) {
  const cache = new Map();
  const colorOf = (id) => salles.find((s) => s.id === id)?.couleur || '#e9c577';

  for (const o of oeuvres) {
    await yieldToEngine();
    try {
      cache.set(o.id, paintArtwork(THREE, o, colorOf(o.salle)));
    } catch (err) {
      // Si une texture échoue, on laisse artworks.js régénérer à la volée
      console.warn('[preload]', o.id, err);
    }
  }
  return cache;
}

/**
 * Peut-on raccourcir la peinture d'une œuvre si elle est déjà en cache ?
 * Factorisé ici pour rester cohérent avec artworks.js.
 */
export function pickTexture(cache, THREE, o, salleColor) {
  const hit = cache?.get?.(o.id);
  if (hit) return hit;
  return paintArtwork(THREE, o, salleColor);
}

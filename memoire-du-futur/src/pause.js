// src/pause.js — menu de pause partagé.
// Touche P ou Échap : ouvre un overlay. Le rendu continue (c'est léger), mais le
// chronomètre, l'effacement des œuvres et les déplacements s'arrêtent, et la
// musique baisse d'un cran. Reprise, Mode Zen (sans chrono), Recommencer.

import { emit } from './state.js';
import { run } from './phases.js';

let el, open = false, hooks = {}, keyBound = false;

/** Installe le menu de pause. */
export function initPause({ audio, oeuvres, onOpen, onResume, onRestart, onZenToggle }) {
  hooks = { audio, oeuvres, onOpen, onResume, onRestart, onZenToggle };

  if (!el) {
    el = document.createElement('div');
    el.id = 'pause-menu';
    el.className = 'hidden';
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-labelledby', 'pause-title');
    el.setAttribute('aria-modal', 'true');
    el.innerHTML = `
      <div class="pause-inner">
        <p class="pause-eyebrow">Visite interrompue</p>
        <h2 id="pause-title">En pause</h2>
        <p class="pause-help">Vos souvenirs patientent. Ils ne s'effacent pas pendant que vous pensez.</p>
        <div class="pause-actions">
          <button type="button" id="btn-resume">Reprendre</button>
          <button type="button" id="btn-zen">Activer le mode Zen</button>
          <button type="button" id="btn-pause-restart">Recommencer</button>
        </div>
        <p class="pause-tip">P ou Échap pour basculer la pause</p>
      </div>
    `;
    document.body.appendChild(el);

    el.querySelector('#btn-resume').addEventListener('click', () => close());
    el.querySelector('#btn-pause-restart').addEventListener('click', () => {
      close();
      hooks.onRestart?.();
    });
    el.querySelector('#btn-zen').addEventListener('click', () => {
      run.zen = !run.zen;
      updateZenButton();
      hooks.onZenToggle?.();
    });
  }

  if (keyBound) return;
  keyBound = true;
  window.addEventListener('keydown', (e) => {
    // Ne pas intercepter dans les champs de saisie, un quiz ou l'écran de bilan
    if (document.querySelector('#quiz:not(.hidden)') || document.querySelector('#end:not(.hidden)')) return;
    const f = document.activeElement;
    if (['INPUT', 'TEXTAREA'].includes(f?.tagName) && f.offsetParent !== null) return;
    if (e.key === 'p' || e.key === 'P' || e.key === 'Escape') {
      if (run.phase === 'restauration' || run.phase === 'ouverture') {
        e.preventDefault();
        toggle();
      }
    }
  });
}

function updateZenButton() {
  const b = el?.querySelector('#btn-zen');
  if (!b) return;
  b.textContent = run.zen ? '✓ Mode Zen actif (chrono coupé)' : 'Activer le mode Zen';
  b.setAttribute('aria-pressed', String(run.zen));
}

/** Est-ce qu'on est en pause ? */
export function isPaused() { return open; }

export function toggle() { open ? close() : openMenu(); }

export function openMenu() {
  if (open) return;
  open = true;
  run.paused = true;
  el.classList.remove('hidden');
  updateZenButton();
  // Baisse la musique sans la couper
  hooks.audio?.setMusicLevel?.(0.25);
  hooks.onOpen?.();
  el.querySelector('#btn-resume')?.focus();
  emit({ type: 'pause', paused: true });
}

export function close() {
  if (!open) return;
  open = false;
  run.paused = false;
  el.classList.add('hidden');
  hooks.audio?.setMusicLevel?.(1);
  hooks.onResume?.();
  emit({ type: 'pause', paused: false });
}

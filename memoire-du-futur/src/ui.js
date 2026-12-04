// src/ui.js — HUD, chrono, prompts, bulle du guide, bilan.
import { state, onEvent } from './state.js';

const el = (id) => document.getElementById(id);
let barTimer = null;
let ctx = null; // { oeuvres, salles, run }

export function initUI({ oeuvres, salles, run, onVisiter, onReplay }) {
  ctx = { oeuvres, salles, run };

  const counter = el('counter');
  const bar = el('decay-bar');
  const prompt = el('prompt');
  const bubble = el('guide-bubble');
  const endScreen = el('end');

  el('btn-visiter').onclick = () => onVisiter?.();
  el('btn-replay').onclick = () => onReplay?.();
  el('btn-copy').onclick = () => copyBilan(oeuvres, run);

  refreshCounter();

  onEvent((e) => {
    switch (e.type) {
      case 'saved':
        refreshCounter();
        break;
      case 'prompt':
        if (e.show) { prompt.textContent = e.text; prompt.classList.remove('hidden'); }
        else prompt.classList.add('hidden');
        break;
      case 'bubble':
        if (e.show) { bubble.textContent = e.text; bubble.dataset.who = e.who || 'Le Conservateur'; bubble.classList.remove('hidden'); }
        else bubble.classList.add('hidden');
        break;
      case 'end':
        renderEnd(e, oeuvres, salles);
        break;
      case 'reset':
        refreshCounter();
        bar.style.width = '100%';
        endScreen.classList.add('hidden');
        prompt.classList.add('hidden');
        bubble.classList.add('hidden');
        break;
    }
  });

  function refreshCounter() {
    counter.textContent = `${state.saved.size} / ${state.total} souvenirs restaurés`;
  }

  if (barTimer) clearInterval(barTimer);
  barTimer = setInterval(() => {
    if (document.hidden) return;
    let sum = 0;
    state.memories.forEach((m) => (sum += m));
    const avg = state.total ? sum / state.total : 1;
    bar.style.width = (avg * 100).toFixed(1) + '%';
    bar.style.background = avg > 0.5
      ? 'linear-gradient(to right, var(--c-ok), var(--accent))'
      : 'linear-gradient(to right, var(--c-warn), var(--accent))';
  }, 600);
}

/** Affiche/masque le HUD de jeu. */
export function showHud(visible, { chrono = true } = {}) {
  ['brand', 'hud-right', 'help'].forEach((id) => {
    el(id).classList.toggle('hidden', !visible);
  });
  const c = el('chrono');
  c.classList.toggle('hidden-soft', !chrono);
  el('bar-label').textContent = chrono ? 'mémoire collective' : 'œuvres exposées';
}

export function showServices(visible) {
  el('services').classList.toggle('hidden', !visible);
}

/** Met à jour le chronomètre (secondes restantes). */
export function setChrono(seconds) {
  const c = el('chrono');
  const s = Math.max(0, Math.ceil(seconds));
  const m = Math.floor(s / 60);
  const r = s % 60;
  c.textContent = `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
  c.classList.toggle('urgent', s <= 60);
}

/** Bandeau d'ouverture, visible quelques secondes. */
export function flashBanner(title, sub) {
  const b = el('opening-banner');
  el('ob-title').textContent = title;
  el('ob-sub').textContent = sub || '';
  b.classList.remove('hidden');
  setTimeout(() => b.classList.add('hidden'), 5200);
}

function renderEnd(e, oeuvres, salles) {
  el('end-eyebrow').textContent = e.eyebrow || '';
  el('end-title').textContent = e.title;
  el('end-message').textContent = e.body;

  const statsWrap = el('end-stats');
  statsWrap.innerHTML = '';
  (e.stats || []).forEach((s) => {
    const d = document.createElement('div');
    d.className = 'end-stat';
    d.innerHTML = `<b>${escapeHtml(s.value)}</b><span>${escapeHtml(s.label)}</span>`;
    statsWrap.appendChild(d);
  });

  const list = el('end-list');
  list.innerHTML = '';
  oeuvres.forEach((o) => {
    const ok = state.saved.has(o.id);
    const s = salles.find((x) => x.id === o.salle);
    const card = document.createElement('article');
    card.className = 'end-card' + (ok ? '' : ' is-lost');
    if (ok && s) card.style.borderLeftColor = s.couleur;
    card.innerHTML = `
      <div class="end-card-icon">✦</div>
      <div>
        <h4>${escapeHtml(o.titre)} <small>· ${o.annee}</small></h4>
        <p>${ok ? escapeHtml(o.resume) : 'Souvenir perdu — l\'énigme n\'a pas été résolue.'}</p>
      </div>`;
    list.appendChild(card);
  });

  el('end').classList.remove('hidden');
}

async function copyBilan(oeuvres, run) {
  const btn = el('btn-copy');
  const saved = oeuvres.filter((o) => state.saved.has(o.id));
  const lignes = saved.map((o) => `• ${o.titre} (${o.annee}) — ${o.resume}`);
  const texte = [
    `Mémoire du Futur — bilan de ${run.visiteur || 'un voyageur anonyme'}`,
    `${state.saved.size}/${state.total} souvenirs restaurés.`,
    '',
    ...(lignes.length ? lignes : ['Aucun souvenir restauré.']),
    '',
    'Musée des réussites de l\'Humanité, 2006 → 2046. #NuitDeLInfo2026',
  ].join('\n');
  try {
    await navigator.clipboard.writeText(texte);
    btn.textContent = '✓ Bilan copié';
  } catch {
    btn.textContent = 'Copie indisponible';
  }
  setTimeout(() => (btn.textContent = 'Copier mon bilan'), 2200);
}

function escapeHtml(s) {
  return String(s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

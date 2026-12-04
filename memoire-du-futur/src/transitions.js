// src/transitions.js — fondu noir partagé entre tous les actes.
// Utilisé pour enchaîner vortex → briefing → musée → bilan sans cut brutal.
//
// Un unique élément DOM superposé plein écran, animé par opacité CSS.
// Léger (une div, deux transitions) et accessible (pointer-events: none pendant le fondu).

let el = null;

function ensureEl() {
  if (el) return el;
  el = document.createElement('div');
  el.id = 'transition-veil';
  el.setAttribute('aria-hidden', 'true');
  Object.assign(el.style, {
    position: 'fixed',
    inset: '0',
    background: '#000',
    opacity: '0',
    zIndex: '50',
    pointerEvents: 'none',
    transition: 'opacity 650ms cubic-bezier(.4,0,.2,1)',
  });
  document.body.appendChild(el);
  return el;
}

/** Voile progressivement l'écran (noir par défaut, blanc pour « l'arrivée dans la lumière »). */
export function fadeOut(duration = 650, color = '#000') {
  const v = ensureEl();
  v.style.background = color;
  v.style.transition = `opacity ${duration}ms cubic-bezier(.4,0,.2,1)`;
  return new Promise((resolve) => {
    requestAnimationFrame(() => {
      v.style.opacity = '1';
      setTimeout(resolve, duration + 20);
    });
  });
}

/** Revient à l'image progressivement. Résout quand c'est fini. */
export function fadeIn(duration = 650) {
  const v = ensureEl();
  v.style.transition = `opacity ${duration}ms cubic-bezier(.4,0,.2,1)`;
  return new Promise((resolve) => {
    requestAnimationFrame(() => {
      v.style.opacity = '0';
      setTimeout(resolve, duration + 20);
    });
  });
}

/** Hop : fade out, exécute `inBetween`, fade in. */
export async function crossFade(inBetween, { out = 500, hold = 60, inD = 650 } = {}) {
  await fadeOut(out);
  await new Promise((r) => setTimeout(r, hold));
  await Promise.resolve(inBetween?.());
  await fadeIn(inD);
}

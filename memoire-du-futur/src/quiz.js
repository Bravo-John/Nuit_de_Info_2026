// src/quiz.js — overlay d'énigme : énoncé, 4 choix, validation, explication.
// Le chrono global continue de tourner pendant la réponse (la pression fait partie du jeu).
import questionsData from './data/questions.json';

const QUESTIONS = questionsData.questions;

let el = null;        // conteneur racine
let current = null;   // { oeuvre, onResolve }
let keyHandler = null;
let autoTimer = null;

export function hasQuestion(oeuvreId) {
  return Boolean(QUESTIONS[oeuvreId]);
}

export function getQuestion(oeuvreId) {
  return QUESTIONS[oeuvreId] || null;
}

export function isOpen() {
  return Boolean(current);
}

function ensureDom() {
  if (el) return el;
  el = document.getElementById('quiz');
  return el;
}

/**
 * Ouvre l'énigme liée à une œuvre.
 * @param {object} oeuvre l'œuvre concernée
 * @param {object} salle sa salle (pour la couleur)
 * @param {(ok:boolean)=>void} onResolve rappel après fermeture
 */
export function openQuiz(oeuvre, salle, onResolve, { indice = null } = {}) {
  const q = QUESTIONS[oeuvre.id];
  if (!q || current) { onResolve?.(false); return; }

  ensureDom();
  current = { oeuvre, onResolve, box: null };

  const couleur = salle?.couleur || '#e9c577';
  el.style.setProperty('--q-color', couleur);
  el.innerHTML = '';

  const box = document.createElement('div');
  box.className = 'quiz-box';
  box.setAttribute('role', 'dialog');
  box.setAttribute('aria-modal', 'true');
  box.setAttribute('aria-labelledby', 'quiz-enonce');

  box.innerHTML = `
    <div class="quiz-head">
      <div class="quiz-head-text">
        <p class="quiz-domaine">${escapeHtml(q.domaine)}</p>
        <h3>${escapeHtml(oeuvre.titre)} <small>· ${oeuvre.annee}</small></h3>
      </div>
    </div>
    <p class="quiz-enonce" id="quiz-enonce">${escapeHtml(q.enonce)}</p>
    ${indice ? `<p class="quiz-indice"><b>Indice de ${escapeHtml(indice.de)}</b> ${escapeHtml(indice.texte)}</p>` : ''}
    <div class="quiz-choix" role="group" aria-label="Réponses possibles"></div>
    <div class="quiz-feedback hidden" aria-live="polite"></div>
    <div class="quiz-foot">
      <button type="button" class="quiz-skip">Passer cette énigme (Échap)</button>
    </div>
  `;

  const choixWrap = box.querySelector('.quiz-choix');
  const feedback = box.querySelector('.quiz-feedback');
  const skipBtn = box.querySelector('.quiz-skip');

  const buttons = q.choix.map((texte, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'quiz-choice';
    b.innerHTML = `<span class="quiz-letter">${'ABCD'[i]}</span><span>${escapeHtml(texte)}</span>`;
    b.addEventListener('click', () => answer(i));
    choixWrap.appendChild(b);
    return b;
  });

  let resolved = false;

  function answer(index) {
    if (resolved) return;
    resolved = true;
    const ok = index === q.reponse;

    buttons.forEach((b, i) => {
      b.disabled = true;
      if (i === q.reponse) b.classList.add('is-correct');
      else if (i === index) b.classList.add('is-wrong');
    });

    feedback.classList.remove('hidden');
    feedback.classList.add(ok ? 'is-ok' : 'is-ko');
    feedback.innerHTML = `
      <strong>${ok ? '✦ Souvenir restauré' : '✧ Souvenir encore flou'}</strong>
      <p>${escapeHtml(q.explication)}</p>
    `;
    skipBtn.textContent = ok ? 'Continuer la visite' : 'Revenir plus tard';
    skipBtn.classList.add('is-primary');
    skipBtn.focus();

    // Fermeture auto après lecture de l'explication.
    // Le minuteur est annulé si l'on ferme avant : sinon il fermait l'énigme
    // SUIVANTE et la validait sans réponse.
    clearTimeout(autoTimer);
    autoTimer = setTimeout(() => close(ok), ok ? 6000 : 7000);
    current.result = ok;
  }

  function close(ok) {
    clearTimeout(autoTimer); autoTimer = null;
    if (!el || current?.box !== box) return;
    el.classList.add('hidden');
    el.innerHTML = '';
    const cb = current?.onResolve;
    current = null;
    if (keyHandler) { window.removeEventListener('keydown', keyHandler, true); keyHandler = null; }
    cb?.(Boolean(ok), resolved);
  }

  skipBtn.addEventListener('click', () => close(current?.result === true));

  keyHandler = (e) => {
    if (!current) return;
    e.stopPropagation();
    if (e.key === 'Escape') { e.preventDefault(); close(current.result === true); return; }
    const idx = ['a', 'b', 'c', 'd'].indexOf(e.key.toLowerCase());
    if (idx >= 0 && !resolved) { e.preventDefault(); answer(idx); return; }
    const num = Number(e.key);
    if (num >= 1 && num <= 4 && !resolved) { e.preventDefault(); answer(num - 1); }
  };
  window.addEventListener('keydown', keyHandler, true);

  current.box = box;
  el.appendChild(box);
  el.classList.remove('hidden');
  buttons[0]?.focus();
}

export function closeQuiz() {
  clearTimeout(autoTimer); autoTimer = null;
  if (!current || !el) return;
  el.classList.add('hidden');
  el.innerHTML = '';
  const cb = current.onResolve;
  current = null;
  if (keyHandler) { window.removeEventListener('keydown', keyHandler, true); keyHandler = null; }
  cb?.(false);
}

function escapeHtml(s) {
  return String(s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

// src/a11y.js — visite accessible en HTML pur : même contenu, mêmes énigmes,
// navigable au clavier et lisible par lecteur d'écran, sans 3D ni chrono.
import { state, saveArtwork, onEvent } from './state.js';
import { getQuestion } from './quiz.js';

export function openAccessibleView(salles, oeuvres) {
  const main = document.getElementById('a11y');
  main.classList.remove('hidden');
  main.innerHTML = '';

  const h = document.createElement('h2');
  h.textContent = 'Visite accessible — Mémoire du Futur';
  main.appendChild(h);

  const intro = document.createElement('p');
  intro.textContent =
    "Vous revenez de 2046 et vos souvenirs s'effacent. Répondez à l'énigme de chaque invention pour la restaurer. Ici, pas de chronomètre : prenez le temps qu'il vous faut.";
  main.appendChild(intro);

  const avert = document.createElement('p');
  avert.className = 'warn';
  avert.textContent = 'Toutes les inventions ci-dessous sont fictives : ce sont des souvenirs imaginés du futur.';
  main.appendChild(avert);

  const counter = document.createElement('p');
  counter.setAttribute('role', 'status');
  counter.setAttribute('aria-live', 'polite');
  counter.textContent = `${state.saved.size} / ${state.total} souvenirs restaurés`;
  main.appendChild(counter);

  onEvent((e) => {
    if (e.type === 'saved' || e.type === 'reset') {
      counter.textContent = `${state.saved.size} / ${state.total} souvenirs restaurés`;
    }
  });

  salles.forEach((salle) => {
    const sec = document.createElement('section');
    sec.className = 'a11y-salle';
    sec.style.setProperty('--c', salle.couleur);

    const h3 = document.createElement('h3');
    h3.innerHTML = `${escapeHtml(salle.titre)} <small>${escapeHtml(salle.theme)} · ${escapeHtml(salle.decennie || '')}</small>`;
    sec.appendChild(h3);

    const p = document.createElement('p');
    p.textContent = salle.intro;
    sec.appendChild(p);

    const list = document.createElement('ol');
    list.className = 'a11y-oeuvres';

    oeuvres.filter((o) => o.salle === salle.id).forEach((o) => {
      const li = document.createElement('li');

      const h4 = document.createElement('h4');
      h4.textContent = `${o.titre} (${o.annee})`;
      li.appendChild(h4);

      const resume = document.createElement('p');
      resume.innerHTML = `<strong>${escapeHtml(o.resume)}</strong>`;
      li.appendChild(resume);

      const q = getQuestion(o.id);
      if (q && !state.saved.has(o.id)) {
        li.appendChild(buildEnigme(o, q, li));
      } else {
        li.appendChild(buildDetails(o));
      }

      list.appendChild(li);
    });

    sec.appendChild(list);
    main.appendChild(sec);
  });

  main.focus?.();
}

/** Bloc énigme accessible : énoncé, boutons de réponse, explication. */
function buildEnigme(o, q, container) {
  const wrap = document.createElement('div');
  wrap.className = 'a11y-enigme';

  const dom = document.createElement('p');
  dom.innerHTML = `<small>Énigme · ${escapeHtml(q.domaine)} · </small>`;
  wrap.appendChild(dom);

  const enonce = document.createElement('p');
  enonce.id = `enonce-${o.id}`;
  enonce.textContent = q.enonce;
  wrap.appendChild(enonce);

  const group = document.createElement('div');
  group.setAttribute('role', 'group');
  group.setAttribute('aria-labelledby', enonce.id);

  const feedback = document.createElement('p');
  feedback.className = 'a11y-expl';
  feedback.setAttribute('role', 'status');
  feedback.setAttribute('aria-live', 'polite');

  const buttons = q.choix.map((texte, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'ghost';
    b.textContent = `${'ABCD'[i]}. ${texte}`;
    b.style.display = 'block';
    b.style.width = '100%';
    b.style.textAlign = 'left';
    b.addEventListener('click', () => {
      const ok = i === q.reponse;
      buttons.forEach((x) => (x.disabled = true));
      if (ok) {
        saveArtwork(o.id);
        b.textContent = `✓ ${b.textContent}`;
        feedback.textContent = `Souvenir restauré. ${q.explication}`;
      } else {
        b.textContent = `✗ ${b.textContent}`;
        buttons[q.reponse].textContent = `✓ ${buttons[q.reponse].textContent}`;
        feedback.textContent = `Réponse attendue : ${'ABCD'[q.reponse]}. ${q.explication}`;
      }
      // Révèle l'histoire complète dans tous les cas (vocation pédagogique)
      wrap.after(buildDetails(o));
    });
    group.appendChild(b);
    return b;
  });

  wrap.appendChild(group);
  wrap.appendChild(feedback);
  return wrap;
}

/** Détails complets de l'œuvre (histoire, impact, inventeur). */
function buildDetails(o) {
  const d = document.createElement('div');
  d.innerHTML = `
    <p>${escapeHtml(o.histoire)}</p>
    <p><em>Impact :</em> ${escapeHtml(o.impact)}</p>
    <p><em>Inventeur imaginé :</em> ${escapeHtml(o.inventeur)}</p>
  `;
  return d;
}

function escapeHtml(s) {
  return String(s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

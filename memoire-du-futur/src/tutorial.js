// src/tutorial.js — tutoriel guidé par l'action.
// Le Conservateur explique une chose à la fois ; chaque étape se valide toute
// seule quand le visiteur l'a faite. Le chronomètre est gelé pendant ce temps.
// Passable à tout moment, rejouable avec le bouton « ? ».

const isTouch = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;
const key = (k) => `<kbd>${k}</kbd>`;

/** Étapes : texte affiché, phrase dite, condition de validation. */
const STEPS = [
  {
    id: 'regard',
    titre: 'Regardez autour de vous',
    texte: isTouch
      ? 'Glissez le doigt sur la moitié droite de l’écran.'
      : `Cliquez-glissez avec la souris, ou utilisez ${key('←')} ${key('→')}.`,
    voix: (nom) => `Bienvenue en 2046${nom ? ', ' + nom : ''}. Je vais vous montrer. D'abord, tournez-vous, regardez autour de vous.`,
    done: (s) => s.turned > 1.0,
  },
  {
    id: 'marche',
    titre: 'Avancez',
    texte: isTouch
      ? 'Posez le pouce sur la moitié gauche : c’est un joystick.'
      : `${key('Z')} ou ${key('↑')} pour avancer, ${key('Maj')} pour courir. Ou cliquez simplement au sol pour vous y rendre.`,
    voix: 'Bien. Maintenant, avancez de quelques pas.',
    done: (s) => s.walked > 2.5,
  },
  {
    id: 'lumen',
    titre: 'Suivez Lumen',
    texte: 'Le petit drone trace un fil lumineux jusqu’à l’œuvre la plus proche à sauver. La boussole, en haut, indique les quatre salles.',
    voix: 'Voici Lumen, notre drone. Suivez son fil lumineux jusqu’à une galerie.',
    done: (s) => s.inGallery,
  },
  {
    id: 'viser',
    titre: 'Visez une œuvre',
    texte: 'Placez le viseur, au centre de l’écran, sur un tableau qui s’efface.',
    voix: 'Regardez ce tableau. Il s’efface déjà. Visez-le.',
    done: (s) => s.aiming,
  },
  {
    id: 'enigme',
    titre: 'Ouvrez son énigme',
    texte: isTouch ? 'Touchez le tableau.' : `${key('Espace')} ou un clic sur le tableau.`,
    voix: 'Ouvrez son énigme. Une bonne réponse, et le souvenir est sauvé.',
    done: (s) => s.quizOpened,
  },
];

const OUTRO = isTouch
  ? 'Vous êtes prêt. Parlez aux gardiens pour un indice, en les touchant.'
  : `Vous êtes prêt. ${key('Espace')} face à un gardien : un indice · ${key('P')} pause · ${key('G')} fil de Lumen · ${key('?')} revoir ce tutoriel`;

let doneFlag = false;
try { doneFlag = localStorage.getItem('mdf-tuto') === '1'; } catch (_) { /* stockage indisponible */ }

export class Tutorial {
  /**
   * @param {object} hooks
   * @param {(text:string)=>void} hooks.say    voix + sous-titre du Conservateur
   * @param {()=>void} hooks.onStep            effet sonore d'étape validée
   * @param {(id:string)=>void} hooks.onEnter  appelé au début de chaque étape
   * @param {()=>void} hooks.onEnd             fin ou abandon du tutoriel
   */
  constructor(hooks) {
    this.hooks = hooks;
    this.el = document.getElementById('tuto');
    this.active = false;
    this.step = -1;
    this.stats = null;
    this.el.querySelector('#tuto-skip').addEventListener('click', () => this.skip());
    window.__tuto = this;   // utilisé par les tests automatisés
  }

  static alreadyDone() { return doneFlag; }

  start(nom = '') {
    this.nom = nom;
    this.active = true;
    this.step = -1;
    this.stats = { turned: 0, walked: 0, inGallery: false, aiming: false, quizOpened: false };
    clearTimeout(this._outroTimer);
    this.el.classList.remove('hidden', 'is-outro');
    this._next();
  }

  skip() { this._finish(false); }

  /** À appeler à chaque image avec l'état du joueur. */
  update(dt, s) {
    if (!this.active || this.step < 0) return;
    this.stats.turned += Math.abs(s.yawDelta);
    this.stats.walked += s.distance;
    this.stats.inGallery = s.inGallery;
    this.stats.aiming = s.aiming;
    this.stats.quizOpened = s.quizOpened;
    const st = STEPS[this.step];
    if (st && !this._validating && st.done(this.stats)) {
      this._validating = true;
      this.el.classList.add('is-done');
      this.hooks.onStep?.();
      setTimeout(() => { this._validating = false; this.el.classList.remove('is-done'); this._next(); }, 650);
    }
  }

  _next() {
    this.step++;
    if (this.step >= STEPS.length) { this._finish(true); return; }
    if (this.step === 1) this.stats.walked = 0;
    const st = STEPS[this.step];
    this.el.querySelector('#tuto-count').textContent = `Tutoriel · ${this.step + 1} / ${STEPS.length}`;
    this.el.querySelector('#tuto-title').textContent = st.titre;
    this.el.querySelector('#tuto-text').innerHTML = st.texte;
    const dots = this.el.querySelector('#tuto-dots');
    dots.innerHTML = STEPS.map((_, i) => `<span class="${i < this.step ? 'ok' : i === this.step ? 'on' : ''}"></span>`).join('');
    this.hooks.say?.(typeof st.voix === 'function' ? st.voix(this.nom) : st.voix);
    this.hooks.onEnter?.(st.id);
  }

  _finish(completed) {
    if (!this.active) return;
    this.active = false;
    this.step = -1;
    doneFlag = true;
    try { localStorage.setItem('mdf-tuto', '1'); } catch (_) { /* rien */ }
    if (completed) {
      this.el.querySelector('#tuto-count').textContent = 'Tutoriel terminé';
      this.el.querySelector('#tuto-title').textContent = 'À vous de jouer';
      this.el.querySelector('#tuto-text').innerHTML = OUTRO;
      this.el.querySelector('#tuto-dots').innerHTML = STEPS.map(() => '<span class="ok"></span>').join('');
      this.el.classList.add('is-outro');
      this._outroTimer = setTimeout(() => { this.el.classList.add('hidden'); this.el.classList.remove('is-outro'); }, 7000);
    } else {
      this.el.classList.add('hidden');
    }
    this.hooks.onEnd?.(completed);
  }
}

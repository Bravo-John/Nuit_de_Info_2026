// src/demo-api.js — API de démonstration pour la console (plan B du pitch).
//
// Extraite de main.js pour deux raisons :
//   1. Isoler le code "pour le jury" du code de production
//   2. Permettre de désactiver l'API en un seul import en prod si besoin
//
// Usage dans la console du navigateur :
//   demo.aide()                — liste les commandes
//   demo.allerA('climat')      — se téléporter devant une galerie
//   demo.restaurerTout()       — restaurer les 12 souvenirs d'un coup
//   demo.etat()                — lire l'état courant
//
// Les commandes font appel aux fonctions passées par main.js pour rester
// découplées de l'implémentation interne.

/**
 * @typedef {Object} DemoHandles
 * @property {Array} salles — liste des salles du musée
 * @property {Array} oeuvres — liste des œuvres
 * @property {() => any} controls — accesseur du contrôleur FPS
 * @property {() => any} state — accesseur de l'état du jeu
 * @property {() => any} run — accesseur du runtime (phase, visiteur, etc.)
 * @property {() => any} hover — accesseur de l'œuvre visée
 * @property {Function} teleport — (x, z, yaw) → void
 * @property {Function} restore — (id, oeuvre) → void
 * @property {Function} setChrono — (seconds: number) → void
 * @property {Object} offsets — { ROTUNDA_R, CORR_LEN, GAL_D }
 */

/**
 * Installe l'API de démo sur window.demo.
 * @param {DemoHandles} handles
 */
export function installDemoApi(handles) {
  const { salles, oeuvres, controls, state, run, hover, teleport, restore,
          setChrono, goto, quality, perf } = handles;

  const demo = {
    aide() {
      console.log([
        'demo.allerA("climat"|"corps"|"esprit"|"horizons")',
        '    → se téléporter devant la galerie',
        'demo.hall()           → revenir au centre de la rotonde',
        'demo.restaurerTout()  → restaurer les 12 souvenirs (démo de la constellation)',
        'demo.chrono(sec)      → fixer le temps restant',
        'demo.etat()           → position, œuvre visée, compteur, phase',
        'demo.qualite(0..3)    → forcer un palier de qualité (0 = le plus beau)',
      ].join('\n'));
    },

    allerA(id) {
      const i = salles.findIndex((s) => s.id === id);
      if (i < 0) {
        return 'Salle inconnue. Essayez : ' + salles.map((s) => s.id).join(', ');
      }
      goto(id);
      return `Vous êtes devant ${salles[i].titre}.`;
    },

    hall() {
      goto('hall');
      return 'Retour au hall.';
    },

    /** Mesures de rendu : palier de qualité, appels de dessin, triangles. */
    perf() { return perf?.(); },

    qualite(n) {
      if (n === undefined) return `Palier actuel : ${quality.get()}`;
      quality.set(Number(n));
      return `Palier de qualité : ${quality.get()}`;
    },

    restaurerTout() {
      let count = 0;
      oeuvres.forEach((o) => {
        if (!state().saved.has(o.id)) {
          restore(o.id, o);
          count++;
        }
      });
      return `${count} souvenirs restaurés.`;
    },

    chrono(sec) {
      const n = Math.max(0, Number(sec) || 0);
      run().tempsRestant = n;
      setChrono(n);
      return `Chrono : ${n} s`;
    },

    etat() {
      const c = controls();
      const r = run();
      const s = state();
      return {
        position: c.pos.toArray().map((v) => +v.toFixed(1)),
        oeuvreVisee: hover(),
        restaures: `${s.saved.size}/${s.total}`,
        phase: r.phase,
        visiteur: r.visiteur,
        mode: r.zen ? 'libre' : 'chronométré',
      };
    },
  };

  window.demo = demo;
  return demo;
}

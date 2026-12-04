// src/compass.js — boussole de wayfinding.
// Une bande horizontale en haut de l'écran indique où se trouvent les quatre
// galeries par rapport au regard du visiteur, et combien d'œuvres y restent à
// restaurer. Les repères glissent quand on tourne la tête.

const FOV_DEG = 230;   // amplitude angulaire couverte : assez large pour voir les galeries latérales

export class Compass {
  /**
   * @param {HTMLElement} root conteneur de la boussole
   * @param {Array} salles définitions des salles, dans l'ordre N, E, S, O
   */
  constructor(root, salles) {
    this.root = root;
    this.marks = [];

    const track = document.createElement('div');
    track.className = 'compass-track';

    salles.forEach((salle, i) => {
      // Même convention que world.js : i = 0 → nord, puis sens horaire
      const bearing = (i * Math.PI) / 2;

      const mark = document.createElement('div');
      mark.className = 'compass-mark';
      mark.style.setProperty('--c', salle.couleur);
      mark.innerHTML = `
        <span class="cm-dot"></span>
        <span class="cm-label">${salle.theme}</span>
        <span class="cm-count">0</span>
      `;
      track.appendChild(mark);
      this.marks.push({
        el: mark,
        count: mark.querySelector('.cm-count'),
        bearing,
        id: salle.id,
      });
    });

    // Repère central fixe : la direction du regard
    const needle = document.createElement('div');
    needle.className = 'compass-needle';
    track.appendChild(needle);

    root.appendChild(track);
  }

  /**
   * Met à jour la position des repères.
   * @param {number} yaw orientation de la caméra (radians)
   * @param {(salleId:string)=>number} restantParSalle nombre d'œuvres restant à restaurer
   */
  update(yaw, restantParSalle) {
    const half = (FOV_DEG * Math.PI) / 360;

    for (const m of this.marks) {
      // Écart angulaire entre la direction de la salle et le regard, ramené dans [-π, π]
      let delta = m.bearing - yaw;
      while (delta > Math.PI) delta -= Math.PI * 2;
      while (delta < -Math.PI) delta += Math.PI * 2;

      if (Math.abs(delta) > half) {
        // Hors champ : on masque plutôt que d'empiler les repères sur les bords
        m.el.style.opacity = '0';
        m.el.style.pointerEvents = 'none';
        continue;
      }

      const ratio = delta / half;              // -1 (gauche) … +1 (droite)
      const x = 50 + ratio * 50;               // en pourcentage de la bande
      // Plus on s'écarte du centre, plus le repère s'efface
      const near = 1 - Math.abs(ratio);
      m.el.style.left = `${x}%`;
      m.el.style.opacity = String(0.4 + near * 0.6);
      m.el.style.transform = `translateX(-50%) scale(${0.86 + near * 0.14})`;

      const reste = restantParSalle(m.id);
      m.count.textContent = reste > 0 ? String(reste) : '✓';
      m.el.classList.toggle('is-done', reste === 0);
    }
  }

  show(visible) {
    this.root.classList.toggle('hidden', !visible);
  }
}

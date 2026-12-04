// src/constellation.js — Feature "wow" : à chaque œuvre sauvée, une trace lumineuse dorée
// relie l'emplacement de l'œuvre à l'orbe centrale, et une étoile apparaît sur l'orbe.
// À 12/12, toute la rotonde brille d'une constellation.
import * as THREE from 'three';

const CURVE_SEGMENTS = 48;
const DRAW_DURATION = 1.8; // secondes pour tracer

export class Constellation {
  constructor(scene, orbAnchor) {
    this.scene = scene;
    this.orbAnchor = orbAnchor.clone();
    this.threads = new Map(); // oeuvreId -> { mesh, mat, progress, star }
    this.starGroup = new THREE.Group();
    scene.add(this.starGroup);
  }

  /** Dessine une trace depuis `from` jusqu'à l'orbe. Animation douce en 1.8s. */
  add(oeuvreId, from) {
    if (this.threads.has(oeuvreId)) return;

    // Courbe en arc (passe un peu au-dessus du sol)
    const start = new THREE.Vector3(from.x, 0.08, from.z);
    const end = this.orbAnchor.clone();
    const mid = start.clone().lerp(end, 0.5);
    mid.y = Math.max(start.y, end.y) + 1.5;

    const curve = new THREE.CatmullRomCurve3([start, mid, end]);

    // On construit une TubeGeometry progressive en animant drawRange
    // Fil de cuivre lumineux : en mélange normal, il reste visible sur le décor clair
    const tubeGeo = new THREE.TubeGeometry(curve, CURVE_SEGMENTS, 0.045, 8, false);
    const mat = new THREE.MeshBasicMaterial({
      color: '#e08a3a',
      transparent: true,
      opacity: 0.95,
      depthWrite: false,
      toneMapped: false,
    });
    const mesh = new THREE.Mesh(tubeGeo, mat);
    mesh.frustumCulled = false;
    const total = tubeGeo.index.count;
    mesh.geometry.setDrawRange(0, 0);
    this.scene.add(mesh);

    // Petite étoile sur l'orbe à la fin de l'animation
    const star = new THREE.Mesh(
      new THREE.SphereGeometry(0.16, 14, 10),
      new THREE.MeshBasicMaterial({ color: '#ffc46b', transparent: true, opacity: 0, toneMapped: false })
    );
    // Position aléatoire autour de l'orbe
    const a = Math.random() * Math.PI * 2;
    const inc = Math.random() * Math.PI - Math.PI / 2;
    const r = 1.4;
    star.position.set(
      this.orbAnchor.x + r * Math.cos(inc) * Math.cos(a),
      this.orbAnchor.y + r * Math.sin(inc),
      this.orbAnchor.z + r * Math.cos(inc) * Math.sin(a)
    );
    star.userData.base = star.position.clone();
    this.starGroup.add(star);

    this.threads.set(oeuvreId, { mesh, mat, star, progress: 0, total });
  }

  update(dt, t) {
    this.threads.forEach((th) => {
      if (th.progress < 1) {
        th.progress = Math.min(1, th.progress + dt / DRAW_DURATION);
        const count = Math.floor(th.total * th.progress);
        th.mesh.geometry.setDrawRange(0, count);
        if (th.progress >= 1) th.star.material.opacity = 1;
      }
      // Scintillement léger sur les étoiles finies
      if (th.progress >= 1) {
        const k = 0.75 + Math.sin(t * 3 + th.star.position.x * 0.5) * 0.25;
        th.star.material.opacity = k;
        th.star.scale.setScalar(0.9 + k * 0.3);
      }
    });
    // Rotation lente de l'ensemble des étoiles autour de l'orbe
    this.starGroup.rotation.y += dt * 0.08;
    this.starGroup.position.copy(this.orbAnchor);
    this.starGroup.position.sub(this.orbAnchor); // no-op, keep explicit
  }

  reset() {
    this.threads.forEach((th) => {
      this.scene.remove(th.mesh);
      th.mesh.geometry.dispose();
      th.mat.dispose();
    });
    this.threads.clear();
    while (this.starGroup.children.length) {
      const s = this.starGroup.children[0];
      this.starGroup.remove(s);
      s.geometry.dispose();
      s.material.dispose();
    }
  }
}

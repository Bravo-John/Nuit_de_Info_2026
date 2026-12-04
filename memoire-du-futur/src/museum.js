// src/museum.js — Acte IV : les services du musée ouvert au public.
// - Visite guidée automatique (la caméra est conduite d'œuvre en œuvre, le guide commente)
// - Collection insolite (vitrine centrale avec objets improbables du futur)
// - Exposition éphémère (change à chaque session, affichée dans la rotonde)
import * as THREE from 'three';

/* ------------------------------------------------------------------ */
/* Collection insolite : objets improbables sous vitrine               */
/* ------------------------------------------------------------------ */

const INSOLITES = [
  { icone: '🎫', titre: 'Le dernier ticket papier', legende: 'Métro de Paris, 2031. Oblitéré pour la dernière fois un mardi matin.' },
  { icone: '🔌', titre: 'Le chargeur universel', legende: '2028. Fin de la guerre des connecteurs, après dix-sept standards concurrents.' },
  { icone: '🧊', titre: 'Carotte de glace n° 4412', legende: 'Groenland, 2039. Le dernier échantillon prélevé avant la fonte du site.' },
  { icone: '📼', titre: 'Sauvegarde du vieil internet', legende: '2033. Douze pétaoctets de pages web gravés sur verre, lisibles dans mille ans.' },
  { icone: '🐝', titre: 'La ruche sentinelle', legende: '2035. Première ruche connectée ayant déclenché l\'interdiction d\'un pesticide.' },
  { icone: '✉️', titre: 'Le dernier spam', legende: '2040. Conservé comme témoin d\'une époque où l\'on filtrait plus qu\'on ne lisait.' },
];

/* ------------------------------------------------------------------ */
/* Expositions éphémères : une tirée au sort par session               */
/* ------------------------------------------------------------------ */

const EPHEMERES = [
  {
    titre: 'Mains d\'atelier',
    sousTitre: 'Exposition éphémère · 3 semaines',
    texte: 'Portraits des bricoleurs, soudeuses et codeurs anonymes dont les prototypes ratés ont précédé chaque réussite exposée ici.',
  },
  {
    titre: 'Les échecs fertiles',
    sousTitre: 'Exposition éphémère · 1 mois',
    texte: 'Quarante projets qui n\'ont jamais abouti, et les douze inventions qu\'ils ont rendues possibles malgré tout.',
  },
  {
    titre: 'Lettres à 2046',
    sousTitre: 'Exposition éphémère · 2 semaines',
    texte: 'Des milliers de lettres écrites en 2026 par des lycéens à leur futur. Certaines ont été tenues parole.',
  },
  {
    titre: 'Le bruit d\'avant',
    sousTitre: 'Exposition éphémère · 10 jours',
    texte: 'Archive sonore des villes thermiques : moteurs, klaxons, alarmes. Un vacarme que plus personne n\'entend.',
  },
];

/* ------------------------------------------------------------------ */

function panelTexture(lines, { w = 1024, h = 512, bg = 'rgba(250,247,240,0.96)', accent = '#b8733a' } = {}) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const ctx = c.getContext('2d');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);
  // Liseré doré
  ctx.strokeStyle = accent; ctx.lineWidth = 6;
  ctx.strokeRect(14, 14, w - 28, h - 28);

  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const step = h / (lines.length + 1);
  lines.forEach((l, i) => {
    ctx.font = `${l.weight || 'bold'} ${l.italic ? 'italic ' : ''}${l.size}px Georgia, serif`;
    ctx.fillStyle = l.color || '#22302a';
    wrapText(ctx, l.text, w / 2, step * (i + 1), w - 120, l.size * 1.25);
  });
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function wrapText(ctx, text, x, y, maxW, lh) {
  const words = String(text).split(' ');
  const lines = [];
  let line = '';
  for (const w of words) {
    const test = line ? line + ' ' + w : w;
    if (ctx.measureText(test).width > maxW && line) { lines.push(line); line = w; }
    else line = test;
  }
  if (line) lines.push(line);
  const top = y - ((lines.length - 1) * lh) / 2;
  lines.forEach((l, i) => ctx.fillText(l, x, top + i * lh));
}

/**
 * Construit les éléments du musée public. Tout est masqué au départ,
 * et révélé par `open()` quand le joueur a restauré le musée.
 */
export class PublicMuseum {
  constructor(scene, rotundaRadius) {
    this.scene = scene;
    this.group = new THREE.Group();
    this.group.visible = false;
    scene.add(this.group);
    this.animated = [];

    this.ephemere = EPHEMERES[Math.floor(Math.random() * EPHEMERES.length)];

    this._buildCollection(rotundaRadius);
    this._buildEphemere(rotundaRadius);
  }

  /** Six vitrines d'objets insolites, disposées entre les colonnes. */
  _buildCollection(R) {
    // Verre simple (sans « transmission ») : la transmission imposait un rendu
    // supplémentaire de toute la scène à chaque image.
    const glassMat = new THREE.MeshStandardMaterial({
      color: '#e6f3f5', transparent: true, opacity: 0.22, roughness: 0.05, metalness: 0.1, depthWrite: false,
    });
    const socleMat = new THREE.MeshStandardMaterial({ color: '#ddd2bf', roughness: 0.6 });
    const brassMat = new THREE.MeshStandardMaterial({ color: '#b8733a', roughness: 0.3, metalness: 0.85 });
    const socleGeo = new THREE.BoxGeometry(0.9, 0.95, 0.9);
    const lisereGeo = new THREE.BoxGeometry(0.96, 0.05, 0.96);
    const clocheGeo = new THREE.BoxGeometry(0.72, 0.8, 0.72);

    // Six vitrines hors des axes des couloirs (elles barraient deux passages)
    const ANGLES = [30, 60, 120, 150, 210, 240].map((d) => (d * Math.PI) / 180);
    INSOLITES.forEach((item, i) => {
      const a = ANGLES[i % ANGLES.length];
      const r = R - 3.4;
      const x = Math.cos(a) * r, z = Math.sin(a) * r;

      const vitrine = new THREE.Group();
      vitrine.position.set(x, 0, z);
      vitrine.lookAt(0, 0, 0);

      // Socle
      const socle = new THREE.Mesh(socleGeo, socleMat);
      socle.position.y = 0.475;
      // Liseré cuivre
      const lisere = new THREE.Mesh(lisereGeo, brassMat);
      lisere.position.y = 0.97;
      // Cloche de verre
      const cloche = new THREE.Mesh(clocheGeo, glassMat);
      cloche.position.y = 1.4;
      // Objet (sprite emoji, flottant et tournant)
      const objCanvas = document.createElement('canvas');
      objCanvas.width = objCanvas.height = 256;
      const oc = objCanvas.getContext('2d');
      oc.textAlign = 'center'; oc.textBaseline = 'middle';
      oc.font = '180px serif';
      oc.fillText(item.icone, 128, 136);
      const objTex = new THREE.CanvasTexture(objCanvas);
      objTex.colorSpace = THREE.SRGBColorSpace;
      const obj = new THREE.Sprite(new THREE.SpriteMaterial({ map: objTex, transparent: true, toneMapped: false }));
      obj.scale.set(0.45, 0.45, 1);
      obj.position.y = 1.4;

      // Cartel
      const cartel = new THREE.Mesh(
        new THREE.PlaneGeometry(0.95, 0.34),
        new THREE.MeshBasicMaterial({
          map: panelTexture(
            [
              { text: item.titre, size: 44, color: '#8f5323' },
              { text: item.legende, size: 26, italic: true, weight: 'normal', color: '#3d4a43' },
            ],
            { w: 768, h: 272 }
          ),
          transparent: true, toneMapped: false,
        })
      );
      cartel.position.set(0, 0.62, 0.46);

      vitrine.add(socle, lisere, cloche, obj, cartel);
      this.group.add(vitrine);

      this.animated.push((dt, t) => {
        obj.position.y = 1.4 + Math.sin(t * 1.3 + i) * 0.07;
        obj.material.rotation = Math.sin(t * 0.5 + i) * 0.25;
      });
    });
  }

  /** Grand panneau d'exposition éphémère, suspendu dans la rotonde. */
  _buildEphemere(R) {
    const tex = panelTexture(
      [
        { text: this.ephemere.sousTitre.toUpperCase(), size: 30, color: '#2e6e69', weight: 'normal' },
        { text: this.ephemere.titre, size: 86, color: '#22302a' },
        { text: this.ephemere.texte, size: 32, italic: true, weight: 'normal', color: '#3d4a43' },
      ],
      { w: 1280, h: 640 }
    );
    const banner = new THREE.Mesh(
      new THREE.PlaneGeometry(6.4, 3.2),
      new THREE.MeshBasicMaterial({ map: tex, transparent: true, side: THREE.DoubleSide, toneMapped: false })
    );
    // Suspendu dans le quart de rotonde laissé libre par les vitrines
    banner.position.set(R * 0.5, 3.6, -R * 0.5);
    banner.lookAt(0, 3.2, 0);
    this.group.add(banner);

    // Deux cordons dorés de suspension
    const cordMat = new THREE.MeshBasicMaterial({ color: '#b8733a' });
    [-2.6, 2.6].forEach((off) => {
      const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 2.4, 6), cordMat);
      const p = banner.position.clone();
      const right = new THREE.Vector3(1, 0, 0).applyQuaternion(banner.quaternion).multiplyScalar(off);
      cord.position.copy(p).add(right).setY(banner.position.y + 2.8);
      this.group.add(cord);
    });

    this.animated.push((dt, t) => {
      banner.position.y = 3.6 + Math.sin(t * 0.7) * 0.06;
      banner.rotation.z = Math.sin(t * 0.45) * 0.012;
    });
  }

  open() { this.group.visible = true; }
  close() { this.group.visible = false; }
  update(dt, t) {
    if (!this.group.visible) return;
    this.animated.forEach((fn) => fn(dt, t));
  }
}

/* ------------------------------------------------------------------ */
/* Visite guidée : conduit la caméra d'œuvre en œuvre                  */
/* ------------------------------------------------------------------ */

export class GuidedTour {
  /**
   * @param {FirstPersonControls} controls contrôleur à piloter
   * @param {Array} stops [{pos:Vector3, lookAt:Vector3, oeuvre, salle}]
   * @param {Router} [router] itinéraires : la caméra passe par les couloirs
   *        au lieu de traverser les murs en ligne droite.
   */
  constructor(controls, stops, router = null) {
    this.controls = controls;
    this.stops = stops;
    this.router = router;
    this.index = -1;
    this.active = false;
    this.t = 0;
    this.travelTime = 4.5;
    this.dwellTime = 9;
    this.state = 'idle'; // 'travel' | 'dwell'
    this.curve = null;
    this.fromYaw = 0;
    this.onStop = null;
    this.onEnd = null;
    this._p = new THREE.Vector3();
    this._tan = new THREE.Vector3();
  }

  start({ onStop, onEnd } = {}) {
    if (!this.stops.length) return;
    this.onStop = onStop;
    this.onEnd = onEnd;
    this.active = true;
    this.index = -1;
    this._next();
  }

  stop() {
    this.active = false;
    this.state = 'idle';
    this.controls.enabled = true;
  }

  _next() {
    this.index++;
    if (this.index >= this.stops.length) {
      this.active = false;
      this.controls.enabled = true;
      this.onEnd?.();
      return;
    }
    const stop = this.stops[this.index];
    const from = this.controls.pos.clone().setY(1.7);
    const via = this.router ? this.router.route(from, stop.pos) : [stop.pos.clone()];
    const pts = [from, ...via.map((p) => p.clone().setY(1.7))];
    // Retire les points trop proches (la courbe deviendrait nerveuse)
    const clean = pts.filter((p, i) => i === 0 || p.distanceTo(pts[i - 1]) > 0.5);
    if (clean.length < 2) clean.push(stop.pos.clone().setY(1.7));
    this.curve = new THREE.CatmullRomCurve3(clean, false, 'centripetal');
    this.travelTime = Math.max(2.5, Math.min(9, this.curve.getLength() / 3.4));
    this.fromYaw = this.controls.yaw;
    this.t = 0;
    this.state = 'travel';
    this.controls.enabled = false; // la caméra est conduite
  }

  update(dt) {
    if (!this.active) return;
    const stop = this.stops[this.index];
    if (!stop) return;
    const c = this.controls;

    if (this.state === 'travel') {
      this.t = Math.min(1, this.t + dt / this.travelTime);
      const k = 0.5 - 0.5 * Math.cos(Math.PI * this.t); // easeInOut
      this.curve.getPointAt(k, this._p);
      c.pos.set(this._p.x, 1.7, this._p.z);
      // Regard : dans le sens de la marche, puis vers l'œuvre en fin de trajet
      this.curve.getTangentAt(Math.min(0.999, k), this._tan);
      const yawPath = Math.atan2(-this._tan.x, -this._tan.z);
      const yawArt = Math.atan2(-(stop.lookAt.x - c.pos.x), -(stop.lookAt.z - c.pos.z));
      const w = Math.max(0, (k - 0.6) / 0.4);
      const target = lerpAngle(yawPath, yawArt, w * w * (3 - 2 * w));
      c.yaw = lerpAngle(c.yaw, target, Math.min(1, dt * 4));
      c.pitch += (0.06 * w - c.pitch) * Math.min(1, dt * 3);
      c.applyCamera();

      if (this.t >= 1) {
        this.state = 'dwell';
        this.t = 0;
        this.onStop?.(stop, this.index, this.stops.length);
      }
    } else if (this.state === 'dwell') {
      this.t += dt / this.dwellTime;
      // Léger travelling latéral pendant le commentaire
      c.yaw += Math.sin(this.t * Math.PI * 2) * dt * 0.06;
      c.applyCamera();
      if (this.t >= 1) this._next();
    }
  }
}

function lerpAngle(a, b, k) {
  let d = b - a;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return a + d * k;
}

export { INSOLITES, EPHEMERES };

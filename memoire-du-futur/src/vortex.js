// src/vortex.js — Acte I : le Tourbillon temporel.
// Tunnel de particules + anneaux. La caméra remonte le temps de 2026 à 2046 en
// croisant les avancées majeures, marque une pause en 2046, puis redescend
// à toute vitesse vers 2026 (le retour brutal du voyageur).
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';

const TUNNEL_LEN = 420;        // profondeur totale du tunnel (unités)
const YEAR_START = 2026;
const YEAR_END = 2046;

// Durées (secondes)
const T_FORWARD = 24;    // ~25% plus lent : laisse le temps de lire   // 2026 → 2046
const T_HOLD = 3.4;      // pause en 2046 plus marquée     // arrêt en 2046
const T_BACK = 6.2;      // retour accéléré, un peu moins brutal     // retour accéléré vers 2026
const T_FLASH = 1.2;    // flash blanc final

/** Dessine un panneau « année + avancée » sur un canvas. */
function makeMilestoneTexture(year, titre, resume, couleur) {
  const c = document.createElement('canvas');
  c.width = 1024; c.height = 512;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, 1024, 512);

  // Année géante en fond
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 300px Georgia, serif';
  ctx.fillStyle = 'rgba(255,255,255,0.07)';
  ctx.fillText(String(year), 512, 250);

  // Année en couleur
  ctx.font = 'bold 112px Georgia, serif';
  ctx.shadowColor = couleur; ctx.shadowBlur = 28;
  ctx.fillStyle = couleur;
  ctx.fillText(String(year), 512, 150);

  // Titre
  ctx.shadowBlur = 12; ctx.shadowColor = 'rgba(0,0,0,0.9)';
  ctx.fillStyle = '#f6efd8';
  ctx.font = 'bold 60px Georgia, serif';
  wrap(ctx, titre, 512, 275, 900, 66);

  // Résumé
  ctx.shadowBlur = 6;
  ctx.fillStyle = 'rgba(214, 206, 180, 0.92)';
  ctx.font = 'italic 34px Georgia, serif';
  wrap(ctx, resume, 512, 400, 880, 42);

  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function wrap(ctx, text, x, y, maxW, lh) {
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

export class TimeVortex {
  /**
   * @param {HTMLElement} container élément où monter le canvas
   * @param {Array} oeuvres liste d'œuvres (pour les jalons)
   * @param {Array} salles pour récupérer les couleurs
   */
  constructor(container, oeuvres, salles) {
    this.container = container;
    this.finished = false;
    this.onDone = null;
    this.elapsed = 0;
    this.phase = 'forward';
    this.onPhase = null;      // (phase) → void : synchronise la musique
    this.disposed = false;

    const w = container.clientWidth, h = container.clientHeight;

    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.6));
    this.renderer.setSize(w, h);
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.0;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#02030e');
    this.scene.fog = new THREE.FogExp2('#05081e', 0.013);

    this.camera = new THREE.PerspectiveCamera(78, w / h, 0.1, 600);

    // --- Post-processing : bloom marqué, c'est un moment spectaculaire ---
    this.composer = new EffectComposer(this.renderer);
    this.composer.setSize(w, h);
    this.composer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.4));
    this.composer.addPass(new RenderPass(this.scene, this.camera));
    this.bloom = new UnrealBloomPass(new THREE.Vector2(w, h), 0.85, 0.75, 0.25);
    this.composer.addPass(this.bloom);
    this.composer.addPass(new OutputPass());

    this._buildTunnel();
    this._buildMilestones(oeuvres, salles);
    this._buildYearTicks();

    this._onResize = () => this.resize();
    window.addEventListener('resize', this._onResize);

    this.clock = { last: performance.now() };
  }

  _buildTunnel() {
    // Particules réparties en cylindre creux autour de l'axe -Z
    const COUNT = 2600;
    const pos = new Float32Array(COUNT * 3);
    const col = new Float32Array(COUNT * 3);
    this.baseAngle = new Float32Array(COUNT);
    this.baseRadius = new Float32Array(COUNT);
    this.baseZ = new Float32Array(COUNT);

    const cA = new THREE.Color('#7eb2ff');
    const cB = new THREE.Color('#e9c577');
    const tmp = new THREE.Color();

    for (let i = 0; i < COUNT; i++) {
      const a = Math.random() * Math.PI * 2;
      const r = 5.5 + Math.random() * 11;
      const z = -Math.random() * TUNNEL_LEN;
      this.baseAngle[i] = a;
      this.baseRadius[i] = r;
      this.baseZ[i] = z;
      pos[i * 3] = Math.cos(a) * r;
      pos[i * 3 + 1] = Math.sin(a) * r;
      pos[i * 3 + 2] = z;
      tmp.copy(cA).lerp(cB, Math.random());
      col[i * 3] = tmp.r; col[i * 3 + 1] = tmp.g; col[i * 3 + 2] = tmp.b;
    }

    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    this.particleGeo = g;
    this.particles = new THREE.Points(
      g,
      new THREE.PointsMaterial({
        size: 0.26, vertexColors: true, transparent: true, opacity: 0.9,
        depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: true,
      })
    );
    this.scene.add(this.particles);

    // Anneaux lumineux échelonnés : donnent la sensation de vitesse
    this.rings = [];
    const ringMatA = new THREE.MeshBasicMaterial({
      color: '#4f74d8', transparent: true, opacity: 0.22,
      side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending,
    });
    for (let i = 0; i < 46; i++) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(10 + Math.random() * 3, 0.055, 6, 48), ringMatA.clone());
      ring.position.z = -i * (TUNNEL_LEN / 46);
      ring.rotation.z = Math.random() * Math.PI;
      this.scene.add(ring);
      this.rings.push(ring);
    }

    // Noyau lumineux au bout du tunnel (la lumière de 2046)
    this.core = new THREE.Mesh(
      new THREE.SphereGeometry(2.4, 24, 18),
      new THREE.MeshBasicMaterial({ color: '#fff2c8', transparent: true, opacity: 0.0 })
    );
    this.core.position.z = -TUNNEL_LEN;
    this.scene.add(this.core);

    // Halo de flash final (plan devant la caméra)
    this.flash = new THREE.Mesh(
      new THREE.PlaneGeometry(2, 2),
      new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0, depthTest: false, depthWrite: false })
    );
    this.flash.frustumCulled = false;
    this.camera.add(this.flash);
    this.flash.position.set(0, 0, -0.12);
    this.flash.scale.setScalar(0.3);
    this.scene.add(this.camera);
  }

  /** Place 12 panneaux-jalons le long du tunnel, triés par année. */
  _buildMilestones(oeuvres, salles) {
    const colorOf = (id) => salles.find((s) => s.id === id)?.couleur || '#e9c577';
    const sorted = [...oeuvres].sort((a, b) => a.annee - b.annee);
    this.milestones = [];

    // On laisse 20 unités de marge au début et à la fin
    const usable = TUNNEL_LEN - 50;
    sorted.forEach((o, i) => {
      const tex = makeMilestoneTexture(o.annee, o.titre, o.resume, colorOf(o.salle));
      const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, opacity: 0, toneMapped: false });
      // Panneaux larges : lisibles en passant à pleine vitesse
      const plane = new THREE.Mesh(new THREE.PlaneGeometry(21, 10.5), mat);

      // Alternance haut / bas pour éviter la superposition, jamais plein centre
      const up = i % 2 === 0;
      const offY = up ? 4.6 : -4.6;
      const offX = (i % 4 < 2 ? -1 : 1) * 1.8;
      const z = -25 - (i / (sorted.length - 1)) * usable;

      plane.position.set(offX, offY, z);
      // Aucune rotation : le panneau fait face au visiteur qui remonte le tunnel
      this.scene.add(plane);
      this.milestones.push({ plane, mat, z, annee: o.annee });
    });
  }

  /** Graduations d'années flottantes, lues en périphérie. */
  _buildYearTicks() {
    this.ticks = [];
    for (let y = YEAR_START; y <= YEAR_END; y += 2) {
      const c = document.createElement('canvas');
      c.width = 256; c.height = 128;
      const ctx = c.getContext('2d');
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.font = 'bold 86px Georgia, serif';
      ctx.fillStyle = 'rgba(233, 197, 119, 0.55)';
      ctx.fillText(String(y), 128, 64);
      const tex = new THREE.CanvasTexture(c);
      tex.colorSpace = THREE.SRGBColorSpace;
      const spr = new THREE.Sprite(new THREE.SpriteMaterial({
        map: tex, transparent: true, depthWrite: false, opacity: 0.7, toneMapped: false,
      }));
      const ratio = (y - YEAR_START) / (YEAR_END - YEAR_START);
      const a = ratio * Math.PI * 3.4;
      spr.position.set(Math.cos(a) * 9.4, Math.sin(a) * 9.4, -18 - ratio * (TUNNEL_LEN - 40));
      spr.scale.set(5.2, 2.6, 1);
      this.scene.add(spr);
      this.ticks.push(spr);
    }
  }

  resize() {
    if (this.disposed) return;
    const w = this.container.clientWidth, h = this.container.clientHeight;
    this.renderer.setSize(w, h);
    this.composer.setSize(w, h);
    this.bloom.setSize(w, h);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  }

  /** Lance l'animation. onDone() est appelé à la toute fin (ou au skip). */
  play(onDone) {
    this.onDone = onDone;
    this._loop();
  }

  /** Interrompt proprement et déclenche onDone. */
  skip() {
    if (this.finished) return;
    this.finished = true;
    const cb = this.onDone;
    this.onDone = null;
    this.dispose();
    cb?.();
  }

  _loop() {
    if (this.disposed || this.finished) return;
    requestAnimationFrame(() => this._loop());

    const now = performance.now();
    const dt = Math.min((now - this.clock.last) / 1000, 0.08);
    this.clock.last = now;
    if (document.hidden) return;
    this.elapsed += dt;
    const t = this.elapsed;

    // --- Progression de la caméra le long de l'axe Z ---
    let camZ, speedFactor, exposure = 1.0;

    if (t < T_FORWARD) {
      // Aller : accélération douce puis vitesse de croisière (easeInOutSine)
      const p = t / T_FORWARD;
      const eased = 0.5 - 0.5 * Math.cos(Math.PI * Math.min(1, p));
      camZ = -eased * (TUNNEL_LEN - 28);
      speedFactor = 0.35 + eased * 1.2;
      this.phase = 'forward';
    } else if (t < T_FORWARD + T_HOLD) {
      // Pause en 2046 : la lumière au bout monte
      camZ = -(TUNNEL_LEN - 28);
      speedFactor = 0.18;
      const p = (t - T_FORWARD) / T_HOLD;
      this.core.material.opacity = Math.min(1, p * 1.4);
      this.core.scale.setScalar(1 + p * 1.6);
      exposure = 1.0 + p * 0.3;
      this.phase = 'hold';
    } else if (t < T_FORWARD + T_HOLD + T_BACK) {
      // Retour accéléré vers 2026 (easeInQuad : on est aspiré)
      const p = (t - T_FORWARD - T_HOLD) / T_BACK;
      const eased = p * p;
      camZ = -(TUNNEL_LEN - 28) * (1 - eased);
      speedFactor = 1.6 + eased * 5.5;
      this.core.material.opacity = Math.max(0, 1 - p * 1.6);
      exposure = 1.3 - p * 0.3;
      this.phase = 'back';
    } else {
      // Flash blanc, puis fin
      camZ = 0;
      speedFactor = 6;
      const p = (t - T_FORWARD - T_HOLD - T_BACK) / T_FLASH;
      this.flash.material.opacity = p < 0.45 ? p / 0.45 : Math.max(0, 1 - (p - 0.45) / 0.55);
      this.phase = 'flash';
      if (p >= 1) { this.skip(); return; }
    }

    if (this.phase !== this._lastPhase) { this._lastPhase = this.phase; this.onPhase?.(this.phase, t); }
    this.onProgress?.(t < T_FORWARD ? t / T_FORWARD : 1);

    this.camera.position.z = camZ;
    this.renderer.toneMappingExposure = exposure;

    // Roulis léger : donne le « tourbillon »
    const swirl = this.phase === 'back' ? t * 1.6 : t * 0.42;
    this.camera.rotation.z = Math.sin(swirl) * 0.13;
    this.camera.position.x = Math.sin(t * 0.55) * 0.75;
    this.camera.position.y = Math.cos(t * 0.42) * 0.55;

    // --- Particules : rotation en spirale + recyclage ---
    const arr = this.particleGeo.attributes.position.array;
    const n = this.baseAngle.length;
    const spin = t * 0.5 * speedFactor;
    for (let i = 0; i < n; i++) {
      const a = this.baseAngle[i] + spin * (0.4 + (this.baseRadius[i] % 3) * 0.2);
      const r = this.baseRadius[i];
      arr[i * 3] = Math.cos(a) * r;
      arr[i * 3 + 1] = Math.sin(a) * r;
      // Dérive sur Z selon le sens de marche
      const dir = this.phase === 'back' ? -1 : 1;
      this.baseZ[i] += dir * speedFactor * 7 * dt;
      // Recyclage dans la fenêtre visible autour de la caméra
      const rel = this.baseZ[i] - camZ;
      if (rel > 18) this.baseZ[i] -= TUNNEL_LEN;
      if (rel < -TUNNEL_LEN) this.baseZ[i] += TUNNEL_LEN;
      arr[i * 3 + 2] = this.baseZ[i];
    }
    this.particleGeo.attributes.position.needsUpdate = true;

    // --- Anneaux : pulsation et opacité selon la proximité ---
    this.rings.forEach((ring, i) => {
      const d = Math.abs(ring.position.z - camZ);
      ring.material.opacity = Math.max(0, 0.3 - d / 240);
      ring.rotation.z += dt * (0.12 + (i % 5) * 0.035) * speedFactor;
      ring.scale.setScalar(1 + Math.sin(t * 1.6 + i) * 0.03);
    });

    // --- Jalons : fondu d'approche, net vers 20 unités devant ---
    this.milestones.forEach((m) => {
      const d = m.plane.position.z - camZ;     // négatif = devant la caméra
      const dist = Math.abs(d);
      let o = 0;
      if (d < 2 && dist < 46) {
        // Pic de netteté à 20 unités, fondu de part et d'autre
        o = 1 - Math.abs((dist - 20) / 24);
        o = Math.max(0, Math.min(1, o)) * 0.96;
      }
      if (this.phase === 'back') o *= 0.4;
      if (this.phase === 'flash') o = 0;
      m.mat.opacity = o;
    });

    // --- Graduations d'années ---
    this.ticks.forEach((s) => {
      const dist = Math.abs(s.position.z - camZ);
      s.material.opacity = Math.max(0, 0.85 - dist / 90);
    });

    this.composer.render();
  }

  dispose() {
    if (this.disposed) return;
    this.disposed = true;
    window.removeEventListener('resize', this._onResize);
    this.scene.traverse((obj) => {
      if (obj.geometry) obj.geometry.dispose?.();
      if (obj.material) {
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        mats.forEach((m) => { m.map?.dispose?.(); m.dispose?.(); });
      }
    });
    this.composer.dispose?.();
    this.renderer.dispose();
    // Libère vraiment le contexte WebGL (sinon ils s'accumulent à chaque partie)
    this.renderer.forceContextLoss?.();
    this.renderer.domElement.remove();
  }
}

/** Durée totale de l'acte I, en secondes. */
export const VORTEX_DURATION = T_FORWARD + T_HOLD + T_BACK + T_FLASH;

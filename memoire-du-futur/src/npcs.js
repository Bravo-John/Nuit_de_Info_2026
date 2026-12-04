// src/npcs.js — les personnages du musée de 2046.
//
//  - makeCharacter : silhouettes low-poly stylisées, géométries partagées ;
//  - Router        : itinéraires par points de passage (rotonde → couloir → galerie),
//                    pour que personne ne traverse les murs ;
//  - Crowd         : « Échos de 2046 » (acte III) et public du musée (acte IV) ;
//  - Gardiens      : un spécialiste par galerie, qui accueille et donne des indices ;
//  - Drone         : Lumen, le compagnon qui trace un fil lumineux vers l'œuvre à sauver.
import * as THREE from 'three';
import { ROTUNDA_R, CORR_LEN, GAL_D, GAL_W } from './world.js';

/* ================================================================== */
/* Silhouettes                                                         */
/* ================================================================== */

let G = null;
function geos() {
  if (G) return G;
  G = {
    leg: new THREE.CapsuleGeometry(0.075, 0.6, 4, 8).translate(0, -0.38, 0),
    arm: new THREE.CapsuleGeometry(0.055, 0.48, 4, 8).translate(0, -0.27, 0),
    torso: new THREE.CapsuleGeometry(0.19, 0.4, 4, 12),
    head: new THREE.SphereGeometry(0.135, 16, 12),
    hair: new THREE.SphereGeometry(0.145, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.55),
    eye: new THREE.SphereGeometry(0.018, 6, 6),
    robe: new THREE.CylinderGeometry(0.21, 0.33, 0.8, 14, 1, true),
    brim: new THREE.CylinderGeometry(0.27, 0.27, 0.02, 20),
    crown: new THREE.CylinderGeometry(0.13, 0.15, 0.11, 16),
    band: new THREE.TorusGeometry(0.15, 0.022, 6, 20),
    visor: new THREE.TorusGeometry(0.138, 0.028, 6, 24, Math.PI),
    collar: new THREE.TorusGeometry(0.17, 0.035, 8, 20),
    helmet: new THREE.SphereGeometry(0.21, 16, 12),
    pack: new THREE.BoxGeometry(0.3, 0.38, 0.14),
    picker: new THREE.CylinderGeometry(0.45, 0.45, 1.9, 8).translate(0, 0.95, 0),
  };
  return G;
}

const matCache = new Map();
function mat(color, opts = {}) {
  const key = color + JSON.stringify(opts);
  if (!matCache.has(key)) matCache.set(key, new THREE.MeshStandardMaterial({ color, roughness: 0.75, ...opts }));
  return matCache.get(key);
}

/**
 * Crée un personnage, pieds à y = 0, regard vers +z.
 * @param {object} o
 * @param {string} [o.body] couleur du vêtement
 * @param {string} [o.accent] couleur secondaire
 * @param {string} [o.skin]
 * @param {string} [o.hair]
 * @param {string} [o.accessory] 'chapeau' | 'blouse' | 'casque' | 'casque-spatial' | 'visiere'
 * @param {boolean} [o.ghost] silhouette translucide (Échos)
 * @param {number} [o.scale]
 */
export function makeCharacter({ body = '#4a6aa5', accent = '#f1ede4', legs = '#3a3f45', skin = '#d6a77a', hair = '#2b2420', accessory = null, ghost = false, scale = 1, robe = false } = {}) {
  const g = geos();
  const root = new THREE.Group();
  let ghostMat = null;
  const M = (c, opts) => {
    if (ghost) return ghostMat;
    return mat(c, opts);
  };
  if (ghost) {
    ghostMat = new THREE.MeshStandardMaterial({
      color: '#d8f1ec', emissive: '#7fd3c6', emissiveIntensity: 0.35, roughness: 0.4,
      transparent: true, opacity: 0, depthWrite: false,
    });
  }

  const hip = new THREE.Group(); hip.position.y = 0.82; root.add(hip);
  const legL = new THREE.Mesh(g.leg, M(legs)); legL.position.x = -0.1;
  const legR = new THREE.Mesh(g.leg, legL.material); legR.position.x = 0.1;
  hip.add(legL, legR);

  const torso = new THREE.Mesh(g.torso, M(body)); torso.position.y = 1.13; root.add(torso);
  if (robe || accessory === 'blouse' || accessory === 'visiere') {
    const r = new THREE.Mesh(g.robe, M(body, { side: THREE.DoubleSide })); r.position.y = 0.72; root.add(r);
  }

  const shoulders = new THREE.Group(); shoulders.position.y = 1.38; root.add(shoulders);
  const armL = new THREE.Mesh(g.arm, M(body)); armL.position.x = -0.26; armL.rotation.z = 0.08;
  const armR = new THREE.Mesh(g.arm, M(body)); armR.position.x = 0.26; armR.rotation.z = -0.08;
  shoulders.add(armL, armR);

  const head = new THREE.Group(); head.position.y = 1.63; root.add(head);
  head.add(new THREE.Mesh(g.head, M(skin)));
  if (!ghost) {
    const h = new THREE.Mesh(g.hair, M(hair)); h.position.set(0, 0.02, -0.015); h.rotation.x = -0.25; head.add(h);
    [-0.05, 0.05].forEach((x) => { const e = new THREE.Mesh(g.eye, mat('#1d2321')); e.position.set(x, 0.01, 0.125); head.add(e); });
  }

  // Accessoires
  if (!ghost) {
    if (accessory === 'chapeau') {
      const brim = new THREE.Mesh(g.brim, mat(accent)); brim.position.y = 0.1;
      const crown = new THREE.Mesh(g.crown, mat(accent)); crown.position.y = 0.16;
      head.add(brim, crown);
    } else if (accessory === 'blouse') {
      const scarf = new THREE.Mesh(g.collar, mat(accent)); scarf.rotation.x = Math.PI / 2; scarf.position.y = 1.42; root.add(scarf);
    } else if (accessory === 'casque') {
      const band = new THREE.Mesh(g.band, mat('#2a2f36', { metalness: 0.5 })); band.position.y = 0.03; head.add(band);
      const glow = new THREE.Mesh(g.visor, new THREE.MeshBasicMaterial({ color: '#7fe0ff', toneMapped: false }));
      glow.rotation.x = Math.PI / 2; glow.position.y = 0.02;
      glow.scale.set(1, 1, 0.5); head.add(glow);
    } else if (accessory === 'casque-spatial') {
      const helmet = new THREE.Mesh(g.helmet, new THREE.MeshStandardMaterial({ color: '#dff3ff', transparent: true, opacity: 0.25, roughness: 0.05, metalness: 0.2, depthWrite: false }));
      head.add(helmet);
      const collar = new THREE.Mesh(g.collar, mat('#e9e4da', { metalness: 0.4 })); collar.rotation.x = Math.PI / 2; collar.position.y = 1.47; root.add(collar);
      const pack = new THREE.Mesh(g.pack, mat(accent)); pack.position.set(0, 1.15, -0.24); root.add(pack);
    } else if (accessory === 'visiere') {
      const visor = new THREE.Mesh(g.visor, new THREE.MeshBasicMaterial({ color: '#5fe3d0', toneMapped: false }));
      visor.rotation.x = Math.PI / 2; visor.scale.set(1.02, 1.02, 0.45); visor.position.y = 0.015;
      head.add(visor);
      const collar = new THREE.Mesh(g.collar, mat('#b8733a', { metalness: 0.85, roughness: 0.3 })); collar.rotation.x = Math.PI / 2; collar.position.y = 1.45; root.add(collar);
    }
  }

  root.scale.setScalar(scale);
  root.userData = { hip, legL, legR, armL, armR, head, torso, ghostMat, phase: Math.random() * 10 };
  return root;
}

/** Anime marche ou repos. `moving` : 0 (immobile) à 1 (marche). */
export function animateCharacter(ch, t, speed = 1, moving = 0) {
  const u = ch.userData;
  const ph = t * 6.2 * speed + u.phase;
  const sw = Math.sin(ph) * 0.5 * moving;
  u.legL.rotation.x = sw; u.legR.rotation.x = -sw;
  u.armL.rotation.x = -sw * 0.7 + (u.waveL || 0);
  u.armR.rotation.x = sw * 0.7 - (u.waveR || 0);
  // Respiration au repos, petit rebond en marche
  const breath = Math.sin(t * 1.6 + u.phase) * 0.012 * (1 - moving);
  u.torso.scale.set(1, 1 + breath, 1);
  u.hip.position.y = 0.82 + Math.abs(Math.sin(ph)) * 0.03 * moving;
}

/** Fait tourner doucement un objet vers un point (axe Y). */
const _v = new THREE.Vector3();
export function turnToward(obj, target, dt, rate = 4) {
  _v.subVectors(target, obj.position);
  if (_v.x * _v.x + _v.z * _v.z < 1e-4) return;
  const wanted = Math.atan2(_v.x, _v.z);
  let diff = wanted - obj.rotation.y;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  obj.rotation.y += diff * Math.min(1, dt * rate);
}

/** Étiquette flottante (nom + rôle). */
export function nameTag(nom, role, color = '#9a5a26') {
  const c = document.createElement('canvas'); c.width = 512; c.height = 128;
  const ctx = c.getContext('2d');
  ctx.fillStyle = 'rgba(250, 247, 240, 0.92)';
  const r = 28;
  ctx.beginPath(); ctx.roundRect ? ctx.roundRect(6, 10, 500, 108, r) : ctx.rect(6, 10, 500, 108); ctx.fill();
  ctx.strokeStyle = color; ctx.lineWidth = 4; ctx.stroke();
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillStyle = '#22302a'; ctx.font = 'bold 44px Georgia, serif'; ctx.fillText(nom, 256, 52);
  ctx.fillStyle = color; ctx.font = 'italic 28px Georgia, serif'; ctx.fillText(role, 256, 92);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, toneMapped: false, depthWrite: false, fog: false }));
  s.scale.set(1.5, 0.375, 1);
  s.material.opacity = 0;
  return s;
}

/* ================================================================== */
/* Itinéraires                                                         */
/* ================================================================== */

export class Router {
  constructor(nav, salles) {
    this.nav = nav;
    this.ids = salles.map((s) => s.id);
  }

  /** Région d'un point : rotonde, couloir ou galerie (avec l'id de la salle). */
  region(p) {
    if (Math.hypot(p.x, p.z) < ROTUNDA_R - 0.4) return { kind: 'hall' };
    const i = Math.abs(p.x) > Math.abs(p.z) ? (p.x > 0 ? 1 : 3) : (p.z > 0 ? 2 : 0);
    const d = Math.max(Math.abs(p.x), Math.abs(p.z));
    return { kind: d < ROTUNDA_R + CORR_LEN ? 'corridor' : 'gallery', salle: this.ids[i] };
  }

  /** Points de passage de `from` à `to` (exclut `from`, inclut `to`). */
  route(from, to) {
    const a = this.region(from), b = this.region(to);
    const pts = [];
    const sameWing = a.kind !== 'hall' && b.kind !== 'hall' && a.salle === b.salle;
    if (!sameWing) {
      if (a.kind === 'gallery') pts.push(this.nav[a.salle].entry);
      if (a.kind !== 'hall') pts.push(this.nav[a.salle].corridor, this.nav[a.salle].mouth);
      if (b.kind !== 'hall') pts.push(this.nav[b.salle].mouth, this.nav[b.salle].corridor);
      if (b.kind === 'gallery') pts.push(this.nav[b.salle].entry);
    } else if (a.kind !== b.kind) {
      pts.push(this.nav[a.salle].entry);
    }
    pts.push(to);
    // Contourne le banc central des galeries
    if (b.kind === 'gallery') this._detourBench(pts, b.salle, from);
    return pts.map((p) => p.clone());
  }

  _detourBench(pts, salleId, from) {
    const n = this.nav[salleId];
    const benchC = n.center.clone().addScaledVector(new THREE.Vector3(n.dir.x, 0, n.dir.z), 0.6);
    const right = new THREE.Vector3(n.right.x, 0, n.right.z);
    const fwd = new THREE.Vector3(n.dir.x, 0, n.dir.z);
    const last = pts[pts.length - 1];
    const prev = pts.length > 1 ? pts[pts.length - 2] : from;
    // Coordonnées locales (le long de la galerie, en travers)
    const loc = (p) => ({ a: _tmp.subVectors(p, benchC).dot(fwd), c: _tmp.subVectors(p, benchC).dot(right) });
    const A = loc(prev), B = loc(last);
    if ((A.a < -0.6 && B.a > 0.6) || (A.a > 0.6 && B.a < -0.6)) {
      const k = (0 - A.a) / (B.a - A.a);
      const cross = A.c + (B.c - A.c) * k;
      if (Math.abs(cross) < 2.0) {
        const side = (B.c !== 0 ? Math.sign(B.c) : 1) || 1;
        pts.splice(pts.length - 1, 0, benchC.clone().addScaledVector(right, side * 2.3));
      }
    }
  }
}
const _tmp = new THREE.Vector3();

/* ================================================================== */
/* Foule : Échos de 2046 et public                                     */
/* ================================================================== */

const PUBLIC_LOOKS = [
  { body: '#5c9a5a', legs: '#3a3f45', hair: '#2b2420' },
  { body: '#d9775a', legs: '#e9e4da', hair: '#6b4a2b' },
  { body: '#5b7fbf', legs: '#2f3540', hair: '#1d1a18' },
  { body: '#e8c27a', legs: '#5a4a3a', hair: '#8a5a3a' },
  { body: '#c45d3a', legs: '#3a3f45', hair: '#2b2420' },
  { body: '#7fb0a8', legs: '#e9e4da', hair: '#c9b48a' },
  { body: '#9a7fb8', legs: '#3a3f45', hair: '#3a2a20' },
];
const SKINS = ['#f1c9a5', '#d6a77a', '#a86f4c', '#7a4e32', '#e8b48f'];

export class Crowd {
  /**
   * @param {THREE.Scene} scene
   * @param {Router} router
   * @param {object} nav repères de navigation (world.nav)
   * @param {object} opts { ghost: bool, opacity: number }
   */
  constructor(scene, router, nav, { ghost = false, opacity = 1 } = {}) {
    this.scene = scene; this.router = router; this.nav = nav;
    this.ghost = ghost; this.maxOpacity = opacity;
    this.group = new THREE.Group(); this.group.visible = false;
    scene.add(this.group);
    this.people = [];
    this.active = false;
    this.fading = 0;
  }

  _randomSpot() {
    const ids = Object.keys(this.nav);
    if (Math.random() < 0.72) {
      const n = this.nav[ids[Math.floor(Math.random() * ids.length)]];
      const spot = n.viewSpots[Math.floor(Math.random() * n.viewSpots.length)];
      const right = new THREE.Vector3(n.right.x, 0, n.right.z);
      return { pos: spot.clone().addScaledVector(right, (Math.random() - 0.5) * 1.6).addScaledVector(new THREE.Vector3(-n.dir.x, 0, -n.dir.z), Math.random() * 1.2),
        look: spot.clone().addScaledVector(new THREE.Vector3(n.dir.x, 0, n.dir.z), 3) };
    }
    const a = Math.random() * Math.PI * 2, r = 2.2 + Math.random() * 3.6;
    return { pos: new THREE.Vector3(Math.cos(a) * r, 0, Math.sin(a) * r), look: new THREE.Vector3(0, 0, 0) };
  }

  open(count, avoid = null) {
    if (this.active) return;
    this.active = true; this.group.visible = true; this.fading = 0;
    for (let i = 0; i < count; i++) {
      const look = PUBLIC_LOOKS[i % PUBLIC_LOOKS.length];
      const ch = makeCharacter({ ...look, skin: SKINS[i % SKINS.length], ghost: this.ghost, scale: 0.92 + Math.random() * 0.14 });
      let spot = this._randomSpot();
      for (let k = 0; k < 8 && avoid && spot.pos.distanceTo(_tmp.set(avoid.x, 0, avoid.z)) < 6; k++) spot = this._randomSpot();
      ch.position.copy(spot.pos);
      this.group.add(ch);
      const mats = [];
      if (this.ghost) mats.push(ch.userData.ghostMat);
      this.people.push({
        ch, mats, route: [], pause: 1 + Math.random() * 4, look: spot.look,
        speed: 0.8 + Math.random() * 0.45, appear: 0.5 + i * 0.45, age: 0, cheer: 0, moving: 0,
      });
    }
  }

  close() {
    this.active = false; this.group.visible = false;
    this.people.forEach((p) => { this.group.remove(p.ch); p.mats.forEach((m) => m.dispose()); });
    this.people = [];
  }

  /** Disparition en fondu (les Échos s'effacent à l'ouverture du musée). */
  fadeOut() { this.fading = 1; }

  /** Les présences proches se tournent vers une œuvre restaurée et lèvent les bras. */
  react(artPos) {
    this.people.forEach((p) => {
      if (p.ch.position.distanceTo(_tmp.set(artPos.x, 0, artPos.z)) < 14) {
        p.cheer = 2.2; p.look = new THREE.Vector3(artPos.x, 0, artPos.z); p.pause = Math.max(p.pause, 2.4);
      }
    });
  }

  update(dt, t) {
    if (!this.active) return;
    let alive = 0;
    for (const p of this.people) {
      p.age += dt;
      // Opacité (Échos) : apparition, scintillement, disparition
      if (this.ghost) {
        let o = Math.min(1, Math.max(0, (p.age - p.appear) / 2)) * this.maxOpacity;
        o *= 0.85 + Math.sin(t * 2.3 + p.ch.userData.phase) * 0.15;
        p.mats[0].opacity = this.fading ? Math.max(0, p.mats[0].opacity - dt * 0.5) : o;
        if (p.mats[0].opacity > 0.01) alive++;
      } else if (p.age < p.appear) { p.ch.visible = false; continue; } else p.ch.visible = true;

      if (p.cheer > 0) {
        p.cheer -= dt;
        const up = Math.min(1, p.cheer) * 2.6;
        p.ch.userData.waveL = up; p.ch.userData.waveR = up;
      } else { p.ch.userData.waveL = 0; p.ch.userData.waveR = 0; }

      if (p.pause > 0) {
        p.pause -= dt;
        turnToward(p.ch, p.look, dt, 2.5);
        p.moving = Math.max(0, p.moving - dt * 3);
        if (p.pause <= 0) { const s = this._randomSpot(); p.route = this.router.route(p.ch.position, s.pos); p.look = s.look; }
      } else if (p.route.length) {
        const target = p.route[0];
        _tmp.subVectors(target, p.ch.position); _tmp.y = 0;
        const d = _tmp.length();
        if (d < 0.35) { p.route.shift(); if (!p.route.length) p.pause = 4 + Math.random() * 7; }
        else {
          p.ch.position.addScaledVector(_tmp.normalize(), Math.min(d, p.speed * dt));
          turnToward(p.ch, target, dt, 5);
          p.moving = Math.min(1, p.moving + dt * 3);
        }
      } else p.pause = 1;
      animateCharacter(p.ch, t, p.speed, p.moving);
    }
    if (this.ghost && this.fading && alive === 0) this.close();
  }
}

/* ================================================================== */
/* Gardiens de galerie                                                 */
/* ================================================================== */

export class Gardiens {
  constructor(scene, salles, spots) {
    this.list = salles.map((s) => {
      const g = s.gardien;
      const ch = makeCharacter({ body: g.tenue, accent: g.accent, accessory: g.accessoire, skin: { climat: '#a86f4c', corps: '#e8b48f', esprit: '#f1c9a5', horizons: '#c68e62' }[s.id], hair: { climat: '#1d1a18', corps: '#8a8a8a', esprit: '#1d1a18', horizons: '#3a2a20' }[s.id] });
      const spot = spots[s.id];
      ch.position.copy(spot.pos);
      ch.lookAt(spot.look.x, 0, spot.look.z);
      scene.add(ch);
      const picker = new THREE.Mesh(geos().picker, new THREE.MeshBasicMaterial({ visible: false }));
      picker.position.copy(spot.pos);
      picker.userData.npcId = s.id;
      scene.add(picker);
      const tag = nameTag(g.nom, g.role, s.couleur);
      tag.position.set(spot.pos.x, 2.25, spot.pos.z);
      scene.add(tag);
      return { id: s.id, salle: s, g, ch, picker, tag, home: spot.look.clone(), greeted: false, wave: 0 };
    });
  }

  get pickers() { return this.list.map((x) => x.picker); }
  get(id) { return this.list.find((x) => x.id === id); }

  /** Salue la première fois qu'on entre dans sa galerie. Renvoie la réplique ou null. */
  greet(salleId) {
    const x = this.get(salleId);
    if (!x || x.greeted) return null;
    x.greeted = true; x.wave = 2.4;
    return x;
  }

  wave(id) { const x = this.get(id); if (x) x.wave = 1.6; }
  reset() { this.list.forEach((x) => { x.greeted = false; }); }

  update(dt, t, playerPos) {
    for (const x of this.list) {
      const d = Math.hypot(playerPos.x - x.ch.position.x, playerPos.z - x.ch.position.z);
      turnToward(x.ch, d < 8 ? _tmp.set(playerPos.x, 0, playerPos.z) : x.home, dt, 2.5);
      if (x.wave > 0) x.wave -= dt;
      x.ch.userData.waveR = x.wave > 0 ? 2.4 + Math.sin(t * 10) * 0.35 : 0;
      animateCharacter(x.ch, t, 1, 0);
      // Le nom apparaît en approchant
      const target = d < 9 ? 1 : 0;
      x.tag.material.opacity += (target - x.tag.material.opacity) * Math.min(1, dt * 4);
      x.tag.visible = x.tag.material.opacity > 0.02;
    }
  }
}

/* ================================================================== */
/* Lumen, le drone compagnon                                           */
/* ================================================================== */

const DOTS = 56;

export class Drone {
  constructor(scene) {
    this.group = new THREE.Group();
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.13, 20, 14), new THREE.MeshStandardMaterial({ color: '#f6f2ea', roughness: 0.3, metalness: 0.2 }));
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.135, 0.022, 8, 28), new THREE.MeshStandardMaterial({ color: '#b8733a', roughness: 0.3, metalness: 0.85 }));
    band.rotation.x = Math.PI / 2;
    this.eye = new THREE.Mesh(new THREE.SphereGeometry(0.045, 12, 10), new THREE.MeshBasicMaterial({ color: '#3fe0c8', toneMapped: false }));
    this.eye.position.set(0, 0.01, 0.115);
    this.rotor = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.008, 4, 28), new THREE.MeshBasicMaterial({ color: '#2e6e69' }));
    this.rotor.rotation.x = Math.PI / 2; this.rotor.position.y = 0.16;
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.06, 6), band.material); mast.position.y = 0.13;
    this.group.add(body, band, this.eye, this.rotor, mast);
    this.group.visible = false;
    scene.add(this.group);

    // Fil d'Ariane : pastilles lumineuses au sol (une seule instance pour toutes)
    this.dots = new THREE.InstancedMesh(
      new THREE.CircleGeometry(0.075, 14).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({ color: '#1f9e8f', toneMapped: false, transparent: true, opacity: 0.9, depthWrite: false }),
      DOTS
    );
    this.dots.frustumCulled = false;
    this.dots.count = 0;
    scene.add(this.dots);

    this.path = [];
    this.guiding = false;
    this.pos = new THREE.Vector3(0.6, 1.4, -1);
    this._dummy = new THREE.Object3D();
    this._fwd = new THREE.Vector3();
    this._right = new THREE.Vector3();
    this._want = new THREE.Vector3();
  }

  show(v) { this.group.visible = v; if (!v) this.dots.count = 0; }
  setPath(points) { this.path = points || []; }

  update(dt, t, camera, playerPos) {
    if (!this.group.visible) return;
    camera.getWorldDirection(this._fwd); this._fwd.y = 0; this._fwd.normalize();
    this._right.set(-this._fwd.z, 0, this._fwd.x);
    // Position voulue : légèrement devant et à droite ; en guidage, vers la route
    // Position voulue : devant, à droite, un peu au-dessus du regard (jamais dans le champ central)
    this._want.copy(playerPos).addScaledVector(this._fwd, 2.0).addScaledVector(this._right, 1.0);
    this._want.y = 2.15;
    if (this.guiding && this.path.length) {
      _tmp.subVectors(this.path[0], playerPos); _tmp.y = 0;
      if (_tmp.lengthSq() > 0.5) {
        _tmp.normalize();
        this._want.copy(playerPos).addScaledVector(_tmp, 2.4).addScaledVector(this._right, 0.6);
        this._want.y = 2.05;
      }
    }
    this.pos.lerp(this._want, 1 - Math.exp(-dt * 3));
    this.group.position.set(this.pos.x, this.pos.y + Math.sin(t * 2.2) * 0.05, this.pos.z);
    turnToward(this.group, this.guiding && this.path.length ? this.path[0] : _tmp.copy(playerPos).addScaledVector(this._fwd, 3), dt, 4);
    this.rotor.rotation.z += dt * 18;
    this.eye.scale.setScalar(1 + Math.sin(t * 5) * 0.08);

    // Pastilles le long du chemin
    if (!this.guiding || !this.path.length) { this.dots.count = 0; return; }
    let n = 0, carry = 0.9;
    const a = this._a || (this._a = new THREE.Vector3());
    const b = this._b || (this._b = new THREE.Vector3());
    a.set(playerPos.x, 0.03, playerPos.z);
    for (const b0 of this.path) {
      b.set(b0.x, 0.03, b0.z);
      const seg = a.distanceTo(b);
      let s = carry;
      while (s < seg && n < DOTS) {
        const wave = Math.max(0, Math.sin(t * 4 - n * 0.45));
        const fadeIn = Math.min(1, n / 3);
        this._dummy.position.copy(a).lerp(b, s / seg);
        this._dummy.scale.setScalar((0.55 + wave * 0.7) * fadeIn);
        this._dummy.updateMatrix();
        this.dots.setMatrixAt(n++, this._dummy.matrix);
        s += 0.62;
      }
      carry = s - seg;
      a.copy(b);
      if (n >= DOTS) break;
    }
    this.dots.count = n;
    this.dots.instanceMatrix.needsUpdate = true;
  }
}

export { GAL_D, GAL_W };

// src/controls.js — contrôleur première personne, fluide et tolérant.
// - Souris : clic-glissé pour regarder (lissé), clic court au sol pour y aller.
// - Clavier : Z Q S D, W A S D, flèches, Maj pour courir, Page ↑/↓ pour le regard.
// - Tactile : moitié gauche = joystick, moitié droite = regard ; tape = action.
// - Mouvements amortis (accélération et freinage doux), léger balancement de tête.
// - Collisions AABB contre les murs, avec glissement le long des parois.
import * as THREE from 'three';

const EYE_HEIGHT = 1.7;
const WALK_SPEED = 5.2;
const RUN_SPEED = 9.5;
const RADIUS = 0.45;
const REDUCED = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

export class FirstPersonControls {
  constructor(camera, domElement) {
    this.camera = camera;
    this.dom = domElement;
    this.enabled = false;
    this.yaw = 0; this.pitch = 0;
    this.tYaw = 0; this.tPitch = 0;          // cibles (lissage du regard)
    this.turnVel = 0;
    this.pos = new THREE.Vector3(0, EYE_HEIGHT, 0);
    this.vel = new THREE.Vector2();          // vitesse horizontale (x, z)
    this.keys = new Set();
    this.walls = [];
    this.lastDistance = 0;
    this.auto = null;                        // destination du clic au sol
    this.onTap = null;                       // (clientX, clientY) → void
    this.bob = 0;

    this.drag = { active: false, x: 0, y: 0, x0: 0, y0: 0, t0: 0 };
    this.touchMove = { active: false, id: null, startX: 0, startY: 0, dx: 0, dy: 0 };
    this.touchLook = { id: null, x: 0, y: 0, x0: 0, y0: 0, t0: 0 };

    this._bind();
    this.applyCamera();
  }

  setStart(x, z, yaw = 0) {
    this.pos.set(x, EYE_HEIGHT, z);
    this.yaw = this.tYaw = yaw;
    this.pitch = this.tPitch = 0;
    this.vel.set(0, 0);
    this.auto = null;
    this.applyCamera();
  }

  addWall(minX, minZ, maxX, maxZ) { this.walls.push({ minX, maxX, minZ, maxZ }); }

  /** Relâche toutes les touches (ouverture d'une énigme, perte de focus…). */
  releaseAll() {
    this.keys.clear();
    this.drag.active = false;
    this.touchMove.active = false; this.touchMove.id = null; this.touchMove.dx = this.touchMove.dy = 0;
    this.touchLook.id = null;
    this.turnVel = 0;
  }

  /** Marche automatique vers un point du sol. */
  walkTo(x, z) { this.auto = { x, z, stuck: 0 }; }
  cancelWalk() { this.auto = null; }

  _bind() {
    // Champ de saisie visible et actif : les touches lui appartiennent
    const inField = (e) => ['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target?.tagName) && e.target.offsetParent !== null;

    this.dom.addEventListener('mousedown', (e) => {
      if (e.button !== 0) return;
      Object.assign(this.drag, { active: true, x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, t0: performance.now() });
      this.dom.style.cursor = 'grabbing';
    });
    window.addEventListener('mousemove', (e) => {
      if (!this.drag.active) return;
      this.tYaw -= (e.clientX - this.drag.x) * 0.0055;
      this.tPitch -= (e.clientY - this.drag.y) * 0.0055;
      this.tPitch = Math.max(-1.3, Math.min(1.3, this.tPitch));
      this.drag.x = e.clientX; this.drag.y = e.clientY;
    });
    window.addEventListener('mouseup', (e) => {
      if (!this.drag.active) return;
      this.drag.active = false;
      this.dom.style.cursor = '';
      const moved = Math.hypot(e.clientX - this.drag.x0, e.clientY - this.drag.y0);
      if (moved < 6 && performance.now() - this.drag.t0 < 400) this.onTap?.(e.clientX, e.clientY);
    });

    const dir = (code) => ({
      KeyW: 'F', KeyZ: 'F', ArrowUp: 'F',
      KeyS: 'B', ArrowDown: 'B',
      KeyA: 'L', KeyQ: 'L',
      KeyD: 'R',
      ArrowLeft: 'TL', ArrowRight: 'TR',
      PageUp: 'U', PageDown: 'D',
      ShiftLeft: 'S', ShiftRight: 'S',
    }[code]);
    window.addEventListener('keydown', (e) => {
      if (inField(e)) return;
      const d = dir(e.code);
      if (d) { this.keys.add(d); if (this.enabled) e.preventDefault(); if (d !== 'S') this.auto = null; }
    });
    window.addEventListener('keyup', (e) => { const d = dir(e.code); if (d) this.keys.delete(d); });
    window.addEventListener('blur', () => this.releaseAll());

    this.dom.addEventListener('touchstart', (e) => this._touchStart(e), { passive: false });
    this.dom.addEventListener('touchmove', (e) => this._touchMove(e), { passive: false });
    this.dom.addEventListener('touchend', (e) => this._touchEnd(e), { passive: false });
  }

  _touchStart(e) {
    for (const t of e.changedTouches) {
      if (t.clientX < window.innerWidth / 2 && !this.touchMove.active) {
        Object.assign(this.touchMove, { active: true, id: t.identifier, startX: t.clientX, startY: t.clientY, dx: 0, dy: 0 });
        this.auto = null;
      } else if (this.touchLook.id === null) {
        Object.assign(this.touchLook, { id: t.identifier, x: t.clientX, y: t.clientY, x0: t.clientX, y0: t.clientY, t0: performance.now() });
      }
    }
  }
  _touchMove(e) {
    e.preventDefault();
    for (const t of e.changedTouches) {
      if (this.touchMove.active && t.identifier === this.touchMove.id) {
        this.touchMove.dx = Math.max(-70, Math.min(70, t.clientX - this.touchMove.startX));
        this.touchMove.dy = Math.max(-70, Math.min(70, t.clientY - this.touchMove.startY));
      } else if (t.identifier === this.touchLook.id) {
        this.tYaw -= (t.clientX - this.touchLook.x) * 0.006;
        this.tPitch = Math.max(-1.3, Math.min(1.3, this.tPitch - (t.clientY - this.touchLook.y) * 0.006));
        this.touchLook.x = t.clientX; this.touchLook.y = t.clientY;
      }
    }
  }
  _touchEnd(e) {
    for (const t of e.changedTouches) {
      if (this.touchMove.active && t.identifier === this.touchMove.id) {
        this.touchMove.active = false; this.touchMove.id = null; this.touchMove.dx = this.touchMove.dy = 0;
      }
      if (t.identifier === this.touchLook.id) {
        const moved = Math.hypot(t.clientX - this.touchLook.x0, t.clientY - this.touchLook.y0);
        if (moved < 10 && performance.now() - this.touchLook.t0 < 350) this.onTap?.(t.clientX, t.clientY);
        this.touchLook.id = null;
      }
    }
  }

  update(dt) {
    if (!this.enabled) {
      this.tYaw = this.yaw; this.tPitch = this.pitch;
      this.vel.set(0, 0); this.lastDistance = 0; this.bobAmp = 0;
      this.applyCamera();
      return;
    }

    // Rotation clavier avec inertie douce
    const wantTurn = (this.keys.has('TL') ? 1 : 0) - (this.keys.has('TR') ? 1 : 0);
    this.turnVel += (wantTurn * 2.4 - this.turnVel) * (1 - Math.exp(-dt * 10));
    this.tYaw += this.turnVel * dt;
    if (this.keys.has('U')) this.tPitch = Math.min(1.3, this.tPitch + 1.6 * dt);
    if (this.keys.has('D')) this.tPitch = Math.max(-1.3, this.tPitch - 1.6 * dt);
    // Regard lissé (souris, tactile, clavier)
    const k = REDUCED ? 1 : 1 - Math.exp(-dt * 18);
    this.yaw += (this.tYaw - this.yaw) * k;
    this.pitch += (this.tPitch - this.pitch) * k;

    let forward = 0, strafe = 0;
    if (this.keys.has('F')) forward += 1;
    if (this.keys.has('B')) forward -= 1;
    if (this.keys.has('L')) strafe -= 1;
    if (this.keys.has('R')) strafe += 1;
    if (this.touchMove.active) { strafe += this.touchMove.dx / 70; forward -= this.touchMove.dy / 70; }

    const cy = Math.cos(this.yaw), sy = Math.sin(this.yaw);
    let speed = this.keys.has('S') ? RUN_SPEED : WALK_SPEED;
    let wx = 0, wz = 0;
    const len = Math.hypot(forward, strafe);
    if (len > 0) {
      const f = forward / Math.max(1, len), s = strafe / Math.max(1, len);
      wx = (s * cy - f * sy) * speed;
      wz = (-s * sy - f * cy) * speed;
    } else if (this.auto) {
      // Marche vers le point cliqué, ralentit à l'arrivée
      const dx = this.auto.x - this.pos.x, dz = this.auto.z - this.pos.z;
      const d = Math.hypot(dx, dz);
      if (d < 0.3) this.auto = null;
      else {
        speed = Math.min(WALK_SPEED, d * 2.2 + 0.6);
        wx = (dx / d) * speed; wz = (dz / d) * speed;
      }
    }
    // Accélère vite, freine un peu plus vite encore : réactif mais sans à-coups
    const accel = 1 - Math.exp(-dt * (wx || wz ? 9 : 12));
    this.vel.x += (wx - this.vel.x) * accel;
    this.vel.y += (wz - this.vel.y) * accel;

    const bx = this.pos.x, bz = this.pos.z;
    this._moveAxis(this.vel.x * dt, 0);
    this._moveAxis(0, this.vel.y * dt);
    this.lastDistance = Math.hypot(this.pos.x - bx, this.pos.z - bz);

    // Bloqué contre un mur pendant une marche auto : on abandonne
    if (this.auto) {
      if (this.lastDistance < 0.004) { this.auto.stuck += dt; if (this.auto.stuck > 0.35) this.auto = null; }
      else this.auto.stuck = 0;
    }

    // Balancement de tête, proportionnel à la vitesse réelle
    const v = this.lastDistance / Math.max(dt, 1e-4);
    this.bob += dt * (4 + v * 1.4);
    this.bobAmp = REDUCED ? 0 : Math.min(0.035, v * 0.006);
    this.applyCamera();
  }

  _moveAxis(dx, dz) {
    if (!dx && !dz) return;
    const nx = this.pos.x + dx, nz = this.pos.z + dz;
    for (const w of this.walls) {
      if (nx + RADIUS > w.minX && nx - RADIUS < w.maxX && nz + RADIUS > w.minZ && nz - RADIUS < w.maxZ) {
        if (dx) this.vel.x *= 0.2; else this.vel.y *= 0.2;
        return;
      }
    }
    this.pos.x = nx; this.pos.z = nz;
  }

  applyCamera() {
    this.camera.position.copy(this.pos);
    if (this.bobAmp) this.camera.position.y += Math.sin(this.bob) * this.bobAmp;
    this.camera.rotation.order = 'YXZ';
    this.camera.rotation.y = this.yaw;
    this.camera.rotation.x = this.pitch;
  }
}

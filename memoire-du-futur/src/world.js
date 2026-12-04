// src/world.js — le musée de 2046 : rotonde + 4 couloirs + 4 galeries, en primitives.
//
// Direction artistique « solarpunk lumineux » : pierre ivoire, cuivre, verrières,
// végétation partout. Tout est éclairé par le ciel (hémisphère + soleil + carte
// d'environnement) : trois lumières en tout, au lieu d'une trentaine auparavant.
// La végétation est instanciée : trois appels de dessin pour toutes les plantes.
import * as THREE from 'three';

// Dimensions (unités ≈ mètres)
export const ROTUNDA_R = 9;
export const WALL_H = 6.5;
export const CORR_LEN = 8;
export const CORR_W = 5;
export const GAL_W = 18;
export const GAL_D = 10;

const C = {
  wall: '#e7dccb',
  ceil: '#f7f2e8',
  stone: '#ddd2bf',
  copper: '#b8733a',
  copperLight: '#d99a5b',
  ink: '#22302a',
  wood: '#a87a4f',
  trunk: '#7a5a3a',
  pot: '#c9825b',
  concrete: '#d9d1c3',
  leaves: ['#3f7d4e', '#5c9a5a', '#7fb069', '#2f5e3c', '#4f9d69', '#6f9f4a'],
};

/** Direction (vecteur unitaire 2D) d'un des 4 axes : N, E, S, O. */
export function axisDir(i) {
  const a = (i * Math.PI) / 2;
  return { x: Math.round(Math.sin(a)), z: Math.round(-Math.cos(a)) };
}

function canvasTex(w, h, draw, { repeat = null, srgb = true } = {}) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat, repeat); }
  return t;
}

/** Texte gravé dans la pierre : cuivre ou encre, avec une ombre légère. */
function engravedText(lines, { w = 1024, h = 512, color = C.copper } = {}) {
  return canvasTex(w, h, (ctx) => {
    const step = h / (lines.length + 1);
    lines.forEach((l, i) => {
      const y = step * (i + 1);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = `${l.weight || 'bold'} ${l.italic ? 'italic ' : ''}${l.size}px Georgia, "Times New Roman", serif`;
      ctx.shadowColor = 'rgba(70, 45, 20, 0.35)';
      ctx.shadowOffsetY = 2; ctx.shadowBlur = 3;
      ctx.fillStyle = l.color || color;
      ctx.fillText(l.text, w / 2, y);
      ctx.shadowColor = 'transparent';
      ctx.fillStyle = 'rgba(255, 250, 235, 0.25)';
      ctx.fillText(l.text, w / 2, y - 1);
    });
  });
}

function textPlane(tex, width, height) {
  return new THREE.Mesh(
    new THREE.PlaneGeometry(width, height),
    new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false })
  );
}

/** Terrazzo clair : éclats verts, terre cuite et cuivre sur fond crème. */
function terrazzoTexture() {
  return canvasTex(1024, 1024, (ctx, w, h) => {
    ctx.fillStyle = '#e3d9c6'; ctx.fillRect(0, 0, w, h);
    const chips = ['#c9b99c', '#b8a787', '#7fa07a', '#c9825b', '#b8733a', '#e3d8c4', '#9db59a'];
    for (let i = 0; i < 2600; i++) {
      ctx.fillStyle = chips[i % chips.length];
      ctx.globalAlpha = 0.35 + Math.random() * 0.5;
      const x = Math.random() * w, y = Math.random() * h, r = 1.5 + Math.random() * 4.5;
      ctx.beginPath();
      for (let k = 0; k < 5; k++) {
        const a = (k / 5) * Math.PI * 2 + Math.random();
        const rr = r * (0.6 + Math.random() * 0.6);
        ctx[k ? 'lineTo' : 'moveTo'](x + Math.cos(a) * rr, y + Math.sin(a) * rr);
      }
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    ctx.strokeStyle = 'rgba(160, 135, 100, 0.35)'; ctx.lineWidth = 2;
    for (let k = 0; k <= 4; k++) {
      ctx.beginPath(); ctx.moveTo(k * w / 4, 0); ctx.lineTo(k * w / 4, h); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, k * h / 4); ctx.lineTo(w, k * h / 4); ctx.stroke();
    }
  }, { repeat: 9 });
}

/** Rosace du sol de la rotonde : anneaux de cuivre, rose des vents, inscription. */
function rosaceTexture() {
  return canvasTex(1024, 1024, (ctx, w) => {
    const c = w / 2;
    const g = ctx.createRadialGradient(c, c, 40, c, c, c);
    g.addColorStop(0, '#f6f0e4'); g.addColorStop(1, '#e8dfcd');
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, w);
    ctx.strokeStyle = C.copper;
    [[0.97, 6], [0.9, 2], [0.62, 3], [0.58, 1.5], [0.2, 2]].forEach(([r, lw]) => {
      ctx.lineWidth = lw; ctx.beginPath(); ctx.arc(c, c, c * r, 0, Math.PI * 2); ctx.stroke();
    });
    // Rose des vents à 16 branches
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      const long = i % 4 === 0 ? 0.9 : i % 2 === 0 ? 0.74 : 0.64;
      ctx.lineWidth = i % 4 === 0 ? 3 : 1.5;
      ctx.globalAlpha = i % 4 === 0 ? 0.9 : 0.5;
      ctx.beginPath();
      ctx.moveTo(c + Math.cos(a) * c * 0.2, c + Math.sin(a) * c * 0.2);
      ctx.lineTo(c + Math.cos(a) * c * long, c + Math.sin(a) * c * long);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    // Inscription circulaire
    const txt = '  MÉMOIRE DU FUTUR  ·  MUSÉE DES RÉUSSITES DE L’HUMANITÉ  ·  2006 — 2046  ·';
    ctx.fillStyle = '#8f5323';
    ctx.font = 'bold 30px Georgia, serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const R = c * 0.935;
    for (let i = 0; i < txt.length; i++) {
      const a = (i / txt.length) * Math.PI * 2 - Math.PI / 2;
      ctx.save();
      ctx.translate(c + Math.cos(a) * R, c + Math.sin(a) * R);
      ctx.rotate(a + Math.PI / 2);
      ctx.fillText(txt[i], 0, 0);
      ctx.restore();
    }
  });
}

/** Verrière : carreaux de ciel pâle et montants de cuivre. */
function glassRoofTexture(tint) {
  return canvasTex(512, 512, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, '#eaf4f6'); g.addColorStop(1, '#d6e9ee');
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = tint; ctx.globalAlpha = 0.08; ctx.fillRect(0, 0, w, h); ctx.globalAlpha = 1;
    ctx.strokeStyle = C.copper; ctx.lineWidth = 10;
    for (let k = 0; k <= 4; k++) {
      ctx.beginPath(); ctx.moveTo(k * w / 4, 0); ctx.lineTo(k * w / 4, h); ctx.stroke();
    }
    ctx.lineWidth = 5;
    for (let k = 0; k <= 2; k++) {
      ctx.beginPath(); ctx.moveTo(0, k * h / 2); ctx.lineTo(w, k * h / 2); ctx.stroke();
    }
  });
}

/** Caissons du dôme. */
function domeTexture() {
  return canvasTex(1024, 512, (ctx, w, h) => {
    ctx.fillStyle = '#f3ede1'; ctx.fillRect(0, 0, w, h);
    const cols = 24, rows = 6;
    for (let i = 0; i < cols; i++) {
      for (let j = 0; j < rows; j++) {
        const cw = w / cols, ch = h / rows;
        ctx.fillStyle = j % 2 ? '#e8dfcf' : '#ece4d6';
        ctx.fillRect(i * cw + 5, j * ch + 5, cw - 10, ch - 10);
        ctx.strokeStyle = 'rgba(184, 115, 58, 0.45)'; ctx.lineWidth = 2;
        ctx.strokeRect(i * cw + 9, j * ch + 9, cw - 18, ch - 18);
      }
    }
  });
}

export function buildWorld(scene, salles) {
  const walls = [];
  const slotsBySalle = {};
  const guideSpots = {};
  const gardienSpots = {};
  const nav = {};
  const animated = [];
  const orbAnchor = new THREE.Vector3(0, 4.6, 0);
  const addBox = (x, z, hx, hz) => walls.push({ minX: x - hx, maxX: x + hx, minZ: z - hz, maxZ: z + hz });

  // ---------- Matériaux partagés ----------
  const wallMat = new THREE.MeshStandardMaterial({ color: C.wall, roughness: 0.92 });
  const stoneMat = new THREE.MeshStandardMaterial({ color: C.stone, roughness: 0.7 });
  const copperMat = new THREE.MeshStandardMaterial({ color: C.copper, roughness: 0.32, metalness: 0.85 });
  const copperLine = new THREE.MeshBasicMaterial({ color: C.copperLight });
  const woodMat = new THREE.MeshStandardMaterial({ color: C.wood, roughness: 0.7 });

  // ---------- Lumière : ciel, soleil, un peu d'ambiance ----------
  scene.add(new THREE.HemisphereLight('#fff6e6', '#c4b393', 1.0));
  const sun = new THREE.DirectionalLight('#ffe9c7', 0.85);
  sun.position.set(30, 60, 18);
  scene.add(sun);

  // ---------- Sols ----------
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(140, 140),
    new THREE.MeshStandardMaterial({ map: terrazzoTexture(), roughness: 0.45 })
  );
  floor.rotation.x = -Math.PI / 2;
  scene.add(floor);

  const rosace = new THREE.Mesh(
    new THREE.CircleGeometry(ROTUNDA_R - 0.2, 64),
    new THREE.MeshStandardMaterial({ map: rosaceTexture(), roughness: 0.3 })
  );
  rosace.rotation.x = -Math.PI / 2;
  rosace.position.y = 0.01;
  scene.add(rosace);

  // ---------- Poussières de lumière (pollen) ----------
  const dustCount = 260;
  const dustPos = new Float32Array(dustCount * 3);
  const dustVel = new Float32Array(dustCount);
  for (let i = 0; i < dustCount; i++) {
    const a = Math.random() * Math.PI * 2, r = Math.random() * 30;
    dustPos[i * 3] = Math.cos(a) * r;
    dustPos[i * 3 + 1] = Math.random() * 5 + 0.3;
    dustPos[i * 3 + 2] = Math.sin(a) * r;
    dustVel[i] = Math.random() * 0.08 + 0.02;
  }
  const dustGeo = new THREE.BufferGeometry();
  dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
  // Particule ronde et floue (sans texture, les points s'affichaient en carrés)
  const dot = canvasTex(64, 64, (ctx) => {
    const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.4, 'rgba(255,250,235,0.6)'); g.addColorStop(1, 'rgba(255,250,235,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, 64, 64);
  });
  scene.add(new THREE.Points(dustGeo, new THREE.PointsMaterial({
    color: '#fff3d6', map: dot, size: 0.09, transparent: true, opacity: 0.85, depthWrite: false,
  })));
  animated.push((dt) => {
    const a = dustGeo.attributes.position.array;
    for (let i = 0; i < dustCount; i++) {
      a[i * 3 + 1] += dustVel[i] * dt;
      if (a[i * 3 + 1] > 5.5) a[i * 3 + 1] = 0.3;
      a[i * 3] += Math.sin(a[i * 3 + 1] * 2 + i) * dt * 0.05;
    }
    dustGeo.attributes.position.needsUpdate = true;
  });

  // ---------- Végétation instanciée ----------
  const leaves = [];   // {x,y,z,s,c}
  const pots = [];     // {x,z,w,d,h,rot,c}
  const trunks = [];   // {x,z,h}
  const leafColor = () => C.leaves[Math.floor(Math.random() * C.leaves.length)];
  function bush(x, y, z, size = 0.5, n = 5) {
    for (let k = 0; k < n; k++) {
      const a = Math.random() * Math.PI * 2, r = Math.random() * size * 0.8;
      leaves.push({ x: x + Math.cos(a) * r, y: y + Math.random() * size * 0.7, z: z + Math.sin(a) * r, s: size * (0.55 + Math.random() * 0.45), c: leafColor() });
    }
  }
  function planter(x, z, w, d, rot = 0, h = 0.7) {
    pots.push({ x, z, w, d, h, rot, c: Math.random() < 0.5 ? C.pot : C.concrete });
    const cos = Math.cos(rot), sin = Math.sin(rot);
    const n = Math.max(2, Math.round(Math.max(w, d) / 0.55));
    for (let k = 0; k < n; k++) {
      const u = (k / (n - 1) - 0.5) * (Math.max(w, d) - 0.4);
      const lx = w >= d ? u : 0, lz = w >= d ? 0 : u;
      bush(x + lx * cos + lz * sin, h + 0.15, z - lx * sin + lz * cos, 0.42, 3);
    }
    const hx = (Math.abs(w * cos) + Math.abs(d * sin)) / 2, hz = (Math.abs(w * sin) + Math.abs(d * cos)) / 2;
    addBox(x, z, hx, hz);
  }
  function tree(x, z, h = 3.2) {
    trunks.push({ x, z, h });
    pots.push({ x, z, w: 1.1, d: 1.1, h: 0.55, rot: 0, c: C.pot });
    bush(x, h - 0.4, z, 1.1, 9);
    bush(x, h + 0.4, z, 0.8, 5);
    addBox(x, z, 0.65, 0.65);
  }

  // ---------- Rotonde ----------
  const segCount = 24;
  const segAngle = (Math.PI * 2) / segCount;
  const segLen = 2 * ROTUNDA_R * Math.sin(segAngle / 2);
  const segGeo = new THREE.BoxGeometry(segLen + 0.1, WALL_H, 0.4);
  const friezeGeo = new THREE.BoxGeometry(segLen + 0.1, 0.16, 0.06);
  const openings = [0, 6, 12, 18];
  for (let i = 0; i < segCount; i++) {
    if (openings.includes(i) || openings.includes((i + 1) % segCount)) continue;
    const a0 = i * segAngle, a1 = (i + 1) * segAngle;
    const mx = (Math.cos(a0) + Math.cos(a1)) / 2 * ROTUNDA_R, mz = (Math.sin(a0) + Math.sin(a1)) / 2 * ROTUNDA_R;
    const rotY = -Math.atan2(Math.sin(a1) - Math.sin(a0), Math.cos(a1) - Math.cos(a0));
    const mesh = new THREE.Mesh(segGeo, wallMat);
    mesh.position.set(mx, WALL_H / 2, mz); mesh.rotation.y = rotY;
    scene.add(mesh);
    const frieze = new THREE.Mesh(friezeGeo, copperMat);
    frieze.position.set(mx * 0.975, WALL_H - 0.3, mz * 0.975); frieze.rotation.y = rotY;
    scene.add(frieze);
    // Lierre qui retombe de la frise
    if (i % 2 === 0) {
      const strands = 2 + Math.floor(Math.random() * 2);
      for (let s = 0; s < strands; s++) {
        const k = (s + 0.5) / strands - 0.5;
        const px = mx * 0.96 + Math.cos(rotY) * k * segLen, pz = mz * 0.96 - Math.sin(rotY) * k * segLen;
        const len = 3 + Math.floor(Math.random() * 4);
        for (let j = 0; j < len; j++) leaves.push({ x: px, y: WALL_H - 0.45 - j * 0.32, z: pz, s: 0.2 - j * 0.012, c: leafColor() });
      }
    }
  }

  // Dôme à caissons, ouvert sur le ciel par l'oculus
  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(ROTUNDA_R, 48, 16, 0, Math.PI * 2, 0.2, Math.PI / 2 - 0.2),
    new THREE.MeshStandardMaterial({ map: domeTexture(), side: THREE.BackSide, roughness: 0.9 })
  );
  dome.position.y = WALL_H;
  scene.add(dome);
  const oculusY = WALL_H + ROTUNDA_R * Math.cos(0.2);
  const oculusR = ROTUNDA_R * Math.sin(0.2);
  const oculusRing = new THREE.Mesh(new THREE.TorusGeometry(oculusR, 0.09, 8, 48), copperMat);
  oculusRing.rotation.x = Math.PI / 2;
  oculusRing.position.y = oculusY;
  scene.add(oculusRing);
  // Puits de lumière depuis l'oculus
  const shaft = new THREE.Mesh(
    new THREE.CylinderGeometry(oculusR * 0.95, oculusR * 1.9, oculusY, 32, 1, true),
    new THREE.MeshBasicMaterial({ color: '#fff4d6', transparent: true, opacity: 0.09, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending })
  );
  shaft.position.y = oculusY / 2;
  scene.add(shaft);

  // Colonnes ivoire, chapiteaux et bases cuivre (géométries partagées)
  const colGeo = new THREE.CylinderGeometry(0.36, 0.4, WALL_H, 20);
  const capGeo = new THREE.CylinderGeometry(0.62, 0.42, 0.35, 20);
  const baseGeo = new THREE.CylinderGeometry(0.5, 0.56, 0.3, 20);
  const colMat = new THREE.MeshStandardMaterial({ color: '#f6f1e6', roughness: 0.5 });
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
    const x = Math.cos(a) * (ROTUNDA_R - 1), z = Math.sin(a) * (ROTUNDA_R - 1);
    const col = new THREE.Mesh(colGeo, colMat); col.position.set(x, WALL_H / 2, z);
    const cap = new THREE.Mesh(capGeo, copperMat); cap.position.set(x, WALL_H - 0.17, z);
    const base = new THREE.Mesh(baseGeo, copperMat); base.position.set(x, 0.15, z);
    scene.add(col, cap, base);
    addBox(x, z, 0.5, 0.5);
  }
  // Jardinières sur les diagonales
  for (let i = 0; i < 4; i++) {
    const a = Math.PI / 4 + (i * Math.PI) / 2;
    planter(Math.cos(a) * 7.7, Math.sin(a) * 7.7, 2.2, 0.8, -a + Math.PI / 2, 0.6);
  }

  // ---------- Orbe central ----------
  const orbCore = new THREE.Mesh(new THREE.SphereGeometry(0.3, 24, 16), new THREE.MeshBasicMaterial({ color: '#ffe7b0', toneMapped: false }));
  const orbWire = new THREE.Mesh(
    new THREE.IcosahedronGeometry(0.95, 1),
    new THREE.MeshBasicMaterial({ color: C.copper, wireframe: true, transparent: true, opacity: 0.8 })
  );
  const orbGlow = new THREE.Mesh(
    new THREE.SphereGeometry(1.35, 24, 16),
    new THREE.MeshBasicMaterial({ color: '#ffd9a0', transparent: true, opacity: 0.12, depthWrite: false })
  );
  [orbCore, orbWire, orbGlow].forEach((m) => { m.position.copy(orbAnchor); scene.add(m); });
  const orbLight = new THREE.PointLight('#ffd9a0', 4, 14, 1.6);
  orbLight.position.copy(orbAnchor);
  scene.add(orbLight);
  animated.push((dt, t) => {
    orbWire.rotation.y += dt * 0.35;
    orbWire.rotation.x += dt * 0.22;
    const bob = Math.sin(t * 1.1) * 0.15;
    orbWire.position.y = orbCore.position.y = orbGlow.position.y = orbAnchor.y + bob;
    orbGlow.material.opacity = 0.12 + Math.sin(t * 2) * 0.03;
  });

  // Collisions autour de la rotonde (hors axes cardinaux).
  // 48 blocs : avec les 16 d'origine, il restait des trous de 2,6 m entre deux
  // blocs, assez pour sortir du musée en traversant le mur.
  for (let i = 0; i < 48; i++) {
    const a = (i / 48) * Math.PI * 2;
    const x = Math.cos(a) * (ROTUNDA_R + 0.3), z = Math.sin(a) * (ROTUNDA_R + 0.3);
    if ((Math.abs(x) < CORR_W / 2) || (Math.abs(z) < CORR_W / 2)) continue;
    addBox(x, z, 0.5, 0.5);
  }

  // ---------- Couloirs + galeries ----------
  const wallT = 0.3;
  salles.forEach((salle, i) => {
    const dir = axisDir(i);
    const right = { x: -dir.z, z: dir.x };   // à droite quand on entre dans la galerie
    const color = new THREE.Color(salle.couleur);
    const hex = '#' + color.getHexString();
    const axisX = Math.abs(dir.x) > 0;
    const along = (d) => ({ x: dir.x * d, z: dir.z * d });

    // --- Couloir ---
    const cc = along(ROTUNDA_R + CORR_LEN / 2);
    for (const side of [-1, 1]) {
      const w = new THREE.Mesh(new THREE.BoxGeometry(axisX ? CORR_LEN : wallT, WALL_H, axisX ? wallT : CORR_LEN), wallMat);
      w.position.set(cc.x + right.x * side * CORR_W / 2, WALL_H / 2, cc.z + right.z * side * CORR_W / 2);
      scene.add(w);
      addBox(w.position.x, w.position.z, axisX ? CORR_LEN / 2 : 0.2, axisX ? 0.2 : CORR_LEN / 2);
      // Bandeau de couleur de la salle, à hauteur d'œil
      const band = new THREE.Mesh(new THREE.BoxGeometry(axisX ? CORR_LEN - 0.4 : 0.04, 0.5, axisX ? 0.04 : CORR_LEN - 0.4),
        new THREE.MeshStandardMaterial({ color, roughness: 0.8 }));
      band.position.set(cc.x + right.x * side * (CORR_W / 2 - 0.17), 2.6, cc.z + right.z * side * (CORR_W / 2 - 0.17));
      scene.add(band);
      // Deux jardinières par côté
      for (const k of [-1, 1]) {
        const p = along(ROTUNDA_R + CORR_LEN / 2 + k * 2);
        planter(p.x + right.x * side * (CORR_W / 2 - 0.5), p.z + right.z * side * (CORR_W / 2 - 0.5),
          axisX ? 1.6 : 0.6, axisX ? 0.6 : 1.6, 0, 0.55);
      }
    }
    const roof = new THREE.Mesh(new THREE.PlaneGeometry(axisX ? CORR_LEN : CORR_W, axisX ? CORR_W : CORR_LEN),
      new THREE.MeshBasicMaterial({ map: glassRoofTexture(hex), side: THREE.DoubleSide }));
    roof.rotation.x = Math.PI / 2;
    roof.position.set(cc.x, WALL_H, cc.z);
    scene.add(roof);

    // Inscription au sol à l'entrée du couloir
    const label = textPlane(engravedText([
      { text: salle.theme.toUpperCase(), size: 72, color: hex },
      { text: salle.decennie || '', size: 42, italic: true, color: C.copper },
    ], { w: 1024, h: 256 }), 5.2, 1.3);
    label.rotation.x = -Math.PI / 2;
    label.rotation.z = Math.atan2(-dir.x, -dir.z);
    label.position.set(dir.x * (ROTUNDA_R + 1.6), 0.03, dir.z * (ROTUNDA_R + 1.6));
    scene.add(label);

    // --- Galerie ---
    const gc = along(ROTUNDA_R + CORR_LEN + GAL_D / 2);
    const back = along(ROTUNDA_R + CORR_LEN + GAL_D);
    const gX = axisX ? GAL_D : GAL_W, gZ = axisX ? GAL_W : GAL_D;

    const backWall = new THREE.Mesh(new THREE.BoxGeometry(axisX ? wallT : GAL_W, WALL_H, axisX ? GAL_W : wallT), wallMat);
    backWall.position.set(back.x, WALL_H / 2, back.z);
    scene.add(backWall);
    addBox(back.x, back.z, axisX ? 0.2 : GAL_W / 2, axisX ? GAL_W / 2 : 0.2);

    for (const side of [-1, 1]) {
      const sw = new THREE.Mesh(new THREE.BoxGeometry(axisX ? GAL_D : wallT, WALL_H, axisX ? wallT : GAL_D), wallMat);
      sw.position.set(gc.x + right.x * side * GAL_W / 2, WALL_H / 2, gc.z + right.z * side * GAL_W / 2);
      scene.add(sw);
      addBox(sw.position.x, sw.position.z, axisX ? GAL_D / 2 : 0.2, axisX ? 0.2 : GAL_D / 2);
      // Mur d'entrée de part et d'autre de l'ouverture
      const fl = (GAL_W - CORR_W) / 2;
      const front = along(ROTUNDA_R + CORR_LEN);
      const fw = new THREE.Mesh(new THREE.BoxGeometry(axisX ? wallT : fl, WALL_H, axisX ? fl : wallT), wallMat);
      fw.position.set(front.x + right.x * side * (CORR_W / 2 + fl / 2), WALL_H / 2, front.z + right.z * side * (CORR_W / 2 + fl / 2));
      scene.add(fw);
      // (manquait dans la version d'origine : on pouvait traverser ce mur)
      addBox(fw.position.x, fw.position.z, axisX ? 0.2 : fl / 2, axisX ? fl / 2 : 0.2);
    }

    const galRoof = new THREE.Mesh(new THREE.PlaneGeometry(gX, gZ),
      new THREE.MeshBasicMaterial({ map: glassRoofTexture(hex), side: THREE.DoubleSide }));
    galRoof.material.map.repeat.set(axisX ? 2 : 4, axisX ? 4 : 2);
    galRoof.material.map.wrapS = galRoof.material.map.wrapT = THREE.RepeatWrapping;
    galRoof.rotation.x = Math.PI / 2;
    galRoof.position.set(gc.x, WALL_H, gc.z);
    scene.add(galRoof);

    // Grand panneau teinté derrière les œuvres : identité de la salle
    const inward = { x: -dir.x, z: -dir.z };
    const tint = new THREE.Color(salle.couleur).lerp(new THREE.Color('#f3efe6'), 0.55);
    const panel = new THREE.Mesh(new THREE.PlaneGeometry(GAL_W - 2.2, 4.6), new THREE.MeshStandardMaterial({ color: tint, roughness: 0.95 }));
    panel.position.set(back.x + inward.x * 0.17, 2.75, back.z + inward.z * 0.17);
    panel.lookAt(panel.position.x + inward.x, 2.75, panel.position.z + inward.z);
    scene.add(panel);
    const rail = new THREE.Mesh(new THREE.BoxGeometry(GAL_W - 2.2, 0.06, 0.06), copperMat);
    rail.position.set(back.x + inward.x * 0.2, 5.1, back.z + inward.z * 0.2);
    rail.rotation.y = axisX ? Math.PI / 2 : 0;
    scene.add(rail);

    // 3 emplacements d'œuvres sur le mur du fond
    const slots = [];
    const plinthGeo = new THREE.BoxGeometry(1.4, 0.8, 0.6);
    const plinthTopGeo = new THREE.BoxGeometry(1.5, 0.05, 0.7);
    for (let k = 0; k < 3; k++) {
      const off = (k - 1) * 5;
      const ox = back.x + inward.x * 0.32 + right.x * off;
      const oz = back.z + inward.z * 0.32 + right.z * off;
      slots.push({ pos: new THREE.Vector3(ox, 2.75, oz), normal: new THREE.Vector3(inward.x, 0, inward.z) });
      const plinth = new THREE.Mesh(plinthGeo, stoneMat);
      plinth.position.set(ox + inward.x * 0.15, 0.4, oz + inward.z * 0.15);
      plinth.rotation.y = axisX ? Math.PI / 2 : 0;
      const top = new THREE.Mesh(plinthTopGeo, copperMat);
      top.position.set(plinth.position.x, 0.82, plinth.position.z);
      top.rotation.y = plinth.rotation.y;
      scene.add(plinth, top);
    }
    slotsBySalle[salle.id] = slots;

    // Titre gravé en haut du mur du fond
    const titleMesh = textPlane(engravedText([
      { text: salle.titre, size: 110, color: C.ink },
      { text: salle.theme, size: 46, italic: true, color: hex },
    ], { w: 1536, h: 384 }), 9, 2.25);
    titleMesh.position.set(back.x + inward.x * 0.2, WALL_H - 0.75, back.z + inward.z * 0.2);
    titleMesh.lookAt(titleMesh.position.x + inward.x, titleMesh.position.y, titleMesh.position.z + inward.z);
    scene.add(titleMesh);

    // Arbres aux coins d'entrée, banc au centre
    const entry = ROTUNDA_R + CORR_LEN;
    for (const side of [-1, 1]) {
      const p = along(entry + 1.3);
      tree(p.x + right.x * side * (GAL_W / 2 - 1.3), p.z + right.z * side * (GAL_W / 2 - 1.3), 3 + Math.random() * 0.6);
    }
    const bench = new THREE.Group();
    const seat = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.12, 0.6), woodMat); seat.position.y = 0.46;
    const legGeo = new THREE.BoxGeometry(0.08, 0.42, 0.5);
    [-1.1, 1.1].forEach((x) => { const l = new THREE.Mesh(legGeo, copperMat); l.position.set(x, 0.21, 0); bench.add(l); });
    bench.add(seat);
    const bp = along(ROTUNDA_R + CORR_LEN + GAL_D / 2 + 0.6);
    bench.position.set(bp.x, 0, bp.z);
    bench.rotation.y = axisX ? Math.PI / 2 : 0;
    scene.add(bench);
    addBox(bp.x, bp.z, axisX ? 0.4 : 1.4, axisX ? 1.4 : 0.4);

    // Gardien : côté droit, près de l'entrée, tourné vers le centre de la salle
    const gp = along(entry + 3.0);
    const gPos = new THREE.Vector3(gp.x + right.x * (GAL_W / 2 - 3.4), 0, gp.z + right.z * (GAL_W / 2 - 3.4));
    gardienSpots[salle.id] = { pos: gPos, look: new THREE.Vector3(gc.x, 0, gc.z) };
    addBox(gPos.x, gPos.z, 0.4, 0.4);

    guideSpots[salle.id] = new THREE.Vector3(gc.x - dir.x * 3, 1.6, gc.z - dir.z * 3);

    // Repères de navigation pour les PNJ et le fil d'Ariane du drone
    nav[salle.id] = {
      dir, right,
      mouth: new THREE.Vector3(dir.x * (ROTUNDA_R - 1.6), 0, dir.z * (ROTUNDA_R - 1.6)),
      corridor: new THREE.Vector3(cc.x, 0, cc.z),
      entry: new THREE.Vector3(dir.x * (entry + 1.4), 0, dir.z * (entry + 1.4)),
      center: new THREE.Vector3(gc.x, 0, gc.z),
      viewSpots: slots.map((s) => s.pos.clone().addScaledVector(s.normal, 3.0).setY(0)),
      teleport: new THREE.Vector3(dir.x * (entry + 2.6), 0, dir.z * (entry + 2.6)),
    };
  });

  // Mur limite extérieur
  walls.push(
    { minX: -70, maxX: 70, minZ: -70, maxZ: -69 }, { minX: -70, maxX: 70, minZ: 69, maxZ: 70 },
    { minX: -70, maxX: -69, minZ: -70, maxZ: 70 }, { minX: 69, maxX: 70, minZ: -70, maxZ: 70 },
  );

  // ---------- Construction des instances végétales ----------
  const dummy = new THREE.Object3D();
  const tmpColor = new THREE.Color();
  const leafMesh = new THREE.InstancedMesh(
    new THREE.IcosahedronGeometry(1, 0),
    new THREE.MeshStandardMaterial({ roughness: 0.8, flatShading: true }),
    leaves.length
  );
  leaves.forEach((l, i) => {
    dummy.position.set(l.x, l.y, l.z);
    dummy.rotation.set(Math.random() * 3, Math.random() * 3, Math.random() * 3);
    dummy.scale.set(l.s, l.s * 0.8, l.s);
    dummy.updateMatrix();
    leafMesh.setMatrixAt(i, dummy.matrix);
    leafMesh.setColorAt(i, tmpColor.set(l.c));
  });
  scene.add(leafMesh);

  const potMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ roughness: 0.85 }), pots.length);
  pots.forEach((p, i) => {
    dummy.position.set(p.x, p.h / 2, p.z);
    dummy.rotation.set(0, p.rot, 0);
    dummy.scale.set(p.w, p.h, p.d);
    dummy.updateMatrix();
    potMesh.setMatrixAt(i, dummy.matrix);
    potMesh.setColorAt(i, tmpColor.set(p.c));
  });
  scene.add(potMesh);

  const trunkMesh = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.1, 0.16, 1, 8), new THREE.MeshStandardMaterial({ color: C.trunk, roughness: 0.9 }), trunks.length);
  trunks.forEach((t, i) => {
    dummy.position.set(t.x, t.h / 2, t.z);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, t.h, 1);
    dummy.updateMatrix();
    trunkMesh.setMatrixAt(i, dummy.matrix);
  });
  scene.add(trunkMesh);

  // Légère respiration du feuillage : un seul uniforme, aucune boucle par feuille
  leafMesh.material.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = { value: 0 };
    leafMesh.userData.shader = shader;
    shader.vertexShader = 'uniform float uTime;\n' + shader.vertexShader.replace(
      '#include <begin_vertex>',
      `#include <begin_vertex>
       vec4 wp = instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
       transformed.x += sin(uTime * 1.3 + wp.x * 0.7 + wp.z * 0.5) * 0.05;
       transformed.z += cos(uTime * 1.1 + wp.z * 0.6) * 0.04;`
    );
  };
  animated.push((dt, t) => { const s = leafMesh.userData.shader; if (s) s.uniforms.uTime.value = t; });

  return {
    walls,
    slotsBySalle,
    guideSpots,
    gardienSpots,
    nav,
    orbAnchor,
    orbLight,
    orbWire,
    centerSpawn: new THREE.Vector3(0, 1.7, 0),
    update(dt, t) { animated.forEach((fn) => fn(dt, t)); },
  };
}

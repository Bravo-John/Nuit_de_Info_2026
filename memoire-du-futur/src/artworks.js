// src/artworks.js — crée les œuvres avec shader de dissolution custom.
// Chaque œuvre est un Mesh avec un ShaderMaterial pilotable par uDecay (0..1, 0 = intacte, 1 = effacée).
import * as THREE from 'three';
import { state } from './state.js';
import { pickTexture } from './preload.js';

const VERT = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const FRAG = /* glsl */ `
  precision highp float;
  varying vec2 vUv;
  uniform sampler2D uMap;
  uniform float uDecay;    // 0..1 : effacement
  uniform float uTime;
  uniform vec3 uEdge;      // couleur du bord (lueur de dissolution)

  float rand(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
  float noise(vec2 p) {
    vec2 i = floor(p); vec2 f = fract(p);
    float a = rand(i), b = rand(i + vec2(1.0, 0.0));
    float c = rand(i + vec2(0.0, 1.0)), d = rand(i + vec2(1.0, 1.0));
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(a, b, u.x) + (c - a) * u.y * (1.0 - u.x) + (d - b) * u.x * u.y;
  }

  void main() {
    vec4 base = texture2D(uMap, vUv);

    // Bruit fractal 2 octaves, mouvement lent
    float n = noise(vUv * 6.0 + uTime * 0.05) * 0.6 + noise(vUv * 20.0) * 0.4;

    // Seuil : à decay=1, le seuil dépasse 1 → tout disparaît
    float threshold = uDecay * 1.15;
    float d = n - threshold;

    if (d < 0.0) discard;

    // Bande lumineuse étroite (0 → 0.08) : glow de dissolution
    float edgeBand = 1.0 - smoothstep(0.0, 0.08, d);

    vec3 col = mix(base.rgb, uEdge * 1.6 + base.rgb * 0.3, edgeBand);
    // Un léger halo à mesure que le souvenir s'efface
    col += uEdge * 0.15 * uDecay;
    gl_FragColor = vec4(col, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

// Cadres plus proches d'un vrai tableau de musée (3,6 × 4,6 m auparavant)
const FRAME_W = 2.6, FRAME_H = 3.3, BORDER = 0.16;
const barH = new THREE.BoxGeometry(FRAME_W + BORDER * 2, BORDER, 0.14);
const barV = new THREE.BoxGeometry(BORDER, FRAME_H, 0.14);
const artGeo = new THREE.PlaneGeometry(FRAME_W, FRAME_H);
const haloGeo = new THREE.PlaneGeometry(FRAME_W + 0.9, FRAME_H + 0.9);
const frameMat = new THREE.MeshStandardMaterial({ color: '#b8733a', roughness: 0.3, metalness: 0.85 });

/**
 * Place les 12 œuvres.
 * @param {Map} [textureCache] textures déjà peintes en tâche de fond (preload.js).
 *        Auparavant ce cache était ignoré : les 12 tableaux étaient repeints à
 *        l'entrée du musée, d'où plusieurs secondes de gel.
 */
export function placeArtworks(scene, oeuvres, salles, slotsBySalle, textureCache) {
  const meshes = []; // { mesh, oeuvre, material }
  const salleById = Object.fromEntries(salles.map((s) => [s.id, s]));

  oeuvres.forEach((o) => {
    const salle = salleById[o.salle];
    const slots = slotsBySalle[o.salle] || [];
    const sameSalle = oeuvres.filter((x) => x.salle === o.salle);
    const idx = sameSalle.indexOf(o);
    const slot = slots[idx];
    if (!slot) return;

    const tex = pickTexture(textureCache, THREE, o, salle.couleur);
    const color = new THREE.Color(salle.couleur);

    const material = new THREE.ShaderMaterial({
      uniforms: {
        uMap: { value: tex },
        uDecay: { value: 0 },
        uTime: { value: 0 },
        uEdge: { value: new THREE.Vector3(color.r, color.g, color.b) },
      },
      vertexShader: VERT,
      fragmentShader: FRAG,
      transparent: false,
      side: THREE.DoubleSide,
    });

    // Cadre cuivre (géométries partagées) + œuvre devant + halo de survol derrière
    const frameGroup = new THREE.Group();
    const top = new THREE.Mesh(barH, frameMat); top.position.y = FRAME_H / 2 + BORDER / 2;
    const bot = new THREE.Mesh(barH, frameMat); bot.position.y = -FRAME_H / 2 - BORDER / 2;
    const left = new THREE.Mesh(barV, frameMat); left.position.x = -FRAME_W / 2 - BORDER / 2;
    const right = new THREE.Mesh(barV, frameMat); right.position.x = FRAME_W / 2 + BORDER / 2;
    frameGroup.add(top, bot, left, right);

    const art = new THREE.Mesh(artGeo, material);
    art.position.z = 0.02;
    frameGroup.add(art);

    const halo = new THREE.Mesh(haloGeo, new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0, depthWrite: false }));
    halo.position.z = -0.05;
    frameGroup.add(halo);

    frameGroup.position.copy(slot.pos);
    // Tourner le cadre pour qu'il soit perpendiculaire à la normale du mur (= face au visiteur)
    const lookTarget = new THREE.Vector3().copy(slot.pos).add(slot.normal);
    frameGroup.lookAt(lookTarget);

    scene.add(frameGroup);

    // Collider à la position du cadre pour le raycaster
    const picker = new THREE.Mesh(
      new THREE.PlaneGeometry(FRAME_W + BORDER * 2 + 0.6, FRAME_H + BORDER * 2 + 0.6),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    picker.position.copy(slot.pos);
    picker.lookAt(lookTarget);
    picker.userData.oeuvreId = o.id;
    scene.add(picker);

    // (Les 12 lumières ponctuelles « pulse » ont été retirées : même éteintes,
    // chacune alourdissait le calcul de chaque pixel de la scène.)
    meshes.push({ mesh: frameGroup, material, picker, halo, oeuvre: o, normal: slot.normal.clone(), highlight: 0 });
  });

  return meshes;
}

/** Fait tourner le temps du shader et pilote la décoloration des œuvres. */
export function updateArtworks(entries, dt, t) {
  for (const e of entries) {
    e.material.uniforms.uTime.value = t;
    const mem = state.memories.get(e.oeuvre.id);
    const decay = 1 - mem;
    e.material.uniforms.uDecay.value = decay;
    // Halo : visé par le joueur, ou souvenir en train de s'effacer
    const target = Math.max(e.highlight, decay > 0.55 && !state.saved.has(e.oeuvre.id) ? 0.12 + Math.sin(t * 3) * 0.06 : 0);
    e.halo.material.opacity += (target - e.halo.material.opacity) * Math.min(1, dt * 8 + 0.02);
    // Baisse la mémoire si non sauvée
    if (!state.saved.has(e.oeuvre.id)) {
      const n = Math.max(0, mem - state.decayRate * dt);
      state.memories.set(e.oeuvre.id, n);
    }
  }
}

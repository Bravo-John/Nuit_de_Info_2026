// src/scene.js — renderer, scène, caméra, boucle de rendu, qualité adaptative.
//
// Performances (le musée tournait à quelques images par seconde) :
// - éclairage par carte d'environnement (PMREM) + 3 lumières seulement,
//   au lieu d'une trentaine de lumières dynamiques calculées à chaque pixel ;
// - pas de post-traitement : en plein jour le bloom délavait la pierre claire,
//   et il coûtait plusieurs passes de rendu par image (il reste dans le vortex
//   et le briefing, qui sont nocturnes) ;
// - qualité adaptative : si la machine peine, la résolution baisse toute seule ;
// - aucune image calculée quand le musée n'est pas à l'écran ou l'onglet caché.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

/** Paliers de qualité (résolution de rendu), du plus fin au plus léger. */
const TIERS = [
  { dpr: 1.5 },
  { dpr: 1.2 },
  { dpr: 0.95 },
  { dpr: 0.75 },
];

const SKY_VERT = /* glsl */ `
  varying vec3 vDir;
  void main() {
    vDir = normalize(position);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;
const SKY_FRAG = /* glsl */ `
  varying vec3 vDir;
  uniform vec3 uTop; uniform vec3 uHorizon; uniform vec3 uBottom;
  void main() {
    float h = vDir.y;
    vec3 c = h > 0.0 ? mix(uHorizon, uTop, pow(h, 0.6)) : mix(uHorizon, uBottom, pow(-h, 0.5));
    gl_FragColor = vec4(c, 1.0);
  }
`;

export function createScene(container) {
  const isTouch = matchMedia('(pointer: coarse)').matches;
  let tierIndex = isTouch ? 1 : 0;
  let tier = TIERS[tierIndex];

  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, tier.dpr));
  renderer.setSize(container.clientWidth, container.clientHeight);
  // Neutral : garde les couleurs claires fidèles (ACES grisait l'ivoire)
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = 1.0;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#efe8da');
  // Brume de lumière : donne de la profondeur sans assombrir
  scene.fog = new THREE.FogExp2('#e9dfcd', 0.0055);

  // Carte d'environnement : reflets doux sur le sol et les métaux, pour presque rien
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.45;
  pmrem.dispose();

  // Ciel : dégradé calculé, une seule sphère
  const sky = new THREE.Mesh(
    new THREE.SphereGeometry(190, 32, 16),
    new THREE.ShaderMaterial({
      vertexShader: SKY_VERT, fragmentShader: SKY_FRAG, side: THREE.BackSide,
      depthWrite: false, fog: false,
      uniforms: {
        uTop: { value: new THREE.Color('#9fcbe0') },
        uHorizon: { value: new THREE.Color('#f7efe1') },
        uBottom: { value: new THREE.Color('#e6dccb') },
      },
    })
  );
  sky.renderOrder = -1;
  scene.add(sky);

  const camera = new THREE.PerspectiveCamera(72, container.clientWidth / container.clientHeight, 0.05, 260);
  camera.position.set(0, 1.7, 0);

  function applyTier() {
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, tier.dpr));
    resize();
  }

  function resize() {
    const w = container.clientWidth || window.innerWidth, h = container.clientHeight || window.innerHeight;
    renderer.setSize(w, h);
    camera.aspect = w / h; camera.updateProjectionMatrix();
  }
  window.addEventListener('resize', resize);
  applyTier();

  const callbacks = [];
  let last = performance.now(), elapsed = 0;
  let tabHidden = document.hidden;
  let active = false;

  document.addEventListener('visibilitychange', () => {
    tabHidden = document.hidden;
    if (!tabHidden) last = performance.now();
  });

  // --- Surveillance des performances ---
  const mon = { frames: 0, time: 0, warm: 0, cooldown: 0, upgrades: 0, good: 0, locked: false };
  function monitor(dt) {
    if (mon.locked) return;               // palier imposé à la main (demo.qualite)
    mon.warm += dt;
    if (mon.warm < 2.5) return;            // laisse passer la compilation des shaders
    mon.cooldown = Math.max(0, mon.cooldown - dt);
    mon.frames++; mon.time += dt;
    if (mon.time < 2) return;
    const fps = mon.frames / mon.time;
    mon.frames = 0; mon.time = 0;
    if (mon.cooldown > 0) return;
    if (fps < 42 && tierIndex < TIERS.length - 1) {
      setQuality(tierIndex + 1); mon.good = 0; mon.cooldown = 2;
    } else if (fps > 58 && tierIndex > 0 && mon.upgrades < 1) {
      if (++mon.good >= 3) { mon.upgrades++; mon.good = 0; setQuality(tierIndex - 1); mon.cooldown = 4; }
    } else mon.good = 0;
  }

  function setQuality(i) {
    tierIndex = Math.max(0, Math.min(TIERS.length - 1, i));
    tier = TIERS[tierIndex];
    applyTier();
    console.info(`[qualité] palier ${tierIndex} : résolution ×${Math.min(window.devicePixelRatio || 1, tier.dpr).toFixed(2)}`);
  }

  function onFrame(fn) { callbacks.push(fn); }
  function loop() {
    requestAnimationFrame(loop);
    if (tabHidden || !active) { last = performance.now(); return; }
    const now = performance.now();
    const dt = Math.min((now - last) / 1000, 0.1);
    last = now;
    elapsed += dt;
    try {
      callbacks.forEach((fn) => fn(dt, elapsed));
      renderer.render(scene, camera);
    } catch (err) {
      console.error('[frame]', err);
    }
    monitor(dt);
  }

  /** Active ou suspend le rendu (le musée est préconstruit pendant le briefing). */
  function setActive(on) {
    active = on;
    last = performance.now();
    if (on) { resize(); mon.warm = 0; }
  }

  /** Compile les shaders à l'avance : supprime le gel à l'entrée dans le musée. */
  function precompile() {
    try { return renderer.compileAsync ? renderer.compileAsync(scene, camera) : Promise.resolve(renderer.compile(scene, camera)); }
    catch (_) { return Promise.resolve(); }
  }

  return {
    renderer, scene, camera, onFrame, start: loop, setActive, precompile,
    setQuality: (i) => { mon.locked = true; setQuality(i); },
    getQuality: () => tierIndex,
  };
}

// src/briefing.js — Acte II : scène 3D d'intronisation.
// Un hologramme PNJ (« Le Conservateur ») apparaît, parle, et un tableau des
// quatre défis se déploie à côté de lui. Pas de gros bloc de texte figé :
// la voix porte le propos, le tableau le synthétise.

import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';

const SPEECH = [
  "Bienvenue au Musée des Réussites de l'Humanité, voyageur.",
  "Je suis le Conservateur. Vous revenez de 2046 — vous avez vu ce que l'Humanité allait réussir.",
  "Mais vos souvenirs du futur s'effacent déjà. Quatre défis vous attendent, un par salle.",
  "Approchez chaque œuvre, et prouvez que vous la comprenez. Alors seulement, elle restera.",
];

const DEFIS = [
  { couleur: '#6fc28a', titre: 'Climat', detail: 'Réchauffement, océans, villes-éponges' },
  { couleur: '#ec9476', titre: 'Corps',  detail: 'Puces neurales, génétique, exosquelettes' },
  { couleur: '#8aa6dd', titre: 'Esprit', detail: 'IA médicales, traducteurs, IA généralistes' },
  { couleur: '#e07a52', titre: 'Horizons', detail: 'Voitures volantes, Mars, terraformation' },
];

/** Renvoie une texture canvas pour un panneau-défi. */
function defiTexture(d) {
  const c = document.createElement('canvas');
  c.width = 640; c.height = 360;
  const ctx = c.getContext('2d');
  // Fond sombre vitreux
  const bg = ctx.createLinearGradient(0, 0, 0, 360);
  bg.addColorStop(0, 'rgba(10, 16, 48, 0.95)');
  bg.addColorStop(1, 'rgba(6, 10, 32, 0.95)');
  ctx.fillStyle = bg; ctx.fillRect(0, 0, 640, 360);
  // Liseré couleur
  ctx.strokeStyle = d.couleur;
  ctx.lineWidth = 5;
  ctx.strokeRect(3, 3, 634, 354);
  // Eyebrow
  ctx.fillStyle = d.couleur;
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.letterSpacing = '3px';
  ctx.textAlign = 'left';
  ctx.fillText('SALLE', 50, 70);
  // Titre
  ctx.fillStyle = '#f4ecd0';
  ctx.font = 'bold 86px Georgia, serif';
  ctx.fillText(d.titre, 50, 180);
  // Détail
  ctx.fillStyle = 'rgba(244, 236, 208, 0.75)';
  ctx.font = 'italic 24px Georgia, serif';
  const words = d.detail.split(', ');
  words.forEach((w, i) => ctx.fillText('· ' + w, 50, 240 + i * 34));
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export class Briefing {
  constructor(container) {
    this.container = container;
    this.disposed = false;
    this.done = false;
    this.onDone = null;
    this.onSpeak = null;

    const w = container.clientWidth, h = container.clientHeight;

    this.renderer = new THREE.WebGLRenderer({ antialias: true });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.6));
    this.renderer.setSize(w, h);
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.0;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#020412');
    this.scene.fog = new THREE.FogExp2('#050a1e', 0.045);

    this.camera = new THREE.PerspectiveCamera(60, w / h, 0.1, 100);
    this.camera.position.set(0, 1.7, 5.2);
    this.camera.lookAt(0, 1.8, 0);

    // Post-processing : bloom doux
    this.composer = new EffectComposer(this.renderer);
    this.composer.setSize(w, h);
    this.composer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.4));
    this.composer.addPass(new RenderPass(this.scene, this.camera));
    this.bloom = new UnrealBloomPass(new THREE.Vector2(w, h), 0.42, 0.7, 0.4);
    this.composer.addPass(this.bloom);
    this.composer.addPass(new OutputPass());

    this._build();

    this._onResize = () => this.resize();
    window.addEventListener('resize', this._onResize);
    this.clock = { last: performance.now() };
    this.elapsed = 0;
  }

  _build() {
    // Sol réfléchissant simple : plan sombre, pas de reflector (économique)
    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(40, 40),
      new THREE.MeshStandardMaterial({ color: '#080c1e', roughness: 0.4, metalness: 0.5 })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -0.02;
    this.scene.add(floor);

    // Anneau doré au pied du Conservateur
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(1.3, 1.5, 48),
      new THREE.MeshBasicMaterial({ color: '#e9c577', side: THREE.DoubleSide, transparent: true, opacity: 0.85 })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.01;
    this.scene.add(ring);

    // Éclairage ambiant très doux
    this.scene.add(new THREE.AmbientLight('#2a2a4a', 0.3));

    // Lampe principale depuis le haut
    const key = new THREE.SpotLight('#ffe29c', 18, 15, Math.PI / 5, 0.5, 1.3);
    key.position.set(0, 7, 2);
    key.target.position.set(0, 1.8, 0);
    this.scene.add(key, key.target);

    // Le Conservateur : hologramme humanoïde de 2,3 m
    this.conservateur = this._buildConservator();
    this.conservateur.position.set(0, 1.4, 0);
    this.scene.add(this.conservateur);

    // Point lumineux bleu au niveau du Conservateur
    this.consLight = new THREE.PointLight('#8ee0ff', 5, 8, 1.6);
    this.consLight.position.set(0, 2, 0);
    this.scene.add(this.consLight);

    // Tableau de 4 panneaux-défis flottant à droite du Conservateur
    this.panels = [];
    DEFIS.forEach((d, i) => {
      const tex = defiTexture(d);
      const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, toneMapped: false, opacity: 0, side: THREE.DoubleSide });
      const panel = new THREE.Mesh(new THREE.PlaneGeometry(1.95, 1.05), mat);
      // Colonne verticale à droite du Conservateur (reste dans le cadre)
      panel.position.set(2.65, 3.4 - i * 1.25, -0.2);
      panel.rotation.y = -0.26;
      panel.userData = { appearAt: 6 + i * 0.5 };
      this.scene.add(panel);
      this.panels.push({ mesh: panel, mat });
    });

    // Particules au sol : donne de la profondeur
    const pCount = 220;
    const pPos = new Float32Array(pCount * 3);
    for (let i = 0; i < pCount; i++) {
      pPos[i * 3] = (Math.random() - 0.5) * 24;
      pPos[i * 3 + 1] = Math.random() * 4.5;
      pPos[i * 3 + 2] = (Math.random() - 0.5) * 24;
    }
    const pGeo = new THREE.BufferGeometry();
    pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
    this.dust = new THREE.Points(pGeo, new THREE.PointsMaterial({
      color: '#f0cf87', size: 0.07, transparent: true, opacity: 0.55, depthWrite: false,
    }));
    this.scene.add(this.dust);
  }

  /** Silhouette plus incarnée : hologramme humanoïde Lone-Echo-like. */
  _buildConservator() {
    const g = new THREE.Group();

    // Shader hologramme : bandes scan + fresnel
    const vert = `
      varying vec3 vPos; varying vec3 vN;
      void main() {
        vPos = position;
        vN = normalize(normalMatrix * normal);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `;
    const frag = `
      precision highp float;
      varying vec3 vPos; varying vec3 vN;
      uniform float uTime; uniform vec3 uColor;
      void main() {
        float scan = sin(vPos.y * 24.0 - uTime * 2.2) * 0.5 + 0.5;
        float fres = pow(1.0 - abs(vN.z), 2.2);
        float flick = 0.94 + 0.06 * sin(uTime * 35.0);
        float alpha = (0.22 + scan * 0.3 + fres * 0.5) * flick;
        vec3 col = uColor * (0.5 + scan * 0.4 + fres * 0.8);
        gl_FragColor = vec4(col, alpha);
      }
    `;
    const mat = new THREE.ShaderMaterial({
      uniforms: { uTime: { value: 0 }, uColor: { value: new THREE.Vector3(0.55, 0.88, 1.0) } },
      vertexShader: vert, fragmentShader: frag,
      transparent: true, depthWrite: false, side: THREE.DoubleSide,
    });
    this.consMat = mat;

    // Tête
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.17, 18, 14), mat);
    head.position.y = 0.72;
    // Cou
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 0.14, 8), mat);
    neck.position.y = 0.55;
    // Torse
    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.35, 0.95, 12), mat);
    torso.position.y = 0;
    // Épaules
    const shoulders = new THREE.Mesh(new THREE.CapsuleGeometry(0.12, 0.42, 4, 8), mat);
    shoulders.rotation.z = Math.PI / 2; shoulders.position.y = 0.42;
    // Bras
    const armL = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 0.72, 8), mat);
    armL.position.set(-0.3, 0.05, 0); armL.rotation.z = 0.12;
    const armR = armL.clone(); armR.position.x = 0.3; armR.rotation.z = -0.12;
    // Avant-bras
    const faL = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.065, 0.55, 8), mat);
    faL.position.set(-0.36, -0.52, 0.1); faL.rotation.x = 0.4;
    const faR = faL.clone(); faR.position.x = 0.36;
    // Hanches
    const hips = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.26, 0.28, 10), mat);
    hips.position.y = -0.6;
    // Jambes
    const legL = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.07, 0.8, 8), mat);
    legL.position.set(-0.13, -1.1, 0);
    const legR = legL.clone(); legR.position.x = 0.13;

    g.add(head, neck, torso, shoulders, armL, armR, faL, faR, hips, legL, legR);

    return g;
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

  /**
   * Lance le briefing. `onSpeak(text)` appelé pour chaque phrase (pour les sous-titres
   * et la voix). `onDone()` appelé quand tout est fini.
   */
  play({ onSpeak, onDone } = {}) {
    this.onSpeak = onSpeak;
    this.onDone = onDone;
    this._phrase = 0;
    this._nextPhraseAt = 1.0;
    this._phraseTimings = [];
    this._loop();
  }

  _loop() {
    if (this.disposed) return;
    requestAnimationFrame(() => this._loop());
    const now = performance.now();
    const dt = Math.min((now - this.clock.last) / 1000, 0.08);
    this.clock.last = now;
    if (document.hidden) return;
    this.elapsed += dt;

    // Shader hologramme
    this.consMat.uniforms.uTime.value = this.elapsed;

    // Lévitation + léger balancement
    this.conservateur.position.y = 1.4 + Math.sin(this.elapsed * 1.4) * 0.07;
    this.conservateur.rotation.y = Math.sin(this.elapsed * 0.3) * 0.08;
    this.consLight.intensity = 5 + Math.sin(this.elapsed * 3) * 0.6;

    // Poussière qui monte
    const a = this.dust.geometry.attributes.position.array;
    for (let i = 0; i < a.length; i += 3) {
      a[i + 1] += dt * 0.08;
      if (a[i + 1] > 5) a[i + 1] = 0.1;
    }
    this.dust.geometry.attributes.position.needsUpdate = true;

    // Panneaux qui apparaissent un par un en fondu
    this.panels.forEach((p) => {
      const appear = p.mesh.userData.appearAt;
      if (this.elapsed > appear) {
        const k = Math.min(1, (this.elapsed - appear) / 1.4);
        p.mat.opacity = k;
      }
    });

    // Caméra : léger travelling circulaire pour rendre la scène vivante
    const r = 5.2, sw = Math.sin(this.elapsed * 0.12) * 0.25;
    this.camera.position.x = sw * 0.8;
    this.camera.position.z = r - Math.abs(sw) * 0.3;
    this.camera.lookAt(0.6, 1.9, 0);

    // Phrases à déclencher
    if (this._phrase < SPEECH.length && this.elapsed >= this._nextPhraseAt) {
      const text = SPEECH[this._phrase];
      this.onSpeak?.(text);
      this._phrase++;
      this._nextPhraseAt += 4.6;
    }

    this.composer.render();
  }

  /** Marque le briefing comme terminé : l'orchestrateur appellera onDone. */
  finish() {
    if (this.done) return;
    this.done = true;
    const cb = this.onDone;
    this.onDone = null;
    cb?.();
  }

  dispose() {
    if (this.disposed) return;
    this.disposed = true;
    window.removeEventListener('resize', this._onResize);
    this.scene.traverse((obj) => {
      obj.geometry?.dispose?.();
      if (obj.material) {
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        mats.forEach((m) => { m.map?.dispose?.(); m.dispose?.(); });
      }
    });
    this.composer.dispose?.();
    this.renderer.dispose();
    this.renderer.forceContextLoss?.();
    this.renderer.domElement.remove();
  }
}

export { DEFIS };

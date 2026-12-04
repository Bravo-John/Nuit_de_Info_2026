// src/main.js — orchestrateur.
// Titre → I. Tourbillon (musique futuriste) → II. Conservateur + nom
//   → III. Restauration (musée solarpunk, 432 Hz, tutoriel, PNJ) → IV. Musée ouvert (Canon 432 Hz)
import * as THREE from 'three';
import './styles.css';
import data from './data/artworks.json';
import { createScene } from './scene.js';
import { buildWorld, ROTUNDA_R } from './world.js';
import { placeArtworks, updateArtworks } from './artworks.js';
import { FirstPersonControls } from './controls.js';
import { HologramGuide } from './guide.js';
import { preloadArtworks } from './preload.js';
import * as Transitions from './transitions.js';
import { initPause, isPaused, close as closePause } from './pause.js';
import { Constellation } from './constellation.js';
import { Visitors, Echoes } from './visitors.js';
import { PublicMuseum, GuidedTour } from './museum.js';
import { audio } from './audio.js';
import { speak, stopSpeaking } from './voice.js';
import { Compass } from './compass.js';
import { TimeVortex } from './vortex.js';
import { Briefing } from './briefing.js';
import { openQuiz, isOpen as quizIsOpen, hasQuestion, getQuestion } from './quiz.js';
import { PHASE, run, setPhase, resetRun } from './phases.js';
import { state, initArtworks, saveArtwork, resetAll, emit } from './state.js';
import { initUI, setChrono, showHud, showServices, flashBanner } from './ui.js';
import { openAccessibleView } from './a11y.js';
import { installDemoApi } from './demo-api.js';
import { Router, Gardiens, Drone } from './npcs.js';
import { Tutorial } from './tutorial.js';
import { startTitleSky } from './title-sky.js';

const el = (id) => document.getElementById(id);
const isTouch = matchMedia('(pointer: coarse)').matches;
const SPAWN = { x: 0, z: 3.2, yaw: 0 };
initArtworks(data.oeuvres);

// Les 12 tableaux sont peints en tâche de fond pendant le titre et le vortex
let textureCache = null;
preloadArtworks(THREE, data.oeuvres, data.salles).then((cache) => { textureCache = cache; });

let museum = null;      // runtime 3D du musée
let vortex = null;
run.lumen = true;       // fil lumineux de Lumen
window.__audio = audio; // inspection pour les tests automatisés
run.indices = 0;
const hints = new Map(); // oeuvreId → { de, texte }

/* ================================================================== */
/* Écran titre : le premier clic débloque le son et la voix            */
/* ================================================================== */

function hasWebGL() {
  try { const c = document.createElement('canvas'); return Boolean(c.getContext('webgl2') || c.getContext('webgl')); }
  catch (_) { return false; }
}

function openAccessible() {
  el('title-screen').classList.add('hidden');
  setPhase(PHASE.ACCESSIBLE);
  openAccessibleView(data.salles, data.oeuvres);
  el('a11y').focus?.();
}

function showTitle() {
  const title = el('title-screen');
  title.classList.remove('hidden');
  // Ciel animé : mêmes particules que le vortex, pour une transition sans rupture
  const sky = startTitleSky(el('title-sky'));
  let leaving = false;
  // Le vortex se prépare pendant qu'on lit le titre : au clic, il n'y a plus qu'à le lancer
  const idle = window.requestIdleCallback || ((fn) => setTimeout(fn, 60));
  setTimeout(() => idle(() => {
    if (vortex || leaving || title.classList.contains('hidden') || !hasWebGL()) return;
    try { vortex = new TimeVortex(el('vortex-stage'), data.oeuvres, data.salles); } catch (_) { vortex = null; }
  }, { timeout: 1500 }), 1400);
  el('btn-access').onclick = () => { sky.stop(); openAccessible(); };
  if (!hasWebGL()) {
    el('btn-start').classList.add('hidden');
    el('title-nowebgl').classList.remove('hidden');
    return;
  }
  el('btn-start').onclick = () => {
    if (leaving) return;
    leaving = true;
    audio.start();
    audio.setIntensity(0.3);
    audio.playTrack('futur', 1.2);
    // Débloque la synthèse vocale (certains navigateurs exigent un geste)
    try { speechSynthesis.speak(new SpeechSynthesisUtterance(' ')); } catch (_) {}
    // Le vortex démarre caché sous le titre ; les étoiles s'étirent, le texte
    // file vers le spectateur, puis l'écran titre se fond dans le tunnel.
    playVortex(showBriefing);
    title.classList.add('is-leaving');
    sky.warp(950).then(() => {
      title.classList.add('is-fading');
      setTimeout(() => {
        title.classList.add('hidden');
        title.classList.remove('is-leaving', 'is-fading');
        sky.stop();
      }, 820);
    });
  };
  setTimeout(() => el('btn-start').focus(), 80);
}

/* ================================================================== */
/* ACTE I — Tourbillon                                                */
/* ================================================================== */

const VORTEX_CAPTIONS = [
  { at: 0.8,  text: "2026. Vous posez la main sur une interface inconnue." },
  { at: 5.2,  text: "Le temps se replie. Les années défilent plus vite que vous ne les lisez." },
  { at: 11.2, text: "Chaque éclat est une invention que l'Humanité va réussir." },
  { at: 18.0, text: "Vous approchez de 2046. La lumière, au bout, c'est le musée." },
  { at: 24.8, text: "2046. Vous y êtes. Et déjà, le fil se retend." },
  { at: 28.5, text: "Le retour est violent. Les souvenirs se déchirent au passage." },
];

function playVortex(onDone) {
  setPhase(PHASE.VORTEX);
  const stage = el('vortex-stage');
  const ui = el('vortex-ui');
  const caption = el('vortex-caption');
  ui.classList.remove('hidden');

  try { vortex = vortex || new TimeVortex(stage, data.oeuvres, data.salles); }
  catch (err) { console.error('[vortex]', err); ui.classList.add('hidden'); openAccessible(); return; }

  // La musique suit le voyage : elle monte, retient son souffle, puis s'effondre
  vortex.onProgress = (p) => audio.setIntensity(0.3 + p * 0.7);
  vortex.onPhase = (ph) => {
    if (ph === 'hold') audio.whoosh(3.2, true);
    if (ph === 'back') audio.whoosh(6, false);
    if (ph === 'flash') audio.impact();
  };

  const timers = [];
  VORTEX_CAPTIONS.forEach((c) => {
    timers.push(setTimeout(() => { caption.textContent = c.text; caption.classList.add('show'); }, c.at * 1000));
    timers.push(setTimeout(() => caption.classList.remove('show'), (c.at + 3.6) * 1000));
  });

  const finish = () => {
    timers.forEach(clearTimeout);
    ui.classList.add('hidden');
    caption.classList.remove('show');
    audio.setIntensity(0.22);
    Transitions.fadeOut(220).then(() => {
      stage.innerHTML = '';
      vortex = null;
      onDone();
      Transitions.fadeIn(400);
    });
  };

  el('btn-skip-vortex').onclick = () => { vortex?.skip(); };
  vortex.play(finish);
}

/* ================================================================== */
/* ACTE II — Le Conservateur et le nom                                 */
/* ================================================================== */

let briefing = null;
let briefingWired = false;

function wireBriefingOnce() {
  if (briefingWired) return;
  briefingWired = true;
  const modeChrono = el('mode-chrono');
  const modeLibre = el('mode-libre');
  const selectMode = (zen) => {
    run.zen = zen;
    modeChrono.setAttribute('aria-pressed', String(!zen));
    modeLibre.setAttribute('aria-pressed', String(zen));
  };
  modeChrono.addEventListener('click', () => selectMode(false));
  modeLibre.addEventListener('click', () => selectMode(true));

  const doSubmit = (e) => {
    e.preventDefault();
    if (run.phase !== PHASE.CONTEXTE) return;          // double envoi (Entrée + bouton)
    const input = el('visiteur-nom');
    const erreur = el('nom-erreur');
    const nom = input.value.trim().replace(/\s+/g, ' ').slice(0, 24);
    if (nom.length < 2) {
      erreur.textContent = 'Un nom d\'au moins deux caractères, pour que le musée sache qui vous êtes.';
      erreur.classList.remove('hidden');
      input.focus();
      return;
    }
    erreur.classList.add('hidden');
    run.visiteur = nom;
    setPhase(PHASE.RESTAURATION);
    stopSpeaking();
    audio.whoosh(1.4, true);
    // Arrivée dans la lumière : fondu au blanc
    Transitions.fadeOut(450, '#fbf6ec').then(() => {
      briefing?.dispose();
      briefing = null;
      el('briefing-stage').classList.add('hidden');
      el('briefing-ui').classList.add('hidden');
      el('briefing-stage').innerHTML = '';
      startRestauration();
      Transitions.fadeIn(900);
    });
  };
  el('name-form').addEventListener('submit', doSubmit);
}

function showBriefing() {
  setPhase(PHASE.CONTEXTE);
  wireBriefingOnce();
  const stage = el('briefing-stage');
  const subtitle = el('briefing-subtitle');
  stage.classList.remove('hidden');
  el('briefing-ui').classList.remove('hidden');
  el('mode-chrono').setAttribute('aria-pressed', String(!run.zen));
  el('mode-libre').setAttribute('aria-pressed', String(run.zen));

  function say(text) {
    subtitle.textContent = text;
    subtitle.classList.add('show');
    speak(text, 'conservateur');
    clearTimeout(subtitle._hideTimer);
    subtitle._hideTimer = setTimeout(() => subtitle.classList.remove('show'), 4400);
  }

  try {
    briefing = new Briefing(stage);
    briefing.play({ onSpeak: say });
  } catch (err) { console.error('[briefing]', err); }
  setTimeout(() => el('visiteur-nom').focus?.(), 1500);

  // Le musée se construit discrètement pendant que le Conservateur parle :
  // l'entrée sera instantanée (elle prenait plus de 7 s).
  const idle = window.requestIdleCallback || ((fn) => setTimeout(fn, 60));
  setTimeout(() => idle(preBuildMuseum, { timeout: 2500 }), 1200);
}

/* ================================================================== */
/* ACTE III — Restauration                                             */
/* ================================================================== */

function buildMuseum() {
  const stage = el('stage');
  const S = createScene(stage);
  const { scene, camera, onFrame, renderer } = S;
  const world = buildWorld(scene, data.salles);
  const artworks = placeArtworks(scene, data.oeuvres, data.salles, world.slotsBySalle, textureCache);
  const controls = new FirstPersonControls(camera, renderer.domElement);
  world.walls.forEach((w) => controls.addWall(w.minX, w.minZ, w.maxX, w.maxZ));
  controls.setStart(SPAWN.x, SPAWN.z, SPAWN.yaw);

  const guide = new HologramGuide(scene);
  const constellation = new Constellation(scene, world.orbAnchor);
  const compass = new Compass(el('compass'), data.salles);
  const router = new Router(world.nav, data.salles);
  const echoes = new Echoes(scene, router, world.nav);
  const visitors = new Visitors(scene, router, world.nav);
  const publicMuseum = new PublicMuseum(scene, ROTUNDA_R);
  const gardiens = new Gardiens(scene, data.salles, world.gardienSpots);
  const drone = new Drone(scene);

  // Arrêts de la visite guidée : devant chaque œuvre
  const tourStops = artworks.map((a) => {
    const art = a.mesh.position;
    const pos = art.clone().addScaledVector(a.normal, 3.4).setY(1.7);
    return { pos, lookAt: art.clone(), oeuvre: a.oeuvre, salle: data.salles.find((s) => s.id === a.oeuvre.salle) };
  });
  const tour = new GuidedTour(controls, tourStops, router);

  // Marqueur du clic au sol
  const marker = new THREE.Mesh(
    new THREE.RingGeometry(0.22, 0.32, 32).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ color: '#2e6e69', transparent: true, opacity: 0, depthWrite: false, toneMapped: false })
  );
  marker.position.y = 0.03;
  scene.add(marker);

  /* --- Narration (bulle + voix) --- */
  let narrationTimers = [];
  function clearNarration() {
    narrationTimers.forEach(clearTimeout);
    narrationTimers = [];
    guide.stopSpeaking();
  }
  /** Réplique affichée (et dite, sauf speak:false). `voice` : profil de voix. */
  function say(text, { hold = 6200, speak: voiced = true, who = 'Le Conservateur', voice = 'conservateur' } = {}) {
    emit({ type: 'bubble', show: true, text, who });
    if (voiced) { if (voice === 'conservateur') guide.speak(text); else speak(text, voice); }
    narrationTimers.push(setTimeout(() => emit({ type: 'bubble', show: false }), hold));
  }
  function narrate(lines, gap = 5600) {
    clearNarration();
    let delay = 400;
    lines.forEach((line) => {
      narrationTimers.push(setTimeout(() => { emit({ type: 'bubble', show: true, text: line, who: 'Le Conservateur' }); guide.speak(line); }, delay));
      delay += gap;
    });
    narrationTimers.push(setTimeout(() => emit({ type: 'bubble', show: false }), delay + 400));
  }

  /* --- Visée : œuvres et personnages --- */
  const raycaster = new THREE.Raycaster();
  const centerVec = new THREE.Vector2(0, 0);
  const pickers = [...artworks.map((a) => a.picker), ...gardiens.pickers, guide.picker];
  let hover = null;      // id d'œuvre visée
  let hoverNpc = null;   // id de personnage visé
  const reticle = el('reticle');
  const camDir = new THREE.Vector3();
  const toArt = new THREE.Vector3();

  function pick(ndc) {
    raycaster.setFromCamera(ndc, camera);
    raycaster.far = 9;
    const hit = raycaster.intersectObjects(pickers, false).find((h) => h.object.userData.npcId !== 'conservateur' || guide.visible);
    if (hit?.object.userData.npcId && hit.distance > 6) return {};
    return { art: hit?.object.userData.oeuvreId || null, npc: hit?.object.userData.npcId || null };
  }

  /** Aide à la visée : si le viseur frôle un tableau proche, on le considère visé. */
  function aimAssist() {
    camera.getWorldDirection(camDir);
    let best = null, bestA = 0.13;
    for (const a of artworks) {
      toArt.subVectors(a.mesh.position, camera.position);
      const d = toArt.length();
      if (d > 7.5) continue;
      const ang = camDir.angleTo(toArt);
      if (ang < bestA) { bestA = ang; best = a.oeuvre.id; }
    }
    return best;
  }

  function updateHover() {
    if (quizIsOpen() || tour.active || run.paused) {
      if (hover || hoverNpc) {
        hover = hoverNpc = null;
        artworks.forEach((a) => { a.highlight = 0; });
        emit({ type: 'prompt', show: false });
        reticle.classList.remove('active', 'saved');
      }
      return;
    }
    let { art, npc } = pick(centerVec);
    if (!art && !npc) art = aimAssist();
    if (art === hover && npc === hoverNpc) return;
    hover = art; hoverNpc = npc;
    artworks.forEach((a) => { a.highlight = a.oeuvre.id === art ? 0.42 : 0; });
    if (!art && !npc) { reticle.classList.remove('active', 'saved'); emit({ type: 'prompt', show: false }); return; }
    reticle.classList.add('active');
    reticle.classList.toggle('saved', Boolean(art && state.saved.has(art)));
    const act = isTouch ? 'Touchez' : 'Espace ou clic';
    if (npc) {
      const nom = npc === 'conservateur' ? 'le Conservateur' : gardiens.get(npc).g.nom;
      emit({ type: 'prompt', show: true, text: `${act} — parler à ${nom}` });
      return;
    }
    const o = data.oeuvres.find((x) => x.id === art);
    if (run.phase === PHASE.OUVERTURE) emit({ type: 'prompt', show: true, text: `✦  ${o.titre} (${o.annee}) — ${act} pour écouter son histoire` });
    else emit({ type: 'prompt', show: true, text: state.saved.has(art) ? `✦  ${o.titre} — souvenir restauré` : `✧  ${act} — énigme : « ${o.titre} » (${o.annee})` });
  }

  /* --- Dialogues --- */
  function talkTo(npcId) {
    if (npcId === 'conservateur') {
      const reste = state.total - state.saved.size;
      let line;
      if (run.phase === PHASE.OUVERTURE) line = `Bienvenue chez vous, ${run.visiteur}. La visite guidée part quand vous voulez, en bas de l'écran.`;
      else if (!reste) line = 'Tout est restauré. Le musée vous doit sa mémoire.';
      else {
        const parSalle = data.salles.map((s) => ({ s, n: restantDans(s.id) })).sort((a, b) => b.n - a.n)[0];
        line = `Il reste ${reste} souvenir${reste > 1 ? 's' : ''}. La ${parSalle.s.titre.toLowerCase()} en garde ${parSalle.n}. Suivez Lumen : il connaît le chemin.`;
      }
      guide.pointAt(new THREE.Vector3(0, 0, -20));
      say(line, { hold: 6500 });
      return;
    }
    const x = gardiens.get(npcId);
    if (!x) return;
    gardiens.wave(npcId);
    const who = `${x.g.nom} · ${x.g.role}`;
    if (run.phase !== PHASE.RESTAURATION) { say(x.g.fait, { who, voice: npcId, hold: 8000 }); return; }
    // Indice sur l'œuvre non restaurée la plus proche dans sa salle
    const todo = artworks.filter((a) => a.oeuvre.salle === npcId && !state.saved.has(a.oeuvre.id));
    if (!todo.length) { say(`Ma salle est entièrement restaurée. ${x.g.fait}`, { who, voice: npcId, hold: 9000 }); return; }
    todo.sort((a, b) => a.mesh.position.distanceTo(camera.position) - b.mesh.position.distanceTo(camera.position));
    const o = todo[0].oeuvre;
    const q = getQuestion(o.id);
    if (!hints.has(o.id)) { hints.set(o.id, { de: x.g.nom, texte: q.indice }); run.indices = hints.size; }
    say(`Pour « ${o.titre} » : ${q.indice}`, { who, voice: npcId, hold: 9000 });
  }

  function interact(target = null) {
    if (quizIsOpen() || tour.active || run.paused) return;
    const npc = target ? target.npc : hoverNpc;
    const id = target ? target.art : hover;
    if (npc) { talkTo(npc); return; }
    if (!id) return;
    const o = data.oeuvres.find((x) => x.id === id);
    const salle = data.salles.find((s) => s.id === o.salle);

    if (run.phase === PHASE.OUVERTURE) { clearNarration(); say(`${o.titre}, ${o.annee}. ${o.histoire}`, { hold: 9000 }); return; }
    if (run.phase !== PHASE.RESTAURATION || run.termine) return;
    if (state.saved.has(id)) { say(`« ${o.titre} » est déjà restaurée.`, { hold: 2600, speak: false }); return; }
    if (!hasQuestion(id)) { restore(id, o); return; }

    emit({ type: 'prompt', show: false });
    controls.releaseAll();
    controls.cancelWalk();
    openQuiz(o, salle, (ok, answered) => {
      controls.releaseAll();
      if (answered) run.tentatives++;   // passer une énigme n'est pas une erreur
      if (ok) { run.bonnes++; restore(id, o); }
      else if (answered) { audio.miss(); say('Le souvenir reste flou. Revenez-y si le temps le permet.', { hold: 3400, speak: false }); }
    }, { indice: hints.get(id) });
  }

  function restore(id, o) {
    if (!saveArtwork(id)) return;
    run.restaures.add(id);
    audio.ping();
    reticle.classList.add('saved');
    reticle.classList.remove('pulse');
    void reticle.offsetWidth;   // relance l'animation
    reticle.classList.add('pulse');
    const art = artworks.find((a) => a.oeuvre.id === id);
    if (art) {
      constellation.add(id, art.mesh.position);
      echoes.react(art.mesh.position);
    }
    gardiens.wave(o.salle);
    setTimeout(() => audio.chirp(), 500);
    clearNarration();
    say(`✦ ${o.titre} — ${o.resume}`, { hold: 5200, speak: false });
    guide.speak(`${o.titre}, ${o.annee}. ${o.resume}`);
    if (state.saved.size === state.total) narrationTimers.push(setTimeout(() => finishRestauration(true), 2200));
  }

  /* --- Clic ou tape : action sur ce qu'on touche, sinon marche vers le sol --- */
  const ndc = new THREE.Vector2();
  const floorPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  const floorHit = new THREE.Vector3();
  controls.onTap = (cx, cy) => {
    if (quizIsOpen() || tour.active || run.paused || !controls.enabled) return;
    const r = renderer.domElement.getBoundingClientRect();
    ndc.set(((cx - r.left) / r.width) * 2 - 1, -((cy - r.top) / r.height) * 2 + 1);
    const target = pick(ndc);
    if (target.art || target.npc) { interact(target); return; }
    raycaster.setFromCamera(ndc, camera);
    if (raycaster.ray.intersectPlane(floorPlane, floorHit) && floorHit.distanceTo(controls.pos) < 30) {
      controls.walkTo(floorHit.x, floorHit.z);
      marker.position.set(floorHit.x, 0.03, floorHit.z);
      marker.material.opacity = 0.9;
      marker.scale.setScalar(1);
    }
  };

  /* --- Clavier --- */
  const btnSound = el('btn-sound');
  function toggleSound() {
    const muted = audio.toggleMute();
    if (muted) stopSpeaking();
    btnSound.setAttribute('aria-pressed', String(!muted));
    btnSound.querySelector('.sr-only').textContent = muted ? 'Rétablir le son' : 'Couper le son';
  }
  btnSound.onclick = toggleSound;
  const btnLumen = el('btn-lumen');
  function toggleLumen() {
    run.lumen = !run.lumen;
    btnLumen.setAttribute('aria-pressed', String(run.lumen));
    say(run.lumen ? 'Lumen : je vous montre le chemin.' : 'Lumen : fil lumineux masqué.', { hold: 2200, speak: false, who: 'Lumen' });
    audio.chirp();
  }
  btnLumen.onclick = toggleLumen;
  el('btn-help').onclick = () => startTutorial();

  window.addEventListener('keydown', (e) => {
    if (quizIsOpen() || (['INPUT', 'TEXTAREA'].includes(e.target?.tagName) && e.target.offsetParent !== null)) return;
    if (run.phase !== PHASE.RESTAURATION && run.phase !== PHASE.OUVERTURE) return;
    if (e.code === 'KeyM') { e.preventDefault(); toggleSound(); }
    if (e.code === 'Space') { e.preventDefault(); interact(); }
    if (e.code === 'KeyG') toggleLumen();
    if (e.code === 'KeyH' || e.key === '?') startTutorial();
    if (e.code === 'Escape' && tour.active) {
      // Échap interrompt la visite sans ouvrir la pause en même temps
      e.stopImmediatePropagation();
      stopTour('Visite interrompue. Vous reprenez la main.');
    }
  });
  document.addEventListener('visibilitychange', () => audio.setSuspended(document.hidden));

  function restantDans(salleId) {
    return data.oeuvres.filter((o) => o.salle === salleId && !state.saved.has(o.id)).length;
  }

  /* --- Tutoriel --- */
  const tutorial = new Tutorial({
    say: (t) => guide.speak(t),
    onStep: () => audio.success(),
    onEnter: (id) => {
      if (id === 'lumen') { run.lumen = true; btnLumen.setAttribute('aria-pressed', 'true'); guide.pointAt(new THREE.Vector3(0, 0, -15)); audio.chirp(); }
    },
    onEnd: (completed) => {
      if (run.phase !== PHASE.RESTAURATION) return;
      narrate([
        completed ? `Parfait, ${run.visiteur}.` : `Très bien, ${run.visiteur}.`,
        "Ces silhouettes translucides sont des Échos : les visiteurs de 2046, s'ils se souviennent. Restaurez les œuvres, et ils reviendront.",
        run.zen ? 'Prenez votre temps : en mode libre, rien ne presse.' : 'Le chronomètre démarre. Cinq minutes.',
      ], 5200);
    },
  });
  function startTutorial() {
    if (run.phase !== PHASE.RESTAURATION || run.termine) return;
    clearNarration();
    closePause();
    tutorial.start(run.visiteur);
  }

  /* --- Lumen : cible = œuvre non restaurée la plus proche (en distance de marche) --- */
  let lumenTimer = 0, lumenTarget = null;
  function updateLumen(dt) {
    lumenTimer -= dt;
    if (lumenTimer > 0) return;
    lumenTimer = 0.4;
    const guiding = run.lumen && run.phase === PHASE.RESTAURATION && !run.termine && state.saved.size < state.total;
    drone.guiding = guiding;
    if (!guiding) { drone.setPath([]); return; }
    let best = null, bestLen = Infinity;
    for (const a of artworks) {
      if (state.saved.has(a.oeuvre.id)) continue;
      const spot = a.mesh.position.clone().addScaledVector(a.normal, 2.6).setY(0);
      const path = router.route(controls.pos, spot);
      let len = 0, prev = controls.pos;
      for (const p of path) { len += Math.hypot(p.x - prev.x, p.z - prev.z); prev = p; }
      if (len < bestLen) { bestLen = len; best = { id: a.oeuvre.id, path }; }
    }
    if (!best) return;
    if (best.id !== lumenTarget) { lumenTarget = best.id; if (bestLen > 4) audio.chirp(); }
    drone.setPath(bestLen < 2.2 ? [] : best.path);
  }

  /* --- Boucle --- */
  let chronoAcc = 0;
  let lastTickSecond = -1;
  let lastYaw = controls.yaw;
  onFrame((dt, t) => {
    controls.update(run.paused ? 0 : dt);
    tour.update(dt);
    world.update(dt, t);
    const frozen = run.paused || tutorial.active;
    updateArtworks(artworks, frozen ? 0 : dt, t);
    guide.update(dt, t, controls.pos);
    constellation.update(dt, t);
    echoes.update(dt, t);
    visitors.update(dt, t);
    gardiens.update(dt, t, controls.pos);
    publicMuseum.update(dt, t);
    updateLumen(dt);
    drone.update(dt, t, camera, controls.pos);
    updateHover();
    if (marker.material.opacity > 0) {
      marker.material.opacity = controls.auto ? 0.6 + Math.sin(t * 6) * 0.25 : Math.max(0, marker.material.opacity - dt * 2.5);
      marker.scale.setScalar(1 + Math.sin(t * 6) * 0.08);
    }

    // Région : son de salle, accueil des gardiens, tutoriel
    const reg = router.region(controls.pos);
    audio.step(controls.lastDistance || 0);
    audio.setSalle(reg.kind === 'hall' ? 'hall' : reg.salle);
    if (reg.kind === 'gallery' && run.phase === PHASE.RESTAURATION) {
      const x = gardiens.greet(reg.salle);
      if (x) say(x.g.accueil, { who: `${x.g.nom} · ${x.g.role}`, voice: x.id, hold: 6500, speak: !tutorial.active });
    }
    const yawDelta = controls.yaw - lastYaw; lastYaw = controls.yaw;
    tutorial.update(dt, { yawDelta, distance: controls.lastDistance || 0, inGallery: reg.kind === 'gallery', aiming: Boolean(hover), quizOpened: quizIsOpen() });

    compass.update(controls.yaw, restantDans);
    world.orbLight.intensity = 3 + (state.saved.size / state.total) * 9;

    // Chronomètre : restauration seulement, hors pause, hors Zen, hors tutoriel
    if (run.phase === PHASE.RESTAURATION && !run.termine && !run.paused && !run.zen && !tutorial.active) {
      chronoAcc += dt;
      if (chronoAcc >= 0.25) {
        run.tempsRestant = Math.max(0, run.tempsRestant - chronoAcc);
        chronoAcc = 0;
        setChrono(run.tempsRestant);
        const sec = Math.ceil(run.tempsRestant);
        if (sec <= 60 && sec !== lastTickSecond) { lastTickSecond = sec; audio.tick(); }
        if (run.tempsRestant <= 0) finishRestauration(false);
      }
    }
  });
  S.start();

  /* --- Téléportation en fondu (navigation rapide) --- */
  function gotoSalle(id) {
    if (tour.active) return;
    controls.cancelWalk();
    Transitions.fadeOut(160, '#fbf6ec').then(() => {
      if (id === 'hall') controls.setStart(SPAWN.x, SPAWN.z, SPAWN.yaw);
      else {
        const n = world.nav[id];
        if (n) controls.setStart(n.teleport.x, n.teleport.z, Math.atan2(-n.dir.x, -n.dir.z));
      }
      lumenTimer = 0;
      Transitions.fadeIn(280);
    });
  }

  installDemoApi({
    salles: data.salles,
    oeuvres: data.oeuvres,
    controls: () => controls,
    state: () => state,
    run: () => run,
    hover: () => hover,
    teleport: (x, z, yaw) => controls.setStart(x, z, yaw),
    restore,
    setChrono,
    goto: gotoSalle,
    quality: { get: S.getQuality, set: S.setQuality },
    perf: () => ({ palier: S.getQuality(), appels: renderer.info.render.calls, triangles: renderer.info.render.triangles, programmes: renderer.info.programs?.length }),
  });
  window.__museum = () => museum;   // inspection pour les tests automatisés

  function stopTour(msg) {
    tour.stop();
    el('btn-tour').classList.remove('is-active');
    el('btn-tour').textContent = '▶ Visite guidée';
    if (msg) say(msg, { hold: 3000, speak: false });
  }

  museum = {
    S, scene, renderer, camera, controls, guide, constellation, artworks, visitors, echoes,
    publicMuseum, tour, world, compass, gardiens, drone, tutorial, router,
    clearNarration, say, narrate, gotoSalle, stopTour, marker,
  };

  initPause({
    audio,
    oeuvres: data.oeuvres,
    onOpen: () => { controls.releaseAll(); controls.cancelWalk(); },
    onRestart: () => replay(),
    onZenToggle: () => el('chrono')?.classList.toggle('hidden-soft', run.zen),
  });

  return museum;
}

/** Construit le musée pendant le briefing, sans l'afficher, puis compile ses shaders. */
function preBuildMuseum() {
  if (museum) return;
  try {
    buildMuseum();
    museum.S.precompile();
  } catch (err) {
    console.warn('[prebuild] différé', err);
    museum = null;
  }
}

function startRestauration() {
  if (!museum) {
    try { buildMuseum(); }
    catch (err) {
      console.error('[museum]', err);
      openAccessible();
      return;
    }
  }
  const m = museum;
  setPhase(PHASE.RESTAURATION);
  // Le focus restait dans le champ du nom (caché) : le clavier ne pilotait plus rien
  document.activeElement?.blur?.();
  run.tempsRestant = run.dureeTotale;
  run.termine = false;
  document.body.classList.add('theme-day');
  el('stage').classList.remove('hidden');
  m.S.setActive(true);
  m.controls.setStart(SPAWN.x, SPAWN.z, SPAWN.yaw);
  m.controls.enabled = true;
  el('reticle').classList.add('show');
  setChrono(run.tempsRestant);
  showHud(true, { chrono: !run.zen });
  showServices(false);
  m.compass.show(true);
  ['btn-sound', 'btn-lumen', 'btn-help', 'quick-nav'].forEach((id) => el(id).classList.remove('hidden'));
  el('btn-lumen').setAttribute('aria-pressed', String(run.lumen));

  // Navigation rapide : téléportation en fondu vers chaque galerie
  el('quick-nav').querySelectorAll('button').forEach((b) => {
    const s = data.salles.find((x) => x.id === b.dataset.nav);
    if (s) b.style.setProperty('--qc', s.couleur);
    b.onclick = () => m.gotoSalle(b.dataset.nav);
  });

  audio.playTrack('ambient', 4);
  audio.startMuseumBed();
  m.guide.appearAt(new THREE.Vector3(2.6, 0, -0.8), new THREE.Vector3(SPAWN.x, 0, SPAWN.z));
  m.drone.show(true);
  m.drone.pos.set(SPAWN.x + 0.8, 1.4, SPAWN.z - 1.2);
  m.echoes.open(6, m.controls.pos);

  if (!Tutorial.alreadyDone()) setTimeout(() => m.tutorial.start(run.visiteur), 900);
  else {
    m.narrate([
      `${run.visiteur}, vous voici en 2046. Le musée est là, mais ses œuvres s'effacent.`,
      "Ces silhouettes translucides sont des Échos : les visiteurs de 2046, s'ils se souviennent. Restaurez les œuvres, et ils reviendront.",
      run.zen ? 'Prenez votre temps : en mode libre, rien ne presse. Lumen vous guide.' : 'Cinq minutes. Lumen vous guide, les gardiens vous aident.',
    ]);
  }
}

function finishRestauration(complet) {
  if (run.termine) return;
  run.termine = true;
  museum?.clearNarration();
  museum?.tutorial.active && museum.tutorial.skip();

  const n = state.saved.size;
  const total = state.total;
  const precision = run.tentatives ? Math.round((run.bonnes / run.tentatives) * 100) : 0;
  const tempsUtilise = Math.round(run.dureeTotale - run.tempsRestant);

  let titre, message, eyebrow;
  if (n === total) {
    eyebrow = 'Restauration complète';
    titre = `Le musée est sauvé, ${run.visiteur}`;
    message = `Les douze souvenirs sont fixés. La constellation est entière au-dessus de la rotonde, et votre nom sera gravé à l'entrée. Le musée peut ouvrir ses portes au public.`;
  } else if (n >= total * 0.6) {
    eyebrow = 'Restauration partielle';
    titre = `${n} souvenirs sur ${total}, ${run.visiteur}`;
    message = `Le temps s'est refermé avant la fin. Ce que vous avez compris demeure : ces ${n} inventions ne s'effaceront plus. Les autres attendront un autre voyageur. Le musée ouvre quand même.`;
  } else if (n > 0) {
    eyebrow = 'Mémoire fragile';
    titre = `${n} souvenir${n > 1 ? 's' : ''} arraché${n > 1 ? 's' : ''} à l'oubli`;
    message = `Peu, mais pas rien, ${run.visiteur}. Chaque souvenir compris est un avenir qui reste possible. Le musée ouvre avec ce qu'il a.`;
  } else {
    eyebrow = 'Mémoire perdue';
    titre = 'Les salles sont restées vides';
    message = `Aucun souvenir n'a pu être fixé, ${run.visiteur}. Le musée ouvre tout de même ses portes — sans ses œuvres, mais avec l'espoir qu'on revienne les chercher.`;
  }

  emit({
    type: 'end',
    eyebrow, title: titre, body: message,
    stats: [
      { value: `${n}/${total}`, label: 'souvenirs' },
      { value: `${precision}%`, label: 'justesse' },
      { value: run.zen ? 'libre' : formatTime(tempsUtilise), label: 'temps employé' },
      { value: String(run.indices || 0), label: run.indices > 1 ? 'indices reçus' : 'indice reçu' },
    ],
  });

  museum?.guide.speak(complet
    ? `Vous avez tissé la mémoire du futur, ${run.visiteur}.`
    : `Le temps s'est refermé. ${n} souvenirs sont sauvés, ${run.visiteur}.`);
}

/* ================================================================== */
/* ACTE IV — Ouverture au public                                      */
/* ================================================================== */

function openToPublic() {
  if (!museum) return;
  const m = museum;
  setPhase(PHASE.OUVERTURE);
  el('end').classList.add('hidden');
  showHud(true, { chrono: false });
  showServices(true);
  m.compass.show(true);

  audio.fanfare();
  audio.playTrack('canon', 3);
  m.echoes.fadeOut();
  m.visitors.open(11, m.controls.pos);
  m.publicMuseum.open();

  flashBanner(
    'Le musée est ouvert au public',
    `Conservateur : ${run.visiteur} · ${state.saved.size}/${state.total} œuvres exposées`
  );

  m.guide.appearAt(new THREE.Vector3(2.6, 0, -0.8), m.controls.pos);
  m.narrate([
    `Les portes sont ouvertes, ${run.visiteur}. Les premiers visiteurs arrivent.`,
    'Quatre salles, une collection insolite sous vitrine, et une exposition éphémère suspendue dans la rotonde.',
    'Lancez la visite guidée quand vous voulez : je conduis, vous écoutez.',
  ]);

  wireServices();
}

function wireServices() {
  const m = museum;
  const btnTour = el('btn-tour');

  btnTour.onclick = () => {
    if (m.tour.active) { m.stopTour('Visite interrompue. Vous reprenez la main.'); return; }
    btnTour.classList.add('is-active');
    btnTour.textContent = '■ Arrêter la visite (Échap)';
    m.clearNarration();
    m.say('Visite guidée. Laissez-vous conduire.', { hold: 3600 });
    m.tour.start({
      onStop: (stop, i, n) => {
        const o = stop.oeuvre;
        const texte = state.saved.has(o.id)
          ? `${i + 1} sur ${n}. ${o.titre}, ${o.annee}. ${o.histoire} ${o.impact}`
          : `${i + 1} sur ${n}. Ici devrait se trouver « ${o.titre} », ${o.annee}. Le souvenir n'a pas pu être restauré : le cadre reste vide.`;
        m.clearNarration();
        m.say(texte, { hold: 8800 });
      },
      onEnd: () => {
        btnTour.classList.remove('is-active');
        btnTour.textContent = '▶ Visite guidée';
        m.say('Fin de la visite. Merci de votre attention.', { hold: 4200 });
      },
    });
  };

  el('btn-expo').onclick = () => {
    const e = m.publicMuseum.ephemere;
    m.clearNarration();
    m.say(`${e.titre}. ${e.sousTitre}. ${e.texte} Le panneau est suspendu dans la rotonde.`, { hold: 9500 });
  };
  el('btn-insolite').onclick = () => {
    m.clearNarration();
    m.say("La collection insolite occupe six vitrines autour de la rotonde : des objets banals devenus témoins d'une époque. Approchez-vous pour lire les cartels.", { hold: 9000 });
  };
  el('btn-bilan').onclick = () => el('end').classList.remove('hidden');
}

/* ================================================================== */
/* Rejouer (bouton du bilan ou « Recommencer » du menu pause)          */
/* ================================================================== */

function formatTime(sec) {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}

function replay() {
  el('end').classList.add('hidden');
  showServices(false);
  showHud(false);
  ['btn-sound', 'btn-lumen', 'btn-help', 'quick-nav'].forEach((id) => el(id).classList.add('hidden'));
  emit({ type: 'prompt', show: false });
  if (museum) {
    const m = museum;
    m.compass.show(false);
    m.clearNarration();
    m.tutorial.active && m.tutorial.skip();
    m.constellation.reset();
    m.visitors.close();
    m.echoes.close();
    m.publicMuseum.close();
    if (m.tour.active) m.stopTour();
    m.gardiens.reset();
    m.drone.show(false);
    m.guide.hide();
    m.controls.enabled = false;
    m.controls.setStart(SPAWN.x, SPAWN.z, SPAWN.yaw);
    m.S.setActive(false);
  }
  el('reticle').classList.remove('show');
  el('stage').classList.add('hidden');
  document.body.classList.remove('theme-day');
  resetAll(data.oeuvres);
  resetRun();
  run.lumen = true;
  run.indices = 0;
  hints.clear();
  audio.stopMuseumBed();
  audio.setIntensity(0.22);
  audio.playTrack('futur', 2);
  el('visiteur-nom').value = run.visiteur;
  showBriefing();
}

initUI({
  oeuvres: data.oeuvres,
  salles: data.salles,
  run,
  onVisiter: openToPublic,
  onReplay: replay,
});

el('skip-access')?.addEventListener('click', (e) => { e.preventDefault(); openAccessible(); });
showTitle();

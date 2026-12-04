// src/guide.js — le Conservateur, incarné dans le musée de 2046.
// Au briefing (2026), il n'était qu'un hologramme ; dans le musée restauré,
// il a un corps : longue robe sarcelle, col de cuivre, visière lumineuse.
// Il accueille, sert de tuteur, et fait le point quand on lui parle.
import * as THREE from 'three';
import { makeCharacter, animateCharacter, turnToward, nameTag } from './npcs.js';
import { speak, stopSpeaking } from './voice.js';

export class HologramGuide {
  constructor(scene) {
    this.scene = scene;
    this.group = makeCharacter({ body: '#2e6e69', accent: '#b8733a', legs: '#24403d', skin: '#c99a72', hair: '#e9e4da', accessory: 'visiere', robe: true, scale: 1.08 });
    this.group.visible = false;
    this.visible = false;
    this.target = new THREE.Vector3();
    scene.add(this.group);

    // Anneau de cuivre lumineux à ses pieds
    this.halo = new THREE.Mesh(
      new THREE.RingGeometry(0.45, 0.6, 40),
      new THREE.MeshBasicMaterial({ color: '#d99a5b', transparent: true, opacity: 0.7, side: THREE.DoubleSide, depthWrite: false, toneMapped: false })
    );
    this.halo.rotation.x = -Math.PI / 2;
    this.halo.position.y = 0.02;
    this.group.add(this.halo);

    this.picker = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 2, 8).translate(0, 1, 0), new THREE.MeshBasicMaterial({ visible: false }));
    this.picker.userData.npcId = 'conservateur';
    scene.add(this.picker);

    this.tag = nameTag('Le Conservateur', 'Musée des réussites', '#2e6e69');
    scene.add(this.tag);

    this.talking = 0;
    this.pointing = 0;
    this.pointDir = new THREE.Vector3();
  }

  show() { this.visible = true; this.group.visible = true; this.picker.visible = true; }
  hide() { this.visible = false; this.group.visible = false; this.picker.visible = false; stopSpeaking(); }

  /** Place le Conservateur au sol (y ignoré), tourné vers `lookAtPos`. */
  appearAt(pos, lookAtPos) {
    this.target.set(pos.x, 0, pos.z);
    this.group.position.copy(this.target);
    if (lookAtPos) this.group.lookAt(lookAtPos.x, 0, lookAtPos.z);
    this.show();
  }

  moveTo(pos) { this.target.set(pos.x, 0, pos.z); }

  speak(text) { speak(text, 'conservateur'); this.talking = Math.min(6, 1.2 + text.length / 16); }
  stopSpeaking() { stopSpeaking(); this.talking = 0; }

  /** Lève le bras vers une direction (tutoriel : « par là »). */
  pointAt(worldPos) { this.pointing = 3; this.pointDir.copy(worldPos); }

  update(dt, t, playerPos) {
    this.picker.position.copy(this.group.position);
    this.tag.position.set(this.group.position.x, 2.3, this.group.position.z);
    if (!this.visible) { this.tag.visible = false; return; }
    const moving = this.group.position.distanceTo(this.target) > 0.05 ? 1 : 0;
    this.group.position.lerp(this.target, Math.min(1, dt * 1.2));
    if (this.pointing > 0) {
      this.pointing -= dt;
      turnToward(this.group, this.pointDir, dt, 3);
      this.group.userData.waveR = 1.5;
    } else {
      this.group.userData.waveR = 0;
      if (playerPos) turnToward(this.group, playerPos, dt, 2.5);
    }
    // Hoche légèrement la tête quand il parle
    if (this.talking > 0) {
      this.talking -= dt;
      this.group.userData.head.rotation.x = Math.sin(t * 7) * 0.05;
    } else this.group.userData.head.rotation.x = 0;
    animateCharacter(this.group, t, 1, moving);
    this.halo.material.opacity = 0.5 + Math.sin(t * 2) * 0.2;
    const d = playerPos ? Math.hypot(playerPos.x - this.group.position.x, playerPos.z - this.group.position.z) : 99;
    const o = d < 9 ? 1 : 0;
    this.tag.material.opacity += (o - this.tag.material.opacity) * Math.min(1, dt * 4);
    this.tag.visible = this.tag.material.opacity > 0.02;
  }
}

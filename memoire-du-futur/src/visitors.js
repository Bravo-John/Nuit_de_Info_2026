// src/visitors.js — les présences du musée, construites sur npcs.Crowd :
//  - Échos de 2046 (acte III) : silhouettes translucides du futur qui errent
//    devant les œuvres et applaudissent quand un souvenir est restauré ;
//  - Public (acte IV) : visiteurs colorés qui déambulent de salle en salle.
// Tous suivent des itinéraires (rotonde → couloir → galerie) : plus personne
// ne traverse les murs, comme le faisaient les silhouettes de la version d'origine.
import { Crowd } from './npcs.js';

export class Visitors extends Crowd {
  constructor(scene, router, nav) { super(scene, router, nav, { ghost: false }); }
}

export class Echoes extends Crowd {
  constructor(scene, router, nav) { super(scene, router, nav, { ghost: true, opacity: 0.42 }); }
}

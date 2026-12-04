# Mémoire du Futur

**Musée immersif des réussites de l'Humanité — 2006 → 2046**
*Nuit de l'Info 2026 — Sujet 1 : « Votre musée des réussites de l'Humanité »*

> Vous revenez de 2046. Vous y avez vu tout ce que l'Humanité allait réussir.
> Mais vos souvenirs s'effacent déjà, et seule la compréhension peut les fixer.

![Le musée ouvert au public](docs/captures/10-musee-ouvert.png)

---

## Le défi

Le sujet demandait un musée des réussites humaines entre 2006 et 2046, et prévenait :
*« vos souvenirs du futur commencent déjà à s'effacer. Le temps presse. »*

La tentation évidente est de livrer une galerie 3D où l'on se promène. Nous avons pris
l'avertissement au sérieux et en avons fait **la mécanique centrale du projet** : dans ce
musée, les œuvres se dissolvent réellement sous vos yeux, et il faut **comprendre** chaque
invention pour la sauver.

## La solution — un jeu narratif en 4 actes

Jouable dans le navigateur, sans installation ni compte, en un fichier HTML autonome.

### Acte I — Le Tourbillon *(35 s, passable)*
Un clic sur « Remonter le temps » lance le voyage et sa musique électro futuriste.
Un vortex temporel vous projette de 2026 à 2046. Les douze inventions défilent, chacune
à son année, puis le fil se retend et vous êtes aspiré en arrière jusqu'au flash du retour.
La musique suit le voyage : elle monte, retient son souffle en 2046, puis s'effondre.

### Acte II — Le Conservateur *(20 s)*
Un hologramme PNJ vous accueille dans une scène 3D dédiée, vous explique votre mission
à voix haute et vous demande votre nom. Un tableau de quatre panneaux lumineux présente
les quatre galeries du musée. Vous choisissez immédiatement votre mode :
**Chronométré** (5 min, tension) ou **Libre** (sans chrono, contemplation).

### Acte III — La Restauration
Fondu au blanc : vous arrivez dans la lumière de 2046. Le musée est solarpunk, pierre
ivoire, cuivre, verrières et plantes partout, et la musique passe à un **ambient accordé
en La = 432 Hz**. Mais ses œuvres se dissolvent.

Le **Conservateur**, désormais en chair et en os, vous apprend à vous déplacer par un
**tutoriel qu'on joue** : chaque étape se valide quand vous l'avez faite, et le chronomètre
attend. **Lumen**, un petit drone, trace ensuite un fil lumineux au sol jusqu'à l'œuvre
la plus proche à sauver. Dans chaque galerie, un **gardien** vous accueille et donne un
indice si une énigme résiste. Des **Échos de 2046**, silhouettes translucides des futurs
visiteurs, errent devant les tableaux.

Devant chaque cadre, une **énigme de culture générale scientifique** dans le domaine de
l'invention. Répondre juste restaure l'œuvre, fait applaudir les Échos et trace un fil de
cuivre jusqu'à l'orbe centrale. À 12 sur 12, la **Constellation** est complète.

### Acte IV — L'ouverture au public
Le musée restauré ouvre ses portes. Des visiteurs arrivent, une **visite guidée** conduit
la caméra d'œuvre en œuvre avec commentaire parlé, une **collection insolite** occupe six
vitrines autour de la rotonde, et une **exposition éphémère** tirée au sort change à
chaque session. Les Échos laissent place à un vrai public, et la musique devient le
**Canon de Pachelbel accordé en 432 Hz**.

---

## Ce qui rend le projet singulier

| | |
|---|---|
| **La dissolution est réelle** | Un shader GLSL dissout chaque œuvre par bruit fractal, avec un liseré lumineux qui ronge l'image. Ce n'est pas un fondu CSS. |
| **Comprendre, pas cliquer** | On ne sauve pas un souvenir en le touchant, mais en répondant juste à une énigme accessible à tout curieux. Explication après chaque réponse — juste ou fausse. |
| **La Constellation** | Chaque réussite trace un fil d'or vers l'orbe centrale. La progression devient un objet visible, suspendu au-dessus de la rotonde. |
| **Le musée vit après le jeu** | L'Acte IV n'est pas un écran de fin : c'est un vrai musée en fonctionnement, avec son public, ses guides et sa programmation. |
| **Accessible de bout en bout** | Visite 3D entièrement jouable au clavier (flèches pour pivoter). Vue alternative en HTML pur pour le lecteur d'écran. |
| **Deux modes dès le départ** | Chronométré pour la tension, Libre pour la contemplation — proposés avant d'entrer, pas cachés dans un menu. |
| **Un musée habité** | Le Conservateur, quatre gardiens avec leurs indices, Lumen le drone, les Échos de 2046 puis le public : tous suivent les couloirs, aucun ne traverse les murs. |
| **On apprend à jouer en jouant** | Pas d'écran d'aide à lire : le tutoriel avance quand vous faites le geste demandé. Il se passe en un clic et se rejoue avec `H`. |
| **Deux musiques pour deux époques** | Électro futuriste pour le voyage, ambient en 432 Hz dans le musée. La musique baisse toute seule quand un personnage parle. |

---

## Aperçu

| L'écran titre | Le Tourbillon |
|---|---|
| ![](docs/captures/00-titre.png) | ![](docs/captures/01-vortex.png) |

| Le Conservateur (2026) | Le tutoriel, dans la rotonde (2046) |
|---|---|
| ![](docs/captures/02-briefing.png) | ![](docs/captures/03-tutoriel.png) |

| Une galerie, un Écho de 2046 | Inès Taleb, gardienne des Horizons |
|---|---|
| ![](docs/captures/04-galerie.png) | ![](docs/captures/05-gardien.png) |

| Une énigme | L'explication |
|---|---|
| ![](docs/captures/06-enigme.png) | ![](docs/captures/07-explication.png) |

| La Constellation sous le dôme | Le bilan |
|---|---|
| ![](docs/captures/08-constellation.png) | ![](docs/captures/09-bilan.png) |

---

## Installation

### En développement

```bash
npm install
npm run dev        # http://localhost:5173
```

### Pour production

```bash
npm run build          # génère dist/ — à déposer sur un hébergeur statique
npm run build:single   # génère musee.html, un fichier autonome unique
```

### Version sans Node

`musee.html` contient **tout** : code, styles, données, images générées à la volée.
Il s'ouvre par double-clic sans serveur, se dépose directement sur Netlify Drop après
renommage en `index.html`, et fonctionne **complètement hors ligne**.

---

## Commandes dans le jeu

| | |
|---|---|
| `Z` `S` ou `↑` `↓` | avancer, reculer |
| `Q` `D` | pas de côté |
| `←` `→` | pivoter — **le jeu est intégralement jouable sans souris** |
| `Page ↑` `Page ↓` | lever, baisser le regard |
| Glisser la souris | regarder autour |
| `Maj` | courir |
| Clic court au sol | s'y rendre à pied |
| Clic ou `Espace` | ouvrir l'énigme d'une œuvre visée, ou parler au personnage visé |
| `A` `B` `C` `D` ou `1` `2` `3` `4` | répondre à une énigme |
| `Échap` | passer une énigme, ou interrompre la visite guidée |
| `P` ou `Échap` (hors quiz) | mettre en pause |
| `M` | couper ou rétablir le son |
| `G` | afficher ou masquer le fil lumineux de Lumen |
| `H` ou `?` | rejouer le tutoriel |

Un **panneau de téléportation rapide** à droite permet de sauter directement d'une
galerie à l'autre sans marcher, en fondu. Une **boussole** en haut de l'écran indique la
direction des quatre galeries et le nombre d'œuvres qu'il y reste à restaurer.

### Console de démonstration

Ouvrir la console du navigateur (F12) et taper `demo.aide()` :

```js
demo.allerA("climat")   // se téléporter devant une galerie
demo.hall()             // revenir au centre
demo.restaurerTout()    // restaurer les 12 souvenirs d'un coup
demo.chrono(30)         // fixer le temps restant
demo.etat()             // position, œuvre visée, compteur
demo.qualite(0)         // imposer un palier de qualité (0 = le plus fin, 3 = le plus léger)
demo.perf()             // palier, appels de dessin, triangles
```

Ces commandes servent au plan B de la présentation : montrer la Constellation complète
ou le musée ouvert en quelques secondes sans jouer la partie entière.

---

## Les douze souvenirs

Toutes les inventions exposées sont **fictives**, mais elles se rattachent aux défis
actuels : réchauffement climatique, puces neurales, intelligences artificielles
généralistes, voitures volantes, exploration et terraformation de Mars. Chaque cartel
porte la mention « FICTION ». Les énigmes, elles, portent sur des **notions
scientifiques réelles et accessibles**.

| Salle | Œuvre | Année | Domaine de l'énigme |
|---|---|---|---|
| **Climat** | Le Corail Renaissance | 2028 | Vie des océans |
| | La Ville Éponge | 2033 | Urbanisme climatique |
| | La Voile Solaire L1 | 2041 | Climat planétaire |
| **Corps** | L'Implant Cortex V1 | 2029 | Neurosciences |
| | La Thérapie CRISPR-V3 | 2034 | Génétique |
| | L'Exosquelette Plume | 2040 | Robotique médicale |
| **Esprit** | Sophia, IA médicale | 2027 | Intelligence artificielle |
| | Babel, traducteur | 2031 | Langues du monde |
| | Atlas, IA généraliste | 2039 | Numérique responsable |
| **Horizons** | Aera-1, voiture volante | 2030 | Physique du vol |
| | Le Village Olympia | 2036 | Planétologie |
| | Le Jardin d'Olympia | 2044 | Exploration spatiale |

### Les personnages

| Personnage | Où | Rôle |
|---|---|---|
| **Le Conservateur** | briefing (hologramme), puis rotonde | tuteur ; si on lui parle, il fait le point sur ce qu'il reste |
| **Lumen** | à vos côtés | drone qui trace le chemin vers l'œuvre à sauver la plus proche |
| **Maïa Okafor**, océanographe | salle du Climat | accueil, indice, anecdote |
| **Elias Varga**, neurologue | salle du Corps | accueil, indice, anecdote |
| **Seo-ah Yun**, chercheuse en IA | salle de l'Esprit | accueil, indice, anecdote |
| **Inès Taleb**, astronaute | salle des Horizons | accueil, indice, anecdote |
| **Les Échos de 2046** | partout (acte III) | silhouettes translucides qui applaudissent chaque restauration |
| **Le public** | partout (acte IV) | onze visiteurs qui vont de salle en salle |

Les personnages sont fictifs. Les anecdotes des gardiens sont vérifiées : coraux
(NOAA, PNUE), nombre de neurones (Azevedo et al., 2009), origine du mot « robot »
(ministère tchèque des Affaires étrangères), durée du sol martien.

---

## Pile technique

| | |
|---|---|
| **Rendu 3D** | Three.js r187, WebGL2, qualité adaptative automatique |
| **Éclairage** | ciel, soleil et carte d'environnement (`PMREMGenerator` + `RoomEnvironment`) : trois lumières en tout |
| **Post-traitement** | bloom (`UnrealBloomPass`) dans le vortex et le briefing ; aucun dans le musée, en plein jour |
| **Shaders** | GLSL personnalisé : dissolution des œuvres, hologramme du Conservateur, ciel, respiration du feuillage |
| **Végétation** | `InstancedMesh` : toutes les plantes en trois appels de dessin |
| **Personnages** | silhouettes low-poly en primitives, itinéraires par points de passage |
| **Voix** | Web Speech API (`speechSynthesis`), voix française du système, un timbre par personnage |
| **Son** | WebAudio intégral : nappe et notes de salle en 432 Hz, pas, réverbération, effets |
| **Musique** | électro futuriste (actes I-II), ambient génératif en 432 Hz (acte III), Canon de Pachelbel en 432 Hz (acte IV) |
| **Build** | Vite 8 |
| **Dépendances** | **une seule : `three`** |

### Zéro asset externe

Aucune image, police ou son n'est téléchargé. Tout le visuel et l'audio sont
**générés en code** :

- textures des œuvres, cartels, inscriptions, terrazzo, verrières : `<canvas>` 2D à l'exécution ;
- architecture, plantes et personnages : primitives Three.js (cylindres, boîtes, tores, sphères) ;
- typographie éditoriale : Georgia, UI : système, numérique : monospace ;
- ambiance sonore : oscillateurs et bruit filtré WebAudio, réverbération par convolution ;
- favicon : SVG inline en `data:` URI.

Conséquence : **une seule requête réseau** pour la version autonome, et un fonctionnement
complet hors ligne.

---

## Conception sonore

Tout le son est **calculé à l'exécution**, sans le moindre fichier audio :

| Couche | Procédé |
|---|---|
| Musique des actes I et II | Électro futuriste générée note à note : basse pulsée, arpège en écho, nappe, pouls et charleston qui s'intensifient avec le vortex |
| Musique de l'acte III | Ambient génératif accordé La = 432 Hz : accords lents en ré majeur et carillons tirés au hasard, jamais deux fois la même suite |
| Musique de l'acte IV | Canon de Pachelbel accordé La = 432 Hz : basse obstinée, accords, puis trois variations du premier violon, chaque note posée sur le bon accord |
| Nappe de fond (musée) | Trois oscillateurs désaccordés (la, ré, la en 432 Hz) sous un passe-bas modulé par un LFO lent |
| Harmonique de salle | Une note tenue par galerie (pentatonique de ré, 432 Hz), avec glissando au passage d'une salle à l'autre |
| Pas sur le marbre | Impulsions de bruit blanc à décroissance exponentielle, déclenchées tous les 1,55 m parcourus |
| Réverbération | Convolution sur une impulsion de bruit décroissant générée au démarrage |
| Souvenir restauré | Arpège majeur ascendant sur quatre notes |
| Réponse manquée | Deux notes graves descendantes, sans agressivité |
| Ouverture du musée | Accord de cinq notes tenues |
| Dernière minute | Tic discret à chaque seconde |
| Vortex | Souffles filtrés à l'aller et au retour, impact sourd au flash |
| Lumen | Pépiements quand il trouve un nouveau chemin ou qu'un souvenir est fixé |

Un compresseur sur le bus maître et une **atténuation automatique de la musique pendant
chaque réplique** gardent les voix intelligibles.
Le contexte audio est **suspendu quand l'onglet est caché**.

---

## Éco-conception

| Mesure | Valeur |
|---|---|
| Poids total transféré | **~246 Ko gzippés** (939 Ko bruts) |
| Requêtes réseau | **1** (version fichier unique) |
| Images téléchargées | 0 |
| Polices téléchargées | 0 |
| Fichiers audio téléchargés | 0 |
| Requêtes tierces, traceurs, cookies | 0 |

### Optimisations en place

- **trois lumières au lieu d'une trentaine** : la version précédente calculait 12 projecteurs
  et 23 lumières ponctuelles à chaque pixel, dont 12 « pulsations » d'œuvres restées
  allumées même à intensité nulle. L'éclairage passe désormais par le ciel, le soleil et une
  carte d'environnement ;
- **plus de `Reflector`** (il redessinait toute la scène une deuxième fois) ni de verre à
  transmission dans les vitrines (encore une passe complète) ;
- **qualité adaptative** : si l'image passe sous 42 images par seconde, la résolution de rendu
  baisse d'un palier, sans intervention ; plafonnée à 1,5 × la densité d'écran ;
- **musée construit pendant le briefing**, shaders compilés d'avance : l'entrée dans le musée
  est immédiate. Le cache des textures préchargées est enfin utilisé (il était ignoré, et les
  12 tableaux étaient repeints à l'entrée) ;
- boucle de rendu **suspendue quand l'onglet est caché ou le musée hors écran** ; la synthèse
  vocale et la musique s'arrêtent aussi ;
- contextes WebGL du vortex et du briefing **réellement libérés** (`forceContextLoss`) ;
- végétation instanciée, géométries et matériaux partagés (colonnes, murs, cadres, personnages) ;
- préchargement des 12 textures d'œuvres pendant l'écran titre et le vortex, via
  `requestIdleCallback`, sans bloquer le thread principal ;
- `prefers-reduced-motion` respecté : animations et transitions désactivées.

---

## Accessibilité

Le sujet demande un musée « ouvert à toutes et tous, accessible au plus grand nombre ».

- **Visite alternative en HTML pur**, incluse dans le même fichier et proposée dès l'écran
  titre (ainsi que par le lien d'évitement) : mêmes douze œuvres, mêmes douze énigmes,
  mêmes explications, sans 3D et **sans chronomètre**.
- **Tutoriel guidé par l'action**, chronomètre gelé pendant l'apprentissage, adapté au
  tactile, passable et rejouable.
- **Clic au sol pour se déplacer** : on peut visiter à la souris seule, sans touches.
- **La visite 3D elle-même se joue entièrement au clavier** : les flèches gauche et droite
  font pivoter la caméra, Page haut et Page bas inclinent le regard. Aucune souris requise.
- **Navigation rapide par téléportation** : un panneau à droite permet de sauter
  directement à chaque galerie, utile pour les personnes à mobilité réduite ou qui n'aiment
  pas marcher dans un monde 3D.
- **Mode Libre** sans chronomètre, proposé dès le briefing — pas caché.
- **Mode Zen** accessible à tout moment via le menu pause (`P`), désactive le compteur.
- Navigation entièrement au clavier, zones focalisables avec contour visible.
- `role="status"` et `aria-live` sur le chronomètre, le compteur, les invites et les
  répliques du guide : un lecteur d'écran annonce chaque événement.
- Les répliques parlées du guide et du Conservateur sont **toujours doublées par du texte**
  à l'écran.
- Contrastes conformes AA sur les textes d'interface, dans le thème nuit comme dans le
  thème jour (encre 12,9:1, texte secondaire 5,3:1, cuivre 5,1:1).
- Cibles tactiles de 44 px minimum.
- `prefers-reduced-motion` pris en compte.
- Repli automatique vers la visite accessible si WebGL est indisponible.

---

## Structure du projet

```
memoire-du-futur/
├── index.html
├── musee.html                   # version autonome (un seul fichier)
├── package.json                 # 3 commandes : dev, build, build:single
├── vite.config.js
├── vite.single.config.js
├── make-single.py               # fusionne le build en un fichier unique
├── docs/
│   ├── PITCH.md                 # discours de présentation, 3 minutes
│   ├── DEMO.md                  # script de démonstration et plan B
│   ├── CHECKLIST.md             # vérifications avant rendu
│   └── captures/                # captures d'écran
└── src/
    ├── main.js                  # orchestrateur des quatre actes
    ├── phases.js                # machine à états du parcours
    ├── vortex.js                # Acte I — tunnel temporel
    ├── briefing.js              # Acte II — scène 3D du Conservateur
    ├── quiz.js                  # Acte III — énigmes
    ├── museum.js                # Acte IV — visite guidée, vitrines, expo
    ├── visitors.js              # Échos de 2046 (acte III) et public (acte IV)
    ├── scene.js                 # renderer, caméra, bloom, boucle
    ├── world.js                 # rotonde, couloirs, galeries, dôme, végétation
    ├── artworks.js              # œuvres et shader de dissolution
    ├── artwork-visuals.js       # 12 compositions picturales procédurales
    ├── constellation.js         # fils dorés vers l'orbe
    ├── controls.js              # déplacement première personne + clavier
    ├── guide.js                 # le Conservateur incarné, tuteur dans le musée
    ├── npcs.js                  # personnages, itinéraires, gardiens, drone Lumen
    ├── tutorial.js              # tutoriel guidé par l'action
    ├── voice.js                 # voix par personnage, atténuation de la musique
    ├── compass.js               # boussole de wayfinding
    ├── audio.js                 # trois musiques procédurales, nappe 432 Hz, effets
    ├── preload.js               # préchargement des textures en fond
    ├── transitions.js           # fondus entre actes
    ├── pause.js                 # menu de pause et Mode Zen
    ├── demo-api.js              # API console pour le pitch
    ├── ui.js                    # interface et bilan
    ├── a11y.js                  # visite accessible HTML
    ├── state.js                 # état des souvenirs
    ├── tokens.css               # design system compact
    ├── styles.css               # styles du site
    └── data/
        ├── artworks.json        # 4 salles, 12 œuvres
        └── questions.json       # 12 énigmes et leurs explications
```

---

## Compatibilité

| | |
|---|---|
| Testé | Chrome (parcours complet automatisé, 29 vérifications) ; Edge, Firefox et mobile à revérifier sur cette version |
| Requis | WebGL2 |
| Tactile | pris en charge — joystick à gauche, regard à droite, navigation rapide |
| Hors ligne | complet, en version fichier unique |
| Sans WebGL | bascule automatique vers la visite accessible |

La voix des personnages dépend des voix françaises installées sur le système.
En leur absence, tout le texte reste affiché à l'écran : aucune information n'est perdue.

---

## Pistes d'évolution

- **Mode casque** via WebXR — l'architecture de la scène s'y prête déjà.
- **Énigmes communautaires** : permettre à des enseignants de proposer leurs propres
  questions par un simple fichier JSON.
- **Salles supplémentaires** : alimentation, éducation, océans, énergie.
- **Multijoueur léger** : visiter le musée à plusieurs, voir les fils des autres se tracer.
- **Mode pédagogique** sans chronomètre et avec annotations enseignant, pour un usage en
  classe de collège ou lycée.

---

## Licence et crédits

Projet réalisé pour la **Nuit de l'Info 2026** (3-4 décembre 2026).

- Three.js — licence MIT
- Vite — licence MIT
- Canon de Pachelbel (Johann Pachelbel, vers 1680) — domaine public, arrangé et accordé en 432 Hz par l'équipe
- Contenu, énigmes, architecture 3D, visuels des œuvres et code : production originale
  de l'équipe.
- Aucune ressource tierce, aucune image ni police externe.
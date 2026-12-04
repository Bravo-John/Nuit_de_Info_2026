# Checklist avant rendu

## Fonctionnel

- [ ] L'écran titre s'affiche, « Remonter le temps » lance le vortex et la musique futuriste
- [ ] Le bouton « Passer l'introduction » fonctionne
- [ ] Le champ nom refuse une saisie de moins de deux caractères, avec message clair
- [ ] Le nom saisi apparaît dans les répliques du guide et dans le bilan
- [ ] Le chronomètre descend, passe au rouge sous une minute, et déclenche le bilan à zéro
- [ ] Les douze énigmes s'ouvrent, chacune avec la bonne question
- [ ] Les raccourcis `A` `B` `C` `D` et `1` `2` `3` `4` répondent
- [ ] `Échap` ferme une énigme sans la valider
- [ ] Une bonne réponse restaure l'œuvre et trace le fil doré
- [ ] Une mauvaise réponse affiche quand même l'explication
- [ ] Le compteur et la barre de mémoire se mettent à jour
- [ ] À 12 sur 12, le bilan s'ouvre automatiquement
- [ ] « Visiter le musée librement » ouvre l'Acte IV
- [ ] Les visiteurs apparaissent en fondu, marchent, s'arrêtent
- [ ] La visite guidée conduit la caméra et commente chaque arrêt
- [ ] `Échap` interrompt la visite guidée et rend la main
- [ ] « Copier mon bilan » met bien le texte dans le presse-papiers
- [ ] « Rejouer » remet tout à zéro, y compris la constellation
- [ ] La visite accessible affiche les douze œuvres et les douze énigmes
- [ ] La boussole affiche les galeries et décompte les œuvres restantes
- [ ] Le son démarre au premier clic : nappe, pas, arpège de restauration
- [ ] La touche `M` et le bouton rond coupent puis rétablissent le son
- [ ] Les flèches gauche et droite font pivoter la caméra
- [ ] Le tutoriel avance à chaque geste, se passe, et se rejoue avec `H`
- [ ] Lumen trace son fil lumineux ; `G` le masque et le réaffiche
- [ ] Chaque gardien salue à l'entrée de sa salle et donne un indice, rappelé dans l'énigme
- [ ] Les Échos applaudissent une restauration, puis laissent place au public à l'ouverture
- [ ] Musique : futuriste au début, ambient 432 Hz dans le musée, Canon 432 Hz à l'ouverture
- [ ] Un clic court au sol fait marcher jusqu'au point cliqué
- [ ] Impossible de traverser un mur (rotonde, couloirs, galeries)

## Technique

- [ ] `npm install && npm run build` passe sans erreur
- [ ] Aucune erreur rouge dans la console pendant un parcours complet
- [ ] `musee.html` s'ouvre par double-clic, sans serveur
- [ ] Le site fonctionne **réseau coupé**
- [ ] Changer d'onglet suspend le rendu et coupe la voix
- [ ] Revenir sur l'onglet ne provoque pas de saut de caméra
- [ ] Aucun secret, aucune clé d'API dans le code

## Accessibilité

- [ ] Tabulation au clavier sur tous les boutons, contour de focus visible
- [ ] Le lien d'évitement en haut de page fonctionne
- [ ] Lecteur d'écran : chronomètre, compteur et répliques du guide sont annoncés
- [ ] Chaque réplique parlée est aussi affichée à l'écran
- [ ] La visite accessible est jouable entièrement au clavier
- [ ] **La visite 3D est jouable sans souris** : flèches pour pivoter, Z S pour avancer
- [ ] Les contrastes passent en AA
- [ ] `prefers-reduced-motion` coupe bien les animations

## Contenu

- [ ] Aucune faute d'orthographe dans les textes affichés
- [ ] Les douze cartels portent la mention « FICTION »
- [ ] Les réponses aux énigmes sont scientifiquement exactes
- [ ] Les explications sont justes et compréhensibles
- [ ] Les années sont cohérentes entre les salles, les cartels et le vortex

## Déploiement

- [ ] Le site est en ligne et l'URL répond depuis un autre appareil
- [ ] Testé sur un deuxième navigateur
- [ ] Testé sur mobile : joystick tactile et regard fonctionnent
- [ ] Le titre de l'onglet et le favicon s'affichent
- [ ] Le README s'affiche correctement sur le dépôt, captures comprises

## Présentation

- [ ] Le pitch est répété au moins une fois, chronométré
- [ ] Le script de démonstration est testé de bout en bout
- [ ] Les commandes `demo.*` fonctionnent
- [ ] Les captures sont disponibles hors ligne
- [ ] Le projet est sur clé USB
- [ ] L'URL est notée sur papier

## Dernière demi-heure

- [ ] Rendu déposé sur la plateforme, **sans attendre la dernière minute**
- [ ] Lien vérifié depuis une navigation privée
- [ ] Un dernier parcours complet joué, pour confirmer que rien n'a cassé

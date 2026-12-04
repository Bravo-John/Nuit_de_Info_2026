# Script de démonstration et plan B

## Avant de commencer

1. **Ouvrir le site cinq minutes avant** et le laisser chargé sur un onglet dédié.
2. **Fermer les autres onglets** : la 3D veut le GPU pour elle.
3. **Tester le son.** Monter le volume à mi-course : la musique futuriste du vortex, le
   passage à l'ambient 432 Hz dans le musée et les voix des personnages font beaucoup
   pour l'immersion. La touche `M` coupe tout
   instantanément si la salle est bruyante. Si la voix ne sort pas, ce n'est pas grave :
   tout le texte reste affiché.
4. **Ouvrir la console** (F12) et la réduire. Elle servira pour `demo.restaurerTout()`.
5. **Désactiver les notifications système.** Une bannière qui apparaît pendant le vortex
   casse l'effet.
6. **Avoir la capture de la Constellation ouverte** dans un autre onglet, en secours.

---

## Script pas à pas

| # | Action | Ce qu'on dit | Durée |
|---|---|---|---|
| 1 | Recharger, cliquer « Remonter le temps » | « Le sujet nous prévenait : vos souvenirs s'effacent. » | 5 s |
| 2 | Laisser tourner le vortex | « Vingt ans d'avancées, de 2026 à 2046. La musique suit le voyage. » | 15 s |
| 3 | Cliquer « Passer l'introduction » | — | 2 s |
| 4 | Taper un prénom, valider | « On vous demande votre nom. Le Conservateur vous appellera ainsi. » | 10 s |
| 5 | Laisser le fondu au blanc | « Arrivée dans la lumière de 2046. La musique passe en 432 Hz. » | 5 s |
| 6 | Faire l'étape 1 du tutoriel, puis « Passer » | « On apprend à jouer en jouant : chaque étape se valide quand on la fait. » | 10 s |
| 7 | Montrer le fil lumineux, cliquer « Climat » à droite | « Lumen trace le chemin. On peut aussi se téléporter. » | 8 s |
| 8 | Viser Maïa Okafor, `Espace` | « Chaque salle a son gardien, qui donne un indice. » | 8 s |
| 9 | Viser une œuvre, cliquer | « Pour la sauver, il faut la comprendre. L'indice est rappelé dans l'énigme. » | 5 s |
| 10 | Lire l'énoncé, répondre | « Énigme de culture générale scientifique, dans le domaine de l'invention. » | 20 s |
| 11 | Montrer l'explication, les Échos qui applaudissent | « Juste ou faux, on explique. Et les visiteurs du futur reviennent. » | 10 s |
| 12 | Montrer le fil de cuivre | « Chaque réussite trace un fil vers le centre. » | 5 s |
| 13 | `demo.restaurerTout()` | « Imaginons qu'on les sauve toutes. » | 5 s |
| 14 | Cliquer « Visiter le musée librement », lever les yeux | « La Constellation. Et le musée ouvre au public, sur le Canon de Pachelbel. » | 15 s |
| 15 | Lancer « Visite guidée » | « Une visite guidée qui passe par les couloirs et commente à voix haute. » | 15 s |
| 16 | Recharger, cliquer « Visite accessible » | « Et tout ça existe aussi sans 3D, sans chrono, au clavier. » | 15 s |

**Total : environ 2 min 50**, marge comprise.

Le tutoriel ne se relance pas tout seul une fois terminé ou passé (il est mémorisé dans le
navigateur) : la touche `H` le rejoue à la demande.

---

## Commandes de secours

À taper dans la console du navigateur :

```js
demo.aide()             // rappelle toutes les commandes
demo.allerA("climat")   // ou "corps", "esprit", "horizons"
demo.hall()             // retour au centre de la rotonde
demo.restaurerTout()    // restaure les 12 souvenirs d'un coup
demo.chrono(30)         // force le temps restant à 30 s
demo.etat()             // position, œuvre visée, compteur, phase
demo.qualite(3)         // palier de qualité le plus léger, si la machine peine
demo.perf()             // palier actuel, appels de dessin, triangles
```

---

## Plan B par type de panne

### La 3D rame ou saccade

1. La qualité s'adapte seule en quelques secondes. Pour forcer le plus léger : `demo.qualite(3)`.
2. Réduire la fenêtre du navigateur à environ 1000 px de large : moins de pixels à calculer.
3. Si ça ne suffit pas, basculer sur la **visite accessible** depuis l'écran d'accueil
   et présenter le contenu et les énigmes. Le propos reste entier.

### Écran noir ou WebGL indisponible

Le site bascule normalement **tout seul** vers la visite accessible. Si ce n'est pas le cas,
recharger et cliquer directement sur « Visite accessible, sans 3D ni chrono ».

### Le réseau est coupé

Aucun problème. Ouvrir **`musee.html`** depuis la clé USB ou le disque :
le fichier contient tout, aucune requête réseau n'est nécessaire.

### Le navigateur refuse de rendre la main

Recharger avec `Ctrl+Maj+R`, cliquer « Remonter le temps » puis « Passer l'introduction », puis `demo.restaurerTout()`
pour revenir immédiatement à l'état le plus démonstratif.

### Rien ne fonctionne du tout

Ouvrir le dossier `docs/captures/` et dérouler les onze captures dans l'ordre en racontant
le parcours. Elles couvrent les quatre actes. C'est la raison pour laquelle elles sont
versionnées avec le projet.

---

## À emporter

- [ ] Le projet sur **clé USB**, dossier complet plus `musee.html`
- [ ] L'URL de déploiement, **notée sur papier**
- [ ] Les captures accessibles hors ligne
- [ ] Un **second navigateur** déjà installé (Firefox si la démo est sur Chrome)
- [ ] Le `PITCH.md` ouvert sur un téléphone ou imprimé

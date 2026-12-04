# Pitch — Mémoire du Futur

Durée visée : **2 min 45**. Lire à voix haute pour caler le rythme.
Le texte entre crochets indique ce qui se passe à l'écran.

---

## 1. L'accroche — 20 s

> « Le sujet nous prévenait d'une chose : *vos souvenirs du futur commencent déjà à s'effacer,
> le temps presse*.
>
> La plupart des équipes vont vous faire visiter un musée. Nous, on a pris cet avertissement
> au mot. Dans notre musée, les œuvres s'effacent vraiment. Et si vous ne faites rien,
> elles disparaissent. »

*[Écran titre, clic sur « Remonter le temps », le vortex démarre]*

---

## 2. Le problème — 25 s

> « Un musée des réussites de l'Humanité, ça pose une vraie question : comment on transmet
> une réussite ?
>
> Pas en la regardant passer. On retient ce qu'on a compris. C'est de là qu'est partie toute
> notre conception : **le visiteur ne sauve pas un souvenir en cliquant dessus, il le sauve
> en le comprenant**. »

---

## 3. La démonstration — 1 min 30

### Acte I — Le Tourbillon *(15 s)*

*[Laisser tourner le vortex quelques secondes]*

> « On commence par un voyage. De 2026 à 2046, vingt ans d'avancées qui défilent.
> Puis le fil se retend, et le retour est brutal. »

*[Cliquer sur « Passer l'introduction »]*

### Acte II — Le nom *(10 s)*

> « Un hologramme, le Conservateur, vous explique ce qui vous arrive et vous demande votre nom. »

*[Taper un prénom — idéalement celui d'un membre du jury]*

> « À partir de maintenant, le guide s'adresse à vous. »

### Acte III — La restauration *(45 s)*

*[Fondu au blanc, arrivée dans le musée lumineux]*

> « Bienvenue en 2046 : un musée solarpunk, habité. Le Conservateur vous apprend à bouger
> en jouant, Lumen le drone trace le chemin, et chaque salle a son gardien qui donne un
> indice. La musique passe en 432 Hz. »

*[Suivre le fil lumineux, s'approcher d'une œuvre, cliquer]*

> « Cinq minutes au chrono. Douze souvenirs. Devant chaque œuvre effacée, une énigme
> de culture générale scientifique dans son propre domaine. »

*[Lire l'énoncé à l'écran, répondre]*

> « Et quelle que soit la réponse, on explique pourquoi. On apprend même en se trompant. »

*[L'œuvre se recompose, le fil doré part vers l'orbe]*

> « Chaque réussite trace un fil vers le centre du musée. »

*[`demo.restaurerTout()` dans la console, puis lever les yeux vers l'orbe]*

> « Et quand les douze sont sauvés : la Constellation. »

### Acte IV — L'ouverture *(20 s)*

*[Cliquer « Visiter le musée librement »]*

> « Le musée restauré ouvre au public. Des visiteurs arrivent. Il y a une visite guidée
> qui commente à voix haute, une collection insolite sous vitrine — le dernier ticket
> papier du métro, la dernière carotte de glace du Groenland — et une exposition éphémère
> tirée au sort à chaque session. »

---

## 4. L'impact — 20 s

> « Le sujet demandait un musée ouvert au plus grand nombre. On a pris ça au sérieux aussi.
>
> Il existe une visite complète en HTML pur, sans 3D et sans chronomètre : mêmes œuvres,
> mêmes énigmes, mêmes explications, navigable au clavier et au lecteur d'écran. Tout est
> annoncé en `aria-live`, et chaque réplique parlée est doublée par du texte.
>
> Côté sobriété : **moins de 250 kilo-octets compressés, une seule requête réseau, zéro
> image, zéro police téléchargée, zéro traceur**. Tout le visuel, la musique et les
> personnages sont générés en code. Ça marche hors ligne, et la qualité s'adapte seule à la
> machine. »

---

## 5. La suite — 15 s

> « Le projet est prêt pour un casque : l'architecture WebXR s'y prête déjà.
>
> Mais la piste qui nous intéresse le plus, c'est la pédagogie. Les énigmes tiennent dans
> un fichier JSON. Un enseignant peut écrire les siennes en dix minutes et transformer ce
> musée en révision de fin de semestre.
>
> Un musée qu'on ne visite pas : un musée qu'on sauve. Merci. »

---

## Variantes de durée

### Version 90 secondes

Garder : l'accroche, le problème, **une seule énigme** jouée en direct, la Constellation,
la phrase sur l'accessibilité et l'éco-conception, la phrase de fin.
Couper : le vortex en direct (en parler sans le montrer), l'Acte IV détaillé, la suite.

### Version 5 minutes

Ajouter :
- la **visite guidée** lancée en direct, avec le commentaire vocal ;
- le **basculement vers la visite accessible** depuis l'écran d'accueil, pour prouver
  qu'elle existe vraiment et qu'elle est complète ;
- deux ou trois énigmes de domaines différents, pour montrer l'étendue ;
- l'exposition éphémère, en rechargeant la page pour montrer qu'elle change.

---

## Questions probables du jury

**« Le contenu est inventé, ce n'est pas un peu facile ? »**
> Les inventions sont fictives, le sujet le demandait : il fallait imaginer 2046. Mais les
> énigmes, elles, portent sur des notions réelles et vérifiables : le blanchissement des
> coraux, le lobe occipital qui traite la vision, l'oxyde de fer qui rend Mars rouge. Chaque
> cartel porte la mention « FICTION » pour qu'il n'y ait aucune ambiguïté.

**« Pourquoi cinq minutes, c'est court ? »**
> C'est volontaire : le sujet dit que le temps presse. Et la version accessible n'a aucun
> chronomètre, justement pour que la contrainte de temps ne devienne jamais une barrière.

**« Combien de personnes sur le projet ? »**
> *(À adapter.)* Une personne, en douze heures.

**« Ça tourne sur mobile ? »**
> Oui, avec un joystick tactile à gauche et le regard à droite. Et si le WebGL manque,
> le site bascule automatiquement sur la visite accessible.

**« Pourquoi 432 Hz ? »**
> C'est un choix d'ambiance : tout le musée est accordé sur un même diapason, La = 432 Hz
> au lieu de 440, pour un son un peu plus grave et plus doux. On n'y attache aucune
> vertu scientifique particulière.

**« Qu'est-ce qui vous a pris le plus de temps ? »**
> Écrire les douze énigmes pour qu'elles soient justes, du bon niveau, et que l'explication
> apprenne vraiment quelque chose. Le code 3D a été plus rapide que le contenu.

---

## Erreurs à éviter pendant la présentation

- **Ne pas jouer les cinq minutes en entier.** Une ou deux énigmes suffisent, puis
  `demo.restaurerTout()`.
- **Ne pas chercher une œuvre au hasard** : utiliser `demo.allerA("climat")`.
- **Ne pas oublier de lever les yeux** vers la Constellation : c'est le plan le plus fort.
- **Ne pas lire le README à voix haute.** Montrer, puis commenter.
- **Vérifier le son avant de commencer** : la voix du guide fait beaucoup d'effet, mais
  couper le son n'empêche rien, le texte s'affiche toujours.

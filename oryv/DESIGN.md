# DESIGN.md · ORYV Studio

Le style du site, écrit pour que chaque nouvelle page reste cohérente. Les valeurs viennent de `css/oryv.css`.

## 1. L'idée

Un studio sombre et éditorial : fond presque noir, titres très condensés en capitales, un mot en italique qui porte la couleur.

**Élément signature : le PC et le téléphone qui s'ouvrent à l'arrivée.** Ils ouvrent l'accueil et chaque page de projet. On ne met rien devant et on n'ajoute pas une deuxième grande animation sur la même page.

## 2. Couleurs

| Nom | Valeur | Rôle | Contraste sur le fond |
|---|---|---|---|
| `--ink` | `#0b0b0c` | fond de page | |
| `--ink-2` | `#151517` | cartes, champs | |
| `--paper` | `#ece4d7` | titres, textes forts | 15,6 |
| `--text` | `#c1b9ae` | texte courant | 10,1 |
| `--muted` | `#a59e92` | texte secondaire | 7,4 |
| `--faint` | `#8c857a` | mentions, numéros | 5,4 |

Chaque page a une seule couleur d'accent, choisie par `data-hue` sur la balise `<html>` :

| `data-hue` | Accent | Pages |
|---|---|---|
| `violet` | `#8a5cff` | Accueil, À propos, Nova Studio |
| `cyan` | `#2fc4e6` | Services, Indépendant |
| `warm` | `#cf6a43` | Projets, Le Dragon, Restaurant |
| `green` | `#3ec98e` | Tarifs, Commerce |
| `amber` | `#f2a93b` | Contact |
| `sand` | `#c4a06a` | Forma Studio, Artisan |
| `steel` | `#8fa1bf` | Lab créatif |
| `copper` | `#c8794a` | Journal, pages légales |

L'accent sert aux boutons, aux liens et au mot en italique du titre. Jamais deux accents sur une même page.

## 3. Typographies

- **Bricolage Grotesque** : titres et textes. Les grands titres sont condensés (`font-stretch: 75%`), en capitales, interligne `.88`.
- **Cormorant Garamond italique** : un seul groupe de mots par titre, dans `<em>`.
- Les deux polices sont dans `fonts/`. Aucun appel à Google Fonts.
- Texte courant : 16 px minimum, lignes de 75 caractères au plus.

## 4. Espaces et formes

- Largeur maximale 1 400 px ; marges de `clamp(20px, 4vw, 60px)`.
- Entre deux sections : `clamp(76px, 8.2vw, 128px)` ; 68 px sous 900 px de large.
- Rayons : 18 px pour les petits blocs, 22 à 32 px pour les cartes.
- Traits fins (`--line`, `--line-2`) plutôt que des ombres.

## 5. Composants

- **Bouton principal** : dégradé de l'accent. Un seul libellé partout : « Obtenir un devis ».
- **Bouton secondaire** : contour fin, fond transparent.
- **Ligne de section** (`runhead`) : numéro en italique, nom de la section, précision à droite.
- **Carte de projet** (`stack__card`) : le PC et le téléphone à gauche, le texte à droite.
- **Démonstration** (`demo`) : un vrai petit site à parcourir, en version ordinateur ou téléphone. La mention « Concept de démonstration » reste toujours visible.
- **Avant / après** (`compare`) : même entreprise et même photo des deux côtés. Se manie à la souris, au doigt et aux flèches du clavier.
- **Tarifs** : trois packs côte à côte, tableau comparatif, estimateur. Le tableau tient en entier sur téléphone.
- **Formulaire** : six champs visibles, le reste dans « Ajouter des précisions ». L'erreur s'écrit sous le champ concerné ; la confirmation remplace le formulaire.

## 6. Images

- Format WebP, avec `width`, `height` et un texte alternatif.
- Un projet se montre sur le PC et le téléphone du site, jamais en photo d'écran générée par IA.
- Aucune ville, aucun numéro, aucun faux client dans une image.
- Une image modifiée change de nom : les visiteurs gardent les anciennes en mémoire 30 jours.

## 7. Mouvement

- On n'anime que la position, l'opacité et la découpe. Courbe : `cubic-bezier(.16, 1, .3, 1)`.
- Si l'appareil demande moins d'animations, tout s'affiche directement, PC déjà ouvert.

## 8. Textes

- On vouvoie. Phrases courtes, mots du métier du client.
- À éviter : template, responsive, CTA, conversion, landing page.
- « Partout en France, 100 % à distance » : aucune ville du studio, jamais « local » pour parler d'ORYV.
- Aucun avis, chiffre ou client inventé.

## 9. Avant d'ajouter une page

1. Contraste d'au moins 4,5 pour les textes.
2. Tout se fait au clavier, avec un contour visible.
3. Pas de défilement horizontal à 390 px.
4. Un seul `<h1>`, un titre et une description uniques.
5. Pas de style ni de script écrit dans la page : la règle de sécurité du site les bloque.

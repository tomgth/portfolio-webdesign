# Maquettes du haut de la page d'accueil

Deux directions à comparer. Rien ici n'est relié au site en ligne.

- `a/` : **Vitrine de nuit**, l'évolution du style sombre actuel.
- `b/` : **Sur mesure**, la direction audacieuse.
- `commun/` : polices, images et les quatre exemples de sites (restaurant, artisan, commerce, indépendant).
- `images-prompts.md` : prompt exact, format et emplacement de chaque image.

Pour les ouvrir, lancez un serveur local dans ce dossier, puis allez sur `http://localhost:4700/a/` ou `http://localhost:4700/b/` :

```bash
python3 -m http.server 4700
```

Les exemples de sites sont fictifs. Ils affichent « Votre restaurant », « Votre atelier »… ou le nom que le visiteur écrit. Ce nom reste dans son navigateur : il n'est ni envoyé, ni enregistré.

# Mon assiette

Appli de nutrition personnelle, gratuite, sans compte ni abonnement.

## Mise en ligne (environ une fois)

1. Sur github.com, crée un compte puis un nouveau dépôt **public** nommé `mon-assiette`.
2. Dézippe le dossier sur ton PC. Dans le dépôt, choisis « uploading an existing file » et dépose **les fichiers eux-mêmes**, pas le dossier. Valide avec « Commit changes ».
3. Va dans Settings, puis Pages. Sous « Branch », choisis `main` et `/ (root)`, puis « Save ».
4. Après une minute ou deux, l'appli est à l'adresse `https://TON-PSEUDO.github.io/mon-assiette/`.
5. Ouvre cette adresse dans Chrome sur ton téléphone, puis menu, « Ajouter à l'écran d'accueil ».

Le code est public, mais tes repas, ton poids et ton profil restent dans le navigateur de ton téléphone. Ne dépose jamais ton fichier de sauvegarde `mon-assiette-….json` dans le dépôt.

## Les fichiers

- `aliments.js` : 3 286 aliments de la table Ciqual 2025 (Anses).
- `communs.js` : aliments mis en avant et portions habituelles. Facile à compléter.
- `recettes.js` : recettes de départ. Facile à compléter.
- `additifs.js` : noms des additifs et évaluation EFSA.
- `app.js` : toute la logique. `style.css` : les couleurs et la mise en page.
- `sw.js` : fonctionnement hors ligne. Augmente le numéro (`assiette-2`, `assiette-3`…) à chaque mise à jour.

## Sources

Aliments : table Ciqual 2025, Anses. Produits de marque : Open Food Facts (licence ODbL).
Lecture des codes-barres : ZXing. Lecture des étiquettes : Tesseract.js. Polices : Gabarito et Figtree.

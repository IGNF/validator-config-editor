# Documentation

- [Utilisation](utilisation.md) : éditeur en ligne et local, installation, `vce check`,
  `vce serve`, configurations connues.
- [Codes de problème](codes-problemes.md) de `vce check` et de l'éditeur.
- [Comparaison de deux modèles](compare.md) : format de `vce compare --format json`.
- [Principes du projet](principes.md) (obligatoires).

## Développement

```sh
npm ci
npm test                 # tests unitaires
npm run build            # dist/ui (interface) et dist/cli.js (CLI)
npm run test:e2e         # tests de bout en bout (Chromium, Firefox)
node bin/vce.js check tests/fixtures/config
VCE_CONFIG_DIR=~/gpu/validator-config-gpu/config npm test   # + configuration complète
```

## Arborescence

- `src/core/` : cœur pur (chargement, validation, édition, corrections), sans dépendance au
  navigateur ni à Node ;
- `src/ui/` : interface Vue (éditeur en ligne et `vce serve`) ;
- `src/cli/` : commandes `vce check` et `vce serve` ;
- `tests/` : tests unitaires et de bout en bout, fixtures réelles ;
- `.github/` : modèles d'issues et de PR, workflows (CI, Pages, Release).

## Conditions de merge

Une PR est mergeable si la CI passe (génération des validateurs à jour, typecheck, lint, tests
unitaires avec couverture, tests de bout en bout, build) et si les principes sont respectés.

## Versions

Le projet suit [Semantic Versioning](https://semver.org/lang/fr/). Chaque version est un tag
git `vX.Y.Z`, référencé par les dépôts de configuration
(`github:IGNF/validator-config-editor#vX.Y.Z`). Les changements sont résumés dans
[CHANGELOG.md](../CHANGELOG.md).

Publier une version :

1. PR qui incrémente `version` dans `package.json` et complète le CHANGELOG ;
2. après merge, lancer le workflow **Release** (Actions → Release → Run workflow) ;
3. le workflow teste et construit `main`, crée un commit détaché contenant `dist/`, pose le tag
   `vX.Y.Z` sur ce commit et crée la release GitHub. `main` ne contient jamais `dist/`.

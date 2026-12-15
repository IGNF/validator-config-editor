# Comparaison de deux modèles

Format produit par `compareModels` (cœur) et `vce compare --format json` (CLI).

## Commande

```
vce compare <référence> <modèle> [--format text|json]
```

| Code de sortie | Cas |
|---|---|
| 0 | comparaison affichée, avec ou sans différence |
| 2 | usage incorrect, dossier inexistant ou sans `files.json` |

## JSON

Exemple tiré de `cnig_PLU_2022` → `cnig_PLU_2024`, abrégé (`…`) :

```json
{
  "from": "cnig_PLU_2022",
  "to": "cnig_PLU_2024",
  "document": [
    { "field": "folderName", "old": "…", "new": "…" }
  ],
  "files": {
    "added": ["5_OAP", "ARRETE_DUP", "ARRETE_MAJ_ANNEXES", "…"],
    "removed": ["5_Orientations_amenagement", "ORIENTATIONS_AMENAGEMENT"],
    "changed": [
      { "name": "RAPPORT", "changes": [{ "field": "path", "old": "…", "new": "…" }] }
    ]
  },
  "tables": {
    "added": [],
    "removed": [],
    "changed": [
      {
        "name": "DOC_URBA",
        "changes": [],
        "columns": { "added": ["NOMRAPP", "URLRAPP"], "removed": [], "changed": ["…"] }
      },
      {
        "name": "PRESCRIPTION_SURF",
        "changes": [{
          "field": "foreignKeys",
          "removed": ["(TYPEPSC, STYPEPSC) REFERENCES PrescriptionUrbaType(TYPEPSC, STYPEPSC)"],
          "added": ["(TYPEPSC, STYPEPSC) REFERENCES PrescriptionSUrbaType(TYPEPSC, STYPEPSC)"]
        }],
        "columns": { "added": [], "removed": [], "changed": [] }
      }
    ]
  },
  "codes": {
    "added": ["InformationLUrbaType", "…", "PrescriptionSUrbaType"],
    "removed": ["InformationUrbaType", "PrescriptionUrbaType"],
    "content": [
      {
        "name": "…",
        "columns": { "added": [], "removed": [] },
        "rows": {
          "added": ["…"],
          "removed": [],
          "changed": [{ "key": "18,02", "changes": [{ "field": "LIBELLE", "old": "…", "new": "…" }] }]
        }
      }
    ]
  },
  "unreadable": [],
  "total": 0
}
```

`total` vaut ici la somme réelle des éléments ; l'exemple ne le calcule pas.

## Règles

- **Rapprochement** : par nom pour les fichiers attendus, les tables (`TableModel.name`), les
  colonnes et les listes ; par clé pour les lignes de codes (voir ci-dessous).
- **Champs** : les `id`, les titres et l'ordre ne sont jamais comparés. `maxLength` vaut -1
  quand il n'y a pas de limite : la valeur reste brute, et l'interface l'affiche « sans limite ».

  | Objet | Champs |
  |---|---|
  | dossier | `constraints.folderName`, `constraints.metadataSpecification` |
  | fichier attendu | `type`, `mandatory` (absent : `WARN`, comme l'interface), `path`, `tableModel` |
  | table | `constraints.conditions`, `constraints.foreignKeys` |
  | colonne | `description`, `type`, `constraints.minLength`, `maxLength`, `required`, `presenceRequired`, `unique`, `enum`, `pattern` |

- **`field`** : nom du champ, sans le préfixe `constraints.`. Pour une ligne de code, c'est le
  nom de la colonne.
- **`old` et `new`** : valeurs brutes (chaîne, nombre, booléen), `null` si le champ est absent.
- **`removed` et `added`** : utilisés pour les champs liste (`enum`, `conditions`,
  `foreignKeys`), sans tenir compte de l'ordre.
- **Tri** : toutes les listes de noms et de clés sont triées.
- **`unreadable`** : chemins des tables ou listes illisibles d'un des deux modèles, laissées de
  côté.
- **Lignes** (`rows.added`, `rows.removed`) : valeurs des colonnes communes, jointes par « , » ;
  `rows.changed[].key` : valeurs de la clé de rapprochement, jointes par « , ».
- **`total`** : nombre d'éléments ajoutés, retirés ou modifiés, toutes sections confondues
  (champ du dossier, fichier, table, colonne, liste, ligne).

## Lignes des listes de codes

- **Clé de rapprochement** : les colonnes cibles (`targetColumns`) de la première clé étrangère
  qui vise la liste, dans le modèle comparé puis dans la référence (clés analysées avec
  `parseForeignKey`). Sans clé étrangère : la première colonne.
- **Clé de ligne** : les valeurs de la clé jointes par « , ».
- **Résultat** : une ligne de même clé dont une autre colonne change est « modifiée », avec la
  liste des cellules changées. Les autres lignes sont ajoutées ou retirées.
- **Clés en double** dans l'une des listes : rapprochement par ligne entière, et aucune ligne
  n'est « modifiée ».
- **Colonnes** : les colonnes ajoutées ou retirées sont listées ; les lignes sont comparées sur
  les colonnes communes.
- **Contenu identique** : la liste n'est pas signalée, même si les chemins `data` diffèrent.

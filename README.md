# Hexaruche

Puzzle logique : remplir un plateau hexagonal de 60 cases (rectangle, losange, triangle ou anneau) avec 12 pièces colorées,
à partir d'un modèle plus ou moins rempli.

Jouer en ligne : https://olivierruineau.github.io/hexaruche/

## Lancer

```sh
npm start      # puis http://127.0.0.1:8000
npm test
```

Aucune dépendance : JavaScript (modules ES), SVG, `node --test`.

## Jouer

Placer toutes les pièces manquantes ; toute solution qui remplit le plateau est acceptée.
En Difficile et Expert, il n’en existe qu’une.
Les pièces du modèle de départ sont fixes (rivet au centre de chaque case) ; celles que tu poses sont cerclées de blanc.

Tourner : toucher à nouveau la pièce choisie, boutons ↺ ↻, `R` / `Maj+R`, molette. Clic droit : sens inverse (à gauche).
Miroir : `F`. Désélectionner : `Échap`. Plein écran : `P`.

L’indice se débloque après un délai de jeu, plus long en difficulté élevée (de 30 s à 3 min).
Étoiles : la plus basse de deux notes. Indices : 3 sans, 2 avec un, 1 au-delà.
Temps (★★★ / ★★☆) : Débutant 1 / 3 min, Facile 2 / 5, Moyen 3 / 8, Difficile 5 / 12, Expert 10 / 20. Les succès et la série de défis du jour sont sous 🏅.

Progression et classement sont enregistrés dans le navigateur (`localStorage`), sur cet appareil seulement.

## Structure

| Fichier | Rôle |
|---|---|
| `src/hex.js`, `src/board.js`, `src/pieces.js` | géométrie, plateau, pièces |
| `src/solver.js` | complétion d'un plateau (indices, génération) |
| `src/levels.js`, `src/game.js` | niveaux et règles |
| `src/ui.js` | rendu SVG et interactions |
| `tools/generate.js` | régénère `src/solutions.js` (`npm run generate`, plusieurs minutes) |

Après un changement de pièces ou de plateau, régénérer les solutions.

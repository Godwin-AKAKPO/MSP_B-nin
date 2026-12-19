# MSP_B-nin — Classement de la grande finale « Miss Politique Bénin 3 »

Application web (React + TypeScript) qui lit le classeur Excel de notation et affiche le classement :
une interface de travail claire pour la régie, et un **mode Projection** en plein écran, mis en scène comme un gala télévisé.

**Lecture seule, sans serveur.** Le classeur est lu dans le navigateur. Il n'est jamais modifié, réécrit ni envoyé.
Seuls l'ordre personnalisé (des N° de passage) et les réglages sont gardés dans le `localStorage` du navigateur.

## Installation

Il faut Node.js 20 ou plus récent.

```bash
npm install          # SheetJS est installé depuis son CDN officiel (voir package.json)
npm run dev          # http://localhost:5173
npm test             # tests Vitest (calcul, lecture du classeur, tri, séquence de révélation)
npm run build        # version de production dans dist/
npm run preview      # sert dist/ en local
```

Le dossier `dist/` fonctionne **hors ligne** : les polices sont embarquées et il n'y a aucun appel réseau.
Le jour J, `npm run build` puis `npm run preview` (ou n'importe quel serveur statique) suffisent.

## Fichiers à fournir (facultatifs)

| Fichier | Rôle | Sans lui |
|---|---|---|
| `public/brand/logo.png` | logo de l'événement | monogramme « MPB 3 » |
| `public/brand/affiche.jpg` | affiche (préchargée) | — |
| `public/fonts/Gotham-Book.woff2`, `Gotham-Medium.woff2`, `Gotham-Bold.woff2` | police Gotham (licence commerciale) | Montserrat |
| `public/sounds/*.mp3` | sons professionnels | sons de remplacement `.wav` fournis |

Sons attendus : `roulement`, `souffle`, `impact`, `applaudissements`, `coeur`.
Un `.mp3` du même nom remplace automatiquement le `.wav`. Pour regénérer les `.wav` : `node scripts/generer-sons.mjs`.

## Classeur attendu

Feuille **« Grille de Notation »**, groupes en ligne 4, en-têtes en ligne 5, candidates des lignes 6 à 18 :
A N°, B Nom ; C–F Comité (Vote /32, Tickets /32, Challenge /5, Discipline /7) ; 5 blocs jury de 6 colonnes
(H–M, N–S, T–Y, Z–AE, AF–AK : Comité, Danse /20, Débat /35, Face à la Nation /35, Conférence /34, Total) ;
AL Total /1000, AM Moyenne /200, AN Rang.
Si la feuille ou les en-têtes ne correspondent pas, l'appli affiche une erreur en français qui indique la cellule en cause.

**Calcul**, refait à partir des notes saisies (les formules du classeur sont ignorées) :

- comité = somme des postes saisis ;
- un juré compte seulement si ses 4 notes sont saisies et si le comité est renseigné ; son total vaut comité + 4 notes (/200) ;
- moyenne /200 = moyenne des jurés actifs ; sans aucun juré actif, la candidate est « En attente » ;
- à égalité, on départage par N° de passage et on affiche « ex-aequo ».

Le panneau **Contrôle** compare ce calcul aux valeurs calculées par Excel (AM, AN, AL) quand elles sont présentes.
Il signale aussi les notes hors barème, les valeurs illisibles et les jurés incomplets.

> Le classeur réel n'est pas versionné (`.gitignore`), car il contient les noms des candidates.
> Pour lancer le test qui le lit, placez une copie dans `fixtures/Notation_Miss_Politique_Benin_3.xlsx`.

## Utilisation

- **Au démarrage**, l'appli n'affiche aucune donnée : seule la zone de glisser-déposer du classeur est visible. Le podium, le classement et la projection apparaissent une fois le fichier lu.
- **Charger le classeur** : glissez-déposez le `.xlsx` n'importe où dans la fenêtre, ou cliquez sur la zone de dépôt.
  Pour une version à jour pendant la soirée, utilisez **Recharger** : les candidates qui montent reçoivent un éclat doré.
- **Suivre le fichier** (Chrome ou Edge) : l'appli relit le fichier toutes les 5 s s'il a changé.
  Si le fichier est illisible pendant un enregistrement, le dernier classement valide reste affiché.
- **Classer par** : rang, moyenne, total, N°, nom, chaque épreuve, chaque poste du comité ou le total d'un juré, avec **Inverser**.
  **Ordre personnalisé** : on glisse les lignes par la poignée (ou Espace puis les flèches) ; l'ordre est mémorisé et **Réinitialiser** le remet à zéro.
- **Fiche candidate** : cliquez sur un nom pour voir le détail par juré, par épreuve et du comité.
- **Imprimer** : un tableau A4 paysage du classement complet.
- **Mode sobre** : animations allégées. Il est activé d'office si le système demande moins d'animations.

## Le jour J : écran public, régie et télécommande

1. Branchez le vidéoprojecteur en **écran étendu**. Ouvrez l'appli et chargez le classeur.
2. Cliquez sur **Régie**. La fenêtre régie s'ouvre ; gardez-la sur l'ordinateur.
3. Glissez la fenêtre principale sur le vidéoprojecteur, puis cliquez sur **Projection** et choisissez l'ordre :
   - **du dernier au premier** : une par une, la 1re couronnée en dernier, puis le podium ;
   - **du premier au dernier** ;
   - **ordre personnalisé**.
4. La projection passe **automatiquement en plein écran** et y reste, comme sur un site d'examen.
   Si on en sort, l'écran affiche « Plein écran requis » et la touche ou le clic suivant y ramène.
   La scène 16:9 s'adapte du 1080p au 4K.
   Pour un plein écran sans aucun clic, lancez Chrome en mode kiosque : `google-chrome --kiosk http://localhost:5173`.

| Touche | Action |
|---|---|
| Entrée | générique d'ouverture (~8 s) |
| Espace, →, PageDown | révélation suivante |
| ←, PageUp | revenir en arrière |
| S (maintenue) | suspense ; relâcher révèle la candidate |
| R | recommencer (et reprendre les dernières notes) |
| F | revenir en plein écran |
| Échap | quitter (deux fois si le plein écran est actif) |

Une **télécommande de présentation** envoie PageDown et PageUp : elle fonctionne quelle que soit la fenêtre qui a le focus, publique ou régie.
La régie affiche ce qui est à l'écran, la **prochaine** candidate à révéler et son score, ainsi que le déroulé complet.
Un bouton Suspense s'y maintient à la souris.

Pendant la projection, l'écran public garde les données du lancement. Si le classeur change entre-temps,
la régie le signale : **R** relance la projection avec les nouvelles notes.
Le score exact s'affiche toujours dès la première image de chaque révélation.

**Répétition** : l'enchaînement complet sur des données fictives (jamais affichées ailleurs), pour s'entraîner. Le badge « Répétition » est visible à l'écran.
Le son est **coupé par défaut** ; on l'active avec le bouton haut-parleur (volume réglable).

## Structure

```
src/lib/scoring.ts         calcul pur du classement (+ tests)
src/lib/parseWorkbook.ts   lecture et vérification du classeur (+ tests)
src/lib/demo.ts            13 candidates fictives déterministes
src/lib/sorting.ts         critères de tri, ordre personnalisé
src/components/            interface de travail (podium, liste, fiche, contrôle…)
src/projection/            générique, révélations, finale, ambiance (canvas), séquence
src/regie/Regie.tsx        écran régie (BroadcastChannel)
```

# Fork NowCode de `outlook-mcp`

- **Origine** : `outlook-mcp@2.4.2` — github.com/stefanskiasan/outlook-mcp (MIT, Asan Stefanski)
- **Version fork** : `2.4.2-nowcode.1`
- **Pourquoi un fork** : le paquet amont avait un bug bloquant sur la recherche de
  mails, et il etait installe en global (`npm install -g`) — un `npm update` aurait
  ecrase tout correctif applique en place. On vendorise donc le paquet dans ce repo
  et on l'installe depuis ici (`npm install -g ./vendor/outlook-mcp`), maitrise totale.

## Modifications par rapport a l'amont

### 1. `email/search.js` — reecriture complete (bug majeur)
Microsoft Graph **interdit de combiner `$search` avec `$orderby` ou `$filter`**
(HTTP 400 : *"The query parameter '$orderBy' is not supported with '$search'"*).
L'amont collait `$orderby` a **chaque** requete `$search` -> 400 -> **repli
silencieux sur "les mails recents"**. Symptome cote utilisateur : tous les filtres
(expediteur, sujet, mot-cle) ignores, l'outil renvoyait toujours les derniers mails.

Correctif — deux modes propres :
- **Mode TEXTE** (`query`/`from`/`to`/`subject`) : `$search` KQL seul ; les
  contraintes structurees (date, piece jointe, non-lu) sont appliquees **cote client**.
- **Mode FILTRE** (date/piece jointe/non-lu sans texte) : `$filter` + `$orderby`.
- **Aucun repli silencieux** : 0 resultat = message explicite, erreur = remontee.
- Ajout du **filtre par date** (`startDate`/`endDate`), absent de l'amont.

### 2. `email/inbox.js` — `search-inbox-emails` delegue a `search.js`
L'amont utilisait `$filter` avec `contains()`, fonction **non supportee par Graph**
sur les proprietes de message (subject/body) -> erreur sur toute recherche texte.
On delegue desormais a la logique corrigee de `search.js` (folder force sur "inbox",
parametres `dateStart`/`dateEnd` harmonises vers `startDate`/`endDate`).

### 3. `utils/graph-api.js` — encodage de `$search`
`URLSearchParams` encode l'espace en `+`, que Graph interprete litteralement dans une
expression KQL (recherche multi-mots degradee). On encode desormais `$search` avec
`encodeURIComponent` (espace -> `%20`), comme c'etait deja fait pour `$filter`.

### 4. `email/index.js` — schema du tool `search-emails`
Ajout des proprietes `startDate`/`endDate` + description clarifiee.

## Re-synchroniser depuis l'amont (a faire manuellement)
Ne PAS faire `npm update -g outlook-mcp` (ecraserait le fork). Pour integrer une
nouvelle version amont : reappliquer ces modifications par-dessus la nouvelle base,
puis `sudo npm install -g ./vendor/outlook-mcp` sur le VPS.

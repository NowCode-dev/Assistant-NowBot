# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [2026-06-09] — Fork vendorise `outlook-mcp` : fix recherche mail (filtres ignores)

### Contexte

Retour du pilote Yannick : la recherche de mails ignorait expediteur/sujet/date et
renvoyait toujours les mails recents. Cause racine dans le paquet amont `outlook-mcp`
(v2.4.2) : `$orderby` etait colle a chaque requete `$search`, or Microsoft Graph
interdit cette combinaison (HTTP 400) -> le code retombait SILENCIEUSEMENT sur
"les mails recents", masquant l'echec. Le paquet etait installe en global
(`npm install -g`) : un `npm update` aurait ecrase tout correctif en place.
Decision : **forker et vendoriser** le paquet dans le repo (`vendor/outlook-mcp/`).

### Modifications (`vendor/outlook-mcp/`, version `2.4.2-nowcode.1`)

- **`email/search.js`** — reecriture complete. Deux modes : TEXTE (`$search` KQL seul,
  sans `$orderby`/`$filter` ; date/piece jointe/non-lu filtres cote client) et FILTRE
  (`$filter` + `$orderby`). Ajout du **filtre par date** (`startDate`/`endDate`),
  absent de l'amont. **Suppression du repli silencieux** : 0 resultat = message
  explicite, erreurs remontees. Recovery auto sur 400 `InefficientFilter`
  (cas `hasAttachments` + `$orderby`) : retry sans `$orderby` + tri cote client.
- **`email/inbox.js`** — `search-inbox-emails` (casse a l'amont via `contains()`, non
  supporte par Graph sur les proprietes de message) **delegue** desormais a `search.js`
  (folder force sur inbox, params `dateStart`/`dateEnd` harmonises).
- **`utils/graph-api.js`** — `$search` encode via `encodeURIComponent` (espace -> `%20`)
  au lieu de `URLSearchParams` (`+`), qui degradait la recherche multi-mots.
- **`email/index.js`** — schema du tool `search-emails` : ajout `startDate`/`endDate`.
- **`package.json` + `FORK.md`** — marquage du fork + procedure de re-sync amont.
- **`docs/maintenance.md`** — `npm update -g outlook-mcp` neutralise (ecraserait le fork).

### Validation

Harnais de test sur la vraie boite du VPS (compteurs/IDs only, contenu non expose) :
7 cas (texte, date, plage, piece jointe, non-lus, texte+date, zero-resultat) -> tous OK.
Fork installe en global sur le VPS (`sudo npm install -g ./vendor/outlook-mcp`),
backup de l'ancien conserve, `assistant.service` redemarre et actif.

## [2026-05-30] — Transcription vocale 100% locale (faster-whisper) + suppression OpenAI

### Contexte

Directive Lorys : supprimer toute dependance OpenAI. Le provider de transcription
vocale `openai` (Whisper API) est retire au profit d'un provider `local` base sur
faster-whisper (deja utilise par le projet transcriber, tourne sur le VPS en CPU).

### Modifications

- **`src/bot/features/voice_handler.py`** — Remplacement du chemin OpenAI (`_transcribe_openai`/`_get_openai_client`, client `AsyncOpenAI`, `whisper-1`) par `_transcribe_local`/`_get_whisper_model` : faster-whisper `small`, CPU `int8`, langue forcee `fr`, execution dans un thread (`asyncio.to_thread`), decodage de l'ogg Telegram via fichier temporaire.
- **`src/config/settings.py`** — `voice_provider` : `["mistral", "openai"]` → `["mistral", "local"]`. Validator avec retro-compat (`openai` → `local`). Suppression du champ `openai_api_key` et de la propriete `openai_api_key_str`. `resolved_voice_model` : `local` → `small`. `voice_provider_display_name` / `_api_key_env` adaptes.
- **`src/config/features.py`** — `voice_messages_enabled` : le provider `local` ne requiert aucune cle.
- **`src/bot/features/registry.py`** — Instanciation du VoiceHandler pour `local` sans cle API.

### Dependances

- `faster-whisper` 1.2.1 installe dans le venv du bot, modele `small` pre-telecharge.

### Activation

- Mettre `VOICE_PROVIDER=local` dans le `.env` du bot, puis `sudo systemctl restart claude-telegram`.
- Mistral reste disponible en option (provider `mistral`). Etat avant migration : provider effectif = `mistral` (OpenAI non actif).

### Note

- Migration deployee par scp (repo git divergent local/VPS). Backups `*.bak-20260530` sur le VPS.

---

## [2026-05-16] — Refonte editoriale LinkedIn Lorys (honnetete) + migration crons

### Contexte

Les posts perso mar/mer/jeu etaient incoherents avec la realite de Lorys :
NowCode a demarre en 2026, **aucun client**, et l'ancien systeme generait des
faux (pilier `cas_terrain` base sur des clients, posture "expert" sur-jouee,
sujets "mon premier devis" / "fonder une Sarl"). Le `system_prompt` legitimait
meme la fabrication de cas clients ("a anonymiser").

### Modifications

- **`config/tenants/lorys.yaml`** — Piliers renommes et reorientes : `cas_terrain`→`pedago_pme` (mardi), `insight_expert`→`regard_expert` (mercredi, posture d'expert MESUREE), `coulisses`→`coulisses_demarrage` (jeudi, build in public). 30 sujets reecrits 100% vrais (zero client). `system_prompt` durci : bloc "CONTEXTE DE VERITE" + interdits absolus (zero client/cas invente, pas d'anciennete NowCode, pas "j'ai fonde", ancienne telecom/faillite jamais). Distinction posee : expertise reelle ASSUMABLE sans vantardise (humilite = jeunesse de la boite, pas la competence). **AUCUN emoji** (regle passee de "2-4 sobres" a zero). Exclusions Groupe E / double casquette conservees.
- **`scripts/setup_social_crons.py`** — Migration generalisee : supprime desormais TOUT job `linkedin_post_*` absent de la config courante (avant : seulement les legacy `tuesday/wednesday/thursday`). Idempotent, gere les futurs renommages de piliers.
- **DB VPS `scheduled_jobs`** — Anciens crons `linkedin_post_cas_terrain` / `_insight_expert` / `_coulisses` supprimes. Nouveaux : `linkedin_post_pedago_pme` (30 8 * * 1), `linkedin_post_regard_expert` (0 12 * * 2), `linkedin_post_coulisses_demarrage` (30 8 * * 3).

### Deploiement

Sync VPS (`scp` lorys.yaml + setup_social_crons.py), `systemctl stop` →
`poetry run python scripts/setup_social_crons.py` → `systemctl start`.
Verifie : 3 anciens jobs supprimes, 3 nouveaux crees, `Loaded scheduled jobs
count=3`, service `active`, **0 doublon**. 1er cron auto : mardi 2026-05-19
08h30 (`pedago_pme`).

### Aligne en parallele (hors repo)

Campagne page NowCode vendredi (`NOWCODE_SARL/Marketing/03-Reputation/linkedin/`)
alignee sur la meme ligne (expertise sans vantardise, zero emoji). Memoire
durable `feedback-linkedin-honnetete-zero-client` creee.

## [2026-04-20] — Automatisation LinkedIn v1 : flow semi-auto profil perso

### Modifications

- **`src/social/handler.py`** — Retrait de la dependance `OdooSocialPublisher` dans le flow v1. `_approve_post` ne programme plus de post Odoo : au clic "Publier", le bot envoie 2 messages Telegram (confirmation + texte brut copiable via long-press). Ajout `import html` + escape HTML dans les previews.
- **`src/social/generator.py`** — Migration du backend IA : `anthropic.AsyncAnthropic` (API pay-as-you-go) → `claude_agent_sdk.query()` (CLI local Claude Code, abo Max). Retrait du `break` sur `ResultMessage` qui causait un `RuntimeError: Attempted to exit cancel scope in a different task than it was entered in`. Upgrade modele `claude-sonnet-4-20250514` → `claude-sonnet-4-6`. PILLARS mis a jour : `{1: cas_terrain, 2: insight_expert, 3: coulisses}` (mardi/mercredi/jeudi).
- **`src/main.py`** — Simplification init `SocialPostHandler` : plus besoin de `config.odoo_*` ni `config.anthropic_api_key` (le generateur passe par CLI Max). Condition reduite a `if config.allowed_users`.
- **`src/events/handlers.py`** — `AgentHandler.handle_scheduled` ignore les job_names commencant par `linkedin_post_` (evite la double generation / message parasite).
- **`src/scheduler/scheduler.py`** — Scheduler passe en `timezone=ZoneInfo("Europe/Zurich")` (ajuste auto CET/CEST). Les deux appels `CronTrigger.from_crontab` prennent `timezone=DEFAULT_TIMEZONE`.
- **`scripts/setup_social_crons.py`** — Crons en heure locale CH : mardi 8h30 / mercredi 12h00 / jeudi 8h30. Corrige la convention day-of-week APScheduler (0=lundi, pas la convention UNIX).
- **`.env` VPS** — `ENABLE_SCHEDULER=true` ajoute (manquait → le scheduler ne tournait jamais).
- **DB VPS `scheduled_jobs`** — Anciens crons L/M/V supprimes. Nouveaux : `linkedin_post_tuesday` (30 8 * * 1), `linkedin_post_wednesday` (0 12 * * 2), `linkedin_post_thursday` (30 8 * * 3).

### Decisions

- **Cible = profil perso Lorys, pas Page NowCode** — Reach B2B profil perso 5-10x superieur aux Pages Company sur LinkedIn.
- **Pas d'automation navigateur** — Envisage (Playwright/Selenium) mais ecarte par Lorys : risque de ban du compte perso (15+ ans de reseau) disproportionne par rapport au gain (10 sec/post economisees).
- **v1 = publication manuelle** — L'API LinkedIn bloque le posting auto sur profil perso. Le dernier clic reste humain. Le bot s'arrete a l'envoi du texte brut copiable.
- **Backend IA = CLI Max, pas API Anthropic** — Meme si l'economie est minime (~$1.50/an), la previsibilite de l'abo fixe > risque d'interruption par credit epuise. Preference de Lorys confirmee.
- **Horaires peak B2B** — Mardi/mercredi/jeudi retenus, lundi+vendredi ecartes (moins d'engagement). Horaires : 8h30 matin (train/cafe), 12h00 midi (pause dej) mercredi.
- **Timezone `Europe/Zurich`** — Scheduler aligne sur heure locale CH pour que les horaires ne bougent pas au changement d'heure.

### Problemes rencontres

- **Pas de draft recu ce matin lundi** — Diagnostic : `ENABLE_SCHEDULER=false` par defaut, variable absente du `.env` VPS. Fix immediat.
- **RuntimeError cancel scope** lors du premier test CLI — Cause : `break` sur `ResultMessage` declenchait un GC du generator dans une task differente (anyio). Fix : consommer tout le generator.
- **Message parasite Jessie sur Telegram** — `AgentHandler` recevait le prompt technique du cron et repondait par une demande de clarification. Fix : filter `linkedin_post_*` dans le handler.
- **Convention day-of-week APScheduler** — Piege : `from_crontab` utilise 0=lundi (pas la convention crontab UNIX). Mon cron `... 2` declenchait "mercredi" au lieu de "mardi". Memoire `feedback_apscheduler_dow_convention.md` creee.

### Tests

5 deploiements de test (test, test2, test3, test4, test5) avec declencheurs one-shot pour valider chaque etape. Dernier test clean : job fired → Social post job triggered → Post generated → Draft sent, sans traceback ni parasite.

### A faire (prochaine session)

- **Publications Page NowCode Sàrl** — Sujet a rediscuter demain avec Lorys. Le compte LinkedIn "NowCode Sàrl" est deja connecte dans Odoo, l'API Page est ouverte → possibilite d'un flow auto complet (generation + publication auto via Odoo + stats natives) en parallele du flow perso.
- Rebrand service `claude-telegram.service` → `jessie.service` (cosmetique).
- V2 : module Odoo custom `x_linkedin_personal_post` pour tracker URLs + stats (scraping ou saisie manuelle) + leads par pilier. Objectif business : ROI par pilier sur 3-6 mois.
- Tuning du ton si les posts ne sont pas assez "Lorys" (few-shot avec exemples de posts deja ecrits).

---

## [2026-04-07] — Transcription background, bilan mails matinal, config Odoo VPS

### Modifications
- **`src/bot/orchestrator.py`** — Transcription audio en arrière-plan : `_background_transcribe()` dépose le fichier dans kDrive, le watcher transcrit, Jessie reste dispo
- **`src/bot/orchestrator.py`** — `agentic_audio` et `_handle_audio_document` ne bloquent plus (asyncio.create_task)
- **`OUTILS/Cron_scripts/watcher.py`** — Watcher réécrit : notif Telegram (résumé) + email (nc-outlook --as-jessie) après chaque transcription
- **`OUTILS/Cron_scripts/morning_mail_briefing.py`** — Nouveau : bilan matinal 3 boîtes (Outlook + Bluewin + Gmail) envoyé sur Telegram
- **Crontab VPS** — Podcast à 6h UTC (8h CH), bilan mails à 6h05 UTC (8h05 CH)
- **`~/.env` VPS** — Credentials Odoo mis à jour (admin-odoo@nowcode.ch + nouvelle API key)
- **Watcher timeout** — Passé de 600s à 1800s (30 min) pour les longs enregistrements

### Decisions
- Transcription déchargée de Jessie → watcher kDrive séparé (Jessie ne bloque plus)
- Telegram = résumé texte uniquement, pas de pièce jointe .md (le .md reste dans kDrive + email)
- Bilan mails matinal 5 min après le podcast pour ne pas surcharger

### A faire
- Migration Odoo.sh → VPS (backup, licence Enterprise, master password, backups auto)
- Tester /kill en conditions réelles

---

## [2026-04-04] — Session 3 : Podcast vocal, protection fichiers, fix token Outlook

### Modifications
- **`src/bot/orchestrator.py`** — Commande `/podcast` : génère et envoie le briefing en vocal (ffmpeg MP3→OGG Opus)
- **`src/bot/orchestrator.py`** — Détection vocale : "podcast", "news du jour", "actus du jour", "briefing" → déclenche `/podcast`
- **`src/claude/monitor.py`** — Protection fichiers système : `_PROTECTED_FILES`, `_PROTECTED_PATHS`, fonction `_is_protected_path()`
- **`src/claude/sdk_integration.py`** — `can_use_tool` bloque Write/Edit sur fichiers protégés + bash ciblant ces fichiers
- **`src/claude/sdk_integration.py`** — System prompt : ajout règle "FICHIERS PROTEGES"
- **`OUTILS/Cron_scripts/outlook-token-check.sh`** — Réécrit : délègue au Python, plus de Python inline
- **`OUTILS/Cron_scripts/outlook-token-refresh.py`** — Nouveau : refresh token avec `client_secret` Azure
- **`~/.claude/mcp.json` (VPS)** — Config Outlook MCP restaurée (avait été écrasée par Jessie)

### Decisions
- Jessie ne peut plus écrire dans `mcp.json`, `.env`, `.outlook-mcp-tokens.json`, `.ssh/` — 3 couches (prompt + can_use_tool fichier + can_use_tool bash)
- Podcast déclenché par mots-clés vocaux (pas seulement `/podcast`) — UX naturelle
- Script token refresh en Python pur (plus de bash/Python hybride fragile)

### A faire
- Tester `/kill` en conditions réelles
- Supprimer `~/n8n-archive` sur le VPS
- Finir les tests fonctionnels Jessie (8-14 de la checklist)

---

## [2026-04-04] — Migration n8n + commande /kill + renommage Jessie

### Modifications (session 2)
- **`OUTILS/Cron_scripts/notify_new_emails.py`** — Nouveau : poll Outlook → notif Telegram + tâche To Do (remplace n8n)
- **`OUTILS/Cron_scripts/remind_events.py`** — Nouveau : rappels événements calendrier 15 min avant (remplace n8n)
- **Crontab VPS** — 2 entrées cron ajoutées (emails 1 min, events 5 min)
- **`/mnt/data/odoo/docker-compose.yml`** — Caddy migré du stack n8n vers le stack Odoo
- **`/mnt/data/odoo/Caddyfile`** — Créé (odoo.nowcode.ch + demo.nowcode.ch)
- **n8n** — Containers arrêtés, volumes supprimés, réseau Docker supprimé, dossier archivé
- **`src/bot/orchestrator.py`** — Commande `/kill` : annule la tâche Claude en cours (tracking asyncio.Task par user, CancelledError catchée dans text/document/media handlers)

### Decisions (session 2)
- n8n supprimé définitivement — scripts Python natifs + cron suffisent
- Caddy maintenu dans le stack Odoo (reverse proxy)
- `/kill` en group -1 pour priorité sur les handlers actifs

### A faire
- Tester `/kill` en conditions réelles
- Investiguer podcast reçu en texte au lieu de vocal
- Supprimer `~/n8n-archive` quand migration confirmée

---

## [2026-04-04] — Renommage assistant Jessie Musashi + Analyse suppression n8n

### Modifications
- **`src/claude/sdk_integration.py`** — System prompt : "NowBot" → "Jessie Musashi, l'assistante IA"
- **`src/bot/orchestrator.py`** — `_nowbot_photo_` → `_jessie_photo_`
- **`src/bot/handlers/message.py`** — idem
- **`tests/unit/test_claude/test_sdk_integration.py`** — assertion "nowbot" → "jessie"
- **`config/CLAUDE_global.md`** — Prompt complet renommé (Jessie, --as-jessie, journal)
- **`docs/bot-telegram.md`**, **`docs/architecture.md`**, **`docs/infrastructure.md`** — références mises à jour
- **`projet-local/CLAUDE.md`** — références workspace mises à jour
- Fichiers synchronisés sur le VPS + bot redémarré

### Decisions
- Jessie Musashi est désormais le nom unique pour le bot Telegram ET l'assistante email (fusion des deux identités)
- n8n peut être supprimé du VPS — les 2 workflows actifs restants (email→Telegram, reminders) seront migrés en scripts Python/cron
- Caddy doit rester standalone car il sert de reverse proxy pour odoo.nowcode.ch et demo.nowcode.ch

### A faire
- Migrer workflow "Email → Telegram" vers cron + mail-api.py
- Migrer workflow "Reminder événements" vers script Python + MCP Calendar
- Supprimer containers n8n + postgres n8n (garder Caddy)

---

## [2026-03-27] — Formatage emails, signatures, CLI mail IMAP + nettoyage boites

### Modifications
- **`cli/bin/nc-outlook.js`** — Auto-detection HTML, signature NowCode auto, double signature (CEO / Assistant IA avec `--as-bot`)
- **`transcriber/watcher.py`** — Emails de transcription envoyes en Markdown brut
- **`skills/99-save_session/SKILL.md`** — Fix commande `find` qui bloquait le sandbox
- **`cli/bin/nc-bluewin`** — Nouveau CLI Python IMAP/SMTP pour l.marrocco@bluewin.ch (inbox, read, search, send, delete, move, bulk-delete, folders, count, mark-read/unread)
- **`cli/bin/nc-gmail`** — Nouveau CLI Python IMAP/SMTP pour lo.marrocco@gmail.com (meme interface)

### Nettoyage boite Bluewin
- **3470 → 20 mails** dans INBOX (uniquement factures/paiements a traiter)
- ~2500 spam/newsletters supprimes, ~1900 mails classes dans archives
- Nouvelle arborescence Archives/ : Finance, Sante, Admin, Famille, Tech, Musique, Achats (32 dossiers)
- Migration des anciens dossiers vers la nouvelle structure
- Log complet : `~/kdrive/Transfert_Claude/2026-03-27_bluewin_cleanup_log.md`

### Nettoyage boite Gmail
- **290 → 3 mails** (3 factures gardees : Google Workspace, Design.com, Anthropic)
- Factures forwardees sur l.marrocco@nowcode.ch via nc-outlook

### Decisions
- Markdown brut pour les mails de transcription — copier-coller plus pratique
- nc-bluewin/nc-gmail en Python (imaplib/smtplib natifs) — pas de dependances externes
- Gmail = boite secondaire (ecosysteme Google), Bluewin = boite perso principale
- INBOX = uniquement ce qui necessite une action (factures), tout le reste archive

### Composants lies
- `Projets/transcriber/` — watcher modifie
- `cli/bin/nc-outlook.js` — envoi de mails modifie
- `cli/bin/nc-bluewin` — nouveau
- `cli/bin/nc-gmail` — nouveau

---

## [2026-03-25] — Integration transcription audio longue (Telegram + kDrive)

### Modifications
- **`orchestrator.py`** — Ajout handler `filters.AUDIO` pour les fichiers audio envoyes via Telegram (enregistrements iPhone)
- Detection des fichiers audio dans `agentic_document()` — route automatiquement vers la transcription
- `agentic_audio()` + `_handle_audio_document()` — telecharge et transcrit via script externe `transcriber/transcribe.py`
- `_transcribe_long_audio()` — appel subprocess au transcriber, gere les gros fichiers
- `_send_transcription_email()` — envoi du resume par email via `nc-outlook` apres transcription

### Decisions
- Transcription deleguee a un script standalone (`Projets/transcriber/`) — decouplage, reutilisable
- Subprocess async (`run_in_executor`) pour ne pas bloquer le bot pendant la transcription
- Resume envoye en message Telegram + fichier .md joint + email automatique

### A faire
- Tester l'envoi d'un fichier audio via Telegram a NowBot
- Redemarrer le service : `sudo systemctl restart claude-telegram`

---

## [2026-03-25] — Verification post-coupure + filtre notifications email n8n

### Verifications
- **491/491 tests passes** — aucun impact de la coupure Claude
- **Service systemd** `claude-telegram.service` : actif et operationnel
- **Polling Telegram** : fonctionnel (getUpdates toutes les 10s)

### Modifications
- **Workflow n8n "Email → Telegram + To Do"** (`QdRmIHPMuWhDBse2`) — Ajout noeud IF "Pas envoye par moi" entre le trigger Outlook et les actions
  - Condition 1 : `from` != `l.marrocco@nowcode.ch`
  - Condition 2 : `from` n'est pas vide/null (Outlook retourne `from: null` pour les mails envoyes par soi-meme)

### Decisions
- Filtre double condition — le trigger Outlook renvoie `from` comme string, objet ou null selon le contexte. Le filtre couvre les 3 cas.

### A faire
- Tester le filtre en envoyant un mail depuis Outlook
- Si le filtre ne couvre pas tous les cas, envisager de filtrer cote trigger (dossier Inbox uniquement)

---

## [2026-03-24] — Fix images et config voix NowBot

### Modifications
- **`src/bot/orchestrator.py`** (`agentic_photo`) — Corrige le traitement des photos : sauvegarde l'image sur disque et demande a Claude de la lire via le tool Read (vision), au lieu d'envoyer un prompt texte sans image
- **`src/bot/handlers/message.py`** (`handle_photo`) — Meme correction pour le mode classique, avec nettoyage du fichier temp dans un bloc `finally`
- **`.env`** — Ajout `OPENAI_API_KEY`, changement `VOICE_PROVIDER=openai`
- **Dependances** — `poetry install --extras voice` pour installer mistralai + openai

### Decisions
- Approche fichier sur disque + Read tool plutot que multimodal SDK — plus simple, compatible avec l'architecture actuelle
- OpenAI Whisper pour la voix plutot que Mistral — Lorys a un compte OpenAI, pas de cle Mistral

### n8n
- **Workflow "Rappel evenements 15min"** — Ajout deduplication via `staticData` pour eviter les rappels en boucle (meme event rappele 2-3 fois)
- **Workflow "Email → Telegram + To Do"** — Passage `parse_mode` Markdown → HTML, tentative fix champ expediteur (`from` vs `sender`)
- **Les deux workflows sont desactives** temporairement — trop de spam, a reprendre

### A faire
- **n8n "Email → Telegram"** : identifier le bon champ pour l'expediteur, corriger et reactiver
- **n8n "Rappel 15min"** : retester la deduplication et reactiver
- Tester la creation de contact Outlook apres extraction de carte de visite (flux complet)
- Envisager le passage au format multimodal natif du SDK si `query()` supporte les content blocks image a l'avenir

---

## [2026-03-23] — NowBot assistant polyvalent + consolidation

### Modifications
- **System prompt enrichi** : NowBot se presente comme assistant IA polyvalent (culture generale, redaction, traduction, brainstorming) en plus des outils techniques
- **Sauvegarde notes vocales** : fichiers .ogg sauvegardes dans `voice_notes/`, copiables vers kDrive sur demande
- **Scan cartes de visite** : photo → extraction infos → creation contact Outlook automatique via MCP
- **Creation de projets** : NowBot peut lancer le skill `/02-project-init` sur demande
- **Signature email** : deux signatures HTML (NowBot autonome / Lorys au nom de), sans couleurs forcees (compatible dark/light mode)
- **Gestion erreurs MCP** : NowBot ne montre plus de details techniques (tokens, URLs) en cas d'erreur
- **Verbose level 0** : reponses finales uniquement, plus de reflexions intermediaires
- **Activation MCP** : Outlook + Odoo actives dans le `.env` (`ENABLE_MCP=true`, `DISABLE_TOOL_VALIDATION=true`)
- **MCP send.js** : `contentType` force HTML + champ `from` (NowCode Sarl)
- **Consolidation repertoires** : code copie de `claude-code-telegram/` dans `Assistant-NowBot/`, symlink cree, ancien dossier supprime
- **n8n** : footer "sent automatically with n8n" desactive sur 4 workflows, template "De:" corrige avec fallback sender
- **Documentation** : CLAUDE.md, README.md, bot-telegram.md, CLAUDE_global.md mis a jour
- **Tests** : 3 tests adaptes, 491 tests OK

### Decisions
- Un seul repertoire `Projets/Assistant-NowBot/` pour tout centraliser (code + docs + config)
- Symlink `~/projects/claude-code-telegram` → `Assistant-NowBot/` pour compatibilite systemd
- Emails HTML sans couleurs forcees pour compatibilite dark/light mode
- Deux signatures email distinctes selon le contexte d'envoi
- Token Outlook rafraichi par cron existant (toutes les 20 min)

### A faire
- Tester rendu email apres patch send.js (wrapper HTML + from)
- Verifier disparition footer n8n sur prochain mail recu
- Tester scan carte de visite → creation contact Outlook
- Tester creation de projet via NowBot

---

## [Unreleased]

## [1.5.0] - 2026-03-04

### Added
- **Voice Message Transcription**: Send voice messages for automatic transcription and Claude processing. Dual provider support: Mistral Voxtral (default) and OpenAI Whisper (#106)
- **`/restart` command**: Restart bot process from Telegram, plus `set_my_commands` timing fix for reliable command registration on startup (#112)
- **Streaming partial responses**: Stream Claude's output in real-time via Telegram `sendMessageDraft` API. Enable with `ENABLE_STREAM_DRAFTS=true` (#123)

### Fixed
- **`/actions` crash**: Corrected `SessionModel` constructor argument in `get_suggestions` (#125, closes #119)
- **Model config ignored**: `claude_model` setting now passed to SDK `ClaudeAgentOptions`. Default deferred to CLI instead of hardcoded sonnet (#121)

### Documentation
- Linux `aiolimiter` DBus installation workaround (#124)

## [1.4.0] - 2026-02-27

### Added
- **Outbound image support**: Claude can now auto-detect and send images to Telegram, plus MCP `send_image_to_user` tool (#99)
- **CLAUDE.md loading**: Project-level CLAUDE.md files are loaded from the working directory and appended to the system prompt
- **Configurable reply quoting**: `REPLY_QUOTE` setting controls message quoting behavior, centralized via PTB Defaults (#111)
- **`max_budget_usd` cost cap**: Per-request cost limit passed to SDK via `ClaudeAgentOptions` (#95)
- **`Skill` and `AskUserQuestion`** added to default allowed tools (#85, #87)
- **Documentation site**: Docs index and README linking (#92)

### Changed
- **ToolMonitor replaced with SDK `can_use_tool` callback**: Security validation now uses the native SDK hook instead of a custom wrapper. `SecurityValidator` wired directly into `ClaudeAgentOptions.can_use_tool` (#62)
- **`DISABLE_TOOL_VALIDATION=true`** now passes `allowed_tools=None` to the SDK, fully bypassing tool name validation
- **Phase 5 cleanup**: `src/claude/` reduced from 2,774 to 1,316 lines (#96)
- **PTB `AIORateLimiter`** replaces manual sync-local `RetryAfter` retry (#86)
- **Project thread sync throttling**: Configurable `PROJECT_THREADS_SYNC_ACTION_INTERVAL_SECONDS` to avoid Telegram API rate limits (#84)
- **GitHub Actions upgraded** to latest versions for Node 24 compatibility (#67, #68)

### Fixed
- **Empty `CLAUDE_CLI_PATH` causing Permission denied**: Empty string coerced to `None` so SDK auto-discovers the CLI
- **Session resume failing** with generic exit code 1 (#94)
- **Progress message deletion crash**: Bot no longer stops mid-response when progress message deletion fails (#107)
- **General topic routing**: Messages in the General topic of forum supergroups now route correctly (#110)
- **Session ownership enforcement**: `load_session` and `get_or_create_session` now validate ownership (#83)
- **Bash boundary enforcement**: `cd` and chained commands checked against directory boundary (#69)
- **Handler robustness**: Potential `UnboundLocalError` resolved in message handlers (#66)
- **Claude Code internal paths**: `~/.claude/plans/` and `todos/` allowed in tool validation (#89)
- **`Topic_not_modified` treated as success** in topic sync instead of raising an error
- **Test fixes**: `is_forum=False` set on MagicMock chats to prevent test failures (#110)

### Previously Added
- **Agentic Mode** (default interaction model):
  - `MessageOrchestrator` routes messages to agentic (3 commands) or classic (13 commands) handlers based on `AGENTIC_MODE` setting
  - Natural language conversation with Claude -- no terminal commands needed
  - Automatic session persistence per user/project directory
- **Event-Driven Platform**:
  - `EventBus` -- async pub/sub system with typed event subscriptions (UserMessage, Webhook, Scheduled, AgentResponse)
  - `AgentHandler` -- bridges events to `ClaudeIntegration.run_command()` for webhook and scheduled event processing
  - `EventSecurityMiddleware` -- validates events before handler processing
- **Webhook API Server** (FastAPI):
  - `POST /webhooks/{provider}` endpoint for GitHub, Notion, and generic providers
  - GitHub HMAC-SHA256 signature verification
  - Generic Bearer token authentication
  - Atomic deduplication via `webhook_events` table
  - Health check at `GET /health`
- **Job Scheduler** (APScheduler):
  - Cron-based job scheduling with persistent storage in `scheduled_jobs` table
  - Jobs publish `ScheduledEvent` to event bus on trigger
  - Add, remove, and list jobs programmatically
- **Notification Service**:
  - Subscribes to `AgentResponseEvent` for Telegram delivery
  - Per-chat rate limiting (1 msg/sec) to respect Telegram limits
  - Message splitting at 4096 char boundary
  - Broadcast to configurable default chat IDs
- **Database Migration 3**: `scheduled_jobs` and `webhook_events` tables, WAL mode enabled
- **Automatic Session Resumption**: Sessions are now automatically resumed per user+directory
  - SDK integration passes `resume` parameter to Claude Code for real session continuity
  - Session IDs extracted from Claude's `ResultMessage` instead of generated locally
  - `/cd` looks up and resumes existing sessions for the target directory
  - Auto-resume from SQLite database survives bot restarts
  - Graceful fallback to fresh session when resume fails
  - `/new` and `/end` are the only ways to explicitly clear session context

### Recently Completed

#### Storage Layer Implementation (TODO-6) - 2025-06-06
- **SQLite Database with Complete Schema**:
  - 7 core tables: users, sessions, messages, tool_usage, audit_log, user_tokens, cost_tracking
  - Foreign key relationships and proper indexing for performance
  - Migration system with schema versioning and automatic upgrades
  - Connection pooling for efficient database resource management
- **Repository Pattern Data Access Layer**:
  - UserRepository, SessionRepository, MessageRepository, ToolUsageRepository
  - AuditLogRepository, CostTrackingRepository, AnalyticsRepository
- **Persistent Session Management**:
  - SQLiteSessionStorage replacing in-memory storage
  - Session persistence across bot restarts and deployments
- **Analytics and Reporting System**:
  - User dashboards with usage statistics and cost tracking
  - Admin dashboards with system-wide analytics

#### Telegram Bot Core (TODO-4) - 2025-06-06
- Complete Telegram bot with command routing, message parsing, inline keyboards
- Navigation commands: /cd, /ls, /pwd for directory management
- Session commands: /new, /continue, /status for Claude sessions
- File upload support, progress indicators, response formatting

#### Claude Code Integration (TODO-5) - 2025-06-06
- Async process execution with timeout handling
- Session state management and cross-conversation continuity
- Streaming JSON output parsing, tool call extraction
- Cost tracking and usage monitoring

#### Authentication & Security Framework (TODO-3) - 2025-06-05
- Multi-provider authentication (whitelist + token)
- Rate limiting with token bucket algorithm
- Input validation, path traversal prevention
- Security audit logging with risk assessment
- Bot middleware framework (auth, rate limit, security, burst protection)

## [0.1.0] - 2025-06-05

### Added

#### Project Foundation (TODO-1)
- Complete project structure with Poetry dependency management
- Exception hierarchy, structured logging, testing framework
- Code quality tools: Black, isort, flake8, mypy with strict settings

#### Configuration System (TODO-2)
- Pydantic Settings v2 with environment variable loading
- Environment-specific overrides (development, testing, production)
- Feature flags system for dynamic functionality control
- Comprehensive validation with cross-field dependencies

## Development Status

- **TODO-1**: Project Structure & Core Setup -- Complete
- **TODO-2**: Configuration Management -- Complete
- **TODO-3**: Authentication & Security Framework -- Complete
- **TODO-4**: Telegram Bot Core -- Complete
- **TODO-5**: Claude Code Integration -- Complete
- **TODO-6**: Storage & Persistence -- Complete
- **TODO-7**: Advanced Features -- Complete (agentic platform, webhooks, scheduler, notifications)
- **TODO-8**: Complete Testing Suite -- In progress
- **TODO-9**: Deployment & Documentation -- In progress

# Pieges connus

Problemes deja rencontres et leurs solutions. A consulter en priorite en cas de dysfonctionnement.

## Bot Telegram

| Piege | Symptome | Solution |
|---|---|---|
| `CLAUDECODE=` absent du service | Erreur "nested session" au demarrage | Ajouter `Environment=CLAUDECODE=` dans le fichier service systemd |
| `DISABLE_TOOL_VALIDATION` absent | Les outils MCP sont bloques silencieusement | Ajouter `DISABLE_TOOL_VALIDATION=true` dans `.env` |
| `ENABLE_MCP` absent | MCP servers non lances | Ajouter `ENABLE_MCP=true` et `MCP_CONFIG_PATH` dans `.env` |

## Outlook / Azure

| Piege | Symptome | Solution |
|---|---|---|
| Token en camelCase | MCP ignore `accessToken` | Les cles doivent etre en snake_case : `access_token` |
| `expires_at` manquant | MCP considere le token comme expire immediatement | Toujours inclure `expires_at` en millisecondes |
| Cron refresh avec `client_secret` | Refuse en mode public client | Ne pas envoyer `client_secret` dans la requete de refresh |
| `$select` avec virgules encodees | Requetes Graph API echouent | `graph-api.js` du MCP patche pour ne pas encoder les virgules |
| Refresh token expire | Plus aucun acces Outlook | Relancer `python3 ~/scripts/outlook-device-auth.py` |

## Odoo

| Piege | Symptome | Solution |
|---|---|---|
| `ODOO_USER` manquant | YOLO mode refuse de demarrer | Ajouter `ODOO_USER=l.marrocco@nowcode.ch` |
| Nom DB Odoo.sh change | Connexion refusee | Trouver le nouveau nom via `/web/database/list` JSON-RPC |

## n8n

| Piege | Symptome | Solution |
|---|---|---|
| PostgreSQL pas healthy | n8n ne demarre pas | `docker compose restart postgres` puis `docker compose restart n8n` |
| Certificat SSL expire | Erreur HTTPS | Caddy renouvelle automatiquement, sinon `docker compose restart caddy` |

## General

| Piege | Symptome | Solution |
|---|---|---|
| Symlink `~/projects` casse | Bot ne trouve pas le workdir | Verifier : `ls -la ~/projects` -> `/mnt/data/projects` |
| Espace disque plein | Services plantent | Verifier `df -h /mnt/data`, nettoyer les logs/backups |

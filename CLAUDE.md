# NowBot — Assistant IA unifie

## Contexte

Bot Telegram `@Nowcode_bot` pour NowCode Sarl — acces a Claude Code, Microsoft 365 et Odoo ERP en langage naturel.
Deploye sur le VPS NowCode (`ssh nowcode-vps`).

## Architecture

- **Bot** : `~/projects/claude-code-telegram/` (Python 3.12, Poetry, claude-agent-sdk)
- **MCP Outlook** : `/usr/lib/node_modules/outlook-mcp/` — Microsoft 365
- **MCP Odoo** : `~/.local/bin/mcp-server-odoo` — Odoo.sh ERP
- **n8n** : `~/n8n/` (Docker) — workflows proactifs
- **Config MCP** : `~/.claude/mcp.json`
- **Service** : `sudo systemctl restart claude-telegram`

## Objectif du projet

Ce dossier (`Projets/Assistant-NowBot/`) contient la documentation, les scripts de maintenance et la configuration de reference de NowBot. Le code source du bot est dans `~/projects/claude-code-telegram/`.

L'objectif est de reprendre le projet pour le remettre pleinement operationnel avec toutes les integrations (MCP Outlook, MCP Odoo, vocal, n8n).

## Conventions

- Langue du code : anglais
- Documentation : francais
- Secrets : jamais dans le code — references par `<placeholder>` dans la doc

# Assistant NowBot

Bot Telegram IA unifie pour NowCode Sarl — acces a Claude Code, Microsoft 365 et Odoo ERP en langage naturel.

## Statut actuel

- **Bot Telegram** : `@Nowcode_bot` — actif, service systemd `claude-telegram`
- **n8n** : actif sur `https://n8n.nowcode.ch` (Docker)
- **MCP Outlook** : connecte via OAuth2 (Azure AD)
- **MCP Odoo** : connecte en lecture seule (YOLO read)

## Architecture

```
Telegram (voix/texte)
    |
    v
Bot Python (claude-code-telegram, Poetry)
    |
    v
Claude Agent SDK
    |
    +--> MCP Outlook (mail, calendrier, taches, contacts, Teams)
    +--> MCP Odoo (ERP, contacts, factures, devis, CRM)
    +--> Outils Claude (Read, Write, Bash, Grep, etc.)
    |
    v
Reponse texte (+vocal si demande) -> Telegram

n8n (Docker + Caddy + PostgreSQL)
    |
    +--> Workflow : Email -> Telegram + To Do
    +--> Workflow : Briefing matinal 8h
    +--> Workflow : Rappel evenements 15min
```

## Composants

| Composant | Emplacement VPS | Role |
|---|---|---|
| Bot Telegram | `~/projects/claude-code-telegram/` | Interface Telegram + orchestration |
| MCP Outlook | `/usr/lib/node_modules/outlook-mcp/` (v2.4.2) | Acces Microsoft 365 |
| MCP Odoo | `~/.local/bin/mcp-server-odoo` (v0.5.0) | Acces Odoo.sh ERP |
| n8n | `~/n8n/` (Docker) | Workflows proactifs |
| Config MCP | `~/.claude/mcp.json` | Definition des serveurs MCP |
| Tokens Outlook | `~/.outlook-mcp-tokens.json` | Tokens OAuth2 Microsoft |
| Scripts | `~/scripts/` | Maintenance tokens, device auth |

## Documentation

- [Infrastructure VPS](docs/infrastructure.md)
- [Architecture detaillee](docs/architecture.md)
- [Configuration](docs/configuration.md)
- [Microsoft Azure / Outlook](docs/azure-outlook.md)
- [Odoo ERP](docs/odoo.md)
- [n8n Workflows](docs/n8n.md)
- [Bot Telegram](docs/bot-telegram.md)
- [Maintenance et operations](docs/maintenance.md)
- [Pieges connus](docs/pieges-connus.md)

## Fichiers de reference

- `config/CLAUDE_global.md` — System prompt du bot (personnalite NowBot)
- `scripts/outlook-token-check.sh` — Cron de refresh token Outlook
- `scripts/outlook-device-auth.py` — Re-authentification manuelle Azure

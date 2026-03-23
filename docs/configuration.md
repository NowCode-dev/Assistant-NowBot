# Configuration

## Fichiers de configuration

| Fichier | Emplacement VPS | Role |
|---|---|---|
| `.env` bot | `~/projects/claude-code-telegram/.env` | Config du bot (tokens, features, MCP) |
| `mcp.json` | `~/.claude/mcp.json` | Definition des serveurs MCP (Outlook + Odoo) |
| Tokens OAuth | `~/.outlook-mcp-tokens.json` | Tokens OAuth2 Microsoft (snake_case + expires_at) |
| Service systemd | `/etc/systemd/system/claude-telegram.service` | Service bot |
| Docker compose | `~/n8n/docker-compose.yml` | Stack n8n |
| n8n env | `~/n8n/.env` | Config n8n |
| Crontab | `crontab -l` | Refresh token Outlook + backup |

## Configuration du bot (.env)

### Variables actuelles en production

```bash
# Telegram
TELEGRAM_BOT_TOKEN=<token @Nowcode_bot>
TELEGRAM_BOT_USERNAME=Nowcode_bot
APPROVED_DIRECTORY=/mnt/data/projects

# Securite
ALLOWED_USERS=5336039918   # Lorys uniquement

# Claude
USE_SDK=true
ANTHROPIC_API_KEY=          # Vide = utilise auth CLI
CLAUDE_CLI_PATH=/home/lorys/.local/bin/claude
CLAUDE_MAX_TURNS=10
CLAUDE_TIMEOUT_SECONDS=300

# Storage
DATABASE_URL=sqlite:///data/bot.db

# Environnement
LOG_LEVEL=INFO
ENVIRONMENT=production
DEBUG=false
```

### Variables additionnelles prevues (a reactiver)

```bash
# MCP
ENABLE_MCP=true
MCP_CONFIG_PATH=/home/lorys/.claude/mcp.json
DISABLE_TOOL_VALIDATION=true        # Obligatoire pour les outils MCP

# Comportement
VERBOSE_LEVEL=0                     # Reponse finale uniquement

# Vocal
ENABLE_VOICE_MESSAGES=true
VOICE_PROVIDER=openai
ENABLE_VOICE_REPLY=true             # TTS conditionnel (sur demande)
```

## Config MCP (`~/.claude/mcp.json`)

```json
{
  "mcpServers": {
    "outlook": {
      "command": "node",
      "args": ["/usr/lib/node_modules/outlook-mcp/index.js"],
      "env": {
        "MS_CLIENT_ID": "<Azure App Client ID>",
        "MS_CLIENT_SECRET": "<Azure App Secret>",
        "MS_TOKEN_ENDPOINT": "https://login.microsoftonline.com/<TENANT_ID>/oauth2/v2.0/token",
        "AZURE_CLIENT_ID": "<meme que MS_CLIENT_ID>",
        "AZURE_TENANT_ID": "<Tenant ID>",
        "AZURE_CLIENT_SECRET": "<meme que MS_CLIENT_SECRET>"
      }
    },
    "odoo": {
      "command": "/home/lorys/.local/bin/mcp-server-odoo",
      "env": {
        "ODOO_URL": "https://nowcode.odoo.com",
        "ODOO_DB": "<nom DB Odoo.sh>",
        "ODOO_API_KEY": "<API key Odoo>",
        "ODOO_LOCALE": "fr_FR",
        "ODOO_YOLO": "read",
        "ODOO_USER": "l.marrocco@nowcode.ch"
      }
    }
  }
}
```

## Service systemd

```ini
[Unit]
Description=Claude Code Telegram Bot
After=network.target

[Service]
Type=simple
User=lorys
Group=lorys
WorkingDirectory=/home/lorys/projects/claude-code-telegram
ExecStart=/home/lorys/.local/bin/poetry run claude-telegram-bot
Restart=always
RestartSec=5
Environment=CLAUDECODE=
Environment=PATH=/usr/local/bin:/usr/bin:/home/lorys/.local/bin

[Install]
WantedBy=multi-user.target
```

**IMPORTANT** : `Environment=CLAUDECODE=` est obligatoire pour eviter l'erreur "nested session" quand Claude Code est lance par le bot.

## Crontab

```cron
# Backup hebdomadaire
0 2 * * 0 /home/lorys/backup.sh >> /tmp/backup_cron.log 2>&1

# Refresh token Outlook toutes les 20 min
*/20 * * * * /home/lorys/scripts/outlook-token-check.sh >> /dev/null 2>&1
```

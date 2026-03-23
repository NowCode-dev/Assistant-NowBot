# Architecture detaillee

## Vue d'ensemble

NowBot est un assistant IA accessible via Telegram qui combine :
- **Claude Code** (via claude-agent-sdk) pour le raisonnement et les actions
- **MCP Outlook** pour l'acces Microsoft 365 (mail, calendrier, taches, contacts, Teams)
- **MCP Odoo** pour l'acces ERP (CRM, ventes, achats, facturation)
- **n8n** pour les workflows proactifs (notifications, briefings)

## Flux de donnees

### Mode agentic (par defaut)

```
User Message -> Telegram -> Security middleware (group -3) -> Auth middleware (group -2)
-> Rate limit (group -1) -> MessageOrchestrator.agentic_text() (group 10)
-> ClaudeIntegration.run_command() -> Claude Agent SDK
-> Response parsed -> SQLite -> Telegram
```

### Triggers externes (webhooks, scheduler)

```
Webhook POST /webhooks/{provider} -> Signature verification -> Deduplication
-> WebhookEvent -> EventBus -> AgentHandler -> ClaudeIntegration
-> AgentResponseEvent -> NotificationService -> Telegram
```

### Workflows n8n

```
Cron/Polling -> n8n workflow -> API Microsoft Graph / Telegram Bot API
-> Notification Telegram
```

## Stack technique

| Couche | Technologie |
|---|---|
| Bot Telegram | Python 3.12, python-telegram-bot, Poetry |
| IA | Claude Agent SDK (claude-agent-sdk) |
| MCP Outlook | Node.js, outlook-mcp v2.4.2 |
| MCP Odoo | Python, mcp-server-odoo v0.5.0 |
| Workflows | n8n (Docker), PostgreSQL 16 |
| Reverse proxy | Caddy 2 (auto-HTTPS) |
| Base de donnees bot | SQLite (aiosqlite) |
| OS | Ubuntu 24.04 LTS (VPS nowcode-vps) |
| Acces distant | Tailscale |

## Repertoires cles du bot

```
src/
  config/        -- Pydantic Settings v2, feature flags, YAML project loader
  bot/
    handlers/    -- Commandes Telegram (classic mode + project threads)
    middleware/  -- Auth, rate limit, security validation
    features/    -- Git, fichiers, quick actions, session export, voice
    orchestrator.py -- Routes agentic/classic, project-topic routing
  claude/        -- Facade SDK, session management, tool monitoring
  projects/      -- Multi-project: registry YAML, thread manager
  storage/       -- SQLite, repository pattern (users, sessions, messages, etc.)
  security/      -- Auth multi-provider, validators, rate limiter, audit
  events/        -- EventBus async pub/sub, AgentHandler
  api/           -- FastAPI webhook server
  scheduler/     -- APScheduler cron jobs
  notifications/ -- Rate-limited Telegram delivery
```

## Modele de securite

5 couches de defense :
1. **Authentication** : whitelist Telegram user IDs + token optionnel
2. **Directory isolation** : APPROVED_DIRECTORY + prevention path traversal
3. **Input validation** : bloque `..`, `;`, `&&`, `$()`, etc.
4. **Rate limiting** : token bucket par utilisateur
5. **Audit logging** : journal de toutes les operations

## Injection de dependances

Les handlers accedent aux dependances via `context.bot_data` :
```python
context.bot_data["auth_manager"]
context.bot_data["claude_integration"]
context.bot_data["storage"]
context.bot_data["security_validator"]
```

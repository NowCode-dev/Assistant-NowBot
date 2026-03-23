# n8n Workflows

## Infrastructure

- **URL** : `https://n8n.nowcode.ch`
- **Stack** : Docker Compose (n8n + PostgreSQL 16 + Caddy 2)
- **Emplacement** : `~/n8n/`
- **Timezone** : Europe/Zurich

### Docker Compose

3 services :
- **caddy** : Reverse proxy HTTPS automatique (Let's Encrypt)
- **n8n** : Moteur de workflows
- **postgres** : Base de donnees des workflows et credentials

### Caddy

```
n8n.nowcode.ch {
    reverse_proxy n8n:5678 {
        flush_interval -1
    }
}
```

## Workflows actifs

| Workflow | ID n8n | Role | Frequence |
|---|---|---|---|
| Email -> Telegram + To Do | `QdRmIHPMuWhDBse2` | Notification nouveaux emails | Polling 1 min |
| Briefing matinal | `Ibe8NW3qRXGiEq6u` | Resume emails + events + taches | Cron 8h |
| Rappel evenements | `PFUaaEQPrvq8e4U1` | Alerte 15 min avant rdv | Polling 5 min |

## Workflows desactives

Ces workflows ont ete desactives car redondants avec l'architecture unifiee (MCP direct) :

| Workflow | ID n8n | Role |
|---|---|---|
| Assistant M365 - Telegram | `hcQPQHow9rNH0iA6` | Ancien assistant M365 |
| Telegram M365 Commands | `3L5PKLWKaod1FUJB` | Anciennes commandes M365 |

## Commandes

```bash
# Redemarrer n8n
cd ~/n8n && docker compose restart n8n

# Logs n8n
cd ~/n8n && docker compose logs -f n8n

# Mise a jour n8n
cd ~/n8n && docker compose pull && docker compose up -d

# Statut
cd ~/n8n && docker compose ps
```

## Configuration n8n (.env)

```bash
N8N_HOST=n8n.nowcode.ch
N8N_PROTOCOL=https
N8N_PORT=5678
WEBHOOK_URL=https://n8n.nowcode.ch/
GENERIC_TIMEZONE=Europe/Zurich
EXECUTIONS_DATA_PRUNE=true
EXECUTIONS_DATA_MAX_AGE=168   # 7 jours
```

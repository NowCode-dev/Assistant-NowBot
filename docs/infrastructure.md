# Infrastructure VPS

## Serveur

- **Fournisseur** : Infomaniak VPS Cloud
- **Hostname** : nowcode-vps
- **OS** : Ubuntu 24.04 LTS
- **Specs** : 4 vCPU / 12 GB RAM / 250 GB NVMe
- **Datacenter** : Geneve, Suisse (conforme nLPD)
- **Tailscale IP** : 100.82.246.10
- **Cout** : ~136 CHF/mois (VPS 46.35 + Claude Max 90)

## Acces

- **SSH** : via Tailscale uniquement (cle SSH, pas de password)
- **Securite** : UFW firewall + Fail2Ban
- **Utilisateur** : `lorys` (pas de root pour Claude Code)

## Stockage

- **Projets** : `/mnt/data/projects/` (symlink `~/projects`)
- **Backups** : `/mnt/data/backups/` + offsite via `rclone copy`
- **Transferts Mac -> VPS** : scp via Tailscale vers `~/inbox/`

## Sessions tmux

| Session | Usage |
|---|---|
| `dev` | Developpement |
| `assistant` | Bot NowBot |
| `projects` | Projets divers |

## Services actifs

| Service | Type | Commande |
|---|---|---|
| claude-telegram | systemd | `sudo systemctl restart claude-telegram` |
| n8n | Docker Compose | `cd ~/n8n && docker compose restart n8n` |
| caddy | Docker Compose | Reverse proxy HTTPS pour n8n |
| postgres | Docker Compose | DB pour n8n |

## Cron jobs

```cron
# Backup hebdomadaire (dimanche 2h)
0 2 * * 0 /home/lorys/backup.sh

# Refresh token Outlook (toutes les 20 min)
*/20 * * * * /home/lorys/scripts/outlook-token-check.sh
```

## Comptes externes

| Service | Identifiant | Usage |
|---|---|---|
| GitHub | Nowcode-dev | Repos projets |
| Azure AD | NowCode Claude MCP (app) | OAuth2 Outlook |
| Azure AD | n8n NowCode (app) | OAuth2 n8n workflows |
| Odoo.sh | nowcode.odoo.com | ERP |
| Infomaniak | FTP av1rpi_marrocco | Hebergement web |
| Telegram | @Nowcode_bot | Bot assistant |

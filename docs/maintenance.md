# Maintenance et operations

## Commandes quotidiennes

### Bot Telegram

```bash
# Statut
sudo systemctl status claude-telegram

# Redemarrer
sudo systemctl restart claude-telegram

# Logs live
journalctl -u claude-telegram -f

# Logs recents (50 lignes)
journalctl -u claude-telegram -n 50
```

### n8n

```bash
# Statut
cd ~/n8n && docker compose ps

# Redemarrer
cd ~/n8n && docker compose restart n8n

# Logs
cd ~/n8n && docker compose logs -f n8n

# Mise a jour
cd ~/n8n && docker compose pull && docker compose up -d
```

### Token Outlook

```bash
# Verifier le statut du token
cat ~/.outlook-mcp-health.log | tail -5

# Verifier si une alerte est active
cat ~/.outlook-mcp-alert 2>/dev/null

# Forcer un refresh
~/scripts/outlook-token-check.sh

# Re-authentification complete (si refresh token expire)
python3 ~/scripts/outlook-device-auth.py
# Puis ouvrir https://login.microsoft.com/device et entrer le code
```

## Backups

- **Cron** : `0 2 * * 0` (dimanche 2h du matin)
- **Script** : `~/backup.sh`
- **Logs** : `/tmp/backup_cron.log`

## Mise a jour du bot

```bash
cd ~/projects/claude-code-telegram
git pull
poetry install
sudo systemctl restart claude-telegram
```

## Mise a jour MCP Outlook

> ⚠️ **NE PAS** faire `npm update -g outlook-mcp` : on utilise un **fork vendorise**
> (`vendor/outlook-mcp/`, version `2.4.2-nowcode.1`) qui corrige le bug de recherche
> mail. Un `update` depuis npm ecraserait le fork et reintroduirait le bug.
> Procedure de mise a jour du fork : voir `vendor/outlook-mcp/FORK.md`.

```bash
# Installer / mettre a jour depuis le fork vendorise (sur le VPS)
cd ~/assistant-bot
sudo npm install -g ./vendor/outlook-mcp
sudo systemctl restart assistant.service
```

## Mise a jour MCP Odoo

```bash
pip install --upgrade mcp-server-odoo
sudo systemctl restart claude-telegram
```

## Monitoring

### Verifications a faire regulierement

1. **Bot actif** : `sudo systemctl is-active claude-telegram`
2. **n8n actif** : `cd ~/n8n && docker compose ps`
3. **Token Outlook** : `cat ~/.outlook-mcp-health.log | tail -1`
4. **Espace disque** : `df -h /mnt/data`
5. **Logs d'erreur** : `journalctl -u claude-telegram -p err --since "1 hour ago"`

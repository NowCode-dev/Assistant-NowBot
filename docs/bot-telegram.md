# Bot Telegram

## Identite

- **Username** : `@Nowcode_bot`
- **Repo source** : `https://github.com/RichardAtCT/claude-code-telegram.git` (fork/upstream)
- **Emplacement VPS** : `~/projects/claude-code-telegram/`
- **Version** : v1.5.0 (derniere en date du 2026-03-23)
- **Python** : 3.12, gere par Poetry

## Mode de fonctionnement

### Mode agentic (defaut, `AGENTIC_MODE=true`)

Conversation naturelle avec Claude — pas besoin de commandes.

Commandes disponibles :
- `/start` — Demarrer le bot
- `/new` — Nouvelle session (reset contexte)
- `/status` — Statut du bot et de la session
- `/verbose 0|1|2` — Niveau de verbosie
- `/repo` — Info sur le repo courant

### Mode classic (`AGENTIC_MODE=false`)

Interface terminal avec 13 commandes, inline keyboards, git status, etc.

## Vocal

- **STT** : OpenAI Whisper — transcrit les vocaux Telegram
- **TTS** : OpenAI TTS (voix nova, format opus) — repond en vocal sur demande
- **Triggers vocaux** : "reponds en vocal", "reponds-moi en vocal", "dis-le en vocal", "en vocal stp"
- **Code** : `src/bot/orchestrator.py` (methode `agentic_voice`)

## Service systemd

```bash
# Statut
sudo systemctl status claude-telegram

# Redemarrer
sudo systemctl restart claude-telegram

# Logs live
journalctl -u claude-telegram -f

# Logs recents
journalctl -u claude-telegram -n 100
```

Le service utilise `Environment=CLAUDECODE=` pour eviter l'erreur "nested session".

## Sessions

- Sessions auto-resume par user + directory
- Persistees dans SQLite (`data/bot.db`)
- Session ID provient de `ResultMessage` de Claude (pas genere localement)
- Timeout configurable via `SESSION_TIMEOUT_HOURS`

## Securite

- Seul l'utilisateur `5336039918` (Lorys) est autorise
- Directory isolation : `/mnt/data/projects`
- Rate limiting configurable
- Audit logging dans SQLite

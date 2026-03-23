#!/bin/bash
# Controle automatique du token Outlook MCP
# Verifie la validite du token et le rafraichit si necessaire
# NowCode Sarl - 2026-03-20

TOKEN_FILE="$HOME/.outlook-mcp-tokens.json"
LOG_FILE="$HOME/.outlook-mcp-health.log"
NOTIFY_FILE="$HOME/.outlook-mcp-alert"

log() {
  echo "[$(date '+%Y-%m-%d %H:%M:%S')] $1" >> "$LOG_FILE"
}

# Rotation du log (garder les 500 dernieres lignes)
if [ -f "$LOG_FILE" ] && [ "$(wc -l < "$LOG_FILE")" -gt 500 ]; then
  tail -200 "$LOG_FILE" > "$LOG_FILE.tmp" && mv "$LOG_FILE.tmp" "$LOG_FILE"
fi

# Verifier que le fichier token existe
if [ ! -f "$TOKEN_FILE" ]; then
  log "ERREUR: Fichier token absent ($TOKEN_FILE)"
  echo "$(date): Token Outlook absent - re-authentification requise" > "$NOTIFY_FILE"
  notify-send "Outlook MCP" "Token absent - re-authentification requise" 2>/dev/null
  exit 1
fi

# Lire les infos du token
TOKEN_DATA=$(python3 -c "
import json, sys, time
try:
    with open('$TOKEN_FILE') as f:
        d = json.load(f)
    expires_at = d.get('expires_at', 0)
    has_refresh = bool(d.get('refresh_token'))
    has_access = bool(d.get('access_token'))
    now = time.time() * 1000
    remaining_min = int((expires_at - now) / 60000)
    print(f'{has_access}|{has_refresh}|{remaining_min}|{expires_at}')
except Exception as e:
    print(f'ERROR|{e}')
" 2>&1)

if [[ "$TOKEN_DATA" == ERROR* ]]; then
  log "ERREUR: Impossible de lire le token: $TOKEN_DATA"
  echo "$(date): Token Outlook corrompu" > "$NOTIFY_FILE"
  exit 1
fi

IFS='|' read -r HAS_ACCESS HAS_REFRESH REMAINING_MIN EXPIRES_AT <<< "$TOKEN_DATA"

# Cas 1 : Pas de refresh token -> alerte critique
if [ "$HAS_REFRESH" = "False" ]; then
  log "CRITIQUE: Pas de refresh_token - re-authentification manuelle requise"
  echo "$(date): Pas de refresh token Outlook - lancer: mcp__outlook__authenticate" > "$NOTIFY_FILE"
  notify-send -u critical "Outlook MCP" "Pas de refresh token - re-authentification requise" 2>/dev/null
  exit 2
fi

# Cas 2 : Token encore valide > 10 min
if [ "$REMAINING_MIN" -gt 10 ] 2>/dev/null; then
  log "OK: Token valide encore ${REMAINING_MIN} min"
  # Supprimer l'alerte si elle existait
  rm -f "$NOTIFY_FILE"
  exit 0
fi

# Cas 3 : Token expire ou bientot expire -> tenter un refresh
log "REFRESH: Token expire dans ${REMAINING_MIN} min, tentative de refresh..."

# Extraire les infos necessaires pour le refresh via python3/json (fiable quel que soit le formatage JSON)
REFRESH_RESULT=$(python3 -c "
import json, urllib.request, urllib.parse, time, sys, os

with open('$TOKEN_FILE') as f:
    tokens = json.load(f)

with open(os.path.expanduser('~/.claude/mcp.json')) as f:
    mcp = json.load(f)

env = mcp['mcpServers']['outlook']['env']
client_id = env['MS_CLIENT_ID']
# client_secret removed - public client flow
token_endpoint = env['MS_TOKEN_ENDPOINT']

data = urllib.parse.urlencode({
    'client_id': client_id,

    'grant_type': 'refresh_token',
    'refresh_token': tokens['refresh_token'],
    'scope': 'offline_access User.Read Mail.Read Mail.Send Mail.ReadWrite Calendars.Read Calendars.ReadWrite Contacts.Read Contacts.ReadWrite Tasks.ReadWrite'
}).encode()

req = urllib.request.Request(token_endpoint, data=data, headers={
    'Content-Type': 'application/x-www-form-urlencoded'
})

try:
    with urllib.request.urlopen(req, timeout=30) as resp:
        body = json.loads(resp.read())

    if 'access_token' in body:
        new_tokens = {
            'token_type': body.get('token_type', 'Bearer'),
            'scope': body.get('scope', ''),
            'expires_in': body['expires_in'],
            'access_token': body['access_token'],
            'refresh_token': body.get('refresh_token', tokens['refresh_token']),
            'expires_at': int(time.time() * 1000) + (body['expires_in'] * 1000)
        }
        with open('$TOKEN_FILE', 'w') as f:
            json.dump(new_tokens, f, indent=2)
        remaining = body['expires_in'] // 60
        print(f'OK|Token refreshed, valide {remaining} min')
    else:
        print(f'FAIL|{body.get(\"error_description\", body.get(\"error\", \"unknown\"))}')
except urllib.error.HTTPError as e:
    err_body = e.read().decode()
    try:
        err_json = json.loads(err_body)
        print(f'FAIL|HTTP {e.code}: {err_json.get(\"error_description\", err_json.get(\"error\", err_body[:200]))}')
    except Exception:
        print(f'FAIL|HTTP {e.code}: {err_body[:200]}')
except Exception as e:
    print(f'FAIL|{e}')
" 2>&1)

IFS='|' read -r STATUS MSG <<< "$REFRESH_RESULT"

if [ "$STATUS" = "OK" ]; then
  log "REFRESH OK: $MSG"
  rm -f "$NOTIFY_FILE"
  exit 0
else
  log "REFRESH ECHEC: $MSG"
  echo "$(date): Refresh Outlook echoue - $MSG" > "$NOTIFY_FILE"
  notify-send -u critical "Outlook MCP" "Refresh echoue: $MSG" 2>/dev/null
  exit 3
fi

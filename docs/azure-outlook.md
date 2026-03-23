# Microsoft Azure / Outlook

## App Registration Azure

- **Nom** : NowCode Claude MCP
- **Tenant ID** : `55997c5f-3853-427e-8bdd-2bc57e41c7d9`
- **Client ID** : `1d3be81d-343e-4fd8-ab83-cae70729e811`
- **Type** : Public client + Confidential client (dual)
- **Portail** : Microsoft Entra ID > Inscriptions d'applications > NowCode Claude MCP

### Permissions API (Microsoft Graph)

- `offline_access`
- `User.Read`
- `Mail.Read`, `Mail.Send`, `Mail.ReadWrite`
- `Calendars.Read`, `Calendars.ReadWrite`
- `Contacts.Read`, `Contacts.ReadWrite`
- `Tasks.ReadWrite`

### Parametres importants Azure

- **Authentification > Parametres avances** : "Autoriser les flux de clients publics" = **Oui**
  (necessaire pour le device code flow utilise par le script de re-auth)

## Tokens OAuth2

### Fichier : `~/.outlook-mcp-tokens.json`

Format obligatoire :
```json
{
  "access_token": "eyJ...",
  "refresh_token": "1.ARA...",
  "expires_in": 3600,
  "token_type": "Bearer",
  "scope": "...",
  "expires_at": 1774176455000
}
```

**Regles critiques** :
- Cles en **snake_case** obligatoires (pas camelCase)
- `expires_at` en **millisecondes** (pas secondes)
- Le MCP ignore `accessToken` / `refreshToken` (camelCase)
- Sans `expires_at`, le MCP considere le token comme expire immediatement

### Refresh automatique

- **Cron** : `*/20 * * * *` via `~/scripts/outlook-token-check.sh`
- **Mode** : Public client (sans client_secret dans la requete de refresh)
- **Logs** : `~/.outlook-mcp-health.log`
- **Logique** :
  1. Verifie que le fichier token existe
  2. Lit expires_at et calcule le temps restant
  3. Si > 10 min : OK, rien a faire
  4. Si < 10 min ou expire : tente un refresh via MS token endpoint
  5. En cas d'echec : cree un fichier alerte `~/.outlook-mcp-alert`

### Re-authentification manuelle

Si le refresh token expire (90 jours d'inactivite) :

```bash
ssh nowcode-vps "python3 ~/scripts/outlook-device-auth.py"
```

Puis ouvrir https://login.microsoft.com/device et entrer le code affiche.

Le script :
1. Demande un device code a Azure
2. Affiche le code + URL
3. Poll le token endpoint en boucle
4. Sauvegarde les tokens dans `~/.outlook-mcp-tokens.json`

## MCP Outlook

- **Package** : `outlook-mcp` v2.4.2
- **Emplacement** : `/usr/lib/node_modules/outlook-mcp/`
- **Lance par** : Claude Agent SDK via config MCP
- **Patch** : `graph-api.js` patche pour ne pas encoder les virgules dans `$select`

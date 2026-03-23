# Odoo ERP

## Connexion

- **URL** : `https://nowcode.odoo.com` (Odoo.sh, v19)
- **Base de donnees** : `nowcode-dev-nowcode-odoo-sh-main-29965005`
- **Utilisateur** : `l.marrocco@nowcode.ch`
- **Mode** : YOLO read-only (lecture seule — pas de modification via le bot)

## MCP Odoo

- **Package** : `mcp-server-odoo` v0.5.0
- **Emplacement** : `~/.local/bin/mcp-server-odoo`
- **Lance par** : Claude Agent SDK via config MCP

### Variables d'environnement

```bash
ODOO_URL=https://nowcode.odoo.com
ODOO_DB=nowcode-dev-nowcode-odoo-sh-main-29965005
ODOO_API_KEY=<API key>
ODOO_LOCALE=fr_FR
ODOO_YOLO=read
ODOO_USER=l.marrocco@nowcode.ch
```

## Fonctionnalites accessibles

Via le MCP, Claude peut :
- Lire les contacts et partenaires
- Consulter les factures et devis
- Acceder au CRM (leads, opportunites)
- Lire les projets et taches
- Consulter les produits et stocks

## Trouver le nom de la DB Odoo.sh

Si le nom de la base change (nouveau deploiement) :
```bash
curl -s -X POST https://nowcode.odoo.com/web/database/list \
  -H "Content-Type: application/json" \
  -d '{"jsonrpc":"2.0","method":"call","params":{}}' | python3 -m json.tool
```

## Pieges

- `ODOO_USER` est **obligatoire** meme en mode YOLO — sans lui, le serveur refuse de demarrer
- Le nom de la DB Odoo.sh est long et change a chaque nouveau branch/deploiement

/**
 * Recherche d'emails — fork NowCode (outlook-mcp v2.4.2-nowcode.1)
 *
 * CORRECTIF MAJEUR vs amont :
 * Microsoft Graph interdit de combiner `$search` avec `$orderby` OU `$filter`
 * (HTTP 400 : "The query parameter '$orderBy' is not supported with '$search'").
 * L'implementation d'origine collait systematiquement `$orderby` a chaque
 * requete `$search` -> 400 -> repli SILENCIEUX sur "les mails recents".
 * Resultat : tous les filtres (expediteur, sujet, mot-cle) etaient ignores et
 * l'outil renvoyait toujours les derniers mails en les faisant passer pour
 * des resultats. C'est le bug remonte par l'utilisateur.
 *
 * Strategie ici :
 *  - Mode TEXTE (query/from/to/subject) : `$search` KQL SEUL (ni $orderby, ni
 *    $filter). Les contraintes structurees (date, piece jointe, non-lu) sont
 *    appliquees COTE CLIENT sur le jeu de resultats.
 *  - Mode FILTRE (date/piece jointe/non-lu, sans texte) : `$filter` + `$orderby`
 *    (combinaison autorisee), traitement cote serveur.
 *  - Aucun critere : derniers mails, mais annonce explicitement.
 *  - AUCUN repli silencieux : 0 resultat => message explicite ; erreur => remontee.
 *
 * Limite connue (documentee) : en mode TEXTE, `$search` renvoie par pertinence
 * et est plafonne (MAX_RESULT_COUNT). Le filtrage date cote client porte donc
 * sur cette page ; un mail tres ancien hors de la page de pertinence peut etre
 * manque. Acceptable pour un assistant personnel.
 */
const config = require('../config');
const { callGraphAPI } = require('../utils/graph-api');
const { ensureAuthenticated } = require('../auth');
const { resolveFolderPath } = require('./folder-utils');

/**
 * Normalise une date d'entree (YYYY-MM-DD ou ISO 8601) en ISO 8601 UTC.
 * @param {string} value - Date fournie
 * @param {boolean} isEnd - true => fin de journee (borne haute inclusive)
 * @returns {string|null} - Date ISO ou null si invalide/absente
 */
function normalizeDate(value, isEnd = false) {
  if (!value) return null;
  // Date seule "YYYY-MM-DD" : completer l'heure
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return `${value}T${isEnd ? '23:59:59' : '00:00:00'}Z`;
  }
  const d = new Date(value);
  if (isNaN(d.getTime())) return null;
  return d.toISOString();
}

/**
 * Handler de recherche d'emails.
 * @param {object} args - Arguments du tool
 * @returns {object} - Reponse MCP
 */
async function handleSearchEmails(args) {
  const folder = args.folder || 'inbox';
  const count = Math.min(args.count || 10, config.MAX_RESULT_COUNT);

  const textTerms = {
    query: (args.query || '').trim(),
    from: (args.from || '').trim(),
    to: (args.to || '').trim(),
    subject: (args.subject || '').trim()
  };
  const hasText = !!(textTerms.query || textTerms.from || textTerms.to || textTerms.subject);

  const startDate = normalizeDate(args.startDate, false);
  const endDate = normalizeDate(args.endDate, true);
  const hasAttachments = args.hasAttachments === true;
  const unreadOnly = args.unreadOnly === true;
  const structured = { startDate, endDate, hasAttachments, unreadOnly };
  const hasStructured = !!(startDate || endDate || hasAttachments || unreadOnly);

  // Dates fournies mais non parsables : on le dit, on ne devine pas.
  if (args.startDate && !startDate) {
    return textResponse(`Date de debut invalide : "${args.startDate}". Format attendu : YYYY-MM-DD.`);
  }
  if (args.endDate && !endDate) {
    return textResponse(`Date de fin invalide : "${args.endDate}". Format attendu : YYYY-MM-DD.`);
  }

  try {
    const accessToken = await ensureAuthenticated();
    const endpoint = await resolveFolderPath(accessToken, folder);

    let results;
    let strategy;

    if (hasText) {
      // --- Mode TEXTE : $search KQL seul ---
      strategy = 'search';
      // Si un post-filtrage cote client est necessaire, on elargit la page.
      const top = hasStructured ? config.MAX_RESULT_COUNT : count;
      const params = {
        $top: top,
        $select: config.EMAIL_SELECT_FIELDS,
        $search: buildKql(textTerms)
      };
      const response = await callGraphAPI(accessToken, 'GET', endpoint, null, params);
      let items = response.value || [];
      // Graph interdit $search + $filter : contraintes structurees cote client.
      if (hasStructured) {
        items = items.filter(e => matchesStructured(e, structured));
      }
      // $search renvoie par pertinence : on retrie par date decroissante.
      items.sort((a, b) => new Date(b.receivedDateTime) - new Date(a.receivedDateTime));
      results = items.slice(0, count);
    } else if (hasStructured) {
      // --- Mode FILTRE : $filter (+ $orderby quand Graph l'accepte) ---
      strategy = 'filter';
      const base = {
        $select: config.EMAIL_SELECT_FIELDS,
        $filter: buildFilter(structured)
      };
      let items;
      try {
        const response = await callGraphAPI(accessToken, 'GET', endpoint, null, {
          ...base, $top: count, $orderby: 'receivedDateTime desc'
        });
        items = response.value || [];
      } catch (err) {
        // Certains filtres (ex. hasAttachments) + $orderby => 400 "InefficientFilter".
        // On reessaie SANS $orderby et on trie cote client : resultats corrects,
        // ce n'est pas un repli silencieux (memes criteres, juste tri local).
        if (/InefficientFilter|too complex/i.test(err.message)) {
          const response = await callGraphAPI(accessToken, 'GET', endpoint, null, {
            ...base, $top: config.MAX_RESULT_COUNT
          });
          items = (response.value || [])
            .sort((a, b) => new Date(b.receivedDateTime) - new Date(a.receivedDateTime))
            .slice(0, count);
        } else {
          throw err;
        }
      }
      results = items;
    } else {
      // --- Aucun critere : derniers mails, annonce explicitement ---
      strategy = 'recent';
      const params = {
        $top: count,
        $select: config.EMAIL_SELECT_FIELDS,
        $orderby: 'receivedDateTime desc'
      };
      const response = await callGraphAPI(accessToken, 'GET', endpoint, null, params);
      results = response.value || [];
    }

    return formatSearchResults(results, strategy, { textTerms, ...structured });
  } catch (error) {
    if (error.message === 'Authentication required' || error.message === 'UNAUTHORIZED') {
      return textResponse("Authentication required. Please use the 'authenticate' tool first.");
    }
    // Pas de repli silencieux : l'erreur reelle remonte.
    return textResponse(`Erreur lors de la recherche d'emails : ${error.message}`);
  }
}

/**
 * Construit la requete KQL pour $search (messages).
 * Forme alignee sur la doc Graph : expression entiere entre guillemets,
 * restrictions de propriete sans guillemets internes (ex : "subject:Office 365").
 */
function buildKql(t) {
  const parts = [];
  if (t.query) parts.push(t.query);
  if (t.subject) parts.push(`subject:${t.subject}`);
  if (t.from) parts.push(`from:${t.from}`);
  if (t.to) parts.push(`to:${t.to}`);
  return `"${parts.join(' ')}"`;
}

/**
 * Construit le $filter OData (mode structure).
 */
function buildFilter(s) {
  const cond = [];
  if (s.startDate) cond.push(`receivedDateTime ge ${s.startDate}`);
  if (s.endDate) cond.push(`receivedDateTime le ${s.endDate}`);
  if (s.hasAttachments) cond.push('hasAttachments eq true');
  if (s.unreadOnly) cond.push('isRead eq false');
  return cond.join(' and ');
}

/**
 * Filtrage cote client des contraintes structurees (utilise en mode TEXTE).
 */
function matchesStructured(email, s) {
  if (s.hasAttachments && email.hasAttachments !== true) return false;
  if (s.unreadOnly && email.isRead !== false) return false;
  if (s.startDate || s.endDate) {
    const t = new Date(email.receivedDateTime).getTime();
    if (s.startDate && t < new Date(s.startDate).getTime()) return false;
    if (s.endDate && t > new Date(s.endDate).getTime()) return false;
  }
  return true;
}

/**
 * Reponse MCP texte simple.
 */
function textResponse(text) {
  return { content: [{ type: 'text', text }] };
}

/**
 * Formate les resultats. 0 resultat => message explicite (jamais de repli).
 */
function formatSearchResults(results, strategy, criteria) {
  const crit = describeCriteria(criteria);
  if (!results || results.length === 0) {
    return textResponse(`Aucun mail trouve pour ces criteres (${crit}).`);
  }
  const emailList = results.map((email, index) => {
    const sender = email.from?.emailAddress || { name: 'Unknown', address: 'unknown' };
    const date = new Date(email.receivedDateTime).toLocaleString();
    const readStatus = email.isRead ? '' : '[UNREAD] ';
    const attach = email.hasAttachments ? ' [PJ]' : '';
    return `${index + 1}. ${readStatus}${date} - From: ${sender.name} (${sender.address})${attach}\nSubject: ${email.subject}\nID: ${email.id}\n`;
  }).join('\n');
  return textResponse(`${results.length} mail(s) trouve(s) (${crit}) :\n\n${emailList}`);
}

/**
 * Decrit les criteres appliques (transparence dans la reponse).
 */
function describeCriteria(c) {
  const bits = [];
  if (c.textTerms.query) bits.push(`texte: ${c.textTerms.query}`);
  if (c.textTerms.from) bits.push(`de: ${c.textTerms.from}`);
  if (c.textTerms.to) bits.push(`a: ${c.textTerms.to}`);
  if (c.textTerms.subject) bits.push(`sujet: ${c.textTerms.subject}`);
  if (c.startDate) bits.push(`depuis: ${c.startDate.slice(0, 10)}`);
  if (c.endDate) bits.push(`jusqu'a: ${c.endDate.slice(0, 10)}`);
  if (c.hasAttachments) bits.push('avec piece jointe');
  if (c.unreadOnly) bits.push('non lus');
  return bits.length ? bits.join(', ') : 'aucun critere';
}

module.exports = handleSearchEmails;

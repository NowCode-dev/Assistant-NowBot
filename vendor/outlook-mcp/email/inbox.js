/**
 * Inbox-only email functionality
 */
const config = require('../config');
const { callGraphAPI } = require('../utils/graph-api');
const { ensureAuthenticated, createAuthRequiredResponse } = require('../auth');
const handleSearchEmails = require('./search');

/**
 * List inbox emails handler - exclusively searches inbox only
 * @param {object} args - Tool arguments
 * @returns {object} - MCP response
 */
async function handleListInboxEmails(args) {
  const count = Math.min(args.count || 10, config.MAX_RESULT_COUNT);
  const unreadOnly = args.unreadOnly === true;

  try {
    // Get access token
    const accessToken = await ensureAuthenticated();

    // Check if authentication is required
    if (!accessToken) {
      return await createAuthRequiredResponse('list-inbox-emails');
    }

    // Always use inbox endpoint - never other folders
    const endpoint = 'me/mailFolders/inbox/messages';

    // Build query parameters
    const queryParams = {
      $top: count,
      $orderby: 'receivedDateTime desc',
      $select: config.EMAIL_SELECT_FIELDS
    };

    // Add unread filter if requested
    if (unreadOnly) {
      queryParams.$filter = 'isRead eq false';
    }

    // Make API call - always to inbox
    const response = await callGraphAPI(accessToken, 'GET', endpoint, null, queryParams);

    if (!response.value || response.value.length === 0) {
      const filterText = unreadOnly ? ' unread' : '';
      return {
        content: [{
          type: "text",
          text: `No${filterText} emails found in your inbox.`
        }]
      };
    }

    // Format results
    const emailList = response.value.map((email, index) => {
      const sender = email.from ? email.from.emailAddress : { name: 'Unknown', address: 'unknown' };
      const date = new Date(email.receivedDateTime).toLocaleString();
      const readStatus = email.isRead ? '' : '[UNREAD] ';
      const hasAttachments = email.hasAttachments ? '[PJ] ' : '';

      return `${index + 1}. ${readStatus}${hasAttachments}${date} - From: ${sender.name} (${sender.address})
Subject: ${email.subject}
ID: ${email.id}
`;
    }).join("\n");

    const filterText = unreadOnly ? ' unread' : '';

    return {
      content: [{
        type: "text",
        text: `Found ${response.value.length}${filterText} emails in your INBOX:\n\n${emailList}`
      }]
    };
  } catch (error) {
    return {
      content: [{
        type: "text",
        text: `Error listing inbox emails: ${error.message}`
      }]
    };
  }
}

/**
 * Search inbox emails handler — exclusivement la boite de reception.
 *
 * Fork NowCode : l'implementation d'origine utilisait `$filter` avec `contains()`,
 * une fonction NON supportee par Microsoft Graph sur les proprietes de message
 * (subject/body) -> erreur sur toute recherche texte. On delegue desormais a la
 * logique corrigee de `search.js` (deux modes propres, zero repli silencieux),
 * en forcant le dossier sur "inbox". Les noms de parametres date historiques
 * (`dateStart`/`dateEnd`) sont harmonises vers `startDate`/`endDate`.
 * @param {object} args - Tool arguments
 * @returns {object} - MCP response
 */
async function handleSearchInboxEmails(args) {
  return handleSearchEmails({
    ...args,
    folder: 'inbox',
    startDate: args.startDate || args.dateStart,
    endDate: args.endDate || args.dateEnd
  });
}

module.exports = {
  handleListInboxEmails,
  handleSearchInboxEmails
};

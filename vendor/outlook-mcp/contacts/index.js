/**
 * Contacts module for Outlook MCP server
 */
const handleListContacts = require('./list');
const handleSearchContacts = require('./search');
const handleReadContact = require('./read');
const handleCreateContact = require('./create');
const handleUpdateContact = require('./update');
const handleDeleteContact = require('./delete');
const { handleListContactFolders, handleCreateContactFolder } = require('./folders');

// Contacts tool definitions
const contactsTools = [
  {
    name: "list-contacts",
    description: "Lists contacts from your address book",
    inputSchema: {
      type: "object",
      properties: {
        folder: {
          type: "string",
          description: "Contact folder to list from (default: 'contacts')"
        },
        count: {
          type: "number",
          description: "Number of contacts to retrieve (default: 25, max: 50)"
        }
      },
      required: []
    },
    handler: handleListContacts
  },
  {
    name: "search-contacts",
    description: "Search for contacts using various criteria",
    inputSchema: {
      type: "object",
      properties: {
        query: {
          type: "string",
          description: "General search query (searches name, company, job title)"
        },
        name: {
          type: "string",
          description: "Search by contact name"
        },
        email: {
          type: "string",
          description: "Search by email address"
        },
        company: {
          type: "string",
          description: "Search by company name"
        },
        jobTitle: {
          type: "string",
          description: "Search by job title"
        },
        folder: {
          type: "string",
          description: "Contact folder to search in (default: 'contacts')"
        },
        count: {
          type: "number",
          description: "Number of results to return (default: 25, max: 50)"
        }
      },
      required: []
    },
    handler: handleSearchContacts
  },
  {
    name: "read-contact",
    description: "Reads detailed information about a specific contact",
    inputSchema: {
      type: "object",
      properties: {
        id: {
          type: "string",
          description: "ID of the contact to read"
        }
      },
      required: ["id"]
    },
    handler: handleReadContact
  },
  {
    name: "create-contact",
    description: "Creates a new contact",
    inputSchema: {
      type: "object",
      properties: {
        displayName: {
          type: "string",
          description: "Display name for the contact"
        },
        givenName: {
          type: "string",
          description: "First name"
        },
        surname: {
          type: "string",
          description: "Last name"
        },
        middleName: {
          type: "string",
          description: "Middle name"
        },
        nickname: {
          type: "string",
          description: "Nickname"
        },
        emailAddresses: {
          type: "array",
          items: {
            type: "string"
          },
          description: "List of email addresses"
        },
        businessPhones: {
          type: "array",
          items: {
            type: "string"
          },
          description: "List of business phone numbers"
        },
        homePhones: {
          type: "array",
          items: {
            type: "string"
          },
          description: "List of home phone numbers"
        },
        mobilePhone: {
          type: "string",
          description: "Mobile phone number"
        },
        companyName: {
          type: "string",
          description: "Company name"
        },
        jobTitle: {
          type: "string",
          description: "Job title"
        },
        department: {
          type: "string",
          description: "Department"
        },
        officeLocation: {
          type: "string",
          description: "Office location"
        },
        personalNotes: {
          type: "string",
          description: "Personal notes"
        },
        birthday: {
          type: "string",
          description: "Birthday in ISO format"
        },
        categories: {
          type: "array",
          items: {
            type: "string"
          },
          description: "List of categories"
        },
        folder: {
          type: "string",
          description: "Contact folder to create in (default: 'contacts')"
        }
      },
      required: ["displayName"]
    },
    handler: handleCreateContact
  },
  {
    name: "update-contact",
    description: "Updates an existing contact",
    inputSchema: {
      type: "object",
      properties: {
        id: {
          type: "string",
          description: "ID of the contact to update"
        },
        displayName: {
          type: "string",
          description: "Display name for the contact"
        },
        givenName: {
          type: "string",
          description: "First name"
        },
        surname: {
          type: "string",
          description: "Last name"
        },
        middleName: {
          type: "string",
          description: "Middle name"
        },
        nickname: {
          type: "string",
          description: "Nickname"
        },
        emailAddresses: {
          type: "array",
          items: {
            type: "string"
          },
          description: "List of email addresses"
        },
        businessPhones: {
          type: "array",
          items: {
            type: "string"
          },
          description: "List of business phone numbers"
        },
        homePhones: {
          type: "array",
          items: {
            type: "string"
          },
          description: "List of home phone numbers"
        },
        mobilePhone: {
          type: "string",
          description: "Mobile phone number"
        },
        companyName: {
          type: "string",
          description: "Company name"
        },
        jobTitle: {
          type: "string",
          description: "Job title"
        },
        department: {
          type: "string",
          description: "Department"
        },
        officeLocation: {
          type: "string",
          description: "Office location"
        },
        personalNotes: {
          type: "string",
          description: "Personal notes"
        },
        birthday: {
          type: "string",
          description: "Birthday in ISO format"
        },
        categories: {
          type: "array",
          items: {
            type: "string"
          },
          description: "List of categories"
        }
      },
      required: ["id"]
    },
    handler: handleUpdateContact
  },
  {
    name: "delete-contact",
    description: "Deletes a contact",
    inputSchema: {
      type: "object",
      properties: {
        id: {
          type: "string",
          description: "ID of the contact to delete"
        }
      },
      required: ["id"]
    },
    handler: handleDeleteContact
  },
  {
    name: "list-contact-folders",
    description: "Lists contact folders",
    inputSchema: {
      type: "object",
      properties: {},
      required: []
    },
    handler: handleListContactFolders
  },
  {
    name: "create-contact-folder",
    description: "Creates a new contact folder",
    inputSchema: {
      type: "object",
      properties: {
        displayName: {
          type: "string",
          description: "Name of the folder"
        },
        parentFolderId: {
          type: "string",
          description: "Parent folder ID (optional, creates in root if not specified)"
        }
      },
      required: ["displayName"]
    },
    handler: handleCreateContactFolder
  }
];

module.exports = {
  contactsTools,
  handleListContacts,
  handleSearchContacts,
  handleReadContact,
  handleCreateContact,
  handleUpdateContact,
  handleDeleteContact,
  handleListContactFolders,
  handleCreateContactFolder
};
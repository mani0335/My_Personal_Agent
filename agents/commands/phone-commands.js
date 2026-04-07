/* ==========================================
   PHONE AGENT VOICE COMMANDS
   Handles: calls, SMS, WhatsApp, contacts
   ========================================== */

const PhoneAgent = require('../task-automation/phone-agent');

class PhoneCommandHandler {
  constructor(twilioAccountSid, twilioAuthToken, twilioPhoneNumber) {
    try {
      this.phoneAgent = new PhoneAgent(
        twilioAccountSid,
        twilioAuthToken,
        twilioPhoneNumber
      );
      this.enabled = !!(twilioAccountSid && twilioAuthToken && twilioPhoneNumber);
    } catch (err) {
      console.error('⚠️  Phone Agent initialization skipped:', err.message);
      this.enabled = false;
    }
  }

  static getCommandPatterns() {
    return {
      // CALL COMMANDS
      MAKE_CALL: /(?:call|ring|dial)\s+(?:my\s+)?([a-zA-Z\s]+?)(?:\s+(?:on|from)\s+(?:my\s+)?phone)?(?:\s+now)?/i,
      CALL_NUMBER: /(?:call|ring|dial)\s+(?:the\s+)?(?:number\s+)?([0-9\s\-\+]+)/i,

      // SMS COMMANDS
      SEND_SMS: /(?:text|send|sms)\s+(?:a\s+)?(?:message\s+)?(?:to\s+)?([a-zA-Z\s]+?)\s+(?:saying|message|that|with|content)?\s+(.+)/i,
      SEND_SMS_SHORT: /(?:text|sms)\s+([a-zA-Z\s]+?)\s+(.+)/i,

      // WHATSAPP COMMANDS
      SEND_WHATSAPP: /(?:whatsapp|send\s+whatsapp)\s+(?:to\s+)?([a-zA-Z\s]+?)\s+(?:saying|message|content)?\s+(.+)/i,

      // CONTACT COMMANDS
      ADD_CONTACT: /(?:add|save|create)\s+(?:contact|person|number)\s+([a-zA-Z\s]+?)\s+(?:as|with|number|phone)?\s+([0-9\s\-\+]+)/i,
      LIST_CONTACTS: /(?:list|show|my|all)\s+(?:my\s+)?contacts|what\s+contacts\s+(?:do\s+)?i\s+have/i,
      DELETE_CONTACT: /(?:delete|remove|forget)\s+(?:contact|person)\s+([a-zA-Z\s]+)/i,
      SEARCH_CONTACT: /(?:find|search|look for)\s+(?:contact|person)\s+([a-zA-Z\s]+)/i,

      // CALL HISTORY
      CALL_HISTORY: /(?:show|list|get|recent)\s+(?:my\s+)?(?:call\s+)?history|who\s+(?:did|have\s+)?i\s+(?:call|call)?/i,

      // END CALL
      END_CALL: /(?:hang\s+up|end\s+call|disconnect|stop\s+call)/i
    };
  }

  async handleCommand(commandType, match, userInput) {
    if (!this.enabled) {
      return {
        type: 'error',
        message: 'Phone features not configured. Need Twilio credentials.'
      };
    }

    try {
      console.log(`📞 Phone command: ${commandType}`);

      switch (commandType) {
        case 'MAKE_CALL':
          const contactName = match[1]?.trim() || '';
          return await this.phoneAgent.makeCall(contactName);

        case 'CALL_NUMBER':
          const number = match[1]?.trim() || '';
          return await this.phoneAgent.makeCall(number);

        case 'SEND_SMS':
          const smsContact = match[1]?.trim() || '';
          const smsMessage = match[2]?.trim() || '';
          return await this.phoneAgent.sendSMS(smsContact, smsMessage);

        case 'SEND_SMS_SHORT':
          const shortContact = match[1]?.trim() || '';
          const shortMessage = match[2]?.trim() || '';
          return await this.phoneAgent.sendSMS(shortContact, shortMessage);

        case 'SEND_WHATSAPP':
          const waContact = match[1]?.trim() || '';
          const waMessage = match[2]?.trim() || '';
          return await this.phoneAgent.sendWhatsApp(waContact, waMessage);

        case 'ADD_CONTACT':
          const newName = match[1]?.trim() || '';
          const newPhone = match[2]?.trim() || '';
          return this.phoneAgent.addContact(newName, newPhone);

        case 'LIST_CONTACTS':
          const contactsList = this.phoneAgent.listContacts();
          return {
            type: 'contacts',
            count: contactsList.count,
            message: contactsList.count > 0 
              ? `📞 You have ${contactsList.count} contacts:\n${contactsList.contacts}`
              : '📞 No contacts saved yet. Say "Add contact [name] [phone]"'
          };

        case 'DELETE_CONTACT':
          const deleteTarget = match[1]?.trim() || '';
          return this.phoneAgent.deleteContact(deleteTarget);

        case 'SEARCH_CONTACT':
          const searchQuery = match[1]?.trim() || '';
          const searchResults = this.phoneAgent.searchContact(searchQuery);
          return {
            type: 'search',
            found: searchResults.found,
            message: searchResults.found > 0
              ? `Found ${searchResults.found} contact(s):\n${searchResults.results}`
              : `No contacts found matching "${searchQuery}"`
          };

        case 'CALL_HISTORY':
          const history = this.phoneAgent.getCallHistory(5);
          return {
            type: 'history',
            count: history.length,
            message: history.length > 0
              ? `📞 Recent calls:\n${history.map(h => `${h.to} - ${h.status}`).join('\n')}`
              : 'No call history'
          };

        case 'END_CALL':
          return {
            type: 'action',
            message: '📞 Call ended (end-call feature coming soon)'
          };

        default:
          return {
            type: 'error',
            message: 'Unknown phone command'
          };
      }
    } catch (err) {
      console.error('❌ Phone command error:', err.message);
      return {
        type: 'error',
        message: `Error: ${err.message}`
      };
    }
  }

  isReady() {
    return this.enabled;
  }

  getPhoneAgent() {
    return this.phoneAgent;
  }
}

module.exports = PhoneCommandHandler;

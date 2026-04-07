/* ==========================================
   PHONE AGENT
   Makes calls, sends SMS/WhatsApp, manages contacts
   Powered by Twilio
   ========================================== */

const twilio = require('twilio');
const { Groq } = require('groq-sdk');

const groq = new Groq({
  apiKey: process.env.GROQ_API_KEY || localStorage?.getItem('groq_key')
});

class ContactManager {
  constructor() {
    this.contacts = JSON.parse(localStorage?.getItem('buddy_contacts') || '{}');
  }

  addContact(name, phone, email = null, notes = null) {
    const normalizedPhone = this.normalizePhone(phone);
    this.contacts[name.toLowerCase()] = {
      name,
      phone: normalizedPhone,
      email,
      notes,
      addedDate: new Date().toISOString()
    };
    this.save();
    return { success: true, message: `✅ Added ${name} to contacts` };
  }

  getContact(name) {
    const contact = this.contacts[name.toLowerCase()];
    if (!contact) {
      return null;
    }
    return contact;
  }

  searchContacts(query) {
    const results = [];
    for (const [key, contact] of Object.entries(this.contacts)) {
      if (key.includes(query.toLowerCase()) || 
          contact.phone.includes(query)) {
        results.push(contact);
      }
    }
    return results;
  }

  listContacts() {
    return Object.values(this.contacts);
  }

  deleteContact(name) {
    if (this.contacts[name.toLowerCase()]) {
      const contact = this.contacts[name.toLowerCase()];
      delete this.contacts[name.toLowerCase()];
      this.save();
      return { success: true, message: `✅ Deleted ${contact.name}` };
    }
    return { success: false, message: '❌ Contact not found' };
  }

  normalizePhone(phone) {
    // Remove all non-digits
    return phone.replace(/\D/g, '');
  }

  save() {
    try {
      localStorage?.setItem('buddy_contacts', JSON.stringify(this.contacts));
    } catch (err) {
      console.error('Error saving contacts:', err.message);
    }
  }
}

class PhoneAgent {
  constructor(twilioAccountSid, twilioAuthToken, twilioPhoneNumber) {
    this.twilioClient = twilio(twilioAccountSid, twilioAuthToken);
    this.twilioPhoneNumber = twilioPhoneNumber;
    this.contactManager = new ContactManager();
    this.name = 'PhoneAgent';
    this.callHistory = [];
    this.messageHistory = [];

    this.tools = [
      { name: 'make_call', description: 'Call a contact by name or number' },
      { name: 'send_sms', description: 'Send SMS text message to contact' },
      { name: 'send_whatsapp', description: 'Send WhatsApp message to contact' },
      { name: 'add_contact', description: 'Add new contact to phonebook' },
      { name: 'list_contacts', description: 'List all saved contacts' },
      { name: 'search_contact', description: 'Search for a contact' },
      { name: 'delete_contact', description: 'Remove contact from phonebook' },
      { name: 'get_call_history', description: 'View recent call history' }
    ];
  }

  async makeCall(contactNameOrNumber) {
    try {
      console.log('📞 Initiating call to:', contactNameOrNumber);
      
      let phoneNumber = contactNameOrNumber;
      
      // Try to find contact by name
      const contact = this.contactManager.getContact(contactNameOrNumber);
      if (contact) {
        phoneNumber = contact.phone;
        console.log('📞 Found contact:', contact.name);
      } else {
        // Assume it's a direct phone number
        phoneNumber = this.contactManager.normalizePhone(contactNameOrNumber);
      }

      // Format for Twilio (must include country code)
      if (!phoneNumber.startsWith('+')) {
        phoneNumber = '+' + phoneNumber;
      }

      const call = await this.twilioClient.calls.create({
        to: phoneNumber,
        from: this.twilioPhoneNumber,
        url: 'http://demo.twilio.com/docs/voice.xml', // Default voice response
        record: false
      });

      this.callHistory.push({
        timestamp: new Date(),
        type: 'outgoing',
        to: phoneNumber,
        status: 'initiated',
        callSid: call.sid
      });

      console.log('✅ Call initiated:', call.sid);
      return {
        success: true,
        message: `📞 Calling ${contact?.name || phoneNumber}...`,
        callSid: call.sid
      };
    } catch (err) {
      console.error('❌ Call error:', err.message);
      return {
        success: false,
        error: err.message,
        message: '❌ Failed to make call: ' + err.message
      };
    }
  }

  async sendSMS(contactNameOrNumber, message) {
    try {
      console.log('💬 Sending SMS to:', contactNameOrNumber);
      
      let phoneNumber = contactNameOrNumber;
      let contactName = contactNameOrNumber;

      const contact = this.contactManager.getContact(contactNameOrNumber);
      if (contact) {
        phoneNumber = contact.phone;
        contactName = contact.name;
      } else {
        phoneNumber = this.contactManager.normalizePhone(contactNameOrNumber);
      }

      if (!phoneNumber.startsWith('+')) {
        phoneNumber = '+' + phoneNumber;
      }

      const sms = await this.twilioClient.messages.create({
        to: phoneNumber,
        from: this.twilioPhoneNumber,
        body: message
      });

      this.messageHistory.push({
        timestamp: new Date(),
        type: 'sms',
        to: phoneNumber,
        message,
        status: 'sent',
        messageSid: sms.sid
      });

      console.log('✅ SMS sent:', sms.sid);
      return {
        success: true,
        message: `💬 SMS sent to ${contactName}: "${message}"`,
        messageSid: sms.sid
      };
    } catch (err) {
      console.error('❌ SMS error:', err.message);
      return {
        success: false,
        error: err.message,
        message: '❌ Failed to send SMS: ' + err.message
      };
    }
  }

  async sendWhatsApp(contactNameOrNumber, message) {
    try {
      console.log('💬 Sending WhatsApp to:', contactNameOrNumber);
      
      let phoneNumber = contactNameOrNumber;
      let contactName = contactNameOrNumber;

      const contact = this.contactManager.getContact(contactNameOrNumber);
      if (contact) {
        phoneNumber = contact.phone;
        contactName = contact.name;
      } else {
        phoneNumber = this.contactManager.normalizePhone(contactNameOrNumber);
      }

      // WhatsApp numbers need 'whatsapp:' prefix
      if (!phoneNumber.startsWith('+')) {
        phoneNumber = '+' + phoneNumber;
      }
      const whatsappTo = 'whatsapp:' + phoneNumber;
      const whatsappFrom = 'whatsapp:' + this.twilioPhoneNumber;

      const msg = await this.twilioClient.messages.create({
        to: whatsappTo,
        from: whatsappFrom,
        body: message
      });

      this.messageHistory.push({
        timestamp: new Date(),
        type: 'whatsapp',
        to: phoneNumber,
        message,
        status: 'sent',
        messageSid: msg.sid
      });

      console.log('✅ WhatsApp sent:', msg.sid);
      return {
        success: true,
        message: `💬 WhatsApp sent to ${contactName}: "${message}"`,
        messageSid: msg.sid
      };
    } catch (err) {
      console.error('❌ WhatsApp error:', err.message);
      return {
        success: false,
        error: err.message,
        message: '❌ Failed to send WhatsApp: ' + err.message
      };
    }
  }

  addContact(name, phone, email = null, notes = null) {
    return this.contactManager.addContact(name, phone, email, notes);
  }

  listContacts() {
    const contacts = this.contactManager.listContacts();
    return {
      count: contacts.length,
      contacts: contacts.map(c => `${c.name}: ${c.phone}`).join('\n'),
      list: contacts
    };
  }

  searchContact(query) {
    const results = this.contactManager.searchContacts(query);
    return {
      found: results.length,
      results: results.map(c => `${c.name}: ${c.phone}`).join('\n'),
      list: results
    };
  }

  deleteContact(name) {
    return this.contactManager.deleteContact(name);
  }

  getCallHistory(limit = 10) {
    return this.callHistory.slice(-limit);
  }

  async executeAction(action, params) {
    switch (action) {
      case 'make_call':
        return await this.makeCall(params?.contact || params?.number || '');
      
      case 'send_sms':
        return await this.sendSMS(params?.contact || '', params?.message || '');
      
      case 'send_whatsapp':
        return await this.sendWhatsApp(params?.contact || '', params?.message || '');
      
      case 'add_contact':
        return this.addContact(
          params?.name || '',
          params?.phone || '',
          params?.email || null,
          params?.notes || null
        );
      
      case 'list_contacts':
        return this.listContacts();
      
      case 'search_contact':
        return this.searchContact(params?.query || '');
      
      case 'delete_contact':
        return this.deleteContact(params?.name || '');
      
      case 'get_call_history':
        return this.getCallHistory(params?.limit || 10);
      
      default:
        return { error: 'Unknown action' };
    }
  }
}

module.exports = PhoneAgent;
module.exports.ContactManager = ContactManager;

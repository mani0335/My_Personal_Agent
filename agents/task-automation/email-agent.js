/* ==========================================
   EMAIL AGENT
   Reads and summarizes emails from Gmail
   ========================================== */

const { google } = require('googleapis');
const { Groq } = require('groq-sdk');

const groq = new Groq({
  apiKey: process.env.GROQ_API_KEY || localStorage?.getItem('groq_key')
});

class EmailAgent {
  constructor(googleAuth) {
    this.auth = googleAuth;
    this.gmail = google.gmail({ version: 'v1', auth: googleAuth });
    this.name = 'EmailAgent';
    this.tools = [
      { name: 'read_emails', description: 'Read unread emails from inbox' },
      { name: 'search_emails', description: 'Search emails by keyword, sender, or date' },
      { name: 'summarize_email', description: 'Summarize an email message' }
    ];
  }

  async readUnreadEmails(maxResults = 5) {
    try {
      console.log('📧 Fetching unread emails...');
      
      const res = await this.gmail.users.messages.list({
        userId: 'me',
        q: 'is:unread',
        maxResults
      });

      const messages = res.data.messages || [];
      const detailed = await Promise.all(
        messages.map(msg => this.getMessageDetails(msg.id))
      );

      return detailed;
    } catch (err) {
      console.error('❌ Error reading emails:', err.message);
      return [];
    }
  }

  async getMessageDetails(messageId) {
    try {
      const message = await this.gmail.users.messages.get({
        userId: 'me',
        id: messageId,
        format: 'full'
      });

      const headers = message.data.payload.headers;
      const from = headers.find(h => h.name === 'From')?.value || 'Unknown';
      const subject = headers.find(h => h.name === 'Subject')?.value || '(no subject)';
      const date = headers.find(h => h.name === 'Date')?.value || '';
      
      let body = '';
      if (message.data.payload.parts) {
        const part = message.data.payload.parts.find(p => p.mimeType === 'text/plain');
        body = part ? Buffer.from(part.body.data || '', 'base64').toString() : '';
      } else if (message.data.payload.body.data) {
        body = Buffer.from(message.data.payload.body.data, 'base64').toString();
      }

      return {
        id: messageId,
        from,
        subject,
        date,
        body: body.substring(0, 500), // First 500 chars
        snippet: message.data.snippet
      };
    } catch (err) {
      console.error('❌ Error getting message details:', err.message);
      return null;
    }
  }

  async searchEmails(query) {
    try {
      const res = await this.gmail.users.messages.list({
        userId: 'me',
        q: query,
        maxResults: 10
      });

      const messages = res.data.messages || [];
      return Promise.all(messages.map(msg => this.getMessageDetails(msg.id)));
    } catch (err) {
      console.error('❌ Error searching emails:', err.message);
      return [];
    }
  }

  async summarizeWithAI(emails) {
    try {
      console.log('🤖 Summarizing emails with Groq AI...');

      const emailText = emails
        .map(e => `From: ${e.from}\nSubject: ${e.subject}\n${e.body}`)
        .join('\n\n---\n\n');

      const message = await groq.messages.create({
        model: 'mixtral-8x7b-32768',
        max_tokens: 1024,
        messages: [
          {
            role: 'user',
            content: `Summarize these emails in bullet points:\n\n${emailText}`
          }
        ]
      });

      return message.content[0].type === 'text' ? message.content[0].text : 'Summary generation failed';
    } catch (err) {
      console.error('❌ Error summarizing emails:', err.message);
      return 'Could not summarize emails';
    }
  }

  async executeAction(action, params) {
    switch (action) {
      case 'read_emails':
        return await this.readUnreadEmails(params?.count || 5);
      case 'search_emails':
        return await this.searchEmails(params?.query || '');
      case 'summarize_email':
        const emails = await this.readUnreadEmails(5);
        return await this.summarizeWithAI(emails);
      default:
        return { error: 'Unknown action' };
    }
  }
}

module.exports = EmailAgent;

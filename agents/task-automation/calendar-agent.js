/* ==========================================
   CALENDAR AGENT
   Schedules tasks on Google Calendar + Outlook Calendar
   ========================================== */

const { google } = require('googleapis');
const { Client } = require('@microsoft/microsoft-graph-client');
const { Groq } = require('groq-sdk');

const groq = new Groq({
  apiKey: process.env.GROQ_API_KEY || localStorage?.getItem('groq_key')
});

class CalendarAgent {
  constructor(googleAuth, outlookAuth) {
    this.googleAuth = googleAuth;
    this.outlookAuth = outlookAuth;
    this.calendar = googleAuth ? google.calendar({ version: 'v3', auth: googleAuth }) : null;
    
    if (outlookAuth?.accessToken) {
      this.graphClient = Client.init({
        authProvider: (done) => {
          done(null, outlookAuth.accessToken);
        }
      });
    }

    this.name = 'CalendarAgent';
    this.tools = [
      { name: 'schedule_task', description: 'Schedule a task on calendar' },
      { name: 'list_tasks', description: 'List upcoming tasks' },
      { name: 'update_task', description: 'Update an existing task' },
      { name: 'delete_task', description: 'Delete a task' }
    ];

    this.localTasks = []; // Fallback if no calendar APIs available
  }

  async scheduleGoogleCalendarEvent(title, description, startTime, endTime) {
    try {
      if (!this.calendar) {
        console.log('⚠️  Google Calendar not available');
        return null;
      }

      console.log('📅 Scheduling on Google Calendar:', title);

      const event = {
        summary: title,
        description,
        start: { dateTime: startTime.toISOString() },
        end: { dateTime: endTime.toISOString() },
        reminders: { useDefault: true }
      };

      const result = await this.calendar.events.insert({
        calendarId: 'primary',
        resource: event
      });

      console.log('✅ Event scheduled:', result.data.id);
      return result.data;
    } catch (err) {
      console.error('❌ Google Calendar error:', err.message);
      return null;
    }
  }

  async scheduleOutlookEvent(title, description, startTime, endTime) {
    try {
      if (!this.graphClient) {
        console.log('⚠️  Outlook Calendar not available');
        return null;
      }

      console.log('📅 Scheduling on Outlook Calendar:', title);

      const event = {
        subject: title,
        bodyPreview: description,
        start: { dateTime: startTime.toISOString(), timeZone: 'UTC' },
        end: { dateTime: endTime.toISOString(), timeZone: 'UTC' },
        isReminderOn: true,
        reminderMinutesBeforeStart: 15,
        categories: ['Buddy AI Task']
      };

      const result = await this.graphClient.api('/me/events').post(event);
      console.log('✅ Outlook event scheduled:', result.id);
      return result;
    } catch (err) {
      console.error('❌ Outlook Calendar error:', err.message);
      return null;
    }
  }

  async scheduleTask(taskInput) {
    try {
      // Parse task input with AI
      const parsed = await this.parseTaskWithAI(taskInput);
      console.log('📝 Parsed task:', parsed);

      const { title, description, durationHours = 1, calendar = 'both' } = parsed;
      const startTime = new Date();
      const endTime = new Date(startTime.getTime() + durationHours * 60 * 60 * 1000);

      const results = {};

      if (calendar === 'google' || calendar === 'both') {
        results.google = await this.scheduleGoogleCalendarEvent(title, description, startTime, endTime);
      }

      if (calendar === 'outlook' || calendar === 'both') {
        results.outlook = await this.scheduleOutlookEvent(title, description, startTime, endTime);
      }

      return {
        scheduled: true,
        task: title,
        start: startTime,
        end: endTime,
        results
      };
    } catch (err) {
      console.error('❌ Error scheduling task:', err.message);
      return { scheduled: false, error: err.message };
    }
  }

  async parseTaskWithAI(input) {
    try {
      const message = await groq.messages.create({
        model: 'mixtral-8x7b-32768',
        max_tokens: 512,
        messages: [
          {
            role: 'user',
            content: `Parse this task request and return JSON with: title, description, durationHours (1-8), calendar ("google"/"outlook"/"both")
          
Input: "${input}"

Return ONLY valid JSON, no markdown.`
          }
        ]
      });

      const text = message.content[0].type === 'text' ? message.content[0].text : '{}';
      const match = text.match(/\{[\s\S]*\}/);
      return match ? JSON.parse(match[0]) : { title: input, description: '', durationHours: 1, calendar: 'both' };
    } catch (err) {
      console.error('❌ Error parsing task:', err.message);
      return { title: input, description: '', durationHours: 1, calendar: 'both' };
    }
  }

  async listUpcomingTasks(days = 7) {
    try {
      const tasks = [];

      if (this.calendar) {
        const now = new Date();
        const later = new Date(now.getTime() + days * 24 * 60 * 60 * 1000);

        const result = await this.calendar.events.list({
          calendarId: 'primary',
          timeMin: now.toISOString(),
          timeMax: later.toISOString(),
          maxResults: 10,
          singleEvents: true,
          orderBy: 'startTime'
        });

        tasks.push(...(result.data.items || []));
      }

      return tasks;
    } catch (err) {
      console.error('❌ Error listing tasks:', err.message);
      return [];
    }
  }

  async executeAction(action, params) {
    switch (action) {
      case 'schedule_task':
        return await this.scheduleTask(params?.taskInput || '');
      case 'list_tasks':
        return await this.listUpcomingTasks(params?.days || 7);
      case 'update_task':
        return { status: 'coming soon' };
      case 'delete_task':
        return { status: 'coming soon' };
      default:
        return { error: 'Unknown action' };
    }
  }
}

module.exports = CalendarAgent;

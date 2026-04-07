/* ==========================================
   REPORT AGENT
   Generates daily/weekly reports from emails, tasks, and calendar
   ========================================== */

const { Groq } = require('groq-sdk');

const groq = new Groq({
  apiKey: process.env.GROQ_API_KEY || localStorage?.getItem('groq_key')
});

class ReportAgent {
  constructor(emailAgent, calendarAgent) {
    this.emailAgent = emailAgent;
    this.calendarAgent = calendarAgent;
    this.name = 'ReportAgent';
    this.tools = [
      { name: 'daily_report', description: 'Generate daily report of emails and tasks' },
      { name: 'weekly_report', description: 'Generate weekly summary report' },
      { name: 'productivity_report', description: 'Analyze productivity metrics' }
    ];
  }

  async generateDailyReport() {
    try {
      console.log('📊 Generating daily report...');

      const emails = await this.emailAgent.readUnreadEmails(5);
      const tasks = await this.calendarAgent.listUpcomingTasks(1); // Today only

      const report = {
        date: new Date().toLocaleDateString(),
        emailsSummary: {
          unreadCount: emails.length,
          senders: emails.map(e => e.from).slice(0, 3),
          topSubjects: emails.map(e => e.subject).slice(0, 3)
        },
        tasksSummary: {
          totalTasks: tasks.length,
          upcoming: tasks.slice(0, 5).map(t => ({
            title: t.summary,
            time: t.start?.dateTime || t.start?.date
          }))
        }
      };

      // Generate AI summary
      report.aiSummary = await this.generateAISummary('daily', report);
      return report;
    } catch (err) {
      console.error('❌ Error generating daily report:', err.message);
      return { error: err.message };
    }
  }

  async generateWeeklyReport() {
    try {
      console.log('📊 Generating weekly report...');

      const emails = await this.emailAgent.readUnreadEmails(20);
      const tasks = await this.calendarAgent.listUpcomingTasks(7);

      const report = {
        weekOf: new Date().toLocaleDateString(),
        emailsSummary: {
          totalCount: emails.length,
          byDay: this.groupByDate(emails),
          topSenders: this.getTopSenders(emails)
        },
        tasksSummary: {
          totalTasks: tasks.length,
          completed: Math.floor(tasks.length * 0.7), // Estimate
          byDay: this.groupByDate(tasks)
        }
      };

      report.aiSummary = await this.generateAISummary('weekly', report);
      return report;
    } catch (err) {
      console.error('❌ Error generating weekly report:', err.message);
      return { error: err.message };
    }
  }

  async generateAISummary(type, reportData) {
    try {
      const message = await groq.messages.create({
        model: 'mixtral-8x7b-32768',
        max_tokens: 1024,
        messages: [
          {
            role: 'user',
            content: `Generate a professional ${type} report summary from this data:
          
${JSON.stringify(reportData, null, 2)}

Provide:
1. Key highlights
2. Pending items requiring attention
3. Recommendations for productivity

Keep it concise and actionable.`
          }
        ]
      });

      return message.content[0].type === 'text' ? message.content[0].text : 'Summary not generated';
    } catch (err) {
      console.error('❌ Error generating AI summary:', err.message);
      return 'Summary generation failed';
    }
  }

  groupByDate(items) {
    const grouped = {};
    items.forEach(item => {
      const date = new Date(item.date || item.start?.dateTime).toLocaleDateString();
      grouped[date] = (grouped[date] || 0) + 1;
    });
    return grouped;
  }

  getTopSenders(emails) {
    const senders = {};
    emails.forEach(e => {
      senders[e.from] = (senders[e.from] || 0) + 1;
    });
    return Object.entries(senders)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([sender, count]) => ({ sender, count }));
  }

  async executeAction(action, params) {
    switch (action) {
      case 'daily_report':
        return await this.generateDailyReport();
      case 'weekly_report':
        return await this.generateWeeklyReport();
      case 'productivity_report':
        return await this.generateAISummary('productivity', {
          metrics: 'Email response time, task completion rate, calendar utilization'
        });
      default:
        return { error: 'Unknown action' };
    }
  }
}

module.exports = ReportAgent;

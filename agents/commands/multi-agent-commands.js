/* ==========================================
   MULTI-AGENT TASK AUTOMATION COMMANDS
   Adds email, calendar, and report commands to Buddy
   ========================================== */

const AgentOrchestrator = require('../task-automation/agent-orchestrator');

class MultiAgentCommandHandler {
  constructor(googleAuth, outlookAuth) {
    this.orchestrator = new AgentOrchestrator(googleAuth, outlookAuth);
    this.enabled = !!(googleAuth || outlookAuth);
  }

  // Register patterns for task automation commands
  static getCommandPatterns() {
    return {
      // EMAIL COMMANDS
      READ_EMAIL: /(?:read|show|check|get)\s+(?:my\s+)?(?:unread\s+)?emails?(?:\s+from\s+(.+?))?(?:\s+about\s+(.+))?/i,
      SEARCH_EMAIL: /(?:search|find)\s+(?:for\s+)?emails?(?:\s+(?:from|by)\s+(.+?))?(?:\s+(?:about|with|containing)\s+(.+))?/i,
      SUMMARIZE_EMAIL: /(?:summarize|summarise)\s+(?:my\s+)?emails?|(?:email\s+)?summary/i,

      // CALENDAR/TASK COMMANDS
      SCHEDULE_TASK: /(?:schedule|book|create|add|plan)\s+(?:a\s+)?(?:task|event|meeting)\s+(.+?)(?:\s+at\s+(.+?))?(?:\s+for\s+(.+?))?/i,
      LIST_TASKS: /(?:show|list|what|get)\s+(?:my\s+)?(?:upcoming|scheduled|planned|next)\s+(?:tasks?|events?|meetings?|schedule)|what's?\s+(?:my\s+)?(?:next|upcoming|scheduled)/i,
      UPDATE_TASK: /(?:update|change|modify|edit)\s+(?:the\s+)?(?:task|event)\s+(.+)/i,

      // REPORT COMMANDS
      DAILY_REPORT: /(?:daily\s+)?(?:report|summary|recap)(?:\s+(?:for\s+)today)?|give\s+me\s+(?:daily\s+)?(?:summary|recap)/i,
      WEEKLY_REPORT: /(?:weekly\s+)?(?:report|summary|recap)(?:\s+for\s+this\s+week)?|what\s+happened\s+this\s+week/i,
      PRODUCTIVITY_REPORT: /(?:productivity|performance)\s+(?:report|analysis|review)|how\s+productive|my\s+stats/i
    };
  }

  async handleCommand(commandType, match, userInput) {
    if (!this.enabled) {
      return {
        type: 'error',
        message: 'Multi-agent features not configured. Please set up OAuth credentials first.'
      };
    }

    try {
      console.log(`📧 Handling command: ${commandType}`);

      let result;

      switch (commandType) {
        // EMAIL HANDLERS
        case 'READ_EMAIL':
          result = await this.orchestrator.routeUserRequest(userInput);
          return {
            type: 'email',
            action: 'read',
            data: result.results,
            message: result.response
          };

        case 'SEARCH_EMAIL':
          const searchQuery = match[1] || match[2] || 'emails';
          result = await this.orchestrator.emailAgent.searchEmails(searchQuery);
          const summary = await this.orchestrator.emailAgent.summarizeWithAI(result);
          return {
            type: 'email',
            action: 'search',
            query: searchQuery,
            count: result.length,
            message: summary
          };

        case 'SUMMARIZE_EMAIL':
          result = await this.orchestrator.routeUserRequest('summarize my emails');
          return {
            type: 'email',
            action: 'summarize',
            message: result.response
          };

        // CALENDAR/TASK HANDLERS
        case 'SCHEDULE_TASK':
          const taskDesc = match[1] || userInput;
          result = await this.orchestrator.calendarAgent.scheduleTask(taskDesc);
          return {
            type: 'calendar',
            action: 'schedule',
            task: result.task,
            start: result.start,
            end: result.end,
            message: `📅 Scheduled: ${result.task}`
          };

        case 'LIST_TASKS':
          result = await this.orchestrator.calendarAgent.listUpcomingTasks(7);
          const taskList = result.map(t => `• ${t.summary} at ${t.start?.dateTime || t.start?.date}`).join('\n');
          return {
            type: 'calendar',
            action: 'list',
            count: result.length,
            tasks: result,
            message: `📅 You have ${result.length} upcoming tasks:\n${taskList}`
          };

        case 'UPDATE_TASK':
          return {
            type: 'calendar',
            action: 'update',
            message: 'Task update coming soon!'
          };

        // REPORT HANDLERS
        case 'DAILY_REPORT':
          result = await this.orchestrator.reportAgent.generateDailyReport();
          return {
            type: 'report',
            period: 'daily',
            data: result,
            message: result.aiSummary
          };

        case 'WEEKLY_REPORT':
          result = await this.orchestrator.reportAgent.generateWeeklyReport();
          return {
            type: 'report',
            period: 'weekly',
            data: result,
            message: result.aiSummary
          };

        case 'PRODUCTIVITY_REPORT':
          result = await this.orchestrator.reportAgent.generateAISummary('productivity', {
            focus: 'task completion and email response metrics'
          });
          return {
            type: 'report',
            period: 'productivity',
            message: result
          };

        default:
          return {
            type: 'error',
            message: 'Unknown multi-agent command'
          };
      }
    } catch (err) {
      console.error('❌ Multi-agent command error:', err.message);
      return {
        type: 'error',
        message: `Error: ${err.message}`
      };
    }
  }

  async processVoiceInput(voiceText) {
    // Process through orchestrator
    return await this.orchestrator.routeUserRequest(voiceText);
  }

  isReady() {
    return this.enabled;
  }
}

module.exports = MultiAgentCommandHandler;

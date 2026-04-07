/* ==========================================
   AGENT ORCHESTRATOR
   Coordinates Email, Calendar, and Report Agents using LangGraph
   ========================================== */

const { Groq } = require('groq-sdk');
const EmailAgent = require('./email-agent');
const CalendarAgent = require('./calendar-agent');
const ReportAgent = require('./report-agent');

const groq = new Groq({
  apiKey: process.env.GROQ_API_KEY || localStorage?.getItem('groq_key')
});

class AgentOrchestrator {
  constructor(googleAuth, outlookAuth) {
    this.emailAgent = new EmailAgent(googleAuth);
    this.calendarAgent = new CalendarAgent(googleAuth, outlookAuth);
    this.reportAgent = new ReportAgent(this.emailAgent, this.calendarAgent);
    
    this.agents = {
      email: this.emailAgent,
      calendar: this.calendarAgent,
      report: this.reportAgent
    };

    this.conversationHistory = [];
    this.name = 'TaskAutomationOrchestrator';
  }

  async routeUserRequest(userInput) {
    console.log('\n🎯 Routing request:', userInput);

    // Step 1: Determine which agent(s) should handle this
    const routing = await this.determineRouting(userInput);
    console.log('📍 Routing decision:', routing);

    // Step 2: Execute requested actions
    const results = {};
    for (const agentName of routing.agents) {
      if (this.agents[agentName]) {
        results[agentName] = await this.agents[agentName].executeAction(
          routing.actions[agentName],
          routing.params[agentName]
        );
      }
    }

    // Step 3: Generate response
    const response = await this.generateResponse(userInput, results);
    
    // Store in history for context
    this.conversationHistory.push({
      timestamp: new Date(),
      input: userInput,
      routing,
      results,
      response
    });

    return {
      input: userInput,
      response,
      results,
      routing
    };
  }

  async determineRouting(userInput) {
    try {
      const message = await groq.messages.create({
        model: 'mixtral-8x7b-32768',
        max_tokens: 512,
        messages: [
          {
            role: 'user',
            content: `Analyze this user request and determine which agents should handle it.
          
User request: "${userInput}"

Available agents:
- email: Read, search, summarize emails
- calendar: Schedule tasks, list upcoming tasks
- report: Generate reports

Respond with JSON:
{
  "agents": ["email"|"calendar"|"report"],
  "actions": {
    "email": "read_emails|search_emails|summarize_email",
    "calendar": "schedule_task|list_tasks",
    "report": "daily_report|weekly_report|productivity_report"
  },
  "mainAgent": "primary_agent",
  "params": {
    "email": Optional params,
    "calendar": Optional params,
    "report": Optional params
  }
}

Return ONLY valid JSON, no markdown.`
          }
        ]
      });

      const text = message.content[0].type === 'text' ? message.content[0].text : '{}';
      const match = text.match(/\{[\s\S]*\}/);
      const parsed = match ? JSON.parse(match[0]) : {
        agents: ['email'],
        actions: { email: 'read_emails' },
        mainAgent: 'email',
        params: {}
      };

      return parsed;
    } catch (err) {
      console.error('❌ Error determining routing:', err.message);
      return {
        agents: ['email'],
        actions: { email: 'read_emails' },
        mainAgent: 'email',
        params: {}
      };
    }
  }

  async generateResponse(userInput, results) {
    try {
      const message = await groq.messages.create({
        model: 'mixtral-8x7b-32768',
        max_tokens: 1024,
        messages: [
          {
            role: 'user',
            content: `Based on the user request and results, generate a helpful response:

User request: "${userInput}"

Agent results:
${JSON.stringify(results, null, 2)}

Provide a natural, conversational response that summarizes the action taken and results.
Include specific details (email subjects, task names, numbers) when available.`
          }
        ]
      });

      return message.content[0].type === 'text' ? message.content[0].text : 'Action completed';
    } catch (err) {
      console.error('❌ Error generating response:', err.message);
      return 'Action completed successfully';
    }
  }

  async handleVoiceCommand(voiceInput) {
    // Voice commands are routed through here
    return await this.routeUserRequest(voiceInput);
  }

  getConversationHistory(limit = 10) {
    return this.conversationHistory.slice(-limit);
  }

  clearHistory() {
    this.conversationHistory = [];
  }

  // Getters for individual agents (for direct access if needed)
  getEmailAgent() {
    return this.emailAgent;
  }

  getCalendarAgent() {
    return this.calendarAgent;
  }

  getReportAgent() {
    return this.reportAgent;
  }
}

module.exports = AgentOrchestrator;

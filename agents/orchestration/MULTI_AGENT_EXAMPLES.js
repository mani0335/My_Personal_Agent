/* ==========================================
   MULTI-AGENT SYSTEM EXAMPLES
   Real-world usage patterns & workflows
   ========================================== */

/**
 * EXAMPLE 1: Initialize and execute simple goal
 */
async function example1_simpleGoal() {
  console.log('\n=== EXAMPLE 1: Simple Goal ===\n');

  const { initializeMultiAgentSystem } = require('./agents/orchestration/multi-agent-init.js');
  const system = await initializeMultiAgentSystem({ verbose: true });

  const result = await system.director.execute({
    goal: 'Open Google and search for weather',
    context: { topic: 'weather' }
  });

  console.log('Result:', result);
}

/**
 * EXAMPLE 2: Complex multi-step task
 */
async function example2_complexTask() {
  console.log('\n=== EXAMPLE 2: Complex Multi-Step Task ===\n');

  const { initializeMultiAgentSystem } = require('./agents/orchestration/multi-agent-init.js');
  const system = await initializeMultiAgentSystem({ verbose: true });

  const result = await system.director.execute({
    goal: 'Create a backup of my files and email it to myself',
    context: {
      email: 'user@example.com',
      backupPath: '/backups/',
      files: ['important.txt', 'data.xlsx']
    }
  });

  console.log('Result:', result);
  console.log('Execution took:', result.duration, 'ms');
}

/**
 * EXAMPLE 3: Use custom plan
 */
async function example3_customPlan() {
  console.log('\n=== EXAMPLE 3: Custom Plan ===\n');

  const { initializeMultiAgentSystem } = require('./agents/orchestration/multi-agent-init.js');
  const system = await initializeMultiAgentSystem();

  const { messageBus, planner } = system;

  // 1. Generate initial plan
  const plan = await messageBus.call('plan.generate', {
    goal: 'Organize my photos by month',
    context: { photoDir: '/photos/' }
  });

  console.log('Initial plan:', plan.steps.length, 'steps');

  // 2. Refine plan based on feedback
  const refinedPlan = await messageBus.call('plan.refine', {
    planId: plan.id,
    feedback: 'Only organize photos from 2024',
    newSteps: [
      { id: 'filter', action: 'filter_by_year', parameters: { year: 2024 } }
    ]
  });

  console.log('Refined plan:', refinedPlan.steps.length, 'steps');

  // 3. Execute refined plan
  const execution = await system.director.execute({
    goal: 'Organize my 2024 photos by month'
  });

  console.log('Execution completed:', execution.status);
}

/**
 * EXAMPLE 4: Memory operations
 */
async function example4_memoryOps() {
  console.log('\n=== EXAMPLE 4: Memory Operations ===\n');

  const { initializeMultiAgentSystem } = require('./agents/orchestration/multi-agent-init.js');
  const system = await initializeMultiAgentSystem();

  const { messageBus } = system;

  // 1. Save user preference
  await messageBus.call('memory.save', {
    key: 'user_theme',
    value: { color: 'dark', font: 'sans-serif' },
    type: 'long',
    tags: ['user', 'preferences']
  });

  // 2. Save execution result
  await messageBus.call('memory.save', {
    key: 'last_search',
    value: { query: 'weather new york', results: 42 },
    type: 'short',
    ttl: 3600000  // 1 hour
  });

  // 3. Load memory
  const theme = await messageBus.call('memory.load', {
    key: 'user_theme',
    type: 'long'
  });

  console.log('Loaded theme:', theme.value);

  // 4. Search memory
  const preferences = await messageBus.call('memory.search', {
    query: 'theme',
    tags: ['user']
  });

  console.log('Found preferences:', preferences.results.length);

  // 5. Get memory agent status
  const status = await messageBus.call('agent.status');
  console.log('Memory stats:', status);
}

/**
 * EXAMPLE 5: Monitor execution
 */
async function example5_monitoring() {
  console.log('\n=== EXAMPLE 5: Monitoring ===\n');

  const { initializeMultiAgentSystem } = require('./agents/orchestration/multi-agent-init.js');
  const system = await initializeMultiAgentSystem();

  const { director } = system;

  // 1. Check initial status
  console.log('Director status:', director.getStatus());

  // 2. Execute goal
  const execution = await director.execute({
    goal: 'Search and save data'
  });

  // 3. Get execution history
  const history = director.getHistory({ limit: 10 });
  console.log('Execution history:', history.length, 'entries');

  // 4. Get metrics
  const metrics = await director.getMetrics();
  console.log('Metrics:', metrics);

  // 5. Get all agent statuses
  const agentStatuses = await director.getAgentStatuses();
  console.log('Agent statuses:', agentStatuses);
}

/**
 * EXAMPLE 6: Error handling
 */
async function example6_errorHandling() {
  console.log('\n=== EXAMPLE 6: Error Handling ===\n');

  const { initializeMultiAgentSystem } = require('./agents/orchestration/multi-agent-init.js');
  const system = await initializeMultiAgentSystem();

  const { director } = system;

  try {
    // Execute goal that might fail
    const result = await director.execute({
      goal: 'Invalid goal that will fail'
    });

    console.log('Result status:', result.status);
    if (result.error) {
      console.log('Error:', result.error);
    }

    // Access execution history
    const failed = director.getHistory({ filter: 'failed' });
    console.log('Failed executions:', failed.length);

  } catch (error) {
    console.error('Caught error:', error.message);
  }
}

/**
 * EXAMPLE 7: Parallel task execution
 */
async function example7_parallelTasks() {
  console.log('\n=== EXAMPLE 7: Parallel Tasks ===\n');

  const { initializeMultiAgentSystem } = require('./agents/orchestration/multi-agent-init.js');
  const system = await initializeMultiAgentSystem();

  const { director } = system;

  // Execute multiple goals in parallel
  const goals = [
    'Search for weather',
    'Check stock prices',
    'Get news headlines'
  ];

  const executions = await Promise.all(
    goals.map(goal => director.execute({ goal }))
  );

  console.log('Parallel executions completed:');
  executions.forEach((exec, idx) => {
    console.log(`  ${goals[idx]}: ${exec.status} (${exec.duration}ms)`);
  });

  // Get metrics for parallel execution
  const metrics = await director.getMetrics();
  console.log('Total executions:', metrics.totalExecutions);
}

/**
 * EXAMPLE 8: Conversation workflow
 */
async function example8_conversationWorkflow() {
  console.log('\n=== EXAMPLE 8: Conversation Workflow ===\n');

  const { initializeMultiAgentSystem } = require('./agents/orchestration/multi-agent-init.js');
  const system = await initializeMultiAgentSystem();

  const { director, messageBus } = system;

  // Simulated conversation
  const conversation = [
    'Tell me about the weather',
    'What was my last search?',
    'Save my preferences'
  ];

  for (const message of conversation) {
    console.log(`User: ${message}`);

    // Check if it's a memory operation
    if (message.includes('last') || message.includes('preferences')) {
      const result = await messageBus.call('memory.search', {
        query: message
      });
      console.log(`Agent: Found ${result.results.length} results`);
    } else {
      // Execute as a goal
      const execution = await director.execute({ goal: message });
      console.log(`Agent: Completed (${execution.status})`);
    }
  }
}

/**
 * EXAMPLE 9: Custom tool registration
 */
async function example9_customTools() {
  console.log('\n=== EXAMPLE 9: Custom Tools ===\n');

  const { initializeMultiAgentSystem } = require('./agents/orchestration/multi-agent-init.js');
  const system = await initializeMultiAgentSystem();

  const { executor } = system;

  // Register custom tools
  executor.registerTool('send_email', async (args) => {
    const { to, subject, body } = args;
    console.log(`   📧 Sending email to ${to}: ${subject}`);
    return { success: true, messageId: 'msg_123' };
  }, { timeout: 10000 });

  executor.registerTool('get_weather', async (args) => {
    const { location } = args;
    console.log(`   🌤️  Getting weather for ${location}`);
    return { location, temperature: 72, condition: 'sunny' };
  }, { timeout: 5000 });

  // Execute with custom tools
  const result = await system.director.execute({
    goal: 'Get weather and send email'
  });

  console.log('Execution with custom tools:', result.status);
}

/**
 * EXAMPLE 10: Full application integration
 */
async function example10_applicationIntegration() {
  console.log('\n=== EXAMPLE 10: Full Application Integration ===\n');

  const { initializeMultiAgentSystem } = require('./agents/orchestration/multi-agent-init.js');

  // Initialize multi-agent system
  const system = await initializeMultiAgentSystem({ verbose: false });

  // In your application
  class AIAssistant {
    constructor(system) {
      this.system = system;
      this.userContext = {};
    }

    async processCommand(command, context = {}) {
      // Update context
      this.userContext = { ...this.userContext, ...context };

      // Execute with director
      const execution = await this.system.director.execute({
        goal: command,
        context: this.userContext
      });

      return {
        success: execution.status === 'completed',
        message: execution.error || 'Command executed',
        data: execution.results
      };
    }

    async rememberInfo(key, value) {
      await this.system.messageBus.call('memory.save', {
        key,
        value,
        type: 'long',
        tags: ['user_data']
      });
    }

    async getMetrics() {
      return await this.system.director.getMetrics();
    }
  }

  // Use in app
  const assistant = new AIAssistant(system);

  // Process commands
  await assistant.processCommand('Search weather', { location: 'NYC' });
  await assistant.rememberInfo('favorite_city', 'New York');

  // Get performance data
  const metrics = await assistant.getMetrics();
  console.log('App metrics:', metrics);
}

// === Export ===
if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    example1_simpleGoal,
    example2_complexTask,
    example3_customPlan,
    example4_memoryOps,
    example5_monitoring,
    example6_errorHandling,
    example7_parallelTasks,
    example8_conversationWorkflow,
    example9_customTools,
    example10_applicationIntegration
  };
}

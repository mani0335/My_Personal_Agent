/* ==========================================
   MULTI-AGENT SYSTEM INITIALIZATION
   Setup and integration guide
   ========================================== */

/**
 * Initialize complete multi-agent system
 */
async function initializeMultiAgentSystem(options = {}) {
  try {
    const { verbose = false } = options;

    // Import modules (for Node.js/Electron)
    let JSONRPCMessage, MessageBus, generateId, validateJSONRPC, messageBus;
    let PlannerAgent, ExecutorAgent, MemoryAgent, AgentDirector;

    if (typeof require !== 'undefined') {
      ({ JSONRPCMessage, MessageBus, generateId, validateJSONRPC, messageBus } = 
        require('./json-rpc-protocol.js') || {});
      PlannerAgent = require('../planner/planner-agent.js');
      ExecutorAgent = require('../executor/executor-agent.js');
      MemoryAgent = require('../memory-agent/memory-agent.js');
      AgentDirector = require('./agent-director.js');
    } else {
      // Browser environment - assume globals
      MessageBus = window.MessageBus || class {};
      messageBus = window.messageBus || new MessageBus();
      PlannerAgent = window.PlannerAgent || class {};
      ExecutorAgent = window.ExecutorAgent || class {};
      MemoryAgent = window.MemoryAgent || class {};
      AgentDirector = window.AgentDirector || class {};
    }

    // Create message bus
    const bus = messageBus || new MessageBus();

    // Instantiate agents
    const planner = new PlannerAgent('Planner', bus);
    const executor = new ExecutorAgent('Executor', bus);
    const memory = new MemoryAgent('Memory', bus);

    // Create director
    const director = new AgentDirector({
      name: 'Director',
      messageBus: bus,
      plannerAgent: planner,
      executorAgent: executor,
      memoryAgent: memory,
      verbose
    });

    // Initialize director
    await director.initialize({
      plannerAgent: planner,
      executorAgent: executor,
      memoryAgent: memory,
      verbose
    });

    console.log('✅ Multi-Agent System Initialized');
    console.log(`   Director: ${director.directorId}`);
    console.log(`   Agents: ${director.agents.size}`);
    console.log(`   Message Bus Ready`);

    return {
      director,
      planner,
      executor,
      memory,
      messageBus: bus
    };
  } catch (error) {
    console.error('Multi-Agent initialization error:', error);
    return null;
  }
}

/**
 * Example: Execute a goal with multi-agent system
 */
async function executeGoal(director, goal, context = {}) {
  console.log(`\n🎯 Executing: ${goal}`);

  const execution = await director.execute({
    goal,
    context,
    tools: ['browser', 'file_system', 'command']
  });

  return execution;
}

/**
 * Example: Full workflow
 */
async function runMultiAgentWorkflow() {
  console.log(`
╔════════════════════════════════════════════════════════════════╗
║        Multi-Agent System Workflow Example                     ║
╚════════════════════════════════════════════════════════════════╝
  `);

  // 1. Initialize system
  const system = await initializeMultiAgentSystem({ verbose: true });
  if (!system) {
    console.error('Failed to initialize system');
    return;
  }

  const { director } = system;

  // 2. Execute complex goals
  const goals = [
    'Search for weather in New York and save results',
    'Create a backup of important files',
    'Open VS Code and create a new project'
  ];

  for (const goal of goals) {
    const execution = await executeGoal(director, goal);
    
    console.log(`\nExecution Result:`);
    console.log(`  Status: ${execution.status}`);
    console.log(`  Duration: ${execution.duration}ms`);
    if (execution.error) {
      console.log(`  Error: ${execution.error}`);
    }
  }

  // 3. Get metrics
  const metrics = await director.getMetrics();
  console.log(`\nMetrics:`);
  console.log(JSON.stringify(metrics, null, 2));

  // 4. Get history
  const history = director.getHistory({ limit: 5 });
  console.log(`\nRecent Executions:`);
  history.forEach(h => {
    console.log(`  - ${h.goal} (${h.status}) in ${h.duration}ms`);
  });
}

// === Export ===
if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    initializeMultiAgentSystem,
    executeGoal,
    runMultiAgentWorkflow
  };
}

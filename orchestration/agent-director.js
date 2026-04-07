/* ==========================================
   ARIA v2.0 – Agent Director (Multi-Agent Orchestration)
   Coordinates specialized agents for complex tasks
   ========================================== */

const AgentDirector = (() => {
  const agents = new Map();
  const taskQueue = [];
  let isProcessing = false;

  // ═══════════════════════════════════════════════════════════════════
  // AGENT DEFINITIONS
  // ═══════════════════════════════════════════════════════════════════

  const AGENTS_CONFIG = {
    PLANNER: {
      id: 'planner-agent',
      role: 'Create multi-step plans',
      capabilities: ['plan_creation', 'reasoning', 'strategy'],
      execute: async (task) => {
        // Uses PlanningEngine
        if (typeof PlanningEngine !== 'undefined') {
          return await PlanningEngine.createPlan(task.request, task.context);
        }
        throw new Error('PlanningEngine not available');
      },
    },

    EXECUTOR: {
      id: 'executor-agent',
      role: 'Execute tools and actions',
      capabilities: ['tool_execution', 'action_queueing', 'error_recovery'],
      execute: async (task) => {
        // Uses ToolRegistry
        if (typeof ToolRegistry !== 'undefined') {
          return await ToolRegistry.execute(task.tool, task.params);
        }
        throw new Error('ToolRegistry not available');
      },
    },

    ANALYZER: {
      id: 'analyzer-agent',
      role: 'Analyze data and images',
      capabilities: ['data_analysis', 'image_analysis', 'pattern_detection'],
      execute: async (task) => {
        // Uses VisionEngine or data analysis
        if (task.type === 'image' && typeof VisionEngine !== 'undefined') {
          return await VisionEngine.analyzeImage(task.image, task.question);
        }
        return { error: 'Analyzer not configured' };
      },
    },

    MEMORY_MANAGER: {
      id: 'memory-agent',
      role: 'Manage knowledge and memory',
      capabilities: ['memory_storage', 'retrieval', 'consolidation'],
      execute: async (task) => {
        // Uses EnhancedMemory
        if (typeof EnhancedMemory !== 'undefined') {
          switch (task.operation) {
            case 'store':
              return EnhancedMemory.storeFact(task.category, task.key, task.value);
            case 'retrieve':
              return EnhancedMemory.retrieveFact(task.category, task.key);
            case 'recall':
              return EnhancedMemory.getRelevantMemories(task.query);
            default:
              throw new Error(`Unknown memory operation: ${task.operation}`);
          }
        }
        throw new Error('EnhancedMemory not available');
      },
    },

    SYSTEM_CONTROLLER: {
      id: 'system-agent',
      role: 'Control system and OS operations',
      capabilities: ['file_ops', 'app_launch', 'system_info', 'notifications'],
      execute: async (task) => {
        // Uses SystemControl
        if (typeof SystemControl !== 'undefined') {
          const action = task.action;
          if (typeof SystemControl[action] === 'function') {
            return await SystemControl[action](...(task.args || []));
          }
        }
        throw new Error(`SystemControl action not found: ${task.action}`);
      },
    },

    RAG_AGENT: {
      id: 'rag-agent',
      role: 'Retrieve from knowledge base',
      capabilities: ['document_search', 'knowledge_retrieval', 'citation'],
      execute: async (task) => {
        // TODO: Implement RAG integration
        return {
          query: task.query,
          results: [],
          note: 'RAG module in development',
        };
      },
    },

    COMMUNICATION_AGENT: {
      id: 'communication-agent',
      role: 'Handle natural language interface',
      capabilities: ['speech_synthesis', 'text_generation', 'voice_control'],
      execute: async (task) => {
        // Generates responses for user
        const GROQ_API_URL = 'https://api.groq.com/openai/v1/chat/completions';
        const apiKey = localStorage.getItem('aria_api_key');

        const response = await fetch(GROQ_API_URL, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${apiKey}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            model: 'llama-3.3-70b-versatile',
            messages: [
              { role: 'system', content: task.systemPrompt || '' },
              { role: 'user', content: task.message },
            ],
            temperature: 0.7,
            max_tokens: 500,
          }),
        });

        if (!response.ok) {
          throw new Error(`API Error: ${response.statusText}`);
        }

        const data = await response.json();
        return data.choices[0].message.content;
      },
    },
  };

  // ═══════════════════════════════════════════════════════════════════
  // AGENT REGISTRY
  // ═══════════════════════════════════════════════════════════════════

  function registerAgent(agentConfig) {
    agents.set(agentConfig.id, {
      ...agentConfig,
      createdAt: Date.now(),
      tasksCompleted: 0,
      tasksFailedCount: 0,
    });
    console.log(`✅ Registered agent: ${agentConfig.role} (${agentConfig.id})`);
  }

  // Register built-in agents
  Object.values(AGENTS_CONFIG).forEach(registerAgent);

  function getAgent(agentId) {
    return agents.get(agentId);
  }

  function listAgents() {
    return Array.from(agents.values()).map((agent) => ({
      id: agent.id,
      role: agent.role,
      capabilities: agent.capabilities,
      tasksCompleted: agent.tasksCompleted,
    }));
  }

  // ═══════════════════════════════════════════════════════════════════
  // TASK ROUTING & EXECUTION
  // ═══════════════════════════════════════════════════════════════════

  /**
   * Route a task to the appropriate agent
   */
  function routeTask(task) {
    // Task structure:
    // {
    //   id: string,
    //   type: 'planning' | 'execution' | 'analysis' | 'memory' | etc
    //   priority: 'high' | 'normal' | 'low'
    //   request: string,
    //   context: object,
    //   callback: function
    // }

    const agentMap = {
      planning: 'planner-agent',
      execution: 'executor-agent',
      analysis: 'analyzer-agent',
      memory: 'memory-agent',
      system: 'system-agent',
      rag: 'rag-agent',
      communication: 'communication-agent',
    };

    const agentId = agentMap[task.type] || 'communication-agent';
    task.agentId = agentId;
    task.createdAt = Date.now();
    task.status = 'queued';

    // Sort by priority
    const priorityMap = { high: 0, normal: 1, low: 2 };
    task.priorityValue = priorityMap[task.priority] || 1;

    taskQueue.push(task);
    taskQueue.sort((a, b) => a.priorityValue - b.priorityValue);

    console.log(`📋 Task queued: ${task.type} (priority: ${task.priority})`);

    processQueue();

    return task.id;
  }

  /**
   * Process task queue
   */
  async function processQueue() {
    if (isProcessing || taskQueue.length === 0) {
      return;
    }

    isProcessing = true;

    while (taskQueue.length > 0) {
      const task = taskQueue.shift();
      const agent = getAgent(task.agentId);

      if (!agent) {
        console.error(`❌ Agent not found: ${task.agentId}`);
        continue;
      }

      try {
        task.status = 'executing';
        const startTime = Date.now();

        const result = await agent.execute(task);

        const duration = Date.now() - startTime;

        task.status = 'completed';
        task.result = result;
        task.duration = duration;
        agent.tasksCompleted++;

        console.log(`✅ Task completed: ${task.type} (${duration}ms)`);

        if (task.callback) {
          task.callback(result);
        }
      } catch (error) {
        console.error(`❌ Task failed: ${task.id}`, error.message);

        task.status = 'failed';
        task.error = error.message;
        agent.tasksFailedCount++;

        if (task.callback) {
          task.callback({ error: error.message });
        }
      }
    }

    isProcessing = false;
  }

  // ═══════════════════════════════════════════════════════════════════
  // COMPLEX TASK ORCHESTRATION
  // ═══════════════════════════════════════════════════════════════════

  /**
   * Execute a complex multi-agent workflow
   * Example: "Plan my day" requires: Planner → Executor → Manager → Communicator
   */
  async function executeWorkflow(request, options = {}) {
    const workflowId = Math.random().toString(36).substr(2, 9);

    console.log(`\n🔄 Executing Workflow: ${request}`);
    console.log(`📊 Workflow ID: ${workflowId}`);

    const steps = [];

    // Step 1: Planner creates plan
    const planResult = await new Promise((resolve) => {
      routeTask({
        id: `${workflowId}-plan`,
        type: 'planning',
        priority: 'high',
        request,
        context: options.context || {},
        callback: resolve,
      });
    });

    steps.push({ step: 'planning', result: planResult });

    if (!planResult || planResult.error) {
      return { success: false, workflowId, steps };
    }

    // Step 2: Execute plan (if available)
    if (typeof PlanningEngine !== 'undefined' && planResult.steps) {
      const executionResult = await PlanningEngine.executePlan(planResult);
      steps.push({ step: 'execution', result: executionResult });
    }

    // Step 3: Consolidate memory
    if (typeof EnhancedMemory !== 'undefined') {
      const memoryResult = EnhancedMemory.consolidateMemory();
      steps.push({ step: 'memory_consolidation', result: memoryResult });
    }

    // Step 4: Generate response
    const responseResult = await new Promise((resolve) => {
      routeTask({
        id: `${workflowId}-response`,
        type: 'communication',
        priority: 'normal',
        message: `Summarize the results: ${JSON.stringify(steps)}`,
        systemPrompt: 'You are helpful assistant. Provide concise summary.',
        callback: resolve,
      });
    });

    steps.push({ step: 'communication', result: responseResult });

    console.log(`✅ Workflow completed: ${workflowId}`);

    return {
      success: true,
      workflowId,
      request,
      steps,
      finalResponse: responseResult,
    };
  }

  // ═══════════════════════════════════════════════════════════════════
  // STATISTICS & MONITORING
  // ═══════════════════════════════════════════════════════════════════

  function getStats() {
    const stats = {
      agents: agents.size,
      tasksQueued: taskQueue.length,
      isProcessing,
      summary: Array.from(agents.values()).map((agent) => ({
        agent: agent.role,
        completed: agent.tasksCompleted,
        failed: agent.tasksFailedCount,
        successRate:
          agent.tasksCompleted + agent.tasksFailedCount === 0
            ? 'N/A'
            : Math.round(
              (agent.tasksCompleted /
                (agent.tasksCompleted + agent.tasksFailedCount)) *
                100
            ) + '%',
      })),
    };
    return stats;
  }

  // ═══════════════════════════════════════════════════════════════════
  // EXPORT
  // ═══════════════════════════════════════════════════════════════════

  return {
    registerAgent,
    getAgent,
    listAgents,
    routeTask,
    executeWorkflow,
    getStats,
  };
})();

console.log('✅ Agent Director Ready - Multi-Agent System Active');

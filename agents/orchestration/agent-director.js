/* ==========================================
   AGENT DIRECTOR
   Master orchestrator coordinating all agents
   ========================================== */

class AgentDirector {
  constructor(options = {}) {
    this.name = options.name || 'Director';
    this.directorId = `director_${Date.now()}`;
    this.verbose = options.verbose || false;

    // Initialize message bus
    const { MessageBus } = require('./json-rpc-protocol.js') || {};
    this.messageBus = options.messageBus || new (MessageBus || class {
      registerMethod() {}
      call() {}
      notify() {}
    })();

    // Sub-agents
    this.agents = new Map();
    this.planner = null;
    this.executor = null;
    this.memory = null;

    // Execution state
    this.currentTask = null;
    this.taskQueue = [];
    this.executionHistory = [];
    this.isRunning = false;
    this.maxHistory = 100;
  }

  /**
   * Initialize director and all agents
   */
  async initialize(options = {}) {
    this.log('Initializing Agent Director...');

    try {
      // Load agents if provided
      if (options.plannerAgent) {
        this.addAgent('planner', options.plannerAgent);
        this.planner = options.plannerAgent;
      }

      if (options.executorAgent) {
        this.addAgent('executor', options.executorAgent);
        this.executor = options.executorAgent;
      }

      if (options.memoryAgent) {
        this.addAgent('memory', options.memoryAgent);
        this.memory = options.memoryAgent;
      }

      // Register director methods
      this.registerDirectorMethods();

      // Enable verbose mode if requested
      if (options.verbose) {
        this.enableVerboseLogging();
      }

      this.log('✅ Agent Director initialized');
      this.log(`Active agents: ${this.agents.size}`);

      return true;
    } catch (error) {
      console.error('Director initialization error:', error);
      return false;
    }
  }

  /**
   * Add agent to director
   */
  addAgent(name, agent) {
    this.agents.set(name, agent);
    
    // Register agent with message bus
    if (agent.register && this.messageBus) {
      agent.register(this.messageBus);
    }

    this.log(`Agent added: ${name}`);
  }

  /**
   * Register director RPC methods
   */
  registerDirectorMethods() {
    if (!this.messageBus) return;

    this.messageBus.registerMethod('director.execute', (params) => this.execute(params));
    this.messageBus.registerMethod('director.executeStep', (params) => this.executeStep(params));
    this.messageBus.registerMethod('director.status', () => this.getStatus());
    this.messageBus.registerMethod('director.history', (params) => this.getHistory(params));
    this.messageBus.registerMethod('director.cancel', () => this.cancel());
    this.messageBus.registerMethod('agent.ping', () => ({ agent: 'Director', status: 'alive' }));
  }

  /**
   * Execute goal (main orchestration)
   */
  async execute(params) {
    const { goal, context = {}, tools = [] } = params;

    this.log(`\n${'='.repeat(60)}`);
    this.log(`🎯 EXECUTING GOAL: ${goal}`);
    this.log(`${'='.repeat(60)}\n`);

    const execution = {
      id: this.generateExecutionId(),
      goal,
      context,
      tools,
      status: 'running',
      startTime: Date.now(),
      plan: null,
      steps: [],
      results: [],
      error: null
    };

    this.currentTask = execution;
    this.isRunning = true;

    try {
      // STEP 1: Planning
      this.log('📋 STEP 1: Generating Plan...');
      const plan = await this.planTask(goal, context, tools);
      execution.plan = plan;

      if (!plan || plan.status === 'failed') {
        throw new Error('Plan generation failed');
      }

      this.log(`✓ Plan generated with ${plan.steps.length} steps\n`);

      // STEP 2: Execution
      this.log('⚙️  STEP 2: Executing Plan...');
      const results = await this.executePlan(plan);
      execution.results = results;

      this.log(`✓ Plan execution completed\n`);

      // STEP 3: Store results in memory
      this.log('💾 STEP 3: Storing Results...');
      if (this.memory) {
        await this.messageBus.call('memory.save', {
          key: `execution_${execution.id}`,
          value: execution,
          type: 'long',
          tags: ['execution', 'completed']
        });
      }

      this.log(`✓ Results stored\n`);

      execution.status = 'completed';
      execution.duration = Date.now() - execution.startTime;

      this.log(`✅ GOAL COMPLETED IN ${execution.duration}ms\n`);

    } catch (error) {
      execution.status = 'failed';
      execution.error = error.message;
      execution.duration = Date.now() - execution.startTime;

      this.log(`❌ EXECUTION FAILED: ${error.message}\n`);
    } finally {
      this.isRunning = false;
      this.recordExecution(execution);
    }

    return execution;
  }

  /**
   * Plan task using planner agent
   */
  async planTask(goal, context, tools) {
    try {
      if (!this.messageBus) {
        throw new Error('Message bus not initialized');
      }

      const plan = await this.messageBus.call('plan.generate', {
        goal,
        context,
        tools
      });

      return plan;
    } catch (error) {
      this.log(`❌ Planning error: ${error.message}`);
      return { status: 'failed', error: error.message };
    }
  }

  /**
   * Execute plan
   */
  async executePlan(plan) {
    const results = [];

    if (!plan.steps || plan.steps.length === 0) {
      return [];
    }

    for (const step of plan.steps) {
      this.log(`\n  Step ${step.id}: ${step.action || step.goal}`);
      
      try {
        const result = await this.executeStep(step);
        results.push(result);

        if (result.error && step.retry) {
          this.log(`    ⚠️  Retrying step ${step.id}...`);
          const retryResult = await this.executeStep(step);
          results.push(retryResult);
        }

        if (result.error && !step.retry) {
          this.log(`    ❌ Step failed: ${result.error}`);
          throw new Error(`Step ${step.id} failed: ${result.error}`);
        }

        this.log(`    ✓ Step completed`);

      } catch (error) {
        this.log(`    ❌ Error: ${error.message}`);
        results.push({
          stepId: step.id,
          error: error.message,
          status: 'failed'
        });

        // Stop on critical error
        throw error;
      }
    }

    return results;
  }

  /**
   * Execute single step
   */
  async executeStep(params) {
    try {
      if (!this.messageBus || !params.tool) {
        throw new Error('Invalid step parameters');
      }

      const result = await this.messageBus.call('execute.action', {
        action: params.action || params.goal,
        tool: params.tool || 'default',
        args: params.parameters || params.args || {}
      });

      return result;
    } catch (error) {
      return {
        error: error.message,
        status: 'failed'
      };
    }
  }

  /**
   * Cancel current execution
   */
  cancel() {
    if (this.currentTask) {
      this.currentTask.status = 'cancelled';
      this.isRunning = false;
      this.log('⛔ Execution cancelled');
      return { success: true };
    }
    return { success: false, error: 'No active execution' };
  }

  /**
   * Get director status
   */
  getStatus() {
    return {
      director: this.name,
      directorId: this.directorId,
      status: this.isRunning ? 'busy' : 'idle',
      activeAgents: this.agents.size,
      agents: Array.from(this.agents.keys()),
      currentTask: this.currentTask ? {
        id: this.currentTask.id,
        goal: this.currentTask.goal,
        status: this.currentTask.status,
        progress: this.currentTask.results.length
      } : null,
      executionsCompleted: this.executionHistory.length,
      uptime: process.uptime?.() || 0
    };
  }

  /**
   * Get execution history
   */
  getHistory(params = {}) {
    const { limit = 20, filter = 'all' } = params;

    let history = this.executionHistory;

    if (filter === 'completed') {
      history = history.filter(e => e.status === 'completed');
    } else if (filter === 'failed') {
      history = history.filter(e => e.status === 'failed');
    }

    return history.slice(-limit);
  }

  /**
   * Record execution
   */
  recordExecution(execution) {
    this.executionHistory.push({
      id: execution.id,
      goal: execution.goal,
      status: execution.status,
      duration: execution.duration,
      stepsCount: execution.plan?.steps?.length || 0,
      timestamp: Date.now(),
      error: execution.error
    });

    // Keep history size manageable
    if (this.executionHistory.length > this.maxHistory) {
      this.executionHistory.shift();
    }
  }

  /**
   * Get all agent statuses
   */
  async getAgentStatuses() {
    const statuses = {};

    for (const [name, agent] of this.agents.entries()) {
      try {
        const status = await this.messageBus.call(`agent.status`);
        statuses[name] = status;
      } catch (error) {
        statuses[name] = { error: error.message };
      }
    }

    return statuses;
  }

  /**
   * Enable verbose logging
   */
  enableVerboseLogging() {
    this.verbose = true;
    
    for (const agent of this.agents.values()) {
      if (agent.verbose !== undefined) {
        agent.verbose = true;
      }
    }

    this.log('Verbose logging enabled');
  }

  /**
   * Get metrics/statistics
   */
  async getMetrics() {
    const completed = this.executionHistory.filter(e => e.status === 'completed').length;
    const failed = this.executionHistory.filter(e => e.status === 'failed').length;
    const avgDuration = completed > 0
      ? this.executionHistory
          .filter(e => e.status === 'completed')
          .reduce((sum, e) => sum + e.duration, 0) / completed
      : 0;

    return {
      totalExecutions: this.executionHistory.length,
      completedExecutions: completed,
      failedExecutions: failed,
      successRate: completed / (completed + failed) || 0,
      averageDuration: Math.round(avgDuration),
      activeTasks: this.isRunning ? 1 : 0,
      agents: {
        total: this.agents.size,
        active: Array.from(this.agents.keys())
      }
    };
  }

  /**
   * Generate unique execution ID
   */
  generateExecutionId() {
    return `exec_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  /**
   * Log with prefix
   */
  log(...args) {
    if (this.verbose) {
      console.log(`[${this.name}]`, ...args);
    }
  }
}

// === Export ===
if (typeof module !== 'undefined' && module.exports) {
  module.exports = AgentDirector;
}

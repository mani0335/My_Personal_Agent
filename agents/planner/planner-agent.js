/* ==========================================
   PLAN AGENT
   Generates multi-step execution plans
   ========================================== */

class PlannerAgent {
  constructor(name = 'Planner', messageBus = null) {
    this.name = name;
    this.agentId = `planner_${Date.now()}`;
    this.messageBus = messageBus;
    this.plans = new Map();
    this.strategies = [];
    this.maxSteps = 20;
    this.verbose = false;
  }

  /**
   * Register with message bus
   */
  register(bus) {
    this.messageBus = bus;
    
    bus.registerMethod('plan.generate', (params) => this.generatePlan(params));
    bus.registerMethod('plan.refine', (params) => this.refinePlan(params));
    bus.registerMethod('agent.ping', () => ({ agent: this.name, status: 'alive' }));
    bus.registerMethod('agent.status', () => this.getStatus());
    
    this.log(`Planner registered with message bus`);
  }

  /**
   * Generate execution plan from goal
   */
  async generatePlan(params) {
    const { goal, context = {}, tools = [] } = params;
    
    this.log(`Generating plan for: ${goal}`);

    const plan = {
      id: this.generatePlanId(),
      goal,
      context,
      tools,
      steps: [],
      status: 'generating',
      createdAt: Date.now(),
      metadata: {
        reasoning: [],
        alternatives: [],
        estimatedDuration: 0,
        estimatedSteps: 0
      }
    };

    try {
      // Decompose goal into steps
      const steps = await this.decompose(goal, context, tools);
      
      plan.steps = steps;
      plan.status = 'ready';
      plan.metadata.estimatedSteps = steps.length;

      // Store plan
      this.plans.set(plan.id, plan);

      this.log(`Plan generated with ${steps.length} steps`);
      return plan;
    } catch (error) {
      plan.status = 'failed';
      plan.error = error.message;
      return plan;
    }
  }

  /**
   * Decompose goal into steps
   */
  async decompose(goal, context = {}, tools = []) {
    const steps = [];
    
    // Analyze goal
    const analysis = this.analyzeGoal(goal);
    
    if (analysis.type === 'simple') {
      // Single action
      steps.push({
        id: '1',
        action: analysis.action,
        parameters: analysis.params,
        tool: analysis.tool,
        retry: true,
        timeout: 30000
      });
    } else if (analysis.type === 'multi_step') {
      // Multiple sequential actions
      const subgoals = analysis.subgoals || [];
      
      for (let i = 0; i < subgoals.length; i++) {
        const subgoal = subgoals[i];
        steps.push({
          id: String(i + 1),
          goal: subgoal,
          action: this.goalToAction(subgoal),
          depends_on: i > 0 ? String(i) : null,
          retry: true,
          timeout: 30000
        });
      }
    } else if (analysis.type === 'conditional') {
      // Conditional branching
      steps.push({
        id: '1',
        type: 'evaluate_condition',
        condition: analysis.condition,
        true_path: analysis.true_steps || [],
        false_path: analysis.false_steps || []
      });
    } else if (analysis.type === 'parallel') {
      // Parallel execution
      const parallel_goals = analysis.parallel_goals || [];
      
      for (let i = 0; i < parallel_goals.length; i++) {
        steps.push({
          id: String(i + 1),
          goal: parallel_goals[i],
          action: this.goalToAction(parallel_goals[i]),
          parallel: true,
          timeout: 30000
        });
      }
    }

    return steps;
  }

  /**
   * Analyze goal structure
   */
  analyzeGoal(goal) {
    goal = goal.toLowerCase();

    // Check for keywords
    if (goal.includes('and') && goal.split('and').length > 1) {
      return {
        type: 'multi_step',
        subgoals: goal.split(/and|,/).map(s => s.trim()).filter(s => s)
      };
    }

    if (goal.includes('if') || goal.includes('then')) {
      return {
        type: 'conditional',
        condition: goal.split('if')[1]?.split('then')[0]?.trim() || '',
        true_steps: [goal.split('then')[1]?.trim() || ''],
        false_steps: []
      };
    }

    if (goal.includes('also') || goal.includes('meanwhile')) {
      return {
        type: 'parallel',
        parallel_goals: goal.split(/also|meanwhile/).map(s => s.trim()).filter(s => s)
      };
    }

    return {
      type: 'simple',
      action: goal,
      params: {},
      tool: this.inferTool(goal)
    };
  }

  /**
   * Convert goal to action
   */
  goalToAction(goal) {
    const patterns = {
      'open': 'app_launch',
      'search': 'web_search',
      'send': 'send_message',
      'create': 'create_file',
      'delete': 'delete_file',
      'read': 'read_file',
      'write': 'write_file',
      'screenshot': 'capture_screen',
      'click': 'click_element'
    };

    for (const [keyword, action] of Object.entries(patterns)) {
      if (goal.includes(keyword)) {
        return action;
      }
    }

    return 'execute_command';
  }

  /**
   * Infer required tool
   */
  inferTool(goal) {
    if (goal.includes('youtube') || goal.includes('google')) return 'browser';
    if (goal.includes('file')) return 'file_system';
    if (goal.includes('email')) return 'email';
    if (goal.includes('slack')) return 'chat';
    if (goal.includes('schedule') || goal.includes('calendar')) return 'calendar';
    return 'default';
  }

  /**
   * Refine plan
   */
  async refinePlan(params) {
    const { planId, feedback, newSteps = null } = params;
    
    const plan = this.plans.get(planId);
    if (!plan) {
      throw new Error(`Plan not found: ${planId}`);
    }

    this.log(`Refining plan ${planId}`);

    // Add feedback to metadata
    plan.metadata.reasoning.push(feedback);

    // Replace or add steps if provided
    if (newSteps) {
      plan.steps = [...plan.steps, ...newSteps];
    }

    // Optimize step order
    plan.steps = this.optimizeStepOrder(plan.steps);

    plan.metadata.estimatedSteps = plan.steps.length;

    return plan;
  }

  /**
   * Optimize step execution order
   */
  optimizeStepOrder(steps) {
    // Topological sort by dependencies
    const result = [];
    const visited = new Set();
    const visiting = new Set();

    const visit = (step) => {
      if (visited.has(step.id)) return;
      if (visiting.has(step.id)) return; // Cycle detection

      visiting.add(step.id);

      // Visit dependencies first
      if (step.depends_on) {
        const depStep = steps.find(s => s.id === step.depends_on);
        if (depStep && !visited.has(depStep.id)) {
          visit(depStep);
        }
      }

      visiting.delete(step.id);
      visited.add(step.id);
      result.push(step);
    };

    steps.forEach(step => visit(step));
    return result;
  }

  /**
   * Get plan by ID
   */
  getPlan(planId) {
    return this.plans.get(planId) || null;
  }

  /**
   * Get all plans
   */
  getAllPlans() {
    return Array.from(this.plans.values());
  }

  /**
   * Get agent status
   */
  getStatus() {
    return {
      agent: this.name,
      agentId: this.agentId,
      status: 'active',
      plansGenerated: this.plans.size,
      maxSteps: this.maxSteps,
      uptime: process.uptime?.() || 0
    };
  }

  /**
   * Generate unique plan ID
   */
  generatePlanId() {
    return `plan_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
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
  module.exports = PlannerAgent;
}

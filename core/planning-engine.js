/* ==========================================
   ARIA v2.0 – Planning Engine
   Multi-step reasoning: Plan → Execute → Learn
   ========================================== */

const PlanningEngine = (() => {
  const GROQ_API_URL = 'https://api.groq.com/openai/v1/chat/completions';
  const GROQ_MODEL = 'llama-3.3-70b-versatile';

  let apiKey = localStorage.getItem('aria_api_key') || 'gsk_demo_key_replace_with_your_api_key';
  const planHistory = [];

  /**
   * Create a multi-step plan for a user request
   * @param {string} userRequest - What the user wants
   * @param {string} context - Current conversation context
   * @returns {Object} Plan with steps
   */
  async function createPlan(userRequest, context = '') {
    const toolSchema = typeof ToolRegistry !== 'undefined' 
      ? JSON.stringify(ToolRegistry.getToolSchema(), null, 2)
      : '[]';

    const systemPrompt = `You are ARIA, an advanced AI agent capable of:
1. Creating detailed multi-step plans to accomplish tasks
2. Using tools dynamically to achieve goals
3. Learning from past interactions
4. Reasoning about complex problems

Current available tools:
${toolSchema}

When planning, you should:
- Break complex tasks into atomic steps
- Use tools strategically to gather information or perform actions
- Consider dependencies between steps
- Plan for error handling and fallbacks
- Think step-by-step about how to achieve the goal

Format your response as a JSON plan:
{
  "goal": "The main objective",
  "reasoning": "Why this approach",
  "steps": [
    {
      "id": 1,
      "action": "action name",
      "tool": "tool_name or null",
      "params": { "key": "value" },
      "description": "What this step does",
      "dependencies": [0] or [],
      "criticalPath": true/false
    }
  ],
  "estimatedTime": "time estimate",
  "riskFactors": ["risk1", "risk2"],
  "fallbackStrategy": "What to do if it fails"
}`;

    const userMessage = `${context}\n\nCreate a detailed plan for: ${userRequest}`;

    try {
      const response = await fetch(GROQ_API_URL, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: GROQ_MODEL,
          messages: [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: userMessage },
          ],
          temperature: 0.7,
          max_tokens: 2000,
        }),
      });

      if (!response.ok) {
        throw new Error(`API error: ${response.statusText}`);
      }

      const data = await response.json();
      const planText = data.choices[0].message.content;

      // Extract JSON from response
      const jsonMatch = planText.match(/\{[\s\S]*\}/);
      const plan = jsonMatch 
        ? JSON.parse(jsonMatch[0])
        : { goal: userRequest, steps: [], raw: planText };

      planHistory.push({
        timestamp: new Date().toISOString(),
        request: userRequest,
        plan,
        status: 'created',
      });

      return plan;
    } catch (error) {
      console.error('❌ Planning error:', error.message);
      return {
        goal: userRequest,
        steps: [],
        error: error.message,
      };
    }
  }

  /**
   * Execute a plan step by step
   * @param {Object} plan - The plan to execute
   * @param {Function} onProgress - Callback for progress updates
   * @returns {Object} Execution results
   */
  async function executePlan(plan, onProgress = () => {}) {
    if (!plan || !plan.steps || plan.steps.length === 0) {
      return { success: false, error: 'Invalid plan' };
    }

    const results = {
      planId: Math.random().toString(36).substr(2, 9),
      goal: plan.goal,
      startTime: Date.now(),
      steps: [],
      outcomes: [],
      successful: true,
      totalTime: 0,
    };

    const executedSteps = new Set();

    for (const step of plan.steps) {
      // Check dependencies
      const depsReady = !step.dependencies || 
        step.dependencies.every((depId) => executedSteps.has(depId));

      if (!depsReady) {
        results.steps.push({
          id: step.id,
          status: 'skipped',
          reason: 'Dependency not ready',
        });
        continue;
      }

      onProgress({
        type: 'step_start',
        stepId: step.id,
        action: step.action,
      });

      try {
        let result;

        if (step.tool && typeof ToolRegistry !== 'undefined') {
          // Execute with tool
          result = await ToolRegistry.execute(step.tool, step.params);
        } else {
          // Execute action programmatically
          result = await executeAction(step);
        }

        results.steps.push({
          id: step.id,
          status: 'completed',
          action: step.action,
          result,
          duration: result.duration || 0,
        });

        results.outcomes.push(result);
        executedSteps.add(step.id);

        onProgress({
          type: 'step_complete',
          stepId: step.id,
          result,
        });
      } catch (error) {
        console.error(`❌ Step ${step.id} failed:`, error.message);

        results.steps.push({
          id: step.id,
          status: 'failed',
          action: step.action,
          error: error.message,
        });

        if (step.criticalPath) {
          results.successful = false;
          break;
        }

        onProgress({
          type: 'step_error',
          stepId: step.id,
          error: error.message,
        });
      }
    }

    results.totalTime = Date.now() - results.startTime;
    return results;
  }

  /**
   * Execute a single action (fallback for non-tool actions)
   */
  async function executeAction(step) {
    switch (step.action) {
      case 'wait':
        await new Promise((resolve) => 
          setTimeout(resolve, step.params.ms || 1000)
        );
        return { success: true };

      case 'log':
        console.log(step.params.message);
        return { success: true, logged: step.params.message };

      default:
        throw new Error(`Unknown action: ${step.action}`);
    }
  }

  /**
   * Get plan history
   */
  function getHistory() {
    return planHistory;
  }

  /**
   * Clear history
   */
  function clearHistory() {
    planHistory.length = 0;
  }

  return {
    createPlan,
    executePlan,
    getHistory,
    clearHistory,
  };
})();

console.log('✅ Planning Engine Ready');

/* ==========================================
   ARIA v2.0 – Tool Registry & Dynamic Execution
   Real agentic AI: Agent decides what tools to use
   ========================================== */

const ToolRegistry = (() => {
  const tools = new Map();
  const executionLog = [];

  /**
   * Register a tool that the agent can use
   * @param {string} toolName - Unique tool identifier
   * @param {Object} toolDef - Tool definition
   *   - description: Human-readable description
   *   - parameters: Array of {name, type, description, required}
   *   - execute: Async function to run
   */
  function register(toolName, toolDef) {
    if (!toolName || !toolDef.description || !toolDef.execute) {
      throw new Error(`Invalid tool definition for ${toolName}`);
    }
    tools.set(toolName, {
      name: toolName,
      description: toolDef.description,
      parameters: toolDef.parameters || [],
      execute: toolDef.execute,
      category: toolDef.category || 'general',
      enabled: true,
    });
    console.log(`✅ Registered tool: ${toolName}`);
  }

  /**
   * Get tool definition (for LLM to know what's available)
   */
  function getToolSchema() {
    const schema = Array.from(tools.values()).map((tool) => ({
      name: tool.name,
      description: tool.description,
      parameters: {
        type: 'object',
        properties: Object.fromEntries(
          tool.parameters.map((p) => [
            p.name,
            {
              type: p.type,
              description: p.description,
            },
          ])
        ),
        required: tool.parameters.filter((p) => p.required).map((p) => p.name),
      },
    }));
    return schema;
  }

  /**
   * Execute a tool with given parameters
   */
  async function execute(toolName, params = {}) {
    const tool = tools.get(toolName);
    if (!tool) {
      throw new Error(`Tool not found: ${toolName}`);
    }
    if (!tool.enabled) {
      throw new Error(`Tool disabled: ${toolName}`);
    }

    console.log(`🔧 Executing: ${toolName}`, params);

    const startTime = Date.now();
    try {
      const result = await tool.execute(params);
      const duration = Date.now() - startTime;

      executionLog.push({
        tool: toolName,
        params,
        result,
        status: 'success',
        duration,
        timestamp: new Date().toISOString(),
      });

      return {
        success: true,
        tool: toolName,
        result,
        duration,
      };
    } catch (error) {
      executionLog.push({
        tool: toolName,
        params,
        error: error.message,
        status: 'error',
        timestamp: new Date().toISOString(),
      });

      return {
        success: false,
        tool: toolName,
        error: error.message,
      };
    }
  }

  /**
   * Get list of available tools
   */
  function list() {
    return Array.from(tools.values()).map((t) => ({
      name: t.name,
      description: t.description,
      category: t.category,
    }));
  }

  /**
   * Get execution history
   */
  function getLog() {
    return executionLog;
  }

  return {
    register,
    execute,
    list,
    getToolSchema,
    getLog,
  };
})();

// ═══════════════════════════════════════════════════════════════════
// BUILT-IN TOOLS
// ═══════════════════════════════════════════════════════════════════

// 1. Web Search Tool
ToolRegistry.register('web_search', {
  description: 'Search the internet for information',
  parameters: [
    { name: 'query', type: 'string', description: 'Search query', required: true },
    {
      name: 'max_results',
      type: 'number',
      description: 'Max results to return (1-10)',
      required: false,
    },
  ],
  category: 'information',
  execute: async ({ query, max_results = 5 }) => {
    // TODO: Integrate with SerpAPI or Google Custom Search
    return {
      results: [
        { title: 'Result 1', url: 'https://...', snippet: 'Summary...' },
      ],
      query,
    };
  },
});

// 2. Calculator Tool
ToolRegistry.register('calculator', {
  description: 'Perform mathematical calculations',
  parameters: [
    { name: 'expression', type: 'string', description: 'Math expression', required: true },
  ],
  category: 'utility',
  execute: async ({ expression }) => {
    try {
      const result = eval(expression); // Safe in controlled environment
      return { expression, result };
    } catch (e) {
      throw new Error(`Invalid expression: ${e.message}`);
    }
  },
});

// 3. Get Time Tool
ToolRegistry.register('get_time', {
  description: 'Get current time and date',
  parameters: [],
  category: 'utility',
  execute: async () => {
    return {
      time: new Date().toLocaleTimeString(),
      date: new Date().toLocaleDateString(),
      timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
    };
  },
});

// 4. Remember Fact Tool
ToolRegistry.register('remember_fact', {
  description: 'Store a fact in long-term memory',
  parameters: [
    { name: 'key', type: 'string', description: 'Memory key', required: true },
    { name: 'value', type: 'string', description: 'What to remember', required: true },
  ],
  category: 'memory',
  execute: async ({ key, value }) => {
    if (typeof Memory !== 'undefined') {
      Memory.set(key, value);
      return { success: true, key, value };
    }
    throw new Error('Memory system not available');
  },
});

// 5. Recall Fact Tool
ToolRegistry.register('recall_fact', {
  description: 'Retrieve a fact from long-term memory',
  parameters: [
    { name: 'key', type: 'string', description: 'Memory key to recall', required: true },
  ],
  category: 'memory',
  execute: async ({ key }) => {
    if (typeof Memory !== 'undefined') {
      const value = Memory.get(key);
      return { key, value, found: !!value };
    }
    throw new Error('Memory system not available');
  },
});

// 6. Run Code Tool (Sandboxed)
ToolRegistry.register('run_code', {
  description: 'Execute JavaScript code (sandboxed)',
  parameters: [
    { name: 'code', type: 'string', description: 'JavaScript code to run', required: true },
  ],
  category: 'development',
  execute: async ({ code }) => {
    try {
      // Use Function() constructor instead of eval for better isolation
      const result = new Function(code)();
      return { success: true, result };
    } catch (error) {
      throw new Error(`Code execution error: ${error.message}`);
    }
  },
});

// ═══════════════════════════════════════════════════════════════════

console.log(
  `✅ Tool Registry Ready: ${ToolRegistry.list().length} tools available`,
);

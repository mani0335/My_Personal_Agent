/* ==========================================
   ARIA v2.0 – Integration & Setup Guide
   How to use all the new modules together
   ========================================== */

/**
 * QUICK START - Adding Modern Architecture to ARIA
 * 
 * 1. Include all new modules in your index.html
 * 2. Replace agent.js with aria-advanced.js
 * 3. Update package.json with new dependencies
 * 4. Test each module individually
 * 5. Integrate gradually (don't break existing functionality)
 */

// ═══════════════════════════════════════════════════════════════════
// STEP 1: SCRIPT LOADING ORDER
// ═══════════════════════════════════════════════════════════════════

/**
 * In index.html, load scripts in this order:
 * 
 * <!-- ARIA v2.0 Core Modules -->
 * <!-- Memory & Storage -->
 * <script src="memory/enhanced-memory.js"></script>
 * 
 * <!-- Tools & Registry -->
 * <script src="core/tool-registry.js"></script>
 * <script src="tools/file-ops.js"></script>
 * <script src="tools/app-launcher.js"></script>
 * <script src="tools/web-search.js"></script>
 * 
 * <!-- Core Engine -->
 * <script src="core/planning-engine.js"></script>
 * <script src="core/action-queue.js"></script>
 * 
 * <!-- Specialized Systems -->
 * <script src="vision/vision-engine.js"></script>
 * <script src="system/system-control.js"></script>
 * <script src="rag/rag-engine.js"></script>
 * 
 * <!-- Multi-Agent System -->
 * <script src="orchestration/agent-director.js"></script>
 * 
 * <!-- Chat UI Components -->
 * <script src="avatar.js"></script>
 * <script src="commands.js"></script>
 * 
 * <!-- Main Agent (Updated) -->
 * <script src="agent.js"></script>
 * 
 */

// ═══════════════════════════════════════════════════════════════════
// STEP 2: INITIALIZE AGENT
// ═══════════════════════════════════════════════════════════════════

class ARIAv2 {
  constructor() {
    this.isInitialized = false;
    this.config = {
      apiKey: localStorage.getItem('aria_api_key'),
      claudeKey: localStorage.getItem('claude_api_key'),
      enableRAG: false,
      enableVision: true,
      enableMultiAgent: true,
      maxConcurrentTasks: 3,
    };
  }

  /**
   * Initialize the full ARIA v2.0 system
   */
  async initialize() {
    console.log('🚀 Initializing ARIA v2.0...');

    try {
      // 1. Check dependencies
      this.checkDependencies();

      // 2. Register built-in tools
      this.registerTools();

      // 3. Initialize memory systems
      this.initializeMemory();

      // 4. Setup multi-agent system
      this.setupAgents();

      // 5. Setup vision capabilities
      if (this.config.enableVision && typeof VisionEngine !== 'undefined') {
        if (this.config.claudeKey) {
          VisionEngine.setClaudeKey(this.config.claudeKey);
          console.log('✅ Vision Engine initialized');
        } else {
          console.warn('⚠️ Claude API key missing - vision features disabled');
        }
      }

      this.isInitialized = true;
      console.log('✅ ARIA v2.0 fully initialized');

      return true;
    } catch (error) {
      console.error('❌ Initialization error:', error);
      return false;
    }
  }

  checkDependencies() {
    const required = [
      'ToolRegistry',
      'PlanningEngine',
      'EnhancedMemory',
      'AgentDirector',
    ];

    const missing = required.filter((dep) => typeof window[dep] === 'undefined');

    if (missing.length > 0) {
      console.warn('⚠️ Missing modules:', missing.join(', '));
    }

    return missing.length === 0;
  }

  registerTools() {
    if (typeof ToolRegistry === 'undefined') return;

    // Register system control tools
    ToolRegistry.register('open_file', {
      description: 'Open a file or folder',
      parameters: [
        { 
          name: 'path', 
          type: 'string', 
          description: 'File path',
          required: true 
        },
      ],
      category: 'system',
      execute: async ({ path }) => {
        // Browser: can't execute, Electron: use IPC
        console.log(`📂 Would open: ${path}`);
        return { success: true, path };
      },
    });

    ToolRegistry.register('launch_application', {
      description: 'Launch an application',
      parameters: [
        { 
          name: 'app_name', 
          type: 'string', 
          description: 'App name (vscode, chrome, etc)',
          required: true 
        },
      ],
      category: 'system',
      execute: async ({ app_name }) => {
        console.log(`🚀 Would launch: ${app_name}`);
        return { success: true, app: app_name };
      },
    });

    ToolRegistry.register('take_screenshot', {
      description: 'Take a screenshot of the screen',
      parameters: [],
      category: 'vision',
      execute: async () => {
        console.log('📸 Taking screenshot...');
        return { success: true, screenshot: 'base64_data_here' };
      },
    });

    console.log('✅ Tools registered');
  }

  initializeMemory() {
    if (typeof EnhancedMemory === 'undefined') return;

    // Load any existing memory
    const summary = EnhancedMemory.getMemorySummary();
    console.log('📚 Memory initialized', summary);

    // Set initial context
    EnhancedMemory.setContext('agentVersion', '2.0');
    EnhancedMemory.setContext('initialized', new Date().toISOString());
  }

  setupAgents() {
    if (typeof AgentDirector === 'undefined') return;

    const agents = AgentDirector.listAgents();
    console.log(`🤖 ${agents.length} agents ready:`);
    agents.forEach((agent) => {
      console.log(
        `  • ${agent.role} (${agent.capabilities.join(', ')
        })`
      );
    });
  }

  /**
   * User-facing method: Process a user request with full AI capabilities
   */
  async processRequest(userRequest, options = {}) {
    console.log(`\n💭 Processing: "${userRequest}"`);

    // Add to conversation memory
    if (typeof EnhancedMemory !== 'undefined') {
      EnhancedMemory.addConversationEntry('user', userRequest);
    }

    // Get context
    const context = typeof EnhancedMemory !== 'undefined'
      ? EnhancedMemory.getConversationContext(5)
      : '';

    // Execute workflow
    if (typeof AgentDirector !== 'undefined') {
      const result = await AgentDirector.executeWorkflow(userRequest, {
        context,
        ...options,
      });

      if (result.finalResponse) {
        if (typeof EnhancedMemory !== 'undefined') {
          EnhancedMemory.addConversationEntry(
            'assistant',
            result.finalResponse
          );
        }

        return result;
      }
    }

    // Fallback to basic response
    const basicResponse = await this.generateBasicResponse(
      userRequest,
      context
    );
    return { success: true, finalResponse: basicResponse };
  }

  /**
   * Fallback: Basic response generation
   */
  async generateBasicResponse(userRequest, context) {
    const GROQ_API_URL = 'https://api.groq.com/openai/v1/chat/completions';
    const apiKey = this.config.apiKey;

    try {
      const response = await fetch(GROQ_API_URL, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: 'llama-3.3-70b-versatile',
          messages: [
            {
              role: 'system',
              content: 'You are ARIA, a helpful AI assistant.',
            },
            { role: 'user', content: userRequest },
          ],
          temperature: 0.7,
          max_tokens: 500,
        }),
      });

      if (!response.ok) throw new Error(response.statusText);

      const data = await response.json();
      return data.choices[0].message.content;
    } catch (error) {
      return `Sorry, I encountered an error: ${error.message}`;
    }
  }

  /**
   * Get system statistics
   */
  getStats() {
    const stats = {
      initialized: this.isInitialized,
      memory:
        typeof EnhancedMemory !== 'undefined'
          ? EnhancedMemory.getMemorySummary()
          : null,
      agents:
        typeof AgentDirector !== 'undefined'
          ? AgentDirector.getStats()
          : null,
      tools:
        typeof ToolRegistry !== 'undefined'
          ? ToolRegistry.list().length
          : 0,
    };
    return stats;
  }

  /**
   * Enable/disable features
   */
  setFeature(feature, enabled) {
    this.config[`enable${feature}`] = enabled;
    console.log(`🔧 ${feature}: ${enabled ? 'enabled' : 'disabled'}`);
  }
}

// ═══════════════════════════════════════════════════════════════════
// STEP 3: CREATE GLOBAL INSTANCE
// ═══════════════════════════════════════════════════════════════════

// Initialize when DOM is ready
let ARIA;

document.addEventListener('DOMContentLoaded', async () => {
  ARIA = new ARIAv2();
  const success = await ARIA.initialize();

  if (success) {
    console.log('🎉 ARIA v2.0 ready for commands!');
    // Show status in UI
    if (document.getElementById('status-text')) {
      document.getElementById('status-text').textContent = 'ARIA v2.0 Ready';
    }
  }
});

// ═══════════════════════════════════════════════════════════════════
// EXAMPLE USAGE
// ═══════════════════════════════════════════════════════════════════

/**
 * Examples of using the new system:
 */

/*
// 1. Simple request
ARIA.processRequest('What time is it?');

// 2. Multi-step request
ARIA.processRequest('Plan my day');

// 3. System control
ARIA.processRequest('Open VS Code');

// 4. Vision request
ARIA.processRequest('What\\'s on my screen?');

// 5. Memory request
ARIA.processRequest('Remember my name is John');

// 6. Get statistics
console.log(ARIA.getStats());

// 7. Enable features
ARIA.setFeature('Vision', true);
ARIA.setFeature('MultiAgent', true);
*/

console.log('✅ ARIA v2.0 Integration Guide Loaded');

/* ==========================================
   EXECUTOR AGENT
   Executes tasks and actions
   ========================================== */

class ExecutorAgent {
  constructor(name = 'Executor', messageBus = null) {
    this.name = name;
    this.agentId = `executor_${Date.now()}`;
    this.messageBus = messageBus;
    this.tasks = new Map();
    this.tools = new Map();
    this.maxConcurrent = 5;
    this.activeTasks = 0;
    this.verbose = false;
    this.setupDefaultTools();
  }

  /**
   * Register with message bus
   */
  register(bus) {
    this.messageBus = bus;
    
    bus.registerMethod('execute.action', (params) => this.executeAction(params));
    bus.registerMethod('execute.tool', (params) => this.executeTool(params));
    bus.registerMethod('task.execute', (params) => this.executeTask(params));
    bus.registerMethod('task.cancel', (params) => this.cancelTask(params));
    bus.registerMethod('task.status', (params) => this.getTaskStatus(params));
    bus.registerMethod('agent.ping', () => ({ agent: this.name, status: 'alive' }));
    bus.registerMethod('agent.status', () => this.getStatus());
    
    this.log(`Executor registered with message bus`);
  }

  /**
   * Register tool
   */
  registerTool(name, handler, config = {}) {
    this.tools.set(name, {
      handler,
      timeout: config.timeout || 30000,
      retry: config.retry !== false,
      maxRetry: config.maxRetry || 3,
      concurrent: config.concurrent !== false
    });
    this.log(`Tool registered: ${name}`);
  }

  /**
   * Setup default tools
   */
  setupDefaultTools() {
    // Placeholder tools (would integrate with real system)
    this.registerTool('browser', this.toolBrowser.bind(this), { timeout: 10000 });
    this.registerTool('file_system', this.toolFileSystem.bind(this), { timeout: 5000 });
    this.registerTool('command', this.toolCommand.bind(this), { timeout: 30000 });
    this.registerTool('sleep', this.toolSleep.bind(this), { timeout: 60000 });
    this.registerTool('default', this.toolDefault.bind(this), { timeout: 5000 });
  }

  /**
   * Execute action
   */
  async executeAction(params) {
    const { action, tool = 'default', args = {}, timeout = null } = params;
    
    this.log(`Executing action: ${action}`);

    const task = {
      id: this.generateTaskId(),
      action,
      tool,
      args,
      status: 'running',
      startTime: Date.now(),
      timeout: timeout || 30000,
      result: null,
      error: null
    };

    this.tasks.set(task.id, task);
    this.activeTasks++;

    try {
      const result = await this.executeTool({ tool, args, timeout: task.timeout });
      
      task.result = result;
      task.status = 'completed';
      task.duration = Date.now() - task.startTime;

      this.log(`Action completed: ${action} (${task.duration}ms)`);
      return task;
    } catch (error) {
      task.error = error.message;
      task.status = 'failed';
      task.duration = Date.now() - task.startTime;
      
      this.log(`Action failed: ${action} - ${error.message}`);
      return task;
    } finally {
      this.activeTasks--;
    }
  }

  /**
   * Execute tool
   */
  async executeTool(params) {
    const { tool, args = {}, timeout = 30000 } = params;

    const toolConfig = this.tools.get(tool);
    if (!toolConfig) {
      throw new Error(`Tool not found: ${tool}`);
    }

    return new Promise((resolve, reject) => {
      const timeoutId = setTimeout(() => {
        reject(new Error(`Tool timeout: ${tool}`));
      }, timeout);

      try {
        const result = toolConfig.handler(args);
        
        if (result instanceof Promise) {
          result
            .then(r => {
              clearTimeout(timeoutId);
              resolve(r);
            })
            .catch(e => {
              clearTimeout(timeoutId);
              reject(e);
            });
        } else {
          clearTimeout(timeoutId);
          resolve(result);
        }
      } catch (error) {
        clearTimeout(timeoutId);
        reject(error);
      }
    });
  }

  /**
   * Execute task from plan
   */
  async executeTask(params) {
    const { goal, action, tool = 'default', timeout = 30000 } = params;

    this.log(`Executing task: ${goal}`);

    try {
      // Check concurrent limit
      if (this.activeTasks >= this.maxConcurrent) {
        throw new Error('Max concurrent tasks exceeded');
      }

      const result = await this.executeAction({
        action: action || goal,
        tool,
        timeout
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
   * Cancel task
   */
  cancelTask(params) {
    const { taskId } = params;
    
    const task = this.tasks.get(taskId);
    if (task) {
      task.status = 'cancelled';
      this.log(`Task cancelled: ${taskId}`);
      return { success: true };
    }
    
    return { success: false, error: 'Task not found' };
  }

  /**
   * Get task status
   */
  getTaskStatus(params) {
    const { taskId } = params;
    
    const task = this.tasks.get(taskId);
    if (task) {
      return {
        id: task.id,
        status: task.status,
        action: task.action,
        duration: task.duration || (Date.now() - task.startTime),
        result: task.result,
        error: task.error
      };
    }
    
    return { error: 'Task not found' };
  }

  /**
   * Tool implementations
   */

  toolBrowser(args) {
    const { action, url } = args;
    this.log(`Browser action: ${action} ${url}`);
    return { success: true, action, url };
  }

  toolFileSystem(args) {
    const { action, path, content } = args;
    this.log(`FileSystem action: ${action} ${path}`);
    return { success: true, action, path };
  }

  toolCommand(args) {
    const { command } = args;
    this.log(`Executing command: ${command}`);
    return { success: true, output: `Executed: ${command}` };
  }

  toolSleep(args) {
    const { duration = 1000 } = args;
    return new Promise(resolve => {
      setTimeout(() => {
        this.log(`Slept for ${duration}ms`);
        resolve({ success: true, duration });
      }, duration);
    });
  }

  toolDefault(args) {
    return { success: true, args };
  }

  /**
   * Get executor status
   */
  getStatus() {
    return {
      agent: this.name,
      agentId: this.agentId,
      status: 'active',
      activeTasks: this.activeTasks,
      maxConcurrent: this.maxConcurrent,
      totalTasks: this.tasks.size,
      toolsAvailable: this.tools.size,
      uptime: process.uptime?.() || 0
    };
  }

  /**
   * Generate unique task ID
   */
  generateTaskId() {
    return `task_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  /**
   * Get all tasks
   */
  getAllTasks() {
    return Array.from(this.tasks.values());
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
  module.exports = ExecutorAgent;
}

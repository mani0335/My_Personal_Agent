/* ==========================================
   ARIA v2.0 – Interrupt Manager
   Priority-based interrupt handling
   Real-time task switching & fallback logic
   ========================================== */

const EventEmitter = require('events');

class InterruptManager extends EventEmitter {
  constructor(config = {}) {
    super();
    
    this.config = {
      // Interrupt detection
      enableInterrupts: true,
      interruptLatency: 150, // ms to stop current response
      
      // Priority levels
      priorityLevels: {
        LOW: 0,
        NORMAL: 1,
        HIGH: 2,
        URGENT: 3,
      },
      
      // Fallback settings
      maxRetries: 3,
      retryDelay: 500,
      
      // Timeout settings
      responseTimeout: 30000,
      interruptTimeout: 5000,
      
      ...config
    };
    
    // Interrupt state
    this.state = {
      currentTask: null,
      isPaused: false,
      isInterrupted: false,
      isProcessingInterrupt: false,
      priorityQueue: [],
      interruptCount: 0,
      lastInterrupTime: null,
    };
    
    // Task tracking
    this.taskStack = []; // Stack of active tasks
    this.taskHistory = [];
    this.maxHistorySize = 50;
    
    // Handlers registry
    this.handlers = {
      interruptHandlers: new Map(),
      fallbackHandlers: new Map(),
      recoveryHandlers: new Map(),
    };
    
    // Timers
    this.timers = {
      responseTimeout: null,
      interruptTimeout: null,
      retryTimer: null,
    };
    
    console.log('✅ InterruptManager initialized');
  }
  
  // ======================================
  // INTERRUPT DETECTION & TRIGGERING
  // ======================================
  
  async handleInterrupt(interruptData) {
    if (this.state.isProcessingInterrupt) return; // Already processing
    
    if (!this.config.enableInterrupts) {
      console.log('❌ Interrupts disabled');
      return;
    }
    
    this.state.isProcessingInterrupt = true;
    this.state.interruptCount++;
    this.state.lastInterruptTime = Date.now();
    this.state.isInterrupted = true;
    
    try {
      const { type, priority = this.config.priorityLevels.NORMAL, data = {} } = interruptData;
      
      this.emit('interrupt_received', {
        type,
        priority,
        timestamp: Date.now(),
        data,
      });
      
      console.log(`⚡ Interrupt received: ${type} (priority: ${this.getPriorityName(priority)})`);
      
      // Stop current response immediately
      await this.stopCurrentTask(type);
      
      // Add new interrupt as high-priority task
      this.enqueuePriorityTask({
        id: `interrupt_${Date.now()}`,
        type: 'interrupt_response',
        priority,
        data,
        createdAt: Date.now(),
      });
      
      // Execute interrupt handler if registered
      await this.executeInterruptHandler(type, data);
      
      this.emit('interrupt_handled', {
        type,
        priority,
        timestamp: Date.now(),
      });
      
      console.log(`✅ Interrupt handled: ${type}`);
      
    } catch (error) {
      this.emit('error', { type: 'interrupt_handling_failed', error });
      console.error('❌ Error handling interrupt:', error);
      
    } finally {
      this.state.isProcessingInterrupt = false;
    }
  }
  
  async stopCurrentTask(reason = 'interrupt') {
    try {
      if (!this.state.currentTask) return;
      
      const currentTask = this.state.currentTask;
      
      // Give response a grace period to finish elegantly
      await this.gracefulShutdown(currentTask, reason);
      
      // If still running, force stop
      if (this.state.currentTask?.id === currentTask.id) {
        this.state.currentTask.interrupted = true;
        this.state.currentTask.stoppedAt = Date.now();
        
        this.emit('task_stopped', {
          taskId: currentTask.id,
          reason,
          duration: Date.now() - currentTask.startTime,
        });
        
        console.log(`🛑 Task stopped: ${currentTask.id}`);
      }
      
      this.state.currentTask = null;
      
    } catch (error) {
      console.error('❌ Error stopping current task:', error);
    }
  }
  
  async gracefulShutdown(task, reason) {
    return new Promise((resolve) => {
      const timeout = setTimeout(() => {
        console.log(`⏱️  Graceful shutdown timeout for ${task.id}`);
        resolve();
      }, this.config.interruptLatency);
      
      // Emit signal that task should stop
      this.emit('stop_signal', {
        taskId: task.id,
        reason,
      });
      
      // Allow brief moment for cleanup
      task.onStop?.(() => {
        clearTimeout(timeout);
        resolve();
      }, reason);
    });
  }
  
  // ======================================
  // PRIORITY QUEUE MANAGEMENT
  // ======================================
  
  enqueuePriorityTask(task) {
    task.id = task.id || `task_${Date.now()}`;
    task.priority = task.priority || this.config.priorityLevels.NORMAL;
    task.enqueuedAt = task.enqueuedAt || Date.now();
    
    // Insert task in priority order (highest priority first)
    let inserted = false;
    for (let i = 0; i < this.state.priorityQueue.length; i++) {
      if (task.priority > this.state.priorityQueue[i].priority) {
        this.state.priorityQueue.splice(i, 0, task);
        inserted = true;
        break;
      }
    }
    
    if (!inserted) {
      this.state.priorityQueue.push(task);
    }
    
    this.emit('task_enqueued', {
      taskId: task.id,
      priority: task.priority,
      queueLength: this.state.priorityQueue.length,
    });
    
    console.log(`📋 Task enqueued: ${task.id} (priority: ${this.getPriorityName(task.priority)})`);
    
    return task.id;
  }
  
  getNextTask() {
    if (this.state.priorityQueue.length === 0) return null;
    
    const task = this.state.priorityQueue.shift();
    task.startTime = Date.now();
    
    this.emit('task_dequeued', {
      taskId: task.id,
      priority: task.priority,
      waitTime: task.startTime - task.enqueuedAt,
    });
    
    return task;
  }
  
  async executeNextTask() {
    const task = this.getNextTask();
    if (!task) return;
    
    this.state.currentTask = task;
    this.taskStack.push(task);
    
    try {
      this.emit('task_started', {
        taskId: task.id,
        type: task.type,
        priority: task.priority,
      });
      
      console.log(`🚀 Executing task: ${task.id} (type: ${task.type})`);
      
      // Setup response timeout
      this.setResponseTimeout(task.id);
      
      // Execute task handler
      const result = await this.executeTaskHandler(task);
      
      // Clear timeout
      this.clearResponseTimeout();
      
      // Record completion
      task.completedAt = Date.now();
      task.duration = task.completedAt - task.startTime;
      task.result = result;
      
      this.recordTaskHistory(task);
      
      this.emit('task_completed', {
        taskId: task.id,
        duration: task.duration,
        result,
      });
      
      console.log(`✅ Task completed: ${task.id}`);
      
      return result;
      
    } catch (error) {
      this.handleTaskError(task, error);
    }
  }
  
  // ======================================
  // TASK HANDLERS
  // ======================================
  
  registerTaskHandler(taskType, handler) {
    if (!this.handlers.interruptHandlers.has(taskType)) {
      this.handlers.interruptHandlers.set(taskType, []);
    }
    this.handlers.interruptHandlers.get(taskType).push(handler);
    console.log(`📝 Registered handler for task type: ${taskType}`);
  }
  
  async executeTaskHandler(task) {
    const handlers = this.handlers.interruptHandlers.get(task.type) || [];
    
    for (const handler of handlers) {
      if (typeof handler === 'function') {
        const result = await handler(task);
        if (result !== undefined) return result;
      }
    }
    
    return null;
  }
  
  async executeInterruptHandler(interruptType, data) {
    const handlers = this.handlers.interruptHandlers.get(`interrupt_${interruptType}`) || [];
    
    for (const handler of handlers) {
      if (typeof handler === 'function') {
        await handler(data);
      }
    }
  }
  
  // ======================================
  // ERROR HANDLING & FALLBACK
  // ======================================
  
  registerFallbackHandler(taskType, handler) {
    if (!this.handlers.fallbackHandlers.has(taskType)) {
      this.handlers.fallbackHandlers.set(taskType, []);
    }
    this.handlers.fallbackHandlers.get(taskType).push(handler);
    console.log(`🔄 Registered fallback handler for: ${taskType}`);
  }
  
  async handleTaskError(task, error) {
    task.error = error;
    task.failedAt = Date.now();
    
    this.emit('task_error', {
      taskId: task.id,
      type: task.type,
      error: error.message,
    });
    
    console.error(`❌ Task error: ${task.id}`, error);
    
    // Try fallback handlers
    const fallbackHandlers = this.handlers.fallbackHandlers.get(task.type) || [];
    
    if (fallbackHandlers.length > 0) {
      for (const handler of fallbackHandlers) {
        try {
          const result = await handler(task, error);
          if (result !== undefined) {
            task.result = result;
            task.usedFallback = true;
            
            this.emit('fallback_executed', {
              taskId: task.id,
              type: task.type,
            });
            
            console.log(`🔄 Fallback executed for: ${task.id}`);
            return result;
          }
        } catch (fallbackError) {
          console.error('❌ Fallback handler failed:', fallbackError);
        }
      }
    }
    
    // Retry logic
    if (task.retryCount === undefined) task.retryCount = 0;
    
    if (task.retryCount < this.config.maxRetries) {
      console.log(`🔄 Retrying task: ${task.id} (attempt ${task.retryCount + 1}/${this.config.maxRetries})`);
      
      await new Promise(resolve => setTimeout(resolve, this.config.retryDelay));
      
      task.retryCount++;
      task.startTime = Date.now();
      
      try {
        const result = await this.executeTaskHandler(task);
        
        this.emit('task_retry_succeeded', {
          taskId: task.id,
          attempts: task.retryCount,
        });
        
        console.log(`✅ Task retry succeeded: ${task.id}`);
        return result;
      } catch (retryError) {
        console.error('❌ Task retry failed:', retryError);
      }
    }
    
    this.recordTaskHistory(task);
    
    this.emit('task_failed', {
      taskId: task.id,
      type: task.type,
      error: error.message,
      retriesExhausted: true,
    });
  }
  
  // ======================================
  // TIMEOUT MANAGEMENT
  // ======================================
  
  setResponseTimeout(taskId) {
    this.timers.responseTimeout = setTimeout(() => {
      console.warn(`⏱️  Response timeout for task: ${taskId}`);
      
      this.emit('response_timeout', {
        taskId,
        timestamp: Date.now(),
      });
    }, this.config.responseTimeout);
  }
  
  clearResponseTimeout() {
    if (this.timers.responseTimeout) {
      clearTimeout(this.timers.responseTimeout);
      this.timers.responseTimeout = null;
    }
  }
  
  // ======================================
  // TASK HISTORY & DIAGNOSTICS
  // ======================================
  
  recordTaskHistory(task) {
    this.taskHistory.push({
      id: task.id,
      type: task.type,
      priority: task.priority,
      duration: task.duration,
      result: task.result,
      error: task.error?.message,
      completedAt: task.completedAt || Date.now(),
    });
    
    if (this.taskHistory.length > this.maxHistorySize) {
      this.taskHistory.shift();
    }
  }
  
  getTaskHistory(limit = 10) {
    return this.taskHistory.slice(-limit);
  }
  
  getQueueStatus() {
    return {
      queueLength: this.state.priorityQueue.length,
      currentTask: this.state.currentTask ? {
        id: this.state.currentTask.id,
        type: this.state.currentTask.type,
        priority: this.state.currentTask.priority,
        runningTime: Date.now() - this.state.currentTask.startTime,
      } : null,
      taskStack: this.taskStack.map(t => ({
        id: t.id,
        type: t.type,
        priority: t.priority,
      })),
    };
  }
  
  getStatistics() {
    const completedTasks = this.taskHistory.filter(t => !t.error);
    const failedTasks = this.taskHistory.filter(t => t.error);
    const avgDuration = completedTasks.length > 0
      ? completedTasks.reduce((sum, t) => sum + t.duration, 0) / completedTasks.length
      : 0;
    
    return {
      totalInterrupts: this.state.interruptCount,
      tasksCompleted: completedTasks.length,
      tasksFailed: failedTasks.length,
      averageDuration: Math.round(avgDuration),
      successRate: completedTasks.length > 0
        ? ((completedTasks.length / (completedTasks.length + failedTasks.length)) * 100).toFixed(1) + '%'
        : 'N/A',
      queueLength: this.state.priorityQueue.length,
    };
  }
  
  // ======================================
  // UTILITY FUNCTIONS
  // ======================================
  
  getPriorityName(level) {
    for (const [name, value] of Object.entries(this.config.priorityLevels)) {
      if (value === level) return name;
    }
    return 'UNKNOWN';
  }
  
  getPriorityLevel(name) {
    return this.config.priorityLevels[name.toUpperCase()] || this.config.priorityLevels.NORMAL;
  }
  
  pauseProcessing() {
    this.state.isPaused = true;
    this.emit('paused', { timestamp: Date.now() });
    console.log('⏸️  Processing paused');
  }
  
  resumeProcessing() {
    this.state.isPaused = false;
    this.emit('resumed', { timestamp: Date.now() });
    console.log('▶️  Processing resumed');
  }
  
  // ======================================
  // CLEANUP
  // ======================================
  
  async destroy() {
    try {
      // Clear all timers
      this.clearResponseTimeout();
      if (this.timers.interruptTimeout) clearTimeout(this.timers.interruptTimeout);
      if (this.timers.retryTimer) clearTimeout(this.timers.retryTimer);
      
      // Stop current task
      await this.stopCurrentTask('destroy');
      
      this.removeAllListeners();
      this.emit('destroyed', { timestamp: Date.now() });
      
      console.log('🧹 InterruptManager destroyed');
    } catch (error) {
      console.error('❌ Error during cleanup:', error);
    }
  }
}

// Export for Node.js environment
if (typeof module !== 'undefined' && module.exports) {
  module.exports = InterruptManager;
}

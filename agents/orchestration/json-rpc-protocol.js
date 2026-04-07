/* ==========================================
   JSON-RPC 2.0 COMMUNICATION PROTOCOL
   For multi-agent communication
   ========================================== */

class JSONRPCMessage {
  constructor(method, params = {}, id = null) {
    this.jsonrpc = '2.0';
    this.method = method;
    this.params = params;
    if (id !== null) this.id = id;
  }

  static request(method, params = {}, id = null) {
    return new JSONRPCMessage(method, params, id || generateId());
  }

  static response(result, id) {
    return {
      jsonrpc: '2.0',
      result,
      id
    };
  }

  static error(code, message, id, data = null) {
    const error = {
      code,
      message
    };
    if (data) error.data = data;
    
    return {
      jsonrpc: '2.0',
      error,
      id
    };
  }

  static notification(method, params = {}) {
    return {
      jsonrpc: '2.0',
      method,
      params
    };
  }

  toJSON() {
    const obj = {
      jsonrpc: this.jsonrpc,
      method: this.method,
      params: this.params
    };
    if (this.id !== undefined) obj.id = this.id;
    return obj;
  }
}

/**
 * Generate unique request ID
 */
function generateId() {
  return `${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
}

/**
 * Validate JSON-RPC message
 */
function validateJSONRPC(msg) {
  if (!msg || typeof msg !== 'object') return false;
  if (msg.jsonrpc !== '2.0') return false;
  if (!msg.method && !msg.result && !msg.error) return false;
  return true;
}

/**
 * Common RPC methods
 */
const RPC_METHODS = {
  // Direct calls
  'agent.ping': 'Health check',
  'agent.status': 'Get agent status',
  'agent.info': 'Get agent info',
  
  // Task management
  'task.create': 'Create new task',
  'task.execute': 'Execute task',
  'task.cancel': 'Cancel task',
  'task.status': 'Get task status',
  
  // Planning
  'plan.generate': 'Generate execution plan',
  'plan.refine': 'Refine existing plan',
  'plan.execute': 'Execute plan',
  
  // Memory operations
  'memory.save': 'Save to memory',
  'memory.load': 'Load from memory',
  'memory.search': 'Search memory',
  'memory.forget': 'Delete from memory',
  
  // Execution
  'execute.action': 'Execute action',
  'execute.tool': 'Use tool',
  'execute.command': 'Run command',
  
  // Events
  'event.emit': 'Emit event',
  'event.subscribe': 'Subscribe to events',
  'event.unsubscribe': 'Unsubscribe from events'
};

/**
 * Error codes (JSON-RPC standard)
 */
const ERROR_CODES = {
  PARSE_ERROR: -32700,          // Invalid JSON
  INVALID_REQUEST: -32600,      // Invalid Request
  METHOD_NOT_FOUND: -32601,     // Method not found
  INVALID_PARAMS: -32602,       // Invalid method parameter(s)
  INTERNAL_ERROR: -32603,       // Internal error
  SERVER_ERROR_MIN: -32099,     // Reserved for server errors
  SERVER_ERROR_MAX: -32000,
  TIMEOUT: -32001,              // Custom: Timeout
  AGENT_OFFLINE: -32002,        // Custom: Agent offline
  TASK_FAILED: -32003,          // Custom: Task failed
  PERMISSION_DENIED: -32004     // Custom: Permission denied
};

/**
 * JSON-RPC Message Bus
 */
class MessageBus {
  constructor() {
    this.subscribers = new Map();  // method -> handlers
    this.requestHandlers = new Map();  // method -> handler
    this.pendingRequests = new Map();  // id -> { resolve, reject, timeout }
    this.requestTimeout = 30000;  // 30 seconds
    this.messageHistory = [];
    this.maxHistory = 1000;
  }

  /**
   * Register RPC method handler
   */
  registerMethod(method, handler) {
    this.requestHandlers.set(method, handler);
    console.log(`✓ Registered RPC method: ${method}`);
  }

  /**
   * Call remote method
   */
  async call(method, params = {}, timeout = null) {
    const request = JSONRPCMessage.request(method, params);
    timeout = timeout || this.requestTimeout;

    return new Promise((resolve, reject) => {
      const timeoutId = setTimeout(() => {
        this.pendingRequests.delete(request.id);
        reject(new Error(`RPC timeout: ${method}`));
      }, timeout);

      this.pendingRequests.set(request.id, {
        resolve: (result) => {
          clearTimeout(timeoutId);
          resolve(result);
        },
        reject: (error) => {
          clearTimeout(timeoutId);
          reject(error);
        }
      });

      // Simulate message sending (in real system, would send over network/IPC)
      this._handleMessage(request);
    });
  }

  /**
   * Send notification (no response expected)
   */
  notify(method, params = {}) {
    const notification = JSONRPCMessage.notification(method, params);
    this._handleMessage(notification);
  }

  /**
   * Subscribe to method notifications
   */
  subscribe(method, handler) {
    if (!this.subscribers.has(method)) {
      this.subscribers.set(method, []);
    }
    this.subscribers.get(method).push(handler);
  }

  /**
   * Handle incoming message
   */
  async _handleMessage(message) {
    this._recordMessage(message);

    try {
      if (!validateJSONRPC(message)) {
        this._sendError(-32600, 'Invalid Request', message.id);
        return;
      }

      if (message.method) {
        const handler = this.requestHandlers.get(message.method);
        
        if (!handler) {
          this._sendError(-32601, `Method not found: ${message.method}`, message.id);
          return;
        }

        const result = await handler(message.params);
        
        if (message.id !== undefined) {
          this._sendResponse(result, message.id);
        }
      } else if (message.result !== undefined) {
        // Response to a request
        const pending = this.pendingRequests.get(message.id);
        if (pending) {
          this.pendingRequests.delete(message.id);
          pending.resolve(message.result);
        }
      } else if (message.error) {
        // Error response
        const pending = this.pendingRequests.get(message.id);
        if (pending) {
          this.pendingRequests.delete(message.id);
          pending.reject(new Error(message.error.message));
        }
      }
    } catch (error) {
      this._sendError(-32603, error.message, message.id);
    }
  }

  /**
   * Send response
   */
  _sendResponse(result, id) {
    const response = JSONRPCMessage.response(result, id);
    this._recordMessage(response);
    this._notifySubscribers(response);
  }

  /**
   * Send error
   */
  _sendError(code, message, id, data = null) {
    const error = JSONRPCMessage.error(code, message, id, data);
    this._recordMessage(error);
    this._notifySubscribers(error);
  }

  /**
   * Notify subscribers
   */
  _notifySubscribers(message) {
    if (message.method) {
      const handlers = this.subscribers.get(message.method) || [];
      handlers.forEach(handler => {
        try {
          handler(message);
        } catch (e) {
          console.error('Subscriber error:', e);
        }
      });
    }
  }

  /**
   * Record message in history
   */
  _recordMessage(message) {
    this.messageHistory.push({
      message,
      timestamp: Date.now()
    });
    if (this.messageHistory.length > this.maxHistory) {
      this.messageHistory.shift();
    }
  }

  /**
   * Get message history
   */
  getHistory(limit = 50) {
    return this.messageHistory.slice(-limit);
  }

  /**
   * Clear message history
   */
  clearHistory() {
    this.messageHistory = [];
  }

  /**
   * Get pending requests
   */
  getPendingRequests() {
    return Array.from(this.pendingRequests.keys());
  }
}

// === Shared Message Bus Instance ===
const messageBus = new MessageBus();

// === Export ===
if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    JSONRPCMessage,
    MessageBus,
    generateId,
    validateJSONRPC,
    RPC_METHODS,
    ERROR_CODES,
    messageBus
  };
}

/* ==========================================
   MEMORY AGENT
   Manages knowledge and information
   ========================================== */

class MemoryAgent {
  constructor(name = 'Memory', messageBus = null) {
    this.name = name;
    this.agentId = `memory_${Date.now()}`;
    this.messageBus = messageBus;
    this.shortTermMemory = new Map();  // Current session
    this.knowledgeBase = new Map();    // Facts & learned info
    this.contextStack = [];
    this.maxShortterm = 100;
    this.maxKnowledge = 10000;
    this.verbose = false;
  }

  /**
   * Register with message bus
   */
  register(bus) {
    this.messageBus = bus;
    
    bus.registerMethod('memory.save', (params) => this.saveMemory(params));
    bus.registerMethod('memory.load', (params) => this.loadMemory(params));
    bus.registerMethod('memory.search', (params) => this.searchMemory(params));
    bus.registerMethod('memory.forget', (params) => this.forgetMemory(params));
    bus.registerMethod('agent.ping', () => ({ agent: this.name, status: 'alive' }));
    bus.registerMethod('agent.status', () => this.getStatus());
    
    this.log(`Memory Agent registered with message bus`);
  }

  /**
   * Save information to memory
   */
  async saveMemory(params) {
    const { key, value, type = 'short', ttl = null, tags = [] } = params;

    this.log(`Saving: ${key} (${type})`);

    const memory = {
      key,
      value,
      type,
      tags,
      createdAt: Date.now(),
      lastAccessed: Date.now(),
      accessCount: 0,
      ttl: ttl ? Date.now() + ttl : null
    };

    if (type === 'short') {
      this.shortTermMemory.set(key, memory);
      
      // Clean up old entries if limit exceeded
      if (this.shortTermMemory.size > this.maxShortterm) {
        this.evictOldest(this.shortTermMemory);
      }
    } else if (type === 'long' || type === 'knowledge') {
      this.knowledgeBase.set(key, memory);
      
      if (this.knowledgeBase.size > this.maxKnowledge) {
        this.evictLeastUsed(this.knowledgeBase);
      }
    }

    return { success: true, key, type };
  }

  /**
   * Load information from memory
   */
  async loadMemory(params) {
    const { key, type = 'any' } = params;

    this.log(`Loading: ${key}`);

    let memory = null;

    if (type === 'any' || type === 'short') {
      memory = this.shortTermMemory.get(key);
    }

    if (!memory && (type === 'any' || type === 'long' || type === 'knowledge')) {
      memory = this.knowledgeBase.get(key);
    }

    if (!memory) {
      return { success: false, error: `Memory not found: ${key}` };
    }

    // Check TTL
    if (memory.ttl && memory.ttl < Date.now()) {
      this.forgetMemory({ key });
      return { success: false, error: `Memory expired: ${key}` };
    }

    // Update access metadata
    memory.lastAccessed = Date.now();
    memory.accessCount++;

    return {
      success: true,
      key,
      value: memory.value,
      metadata: {
        type: memory.type,
        createdAt: memory.createdAt,
        lastAccessed: memory.lastAccessed,
        accessCount: memory.accessCount,
        tags: memory.tags
      }
    };
  }

  /**
   * Search memory
   */
  async searchMemory(params) {
    const { query, type = 'any', tags = [] } = params;

    this.log(`Searching: ${query}`);

    const results = [];

    const search = (map) => {
      for (const [key, memory] of map.entries()) {
        // Check TTL
        if (memory.ttl && memory.ttl < Date.now()) {
          map.delete(key);
          continue;
        }

        // Check tag match
        if (tags.length > 0) {
          const hasTag = tags.some(t => memory.tags.includes(t));
          if (!hasTag) continue;
        }

        // Check key/value match
        if (key.includes(query) || JSON.stringify(memory.value).includes(query)) {
          results.push({
            key,
            value: memory.value,
            type: memory.type,
            tags: memory.tags,
            score: this.calculateRelevance(key, memory.value, query)
          });
        }
      }
    };

    if (type === 'any' || type === 'short') {
      search(this.shortTermMemory);
    }

    if (type === 'any' || type === 'long' || type === 'knowledge') {
      search(this.knowledgeBase);
    }

    // Sort by relevance
    results.sort((a, b) => b.score - a.score);

    return {
      success: true,
      query,
      results: results.slice(0, 20)  // Top 20 results
    };
  }

  /**
   * Forget information
   */
  async forgetMemory(params) {
    const { key } = params;

    this.log(`Forgetting: ${key}`);

    const deleted = this.shortTermMemory.delete(key) || this.knowledgeBase.delete(key);

    return {
      success: deleted,
      key,
      message: deleted ? 'Forgotten' : 'Not found'
    };
  }

  /**
   * Push context (for nested operations)
   */
  pushContext(context) {
    this.contextStack.push({
      ...context,
      timestamp: Date.now()
    });
    return this.contextStack.length;
  }

  /**
   * Pop context
   */
  popContext() {
    return this.contextStack.pop();
  }

  /**
   * Get current context
   */
  getCurrentContext() {
    return this.contextStack[this.contextStack.length - 1] || null;
  }

  /**
   * Calculate relevance score
   */
  calculateRelevance(key, value, query) {
    let score = 0;

    // Exact match
    if (key === query) score += 100;
    else if (key.includes(query)) score += 50;

    // Partial match in value
    const valueStr = JSON.stringify(value).toLowerCase();
    if (valueStr.includes(query.toLowerCase())) score += 25;

    return score;
  }

  /**
   * Evict oldest items
   */
  evictOldest(map) {
    let oldest = null;
    let oldestTime = Date.now();

    for (const [key, memory] of map.entries()) {
      if (memory.createdAt < oldestTime) {
        oldest = key;
        oldestTime = memory.createdAt;
      }
    }

    if (oldest) {
      map.delete(oldest);
      this.log(`Evicted oldest: ${oldest}`);
    }
  }

  /**
   * Evict least used items
   */
  evictLeastUsed(map) {
    let leastUsed = null;
    let minAccess = Infinity;

    for (const [key, memory] of map.entries()) {
      if (memory.accessCount < minAccess) {
        leastUsed = key;
        minAccess = memory.accessCount;
      }
    }

    if (leastUsed) {
      map.delete(leastUsed);
      this.log(`Evicted least used: ${leastUsed}`);
    }
  }

  /**
   * Get memory statistics
   */
  getStats() {
    return {
      shortTermCount: this.shortTermMemory.size,
      shortTermMaximum: this.maxShortterm,
      knowledgeCount: this.knowledgeBase.size,
      knowledgeMaximum: this.maxKnowledge,
      contextDepth: this.contextStack.length,
      totalMemoryItems: this.shortTermMemory.size + this.knowledgeBase.size
    };
  }

  /**
   * Get agent status
   */
  getStatus() {
    const stats = this.getStats();
    return {
      agent: this.name,
      agentId: this.agentId,
      status: 'active',
      ...stats,
      uptime: process.uptime?.() || 0
    };
  }

  /**
   * Clear all memory
   */
  clearAll() {
    this.shortTermMemory.clear();
    this.knowledgeBase.clear();
    this.contextStack = [];
    this.log('All memory cleared');
    return { success: true };
  }

  /**
   * Export memory (for backup)
   */
  exportMemory() {
    return {
      shortTerm: Array.from(this.shortTermMemory.entries()),
      knowledge: Array.from(this.knowledgeBase.entries()),
      exportedAt: Date.now()
    };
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
  module.exports = MemoryAgent;
}

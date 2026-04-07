/* ==========================================
   MEMORY MANAGER
   Unified interface for short + long-term memory
   ========================================== */

class MemoryManager {
  constructor() {
    // Dynamic imports (will be loaded when needed)
    this.shortTerm = null;
    this.longTerm = null;
    this.isInitialized = false;
    this.factExtractors = [];
    this.factRecallers = [];
  }

  /**
   * Initialize both memory systems
   */
  async initialize(firebaseConfig = null) {
    try {
      // Import short-term memory
      if (!this.shortTerm) {
        const ShortTermMemory = await this.loadModule('short-term-memory.js');
        this.shortTerm = new ShortTermMemory();
      }

      // Import long-term memory
      if (!this.longTerm) {
        const LongTermMemory = await this.loadModule('long-term-memory.js');
        this.longTerm = new LongTermMemory();
        if (firebaseConfig) {
          await this.longTerm.initialize(firebaseConfig);
        }
      }

      this.setupDefaultExtractors();
      this.setupDefaultRecallers();

      this.isInitialized = true;
      console.log('✅ MemoryManager initialized');
      return true;
    } catch (error) {
      console.error('Memory initialization error:', error);
      return false;
    }
  }

  /**
   * Load module dynamically (for browser/Node.js compatibility)
   */
  async loadModule(name) {
    try {
      if (typeof require !== 'undefined') {
        return require(`./${name}`);
      }
      // For browser: assume it's already loaded globally
      return eval(name.replace('.js', ''));
    } catch (e) {
      console.warn(`Could not load ${name}:`, e);
      return null;
    }
  }

  /**
   * Set current user
   */
  setUser(userId, email = null) {
    if (this.longTerm) {
      this.longTerm.setUser(userId, email);
    }
    if (this.shortTerm) {
      this.shortTerm.setUser(userId);
    }
  }

  /**
   * ==================== SHORT-TERM OPERATIONS ====================
   */

  /**
   * Add message to conversation
   */
  addMessage(role, content, metadata = {}) {
    if (!this.shortTerm) return null;
    return this.shortTerm.addMessage(role, content, metadata);
  }

  /**
   * Get conversation history
   */
  getConversationHistory() {
    if (!this.shortTerm) return [];
    return this.shortTerm.getConversationHistory();
  }

  /**
   * Get recent messages
   */
  getRecentMessages(count = 10) {
    if (!this.shortTerm) return [];
    return this.shortTerm.getRecentMessages(count);
  }

  /**
   * Get conversation as string
   */
  getConversationString() {
    if (!this.shortTerm) return '';
    return this.shortTerm.getConversationString();
  }

  /**
   * Set current topic/intent
   */
  setTopic(topic) {
    if (this.shortTerm) {
      this.shortTerm.setTopic(topic);
    }
  }

  /**
   * Get current topic
   */
  getTopic() {
    if (!this.shortTerm) return null;
    return this.shortTerm.getTopic();
  }

  /**
   * Push execution context
   */
  pushContext(context) {
    if (!this.shortTerm) return 0;
    return this.shortTerm.pushContext(context);
  }

  /**
   * Pop execution context
   */
  popContext() {
    if (!this.shortTerm) return null;
    return this.shortTerm.popContext();
  }

  /**
   * Get current context
   */
  getCurrentContext() {
    if (!this.shortTerm) return null;
    return this.shortTerm.getCurrentContext();
  }

  /**
   * ==================== LONG-TERM OPERATIONS ====================
   */

  /**
   * Save user profile
   */
  async saveProfile(profileData) {
    if (!this.longTerm) return false;
    return await this.longTerm.saveProfile(profileData);
  }

  /**
   * Load user profile
   */
  async loadProfile() {
    if (!this.longTerm) return null;
    return await this.longTerm.loadProfile();
  }

  /**
   * Save preference
   */
  async savePreference(key, value) {
    if (!this.longTerm) return false;
    return await this.longTerm.savePreference(key, value);
  }

  /**
   * Get all preferences
   */
  async getPreferences() {
    if (!this.longTerm) return {};
    return await this.longTerm.getPreferences();
  }

  /**
   * Get single preference
   */
  async getPreference(key) {
    if (!this.longTerm) return null;
    return await this.longTerm.getPreference(key);
  }

  /**
   * Save behavior pattern
   */
  async saveBehavior(pattern) {
    if (!this.longTerm) return false;
    return await this.longTerm.saveBehaviorPattern(pattern);
  }

  /**
   * Get behavior patterns
   */
  async getBehaviors(type = null) {
    if (!this.longTerm) return [];
    return await this.longTerm.getBehaviorPatterns(type);
  }

  /**
   * Archive conversation to long-term memory
   */
  async archiveConversation() {
    if (!this.shortTerm || !this.longTerm) return false;
    const sessionData = this.shortTerm.exportSession();
    return await this.longTerm.archiveConversation(sessionData);
  }

  /**
   * Get past conversations
   */
  async getPastConversations(limit = 10) {
    if (!this.longTerm) return [];
    return await this.longTerm.getPastConversations(limit);
  }

  /**
   * Search past conversations
   */
  async searchConversations(query, limit = 20) {
    if (!this.longTerm) return [];
    return await this.longTerm.searchConversations(query, limit);
  }

  /**
   * ==================== FACT EXTRACTION & RECALL ====================
   */

  /**
   * Register custom fact extractor
   */
  registerExtractor(extractor) {
    this.factExtractors.push(extractor);
  }

  /**
   * Register custom fact recall handler
   */
  registerRecaller(recaller) {
    this.factRecallers.push(recaller);
  }

  /**
   * Setup default extractors
   */
  setupDefaultExtractors() {
    // These are similar to original memory.js extractors
    this.registerExtractor({
      test: (text) => /my name is|call me|i(?:'m| am)\s+([a-z]+)/.test(text),
      extract: (text) => {
        const match = text.match(/(?:my name is|call me|i(?:'m| am))\s+([a-z]+)/i);
        return match ? { key: 'name', value: match[1], label: 'name' } : null;
      }
    });

    this.registerExtractor({
      test: (text) => /i(?:'m| am) (\d+) years? old|my age is\s+(\d+)/.test(text),
      extract: (text) => {
        const match = text.match(/(\d+)/);
        return match ? { key: 'age', value: match[1], label: 'age' } : null;
      }
    });

    this.registerExtractor({
      test: (text) => /i live in|i(?:'m| am) from/.test(text),
      extract: (text) => {
        const match = text.match(/(?:i live in|i(?:'m| am) from)\s+(.+)/i);
        return match ? { key: 'location', value: match[1], label: 'location' } : null;
      }
    });

    this.registerExtractor({
      test: (text) => /i work (?:as|at)|my job is|i(?:'m| am) a/.test(text),
      extract: (text) => {
        const match = text.match(/(?:i work (?:as|at)|my job is|i(?:'m| am) a)\s+(.+)/i);
        return match ? { key: 'job', value: match[1], label: 'job' } : null;
      }
    });
  }

  /**
   * Setup default recall handlers
   */
  setupDefaultRecallers() {
    this.registerRecaller({
      test: (text) => /what(?:'s| is) my name/.test(text),
      recall: async (text) => {
        const name = await this.getPreference('name');
        return name ? `Your name is ${name}!` : "I don't know your name yet.";
      }
    });

    this.registerRecaller({
      test: (text) => /how old am i|what(?:'s| is) my age/.test(text),
      recall: async (text) => {
        const age = await this.getPreference('age');
        return age ? `You are ${age} years old.` : "I don't know your age.";
      }
    });

    this.registerRecaller({
      test: (text) => /where do i live|where am i from/.test(text),
      recall: async (text) => {
        const location = await this.getPreference('location');
        return location ? `You are from ${location}.` : "I haven't been told where you live.";
      }
    });

    this.registerRecaller({
      test: (text) => /what(?:'s| is) my job|what do i do/.test(text),
      recall: async (text) => {
        const job = await this.getPreference('job');
        return job ? `You work as a ${job}.` : "I don't know your job yet.";
      }
    });

    this.registerRecaller({
      test: (text) => /what do you remember|what do you know about me/.test(text),
      recall: async (text) => {
        const prefs = await this.getPreferences();
        if (Object.keys(prefs).length === 0) {
          return "You haven't told me anything about yourself yet!";
        }
        const lines = Object.entries(prefs).map(([k, v]) => `• **${k}**: ${v}`);
        return `Here's what I remember about you:\n${lines.join('\n')}`;
      }
    });
  }

  /**
   * Extract facts from user input
   */
  async tryExtract(text) {
    for (const extractor of this.factExtractors) {
      if (extractor.test(text)) {
        const fact = extractor.extract(text);
        if (fact) {
          // Save to preferences
          await this.savePreference(fact.key, fact.value);
          return fact;
        }
      }
    }
    return null;
  }

  /**
   * Recall facts from user queries
   */
  async tryRecall(text) {
    for (const recaller of this.factRecallers) {
      if (recaller.test(text)) {
        return await recaller.recall(text);
      }
    }
    return null;
  }

  /**
   * ==================== SESSION MANAGEMENT ====================
   */

  /**
   * Start new conversation session
   */
  startSession(userId = null) {
    if (this.shortTerm) {
      if (userId) this.shortTerm.setUser(userId);
      this.shortTerm.reset();
    }
    return this.shortTerm ? this.shortTerm.sessionId : null;
  }

  /**
   * End session (archive to long-term)
   */
  async endSession() {
    return await this.archiveConversation();
  }

  /**
   * Get current session metadata
   */
  getSessionMetadata() {
    if (!this.shortTerm) return null;
    return this.shortTerm.getSessionMetadata();
  }

  /**
   * ==================== CONTEXT FOR LLM ====================
   */

  /**
   * Get context string for system prompt
   */
  async getSystemContext() {
    let context = '';

    // Add short-term context
    if (this.shortTerm) {
      context += this.shortTerm.toContextString();
    }

    // Add user preferences
    const prefs = await this.getPreferences();
    if (Object.keys(prefs).length > 0) {
      context += `\n\nUser preferences:\n`;
      Object.entries(prefs).forEach(([k, v]) => {
        context += `- ${k}: ${v}\n`;
      });
    }

    return context;
  }

  /**
   * ==================== UTILITIES ====================
   */

  /**
   * Get full memory stats
   */
  async getMemoryStats() {
    const shortTermStats = this.shortTerm ? this.shortTerm.getStats() : null;
    const longTermStats = this.longTerm ? await this.longTerm.getStats() : null;

    return {
      shortTerm: shortTermStats,
      longTerm: longTermStats,
      isInitialized: this.isInitialized,
      factExtractors: this.factExtractors.length,
      factRecallers: this.factRecallers.length
    };
  }

  /**
   * Export all data
   */
  async exportAll() {
    return await this.longTerm?.exportAllData() || null;
  }

  /**
   * Clear all memory
   */
  async clearAll() {
    if (this.shortTerm) {
      this.shortTerm.reset();
    }
    // Note: Be careful with this - long-term memory requires explicit deletion
    console.warn('Short-term memory cleared. Long-term memory preserved.');
  }
}

// === Export ===
if (typeof module !== 'undefined' && module.exports) {
  module.exports = MemoryManager;
}

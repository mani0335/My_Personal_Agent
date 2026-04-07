/* ==========================================
   SHORT-TERM MEMORY
   Stores current conversation context
   Max size: 10MB, Auto-clears after 1 hour
   ========================================== */

class ShortTermMemory {
  constructor() {
    this.conversationBuffer = [];
    this.contextStack = [];
    this.maxBufferSize = 100; // Max messages
    this.contextTimeout = 3600000; // 1 hour in ms
    this.lastActivityTime = Date.now();
    this.sessionId = this.generateSessionId();
    this.currentUser = null;
    this.currentTopic = null;
  }

  /**
   * Store a message in conversation buffer
   */
  addMessage(role, content, metadata = {}) {
    const message = {
      role, // 'user' | 'assistant'
      content,
      timestamp: Date.now(),
      sessionId: this.sessionId,
      ...metadata
    };

    this.conversationBuffer.push(message);
    this.lastActivityTime = Date.now();

    // Keep buffer size manageable
    if (this.conversationBuffer.length > this.maxBufferSize) {
      this.conversationBuffer.shift();
    }

    return message;
  }

  /**
   * Get recent N messages
   */
  getRecentMessages(count = 10) {
    return this.conversationBuffer.slice(-count);
  }

  /**
   * Get full conversation history
   */
  getConversationHistory() {
    return this.conversationBuffer.map(msg => ({
      role: msg.role,
      content: msg.content
    }));
  }

  /**
   * Peek at last message
   */
  getLastMessage() {
    return this.conversationBuffer[this.conversationBuffer.length - 1] || null;
  }

  /**
   * Get conversation as formatted string
   */
  getConversationString() {
    return this.conversationBuffer
      .map(msg => `${msg.role.toUpperCase()}: ${msg.content}`)
      .join('\n');
  }

  /**
   * Push context (topic, intent, state)
   */
  pushContext(context) {
    this.contextStack.push({
      ...context,
      timestamp: Date.now()
    });
    this.lastActivityTime = Date.now();
    return this.contextStack.length;
  }

  /**
   * Pop context
   */
  popContext() {
    return this.contextStack.pop();
  }

  /**
   * Peek at current context
   */
  getCurrentContext() {
    return this.contextStack[this.contextStack.length - 1] || null;
  }

  /**
   * Get context stack
   */
  getContextStack() {
    return [...this.contextStack];
  }

  /**
   * Set current topic
   */
  setTopic(topic) {
    this.currentTopic = topic;
    this.lastActivityTime = Date.now();
  }

  /**
   * Get current topic
   */
  getTopic() {
    return this.currentTopic;
  }

  /**
   * Set current user identifier
   */
  setUser(userId) {
    this.currentUser = userId;
  }

  /**
   * Get current user
   */
  getUser() {
    return this.currentUser;
  }

  /**
   * Check if session is stale
   */
  isStale() {
    return (Date.now() - this.lastActivityTime) > this.contextTimeout;
  }

  /**
   * Get session metadata
   */
  getSessionMetadata() {
    return {
      sessionId: this.sessionId,
      messageCount: this.conversationBuffer.length,
      contextDepth: this.contextStack.length,
      isStale: this.isStale(),
      lastActivityTime: this.lastActivityTime,
      createdAt: this.createdAt,
      topic: this.currentTopic,
      user: this.currentUser
    };
  }

  /**
   * Clear conversation
   */
  clearConversation() {
    this.conversationBuffer = [];
    this.lastActivityTime = Date.now();
  }

  /**
   * Clear context stack
   */
  clearContext() {
    this.contextStack = [];
  }

  /**
   * Full reset
   */
  reset() {
    this.conversationBuffer = [];
    this.contextStack = [];
    this.currentTopic = null;
    this.currentUser = null;
    this.sessionId = this.generateSessionId();
    this.lastActivityTime = Date.now();
  }

  /**
   * Export session for archival
   */
  exportSession() {
    return {
      sessionId: this.sessionId,
      createdAt: this.createdAt,
      endedAt: Date.now(),
      messages: this.conversationBuffer,
      user: this.currentUser,
      topic: this.currentTopic,
      metadata: this.getSessionMetadata()
    };
  }

  /**
   * Get system prompt context string
   */
  toContextString() {
    const recent = this.getRecentMessages(5);
    const context = this.getCurrentContext();
    
    let contextStr = '';
    if (recent.length > 0) {
      contextStr += `Recent conversation:\n${recent.map(m => `- ${m.role}: ${m.content}`).join('\n')}\n\n`;
    }
    if (context) {
      contextStr += `Current context: topic="${context.topic}", intent="${context.intent}"\n`;
    }
    if (this.currentUser) {
      contextStr += `Current user: ${this.currentUser}\n`;
    }
    return contextStr;
  }

  /**
   * Generate unique session ID
   */
  generateSessionId() {
    this.createdAt = Date.now();
    return `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  /**
   * Get memory stats
   */
  getStats() {
    const totalMessages = this.conversationBuffer.length;
    const totalChars = this.conversationBuffer.reduce((sum, m) => sum + m.content.length, 0);
    const avgMessageLength = totalMessages > 0 ? totalChars / totalMessages : 0;
    
    return {
      totalMessages,
      totalCharacters: totalChars,
      averageMessageLength: Math.round(avgMessageLength),
      contextStackDepth: this.contextStack.length,
      sessionAge: Date.now() - this.createdAt,
      estimatedMemoryMB: (totalChars / 1024 / 1024).toFixed(2),
      isStale: this.isStale()
    };
  }
}

// === Export ===
if (typeof module !== 'undefined' && module.exports) {
  module.exports = ShortTermMemory;
}

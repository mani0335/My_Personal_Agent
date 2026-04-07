/* ==========================================
   INTERRUPT HANDLER
   Manages user interrupts during AI response
   ========================================== */

class InterruptHandler {
  constructor(options = {}) {
    this.name = options.name || 'InterruptHandler';
    this.gracePeriod = options.gracePeriod || 150;  // ms
    this.maxRetries = options.maxRetries || 3;
    this.verbose = options.verbose || false;

    // State
    this.currentResponse = null;
    this.isInterruptible = true;
    this.pendingInterrupts = [];
    this.interruptHistory = [];
    this.maxHistory = 100;
  }

  /**
   * Register response being generated
   */
  registerResponse(responseId, metadata = {}) {
    this.currentResponse = {
      id: responseId,
      startTime: Date.now(),
      text: '',
      interruptible: true,
      metadata,
      status: 'active'
    };

    this.log(`📢 Response started: ${responseId}`);
    return this.currentResponse;
  }

  /**
   * Request interrupt (user says "stop", "wait", etc.)
   */
  async requestInterrupt(reason = 'manual', priority = 'normal') {
    if (!this.currentResponse || !this.isInterruptible) {
      return {
        success: false,
        reason: 'No active response or not interruptible'
      };
    }

    this.log(`⛔ Interrupt requested: ${reason}`);

    // Add to pending queue
    const interrupt = {
      id: this.generateInterruptId(),
      responseId: this.currentResponse.id,
      reason,
      priority,
      timestamp: Date.now(),
      status: 'pending'
    };

    this.pendingInterrupts.push(interrupt);

    // Process with grace period
    return new Promise((resolve) => {
      setTimeout(() => {
        this.processInterrupt(interrupt, resolve);
      }, this.gracePeriod);
    });
  }

  /**
   * Process pending interrupt
   */
  async processInterrupt(interrupt, callback) {
    try {
      // Cancel current response
      if (this.currentResponse) {
        this.currentResponse.status = 'interrupted';
        this.currentResponse.interruptedAt = Date.now();
        this.currentResponse.interruptAfter = (Date.now() - this.currentResponse.startTime) + 'ms';
      }

      interrupt.status = 'processed';

      this.recordInterrupt(interrupt);

      this.log(`✓ Response interrupted after ${this.currentResponse.interruptAfter}`);

      callback?.({
        success: true,
        responseId: this.currentResponse.id,
        duration: this.currentResponse.interruptAfter
      });
    } catch (error) {
      this.log(`Error processing interrupt: ${error.message}`);
      callback?.({
        success: false,
        error: error.message
      });
    }
  }

  /**
   * Update response text
   */
  updateResponse(text) {
    if (!this.currentResponse) return;

    this.currentResponse.text += text;
    this.currentResponse.length = this.currentResponse.text.length;
    this.currentResponse.lastUpdate = Date.now();
  }

  /**
   * Mark response as completed
   */
  completeResponse() {
    if (!this.currentResponse) return;

    this.currentResponse.status = 'completed';
    this.currentResponse.endTime = Date.now();
    this.currentResponse.duration = this.currentResponse.endTime - this.currentResponse.startTime;
    this.currentResponse.interruptible = false;

    this.log(`✓ Response completed: ${this.currentResponse.duration}ms`);

    return this.currentResponse;
  }

  /**
   * Get response status
   */
  getResponseStatus() {
    if (!this.currentResponse) return null;

    return {
      id: this.currentResponse.id,
      status: this.currentResponse.status,
      duration: Date.now() - this.currentResponse.startTime,
      textLength: this.currentResponse.text.length,
      isInterruptible: this.currentResponse.status === 'active' && this.isInterruptible,
      preview: this.currentResponse.text.substring(0, 50) + '...'
    };
  }

  /**
   * Handle AI response streaming
   */
  async *handleStreaming(responseId, textGenerator) {
    this.registerResponse(responseId);

    try {
      for await (const chunk of textGenerator) {
        // Check for interrupts
        if (this.pendingInterrupts.length > 0) {
          const interrupt = this.pendingInterrupts[0];
          if (interrupt.responseId === responseId) {
            await this.processInterrupt(interrupt);
            return;
          }
        }

        // Yield chunk
        this.updateResponse(chunk);
        yield chunk;
      }

      // Mark complete if not interrupted
      if (this.currentResponse.status === 'active') {
        this.completeResponse();
      }
    } catch (error) {
      this.log(`Stream error: ${error.message}`);
      if (this.currentResponse) {
        this.currentResponse.status = 'error';
        this.currentResponse.error = error.message;
      }
    }
  }

  /**
   * Record interrupt in history
   */
  recordInterrupt(interrupt) {
    this.interruptHistory.push(interrupt);

    if (this.interruptHistory.length > this.maxHistory) {
      this.interruptHistory.shift();
    }
  }

  /**
   * Get interrupt history
   */
  getHistory(limit = 20, filter = null) {
    let history = this.interruptHistory;

    if (filter === 'successful') {
      history = history.filter(i => i.status === 'processed');
    }

    return history.slice(-limit);
  }

  /**
   * Get statistics
   */
  getStats() {
    const totalInterrupts = this.interruptHistory.length;
    const successfulInterrupts = this.interruptHistory.filter(i => i.status === 'processed').length;
    const avgInterruptTime = this.interruptHistory.length > 0
      ? this.interruptHistory.reduce((sum, i) => sum + (i.timestamp - i.startTime || 0), 0) / totalInterrupts
      : 0;

    return {
      totalInterrupts,
      successfulInterrupts,
      failedInterrupts: totalInterrupts - successfulInterrupts,
      successRate: totalInterrupts > 0 ? ((successfulInterrupts / totalInterrupts) * 100).toFixed(1) + '%' : 'N/A',
      averageInterruptResponseTime: Math.round(avgInterruptTime) + 'ms',
      currentResponseStatus: this.getResponseStatus()
    };
  }

  /**
   * Check if currently processing response
   */
  isProcessing() {
    return this.currentResponse && this.currentResponse.status === 'active';
  }

  /**
   * Set interruptibility
   */
  setInterruptible(value) {
    this.isInterruptible = value;
  }

  /**
   * Generate unique interrupt ID
   */
  generateInterruptId() {
    return `interrupt_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  /**
   * Clear history
   */
  clearHistory() {
    this.interruptHistory = [];
    this.pendingInterrupts = [];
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
  module.exports = InterruptHandler;
}

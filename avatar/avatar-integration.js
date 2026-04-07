/* ==========================================
   ARIA v2.0 – Phase 4: Avatar Integration
   System Integration & Orchestration
   ========================================== */

/**
 * Integrates Avatar Engine with:
 * - AgentDirector for emotional responses
 * - VisionEngine for visual input
 * - EnhancedMemory for animation state
 * - Audio Analysis for real-time lip-sync
 * - UI system for rendering
 */

// ═══════════════════════════════════════════════════════════════
// AVATAR INTEGRATION MODULE
// ═══════════════════════════════════════════════════════════════

const AvatarIntegration = {
  
  // System state
  initialized: false,
  animationActive: false,
  audioAnalysisActive: false,
  
  // Component references
  avatarEngine: typeof AvatarEngine !== 'undefined' ? AvatarEngine : null,
  audioAnalysis: typeof AudioAnalysisEngine !== 'undefined' ? AudioAnalysisEngine : null,
  
  // Configuration
  config: {
    autoExpressionEnabled: true,
    autoMicroExpressions: true,
    emotionalResponseEnabled: true,
    audioLipSyncEnabled: true,
    eyeTrackingEnabled: true,
    blinkingEnabled: true,
    breathingEnabled: true,
    idleMovementsEnabled: true
  },
  
  // State tracking
  state: {
    currentIntention: 'neutral',
    aiResponse: null,
    userInput: null,
    emotionalState: 'neutral',
    listeningMode: false
  },

  // ───────────────────────────────────────────────────────────
  // INITIALIZATION
  // ───────────────────────────────────────────────────────────

  async initialize() {
    console.log('🎭 Initializing Avatar Integration...');
    
    try {
      // Initialize avatar engine
      if (this.avatarEngine) {
        this.avatarEngine.initialize();
        console.log('✅ Avatar Engine initialized');
      }

      // Initialize audio analysis (if permission granted)
      if (this.audioAnalysis) {
        const audioReady = await this.audioAnalysis.initialize();
        if (audioReady) {
          this.audioAnalysisActive = true;
          console.log('✅ Audio Analysis initialized');
          this.startAudioAnalysisLoop();
        }
      }

      // Store initialization in memory
      if (typeof EnhancedMemory !== 'undefined') {
        EnhancedMemory.storeFact('avatar', 'initialized', true);
        EnhancedMemory.storeFact('avatar', 'config', this.config);
      }

      // Register tools with system
      this.registerTools();

      this.initialized = true;
      console.log('✅ Avatar Integration complete');
      return true;
    } catch (error) {
      console.error('❌ Avatar initialization failed:', error);
      return false;
    }
  },

  // ───────────────────────────────────────────────────────────
  // TOOL REGISTRATION
  // ───────────────────────────────────────────────────────────

  registerTools() {
    if (typeof ToolRegistry === 'undefined') return;

    console.log('📝 Registering avatar tools...');

    // Tool: Set expression
    ToolRegistry.register('avatar_expression', {
      description: 'Set avatar expression (happy, sad, thinking, etc)',
      parameters: {
        expression: { type: 'string', description: 'Expression name' },
        blend_time: { type: 'number', description: 'Transition time in seconds', default: 0.5 }
      },
      execute: async (params) => {
        return {
          success: this.avatarEngine.setExpression(
            params.expression, 
            params.blend_time
          ),
          expression: params.expression
        };
      }
    });

    // Tool: Head gesture
    ToolRegistry.register('avatar_gesture', {
      description: 'Perform avatar gesture (nod, shake, tilt)',
      parameters: {
        gesture: { type: 'string', description: 'Gesture type: nod, shake, tilt' },
        intensity: { type: 'number', description: 'Gesture intensity 0-1', default: 1 }
      },
      execute: async (params) => {
        const intensity = params.intensity || 1;
        
        switch(params.gesture.toLowerCase()) {
          case 'nod':
            this.avatarEngine.nod(1, 400 / intensity);
            break;
          case 'shake':
            this.avatarEngine.shake(1, 400 / intensity);
            break;
          case 'tilt':
            this.avatarEngine.tilt('left', 20 * intensity, 500);
            break;
          default:
            return { success: false, error: 'Unknown gesture' };
        }
        
        return { success: true, gesture: params.gesture };
      }
    });

    // Tool: Behavioral sequence
    ToolRegistry.register('avatar_behavior', {
      description: 'Perform complex avatar behavior sequence',
      parameters: {
        behavior: { type: 'string', description: 'Behavior: think, greet, listen, agree, disagree' }
      },
      execute: async (params) => {
        const behavior = params.behavior.toLowerCase();
        
        if (typeof this.avatarEngine[behavior] === 'function') {
          this.avatarEngine[behavior]();
          return { success: true, behavior };
        }
        
        return { success: false, error: `Unknown behavior: ${behavior}` };
      }
    });

    // Tool: Look at position
    ToolRegistry.register('avatar_look_at', {
      description: 'Make avatar look at screen position',
      parameters: {
        x: { type: 'number', description: 'Screen X coordinate' },
        y: { type: 'number', description: 'Screen Y coordinate' },
        screen_width: { type: 'number', description: 'Screen width', default: 1920 },
        screen_height: { type: 'number', description: 'Screen height', default: 1080 }
      },
      execute: async (params) => {
        this.avatarEngine.lookAt(
          params.x,
          params.y,
          params.screen_width,
          params.screen_height
        );
        return { success: true };
      }
    });

    // Tool: Get avatar stats
    ToolRegistry.register('avatar_stats', {
      description: 'Get current avatar state and statistics',
      parameters: {},
      execute: async () => {
        return this.getStats();
      }
    });

    console.log('✅ Avatar tools registered');
  },

  // ───────────────────────────────────────────────────────────
  // AUDIO ANALYSIS LOOP
  // ───────────────────────────────────────────────────────────

  startAudioAnalysisLoop() {
    const update = () => {
      if (!this.audioAnalysisActive) return;

      // Update audio analysis
      this.audioAnalysis.update();

      // Get current viseme
      const viseme = this.audioAnalysis.getCurrentViseme();
      const mouthOpen = this.audioAnalysis.getMouthOpenness();

      // Apply lip-sync
      if (this.config.audioLipSyncEnabled && this.avatarEngine) {
        this.avatarEngine.setViseme(viseme, 100);
      }

      // Detect emotion and update expression if enabled
      if (this.config.emotionalResponseEnabled) {
        const emotionData = this.audioAnalysis.detectEmotion();
        if (emotionData.confidence > 0.7) {
          this.state.emotionalState = emotionData.emotion;
        }
      }

      requestAnimationFrame(update);
    };

    update();
    console.log('🎵 Audio analysis loop started');
  },

  // ───────────────────────────────────────────────────────────
  // RESPONSE-BASED EXPRESSIONS
  // ───────────────────────────────────────────────────────────

  /**
   * React to ARIA's response with appropriate expression
   */
  respondToResponse(response) {
    if (!this.config.emotionalResponseEnabled) return;

    // Analyze response sentiment
    const sentiment = this.analyzeSentiment(response);
    
    console.log(`💬 Response sentiment: ${sentiment}`);

    // Map to expression
    const expressionMap = {
      positive: 'happy',
      enthusiastic: 'excited',
      neutral: 'listening',
      negative: 'sad',
      uncertain: 'confused',
      thinking: 'thinking'
    };

    const expression = expressionMap[sentiment] || 'listening';
    this.avatarEngine.setExpression(expression, 0.4);

    // Add gesture for emphasis
    if (sentiment === 'enthusiastic' || sentiment === 'positive') {
      this.avatarEngine.nod(1, 400);
    } else if (sentiment === 'uncertain') {
      this.avatarEngine.shake(1, 400);
    }
  },

  /**
   * Simple sentiment analysis (would be more sophisticated in production)
   */
  analyzeSentiment(text) {
    const positiveWords = ['great', 'good', 'excellent', 'perfect', 'awesome', 'wonderful', 'yes'];
    const negativeWords = ['bad', 'terrible', 'awful', 'sorry', 'wrong', 'no', 'failed'];
    const uncertaintyWords = ['maybe', 'perhaps', 'uncertain', 'unsure', 'unclear', 'difficult'];
    const enthusiasticWords = ['incredible', 'amazing', 'fantastic', 'wow', 'excited', 'thrilled'];
    const thinkingWords = ['think', 'consider', 'analyze', 'examine', 'understand', 'process'];

    const lower = text.toLowerCase();
    
    const positiveCount = positiveWords.filter(w => lower.includes(w)).length;
    const negativeCount = negativeWords.filter(w => lower.includes(w)).length;
    const uncertaintyCount = uncertaintyWords.filter(w => lower.includes(w)).length;
    const enthusiasticCount = enthusiasticWords.filter(w => lower.includes(w)).length;
    const thinkingCount = thinkingWords.filter(w => lower.includes(w)).length;

    if (enthusiasticCount > 0) return 'enthusiastic';
    if (thinkingCount > negativeCount && thinkingCount > positiveCount) return 'thinking';
    if (negativeCount > positiveCount) return 'negative';
    if (positiveCount > negativeCount) return 'positive';
    if (uncertaintyCount > 0) return 'uncertain';
    
    return 'neutral';
  },

  // ───────────────────────────────────────────────────────────
  // USER INPUT RESPONSE
  // ───────────────────────────────────────────────────────────

  /**
   * Avatar responds to user input
   */
  respondToUserInput(input) {
    // Put avatar in listening mode
    this.state.listeningMode = true;
    this.avatarEngine.listen();

    // After a brief moment, show attention
    setTimeout(() => {
      // Detect intent from input
      const intent = this.detectIntent(input);
      
      switch(intent) {
        case 'greeting':
          this.avatarEngine.greet();
          break;
        case 'question':
          this.avatarEngine.think();
          break;
        case 'excited':
          this.avatarEngine.setExpression('excited', 0.3);
          break;
        default:
          this.avatarEngine.setExpression('listening', 0.3);
      }
    }, 200);
  },

  /**
   * Simple intent detection
   */
  detectIntent(text) {
    const lower = text.toLowerCase();
    
    if (lower.match(/^(hello|hi|hey|greetings)/)) return 'greeting';
    if (lower.includes('?')) return 'question';
    if (lower.match(/!$/)) return 'excited';
    
    return 'statement';
  },

  // ───────────────────────────────────────────────────────────
  // ANIMATION CONTROL
  // ───────────────────────────────────────────────────────────

  /**
   * Start idle animation (background behaviors)
   */
  startIdleAnimation() {
    if (!this.initialized || this.animationActive) return;

    this.animationActive = true;

    if (this.config.breathingEnabled) {
      this.avatarEngine.startBreathing();
    }

    if (this.config.blinkingEnabled) {
      this.avatarEngine.startBlinking();
    }

    if (this.config.idleMovementsEnabled) {
      this.avatarEngine.startIdleMovements();
    }

    console.log('🎬 Idle animation started');
  },

  /**
   * Stop idle animation
   */
  stopIdleAnimation() {
    this.animationActive = false;
    this.avatarEngine.reset();
    console.log('⏸️  Idle animation stopped');
  },

  /**
   * Set listening mode (avatar pays attention)
   */
  setListeningMode(enabled) {
    this.state.listeningMode = enabled;
    
    if (enabled) {
      this.avatarEngine.listen();
    } else {
      this.avatarEngine.setExpression('neutral', 0.3);
    }
  },

  // ───────────────────────────────────────────────────────────
  // CONFIGURATION
  // ───────────────────────────────────────────────────────────

  /**
   * Update configuration
   */
  updateConfig(options) {
    Object.assign(this.config, options);
    
    // Store updated config
    if (typeof EnhancedMemory !== 'undefined') {
      EnhancedMemory.storeFact('avatar', 'config', this.config);
    }

    console.log('⚙️ Avatar config updated:', this.config);
  },

  /**
   * Get configuration
   */
  getConfig() {
    return { ...this.config };
  },

  // ───────────────────────────────────────────────────────────
  // EVENT HANDLERS
  // ───────────────────────────────────────────────────────────

  /**
   * Handle ARIA response - integrate with avatar
   */
  onARIAResponse(response) {
    // Store response
    this.state.aiResponse = response;

    // Update avatar expression based on response
    this.respondToResponse(response);

    // Continue listening if audio analysis is active
    if (this.audioAnalysisActive) {
      this.startAudioAnalysisLoop();
    }
  },

  /**
   * Handle user input - avatar preparation
   */
  onUserInput(input) {
    // Store input
    this.state.userInput = input;

    // Avatar responds to user
    this.respondToUserInput(input);
  },

  // ───────────────────────────────────────────────────────────
  // STATISTICS & STATUS
  // ───────────────────────────────────────────────────────────

  getStats() {
    const stats = {
      initialized: this.initialized,
      animationActive: this.animationActive,
      audioAnalysisActive: this.audioAnalysisActive,
      listeningMode: this.state.listeningMode,
      config: this.config,
      avatarStats: this.avatarEngine ? this.avatarEngine.getStats() : null,
      audioStats: this.audioAnalysis ? this.audioAnalysis.getStats() : null,
      state: this.state
    };

    return stats;
  },

  /**
   * Get detailed diagnostic information
   */
  getDiagnostics() {
    return {
      componentStatus: {
        avatarEngine: this.avatarEngine ? 'Ready' : 'Not loaded',
        audioAnalysis: this.audioAnalysis ? 'Ready' : 'Not loaded'
      },
      audioPermission: this.audioAnalysisActive ? 'Granted' : 'Not granted',
      currentExpression: this.avatarEngine?.currentExpression || 'N/A',
      audioReady: this.audioAnalysis?.isReady() || false,
      stats: this.getStats()
    };
  },

  // ───────────────────────────────────────────────────────────
  // CLEANUP
  // ───────────────────────────────────────────────────────────

  /**
   * Shutdown avatar system
   */
  shutdown() {
    console.log('🛑 Shutting down Avatar Integration...');
    
    this.stopIdleAnimation();
    
    if (this.audioAnalysis) {
      this.audioAnalysis.stop();
    }

    this.audioAnalysisActive = false;
    this.initialized = false;

    console.log('✅ Avatar system shutdown complete');
  }
};

// ═══════════════════════════════════════════════════════════════
// EXPORT & AUTO-INITIALIZATION
// ═══════════════════════════════════════════════════════════════

if (typeof module !== 'undefined' && module.exports) {
  module.exports = AvatarIntegration;
}

console.log('✅ Avatar Integration Module Loaded');
console.log('💡 Usage: await AvatarIntegration.initialize()');
console.log('💡 Then: AvatarIntegration.respondToResponse(text)');

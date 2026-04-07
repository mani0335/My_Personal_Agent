/* ==========================================
   ARIA v2.0 – Phase 5 Integration
   Continuous Listening System Integration
   Orchestrates all voice-first components
   ========================================== */

const EventEmitter = require('events');

class Phase5Integration extends EventEmitter {
  constructor(ariaCore, config = {}) {
    super();
    
    this.aria = ariaCore; // Reference to main ARIA system
    
    this.config = {
      // Module references (will be injected)
      ContinuousListening: null,
      WakeWordDetector: null,
      InterruptManager: null,
      TranscriptionProcessor: null,
      
      // Feature flags
      enableContinuousListening: true,
      enableWakeWord: true,
      enableInterrupts: true,
      enableTranscription: true,
      
      // Default wake words
      defaultWakeWords: ['aria', 'hey aria', 'listen aria'],
      
      // Response settings
      verboseMode: false,
      autoStartListening: false,
      
      ...config
    };
    
    // Module instances
    this.modules = {
      continuousListening: null,
      wakeWordDetector: null,
      interruptManager: null,
      transcriptionProcessor: null,
    };
    
    // State tracking
    this.state = {
      initialized: false,
      listeningActive: false,
      wakeWordDetected: false,
      transcribingActive: false,
      responseStreaming: false,
      currentConversation: [],
    };
    
    // Event tracking
    this.eventLog = [];
    this.maxEventLogSize = 100;
    
    console.log('✅ Phase 5 Integration initialized');
  }
  
  // ======================================
  // INITIALIZATION
  // ======================================
  
  async initialize() {
    try {
      if (this.state.initialized) return;
      
      console.log('🚀 Initializing Phase 5 continuous listening...');
      
      // Initialize continuous listening module
      if (this.config.enableContinuousListening) {
        const ContinuousListening = this.config.ContinuousListening || 
          (typeof require !== 'undefined' ? require('./continuous-listening') : window.ContinuousListening);
        
        this.modules.continuousListening = new ContinuousListening({
          wsUrl: this.config.wsUrl,
        });
        
        this.setupContinuousListeningHandlers();
      }
      
      // Initialize wake word detector
      if (this.config.enableWakeWord) {
        const WakeWordDetector = this.config.WakeWordDetector || 
          (typeof require !== 'undefined' ? require('./wake-word-detector') : window.WakeWordDetector);
        
        this.modules.wakeWordDetector = new WakeWordDetector({
          wakeWords: this.config.defaultWakeWords,
        });
        
        this.setupWakeWordHandlers();
      }
      
      // Initialize interrupt manager
      if (this.config.enableInterrupts) {
        const InterruptManager = this.config.InterruptManager || 
          (typeof require !== 'undefined' ? require('./interrupt-manager') : window.InterruptManager);
        
        this.modules.interruptManager = new InterruptManager();
        
        this.setupInterruptHandlers();
      }
      
      // Initialize transcription processor
      if (this.config.enableTranscription) {
        const TranscriptionProcessor = this.config.TranscriptionProcessor || 
          (typeof require !== 'undefined' ? require('./transcription-processor') : window.TranscriptionProcessor);
        
        this.modules.transcriptionProcessor = new TranscriptionProcessor({
          apiKey: this.config.apiKey,
        });
        
        this.setupTranscriptionHandlers();
      }
      
      this.state.initialized = true;
      
      this.emit('initialized', {
        timestamp: Date.now(),
        modulesInitialized: Object.keys(this.modules).filter(k => this.modules[k] !== null),
      });
      
      console.log('✅ Phase 5 initialized successfully');
      
      if (this.config.autoStartListening) {
        await this.startListening();
      }
      
      return { status: 'initialized', timestamp: Date.now() };
      
    } catch (error) {
      this.emit('error', { type: 'initialization_failed', error });
      console.error('❌ Phase 5 initialization failed:', error);
      throw error;
    }
  }
  
  // ======================================
  // CONTINUOUS LISTENING HANDLERS
  // ======================================
  
  setupContinuousListeningHandlers() {
    const cl = this.modules.continuousListening;
    
    cl.on('listening_started', (data) => {
      this.state.listeningActive = true;
      this.logEvent('listening_started', data);
      this.emit('listening_started', data);
      console.log('🎤 Listening started');
    });
    
    cl.on('listening_stopped', (data) => {
      this.state.listeningActive = false;
      this.logEvent('listening_stopped', data);
      this.emit('listening_stopped', data);
      console.log('🛑 Listening stopped');
    });
    
    cl.on('transcription_update', (data) => {
      this.logEvent('transcription_update', data);
      
      // Forward to wake word detector
      if (this.modules.wakeWordDetector && !this.state.wakeWordDetected) {
        this.modules.wakeWordDetector.addTranscription(data.text);
      }
      
      // Forward to ARIA UI
      this.emit('transcription_update', data);
    });
    
    cl.on('response_started', (data) => {
      this.state.responseStreaming = true;
      this.logEvent('response_started', data);
      this.emit('response_started', data);
    });
    
    cl.on('response_chunk', (data) => {
      this.logEvent('response_chunk', data);
      this.emit('response_chunk', data);
    });
    
    cl.on('response_complete', (data) => {
      this.state.responseStreaming = false;
      this.logEvent('response_complete', data);
      this.emit('response_complete', data);
    });
    
    cl.on('interrupt_triggered', async (data) => {
      await this.handleInterrupt(data);
    });
    
    cl.on('websocket_connected', (data) => {
      this.logEvent('websocket_connected', data);
      this.emit('websocket_connected', data);
      console.log('✅ WebSocket connected for streaming');
    });
    
    cl.on('error', (data) => {
      this.logEvent('error', data);
      this.emit('error', data);
    });
  }
  
  // ======================================
  // WAKE WORD HANDLERS
  // ======================================
  
  setupWakeWordHandlers() {
    const wwd = this.modules.wakeWordDetector;
    
    wwd.on('wake_word_detected', async (data) => {
      this.state.wakeWordDetected = true;
      this.logEvent('wake_word_detected', data);
      
      console.log(`🎯 Wake word detected: "${data.word}"`);
      
      // Start continuous listening if not already active
      if (!this.state.listeningActive && this.modules.continuousListening) {
        await this.modules.continuousListening.startListening();
      }
      
      this.emit('wake_word_detected', data);
      
      // Play wake word sound/feedback
      await this.playAudioFeedback('wake_word');
    });
    
    wwd.on('custom_wake_word_added', (data) => {
      this.logEvent('custom_wake_word_added', data);
      this.emit('custom_wake_word_added', data);
    });
    
    wwd.on('enabled', (data) => {
      this.logEvent('wake_word_enabled', data);
      console.log('🔓 Wake word detection enabled');
    });
    
    wwd.on('disabled', (data) => {
      this.logEvent('wake_word_disabled', data);
      console.log('🔒 Wake word detection disabled');
    });
  }
  
  // ======================================
  // INTERRUPT HANDLERS
  // ======================================
  
  setupInterruptHandlers() {
    const im = this.modules.interruptManager;
    
    im.on('interrupt_received', (data) => {
      this.logEvent('interrupt_received', data);
      console.log(`⚡ Interrupt received: ${data.type}`);
    });
    
    im.on('interrupt_handled', (data) => {
      this.logEvent('interrupt_handled', data);
      this.emit('interrupt_handled', data);
    });
    
    im.on('task_stopped', (data) => {
      this.logEvent('task_stopped', data);
      this.state.responseStreaming = false;
    });
    
    im.on('task_enqueued', (data) => {
      this.logEvent('task_enqueued', data);
    });
    
    im.on('task_started', (data) => {
      this.logEvent('task_started', data);
    });
    
    im.on('task_completed', (data) => {
      this.logEvent('task_completed', data);
    });
    
    im.on('error', (data) => {
      this.logEvent('interrupt_error', data);
      this.emit('error', data);
    });
  }
  
  // ======================================
  // TRANSCRIPTION HANDLERS
  // ======================================
  
  setupTranscriptionHandlers() {
    const tp = this.modules.transcriptionProcessor;
    
    tp.on('transcription_started', (data) => {
      this.state.transcribingActive = true;
      this.logEvent('transcription_started', data);
      console.log('📝 Transcription started');
    });
    
    tp.on('transcription_complete', (data) => {
      this.state.transcribingActive = false;
      this.logEvent('transcription_complete', data);
      
      // Add to conversation
      this.state.currentConversation.push({
        role: 'user',
        content: data.text,
        confidence: data.confidence,
        timestamp: data.timestamp,
      });
      
      // Process intent and command
      const intent = this.modules.transcriptionProcessor.detectIntent(data.text);
      const command = this.modules.transcriptionProcessor.extractCommand(data.text);
      
      this.emit('transcription_complete', {
        ...data,
        intent,
        command,
      });
    });
    
    tp.on('intent_detected', (data) => {
      this.logEvent('intent_detected', data);
      this.emit('intent_detected', data);
    });
    
    tp.on('command_detected', (data) => {
      this.logEvent('command_detected', data);
      this.emit('command_detected', data);
    });
    
    tp.on('error', (data) => {
      this.logEvent('transcription_error', data);
      this.emit('error', data);
    });
  }
  
  // ======================================
  // INTERRUPT HANDLING
  // ======================================
  
  async handleInterrupt(interruptData) {
    try {
      console.log('⚡ Processing interrupt...');
      
      // Forward to interrupt manager
      if (this.modules.interruptManager) {
        await this.modules.interruptManager.handleInterrupt({
          type: 'voice_interrupt',
          priority: this.modules.interruptManager.config.priorityLevels.HIGH,
          data: interruptData,
        });
      }
      
      // Stop current response streaming
      this.state.responseStreaming = false;
      
      // Play interrupt sound
      await this.playAudioFeedback('interrupt');
      
      this.emit('interrupt_processed', {
        timestamp: Date.now(),
      });
      
    } catch (error) {
      console.error('❌ Error handling interrupt:', error);
    }
  }
  
  // ======================================
  // CONTROL METHODS
  // ======================================
  
  async startListening() {
    try {
      if (this.modules.continuousListening) {
        const result = await this.modules.continuousListening.startListening();
        this.logEvent('start_listening', result);
        return result;
      }
    } catch (error) {
      this.emit('error', { type: 'start_listening_failed', error });
      console.error('❌ Failed to start listening:', error);
    }
  }
  
  async stopListening() {
    try {
      if (this.modules.continuousListening) {
        const result = this.modules.continuousListening.stopListening();
        this.logEvent('stop_listening', result);
        return result;
      }
    } catch (error) {
      this.emit('error', { type: 'stop_listening_failed', error });
      console.error('❌ Failed to stop listening:', error);
    }
  }
  
  addWakeWord(word, confidence = 0.7) {
    if (this.modules.wakeWordDetector) {
      return this.modules.wakeWordDetector.addCustomWakeWord(word, confidence);
    }
  }
  
  removeWakeWord(word) {
    if (this.modules.wakeWordDetector) {
      return this.modules.wakeWordDetector.removeWakeWord(word);
    }
  }
  
  setWakeWordThreshold(threshold) {
    if (this.modules.wakeWordDetector) {
      this.modules.wakeWordDetector.setThreshold(threshold);
    }
  }
  
  // ======================================
  // AUDIO FEEDBACK
  // ======================================
  
  async playAudioFeedback(type) {
    try {
      // Check if we can play audio
      if (typeof window === 'undefined' || !window.Audio) {
        return;
      }
      
      let audioUrl;
      switch (type) {
        case 'wake_word':
          // Play wake word detection sound
          audioUrl = 'data:audio/wav;base64,UklGRiYAAABXQVZFZm10IBAAAAABAAEAQB8AAAB9AAACABAAZGF0YQIAAAAAAA==';
          break;
        case 'interrupt':
          // Play interrupt sound
          audioUrl = 'data:audio/wav;base64,UklGRiYAAABXQVZFZm10IBAAAAABAAEAQB8AAAB9AAACABAAZGF0YQIAAAAAAA==';
          break;
        default:
          return;
      }
      
      const audio = new Audio(audioUrl);
      await audio.play().catch(err => console.warn('Audio playback failed:', err));
      
    } catch (error) {
      console.warn('Failed to play audio feedback:', error);
    }
  }
  
  // ======================================
  // EVENT LOGGING
  // ======================================
  
  logEvent(type, data) {
    this.eventLog.push({
      type,
      data,
      timestamp: Date.now(),
    });
    
    if (this.eventLog.length > this.maxEventLogSize) {
      this.eventLog.shift();
    }
    
    if (this.config.verboseMode) {
      console.log(`📊 [${type}]:`, data);
    }
  }
  
  getEventLog(limit = 20) {
    return this.eventLog.slice(-limit);
  }
  
  clearEventLog() {
    this.eventLog = [];
  }
  
  // ======================================
  // STATE & DIAGNOSTICS
  // ======================================
  
  getState() {
    return {
      initialized: this.state.initialized,
      listeningActive: this.state.listeningActive,
      wakeWordDetected: this.state.wakeWordDetected,
      transcribingActive: this.state.transcribingActive,
      responseStreaming: this.state.responseStreaming,
      conversationLength: this.state.currentConversation.length,
    };
  }
  
  getDetailedStatus() {
    return {
      phase5: this.getState(),
      continuousListening: this.modules.continuousListening?.getState(),
      wakeWordDetector: this.modules.wakeWordDetector?.getState(),
      interruptManager: this.modules.interruptManager?.getStatistics(),
      transcriptionProcessor: this.modules.transcriptionProcessor?.getState(),
      timestamp: Date.now(),
    };
  }
  
  getConversation() {
    return this.state.currentConversation;
  }
  
  clearConversation() {
    this.state.currentConversation = [];
  }
  
  // ======================================
  // CLEANUP
  // ======================================
  
  async destroy() {
    try {
      console.log('🧹 Destroying Phase 5 Integration...');
      
      // Stop listening
      await this.stopListening();
      
      // Destroy all modules
      for (const [key, module] of Object.entries(this.modules)) {
        if (module && typeof module.destroy === 'function') {
          await module.destroy();
          console.log(`  ✅ Destroyed ${key}`);
        }
      }
      
      this.removeAllListeners();
      this.emit('destroyed', { timestamp: Date.now() });
      
      console.log('✅ Phase 5 Integration destroyed');
      
    } catch (error) {
      console.error('❌ Error during cleanup:', error);
    }
  }
}

// Export for Node.js environment
if (typeof module !== 'undefined' && module.exports) {
  module.exports = Phase5Integration;
}

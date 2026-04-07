/* ==========================================
   SPEECH ENGINE V2
   Integrates WebSocket streaming, transcription, wake word, and interrupt handling
   ========================================== */

const WebSocketStreamingEngine = require('./websocket-streaming.js');
const RealTimeTranscriptionEngine = require('./real-time-transcription.js');
const WakeWordOptimizer = require('./wake-word-optimizer.js');
const InterruptHandler = require('./interrupt-handler.js');

class SpeechEngineV2 {
  constructor(options = {}) {
    this.name = options.name || 'ARIA Speech Engine v2';
    this.verbose = options.verbose || false;

    // Initialize sub-systems
    this.streaming = new WebSocketStreamingEngine({
      port: options.wsPort || 8080,
      url: options.wsUrl || 'ws://localhost:8080',
      verbose: this.verbose
    });

    this.transcription = new RealTimeTranscriptionEngine({
      provider: options.provider || 'groq',
      groqApiKey: options.groqApiKey || process.env.GROQ_API_KEY,
      deepgramApiKey: options.deepgramApiKey || process.env.DEEPGRAM_API_KEY,
      deepgramModel: options.deepgramModel || 'nova-2',
      language: options.language || 'en-US',
      verbose: this.verbose
    });

    this.wakeWord = new WakeWordOptimizer({
      name: options.agentName || 'ARIA',
      threshold: options.wakeWordThreshold || 0.75,
      verbose: this.verbose
    });

    this.interrupt = new InterruptHandler({
      gracePeriod: options.interruptGracePeriod || 150,
      verbose: this.verbose
    });

    // State
    this.isActive = false;
    this.isListening = false;
    this.state = 'idle'; // idle, listening, wake_word_detected, transcribing, responding, interrupted
    this.eventHandlers = new Map();

    this.log(`✅ ${this.name} initialized`);
  }

  /**
   * Initialize system
   */
  async initialize() {
    try {
      // Start WebSocket server
      const wsReady = await this.streaming.startServer();
      if (!wsReady) {
        this.log('⚠️  WebSocket server failed to start');
      }

      // Setup message handlers
      this.setupHandlers();

      this.isActive = true;
      this.state = 'idle';

      this.log('🚀 Speech Engine ready');
      return true;
    } catch (error) {
      this.log(`❌ Initialization failed: ${error.message}`);
      return false;
    }
  }

  /**
   * Setup WebSocket handlers
   */
  setupHandlers() {
    // Handle audio stream
    this.streaming.onMessage('audio.stream', async (data) => {
      await this.handleAudioStream(data);
    });

    // Handle transcription complete
    this.streaming.onMessage('transcription.complete', async (data) => {
      await this.handleTranscriptionComplete(data);
    });

    // Handle interrupt signal
    this.streaming.onMessage('interrupt', async (data) => {
      await this.handleInterrupt(data);
    });

    // Handle request
    this.streaming.onMessage('request.status', () => {
      return this.getStatus();
    });
  }

  /**
   * Start listening
   */
  async startListening() {
    if (this.isListening) return;

    this.isListening = true;
    this.state = 'listening';

    this.log('🎤 Listening started');
    this.emit('listening-started');

    return true;
  }

  /**
   * Stop listening
   */
  async stopListening() {
    if (!this.isListening) return;

    this.isListening = false;
    this.state = 'idle';

    this.log('🎤 Listening stopped');
    this.emit('listening-stopped');

    return true;
  }

  /**
   * Handle incoming audio stream
   */
  async handleAudioStream(audioData) {
    if (!this.isListening) return;

    try {
      // Check for wake word
      const wakeWordResult = await this.wakeWord.detectWakeWord(audioData);

      if (wakeWordResult.detected) {
        this.state = 'wake_word_detected';
        this.log(`🎙️  Wake word detected (${(wakeWordResult.confidence * 100).toFixed(1)}%)`);
        this.emit('wake-word-detected', wakeWordResult);

        // Start transcription session
        const sessionId = `transcribe_${Date.now()}`;
        await this.transcription.startSession(sessionId);

        // Begin transcribing
        await this.handleTranscribingSession(sessionId, audioData);
      }
    } catch (error) {
      this.log(`Error handling audio stream: ${error.message}`);
    }
  }

  /**
   * Handle transcribing session
   */
  async handleTranscribingSession(sessionId, initialAudio) {
    this.state = 'transcribing';
    this.emit('transcription-started');

    try {
      // Add initial audio
      let result = await this.transcription.addAudioChunk(sessionId, initialAudio);

      // Simulate receiving more audio chunks
      // In real implementation, this would be a continuous stream
      if (result.status === 'success') {
        await this.processTranscription(sessionId, result);
      }
    } catch (error) {
      this.log(`Transcription error: ${error.message}`);
      this.emit('transcription-error', { error: error.message });
    }
  }

  /**
   * Process transcribed text
   */
  async processTranscription(sessionId, result) {
    this.state = 'responding';

    const transcript = result.fullTranscript;
    this.log(`📝 Transcribed: "${transcript}"`);

    // Extract intent and entities
    const intent = this.transcription.extractIntent(transcript);
    const entities = this.transcription.extractEntities(transcript);

    this.emit('transcription-complete', {
      transcript,
      intent,
      entities,
      confidence: result.confidence
    });

    // Begin response generation
    await this.generateResponse(transcript, intent);
  }

  /**
   * Generate response with streaming
   */
  async generateResponse(prompt, intent) {
    const responseId = `response_${Date.now()}`;
    this.interrupt.registerResponse(responseId, { prompt, intent });

    try {
      // In real implementation, this would stream from AI
      // For now, simulate response
      const mockResponse = `I understood your ${intent.intent} request about: "${prompt.substring(0, 30)}..."`;

      // Stream response through interrupt handler
      for await (const chunk of this.interrupt.handleStreaming(responseId, this.generateChunks(mockResponse))) {
        this.emit('response-chunk', chunk);

        // Send to client via WebSocket
        this.streaming.broadcast({
          type: 'response.chunk',
          data: chunk
        });
      }

      this.log(`✅ Response complete`);
      this.emit('response-complete');

      // Return to listening
      this.state = 'idle';
    } catch (error) {
      this.log(`Response generation error: ${error.message}`);
      this.emit('response-error', { error: error.message });
    }
  }

  /**
   * Generate response chunks (simulated)
   */
  async *generateChunks(text) {
    // Split response into chunks
    const chunks = text.split(' ');
    for (const chunk of chunks) {
      yield chunk + ' ';
      // Simulate network delay
      await new Promise(r => setTimeout(r, 50));
    }
  }

  /**
   * Handle transcription complete event
   */
  async handleTranscriptionComplete(data) {
    this.log(`📨 Transcription complete: "${data.transcript}"`);
    // Further processing can be done here
  }

  /**
   * Handle interrupt request
   */
  async handleInterrupt(data) {
    const result = await this.interrupt.requestInterrupt(data.reason || 'user');

    if (result.success) {
      this.log(`✓ Interrupt successful`);
      this.emit('interrupt-processed', result);

      // Resume listening if needed
      this.state = 'idle';
    } else {
      this.log(`✗ Interrupt failed: ${result.reason}`);
      this.emit('interrupt-failed', result);
    }
  }

  /**
   * Get current status
   */
  getStatus() {
    return {
      state: this.state,
      isListening: this.isListening,
      isActive: this.isActive,
      components: {
        streaming: this.streaming.getStats(),
        transcription: this.transcription.getStats(),
        wakeWord: this.wakeWord.getStats(),
        interrupt: this.interrupt.getStats()
      },
      responseStatus: this.interrupt.getResponseStatus()
    };
  }

  /**
   * Get detailed stats
   */
  getDetailedStats() {
    return {
      overall: this.getStatus(),
      wakeWordHistory: this.wakeWord.getHistory(10),
      interruptHistory: this.interrupt.getHistory(10)
    };
  }

  /**
   * Register event handler
   */
  on(event, handler) {
    if (!this.eventHandlers.has(event)) {
      this.eventHandlers.set(event, []);
    }
    this.eventHandlers.get(event).push(handler);
  }

  /**
   * Emit event
   */
  emit(event, data) {
    const handlers = this.eventHandlers.get(event) || [];
    for (const handler of handlers) {
      try {
        handler(data);
      } catch (error) {
        this.log(`Event handler error for ${event}: ${error.message}`);
      }
    }
  }

  /**
   * Shutdown
   */
  async shutdown() {
    await this.stopListening();
    this.streaming.closeServer();
    this.isActive = false;
    this.state = 'shutdown';
    this.log('🛑 Speech Engine shutdown');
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

// === Global factory functions ===

/**
 * Initialize Speech Engine
 */
async function initializeSpeechEngine(options = {}) {
  const engine = new SpeechEngineV2(options);
  const success = await engine.initialize();

  if (!success) {
    console.error('Failed to initialize speech engine');
    return null;
  }

  return engine;
}

/**
 * Start speech listening
 */
async function startSpeechListening(engine) {
  if (!engine) {
    console.error('Engine not initialized');
    return false;
  }

  return await engine.startListening();
}

/**
 * Stop speech listening
 */
async function stopSpeechListening(engine) {
  if (!engine) {
    console.error('Engine not initialized');
    return false;
  }

  return await engine.stopListening();
}

/**
 * Get speech engine status
 */
function getSpeechEngineStatus(engine) {
  if (!engine) {
    return null;
  }

  return engine.getStatus();
}

// === Export ===
if (typeof module !== 'undefined' && module.exports) {
  module.exports = SpeechEngineV2;
  module.exports.initializeSpeechEngine = initializeSpeechEngine;
  module.exports.startSpeechListening = startSpeechListening;
  module.exports.stopSpeechListening = stopSpeechListening;
  module.exports.getSpeechEngineStatus = getSpeechEngineStatus;
}

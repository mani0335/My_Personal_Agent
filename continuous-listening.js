/* ==========================================
   ARIA v2.0 – Continuous Listening Module
   Real-time voice input with streaming responses
   Interrupt detection and priority handling
   ========================================== */

const EventEmitter = require('events');

class ContinuousListening extends EventEmitter {
  constructor(config = {}) {
    super();
    
    this.config = {
      // Audio capture settings
      sampleRate: 16000,
      chunkDuration: 0.25, // 250ms chunks
      maxBufferSize: 160000, // 10s at 16kHz
      
      // Streaming settings
      enableStreaming: true,
      streamChunkSize: 1024,
      responseStreamTimeout: 30000,
      
      // Interrupt settings
      enableInterrupts: true,
      interruptThreshold: 0.6, // Voice energy threshold
      interruptDebounce: 500, // ms between interrupt checks
      
      // Wake word settings
      wakeWordEnabled: true,
      activeContinuous: false, // Whether listening is active
      
      // WebSocket settings
      wsUrl: config.wsUrl || 'ws://localhost:3001',
      reconnectAttempts: 5,
      reconnectDelay: 1000,
      
      ...config
    };
    
    // State tracking
    this.state = {
      isListening: false,
      isStreaming: false,
      isProcessing: false,
      wakeWordDetected: false,
      currentTranscription: '',
      audioBuffer: [],
      currentResponse: null,
      responseStream: null,
      lastInterruptCheck: 0,
    };
    
    // Audio context
    this.audioContext = null;
    this.mediaStream = null;
    this.analyser = null;
    this.dataArray = null;
    this.recordingThread = null;
    
    // WebSocket connection
    this.ws = null;
    this.reconnectAttempts = 0;
    this.wsReady = false;
    
    // Interrupt detection
    this.interruptDetector = {
      energyHistory: [],
      maxHistorySize: 10,
      voiceActivityThreshold: 0.3,
    };
    
    // Streaming state
    this.streamBuffers = {
      audio: [],
      text: [],
      responses: [],
    };
    
    this.initialize();
  }
  
  async initialize() {
    try {
      // Setup Web Audio API
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      this.audioContext = new AudioContext({ sampleRate: this.config.sampleRate });
      
      // Setup frequency analyser for interrupt detection
      this.analyser = this.audioContext.createAnalyser();
      this.analyser.fftSize = 2048;
      this.dataArray = new Uint8Array(this.analyser.frequencyBinCount);
      
      // Setup WebSocket connection
      this.connectWebSocket();
      
      this.emit('initialized', { status: 'ready' });
      console.log('✅ ContinuousListening initialized');
    } catch (error) {
      this.emit('error', { type: 'initialization_failed', error });
      console.error('❌ ContinuousListening initialization failed:', error);
    }
  }
  
  // ======================================
  // MICROPHONE & AUDIO CAPTURE
  // ======================================
  
  async startListening() {
    try {
      if (this.state.isListening) return;
      
      // Request microphone access
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        }
      });
      
      this.mediaStream = stream;
      const source = this.audioContext.createMediaStreamAudioProcessor(stream);
      source.connect(this.analyser);
      
      this.state.isListening = true;
      this.state.activeContinuous = true;
      
      // Start audio capture loop
      this.captureAudio();
      
      this.emit('listening_started', {
        timestamp: Date.now(),
        sampleRate: this.config.sampleRate,
      });
      
      console.log('🎤 Continuous listening started');
      return { status: 'listening', startTime: Date.now() };
      
    } catch (error) {
      this.emit('error', { type: 'microphone_access_failed', error });
      console.error('❌ Failed to access microphone:', error);
    }
  }
  
  stopListening() {
    try {
      this.state.isListening = false;
      this.state.activeContinuous = false;
      
      // Stop audio capture
      if (this.mediaStream) {
        this.mediaStream.getTracks().forEach(track => track.stop());
        this.mediaStream = null;
      }
      
      // Clear buffers
      this.state.audioBuffer = [];
      this.streamBuffers.audio = [];
      
      this.emit('listening_stopped', { timestamp: Date.now() });
      console.log('🛑 Continuous listening stopped');
      
      return { status: 'stopped' };
      
    } catch (error) {
      this.emit('error', { type: 'stop_listening_failed', error });
    }
  }
  
  captureAudio() {
    if (!this.state.isListening) return;
    
    const chunkSize = Math.floor(this.config.sampleRate * this.config.chunkDuration);
    
    const processChunk = () => {
      // Get frequency data for interrupt detection
      this.analyser.getByteFrequencyData(this.dataArray);
      
      // Calculate voice energy
      const energy = this.calculateEnergy(this.dataArray);
      
      // Add to history
      this.interruptDetector.energyHistory.push(energy);
      if (this.interruptDetector.energyHistory.length > this.interruptDetector.maxHistorySize) {
        this.interruptDetector.energyHistory.shift();
      }
      
      // Check for interrupts if streaming
      if (this.state.isStreaming && this.config.enableInterrupts) {
        this.checkForInterrupt(energy);
      }
      
      // Stream audio chunk to WebSocket if connected
      if (this.wsReady && this.state.activeContinuous) {
        this.streamAudioChunk(this.dataArray);
      }
      
      if (this.state.isListening) {
        requestAnimationFrame(processChunk);
      }
    };
    
    requestAnimationFrame(processChunk);
  }
  
  calculateEnergy(frequencyData) {
    let sum = 0;
    for (let i = 0; i < frequencyData.length; i++) {
      sum += (frequencyData[i] / 255) ** 2;
    }
    return Math.sqrt(sum / frequencyData.length);
  }
  
  // ======================================
  // STREAMING & WebSocket
  // ======================================
  
  connectWebSocket() {
    try {
      this.ws = new WebSocket(this.config.wsUrl);
      
      this.ws.onopen = () => {
        this.wsReady = true;
        this.reconnectAttempts = 0;
        this.emit('websocket_connected', { url: this.config.wsUrl });
        console.log('✅ WebSocket connected');
      };
      
      this.ws.onmessage = (event) => {
        this.handleStreamMessage(event.data);
      };
      
      this.ws.onerror = (error) => {
        this.emit('error', { type: 'websocket_error', error });
        console.error('❌ WebSocket error:', error);
      };
      
      this.ws.onclose = () => {
        this.wsReady = false;
        this.attemptReconnect();
      };
      
    } catch (error) {
      this.emit('error', { type: 'websocket_connection_failed', error });
      console.error('❌ WebSocket connection failed:', error);
    }
  }
  
  attemptReconnect() {
    if (this.reconnectAttempts < this.config.reconnectAttempts) {
      this.reconnectAttempts++;
      const delay = this.config.reconnectDelay * Math.pow(2, this.reconnectAttempts - 1);
      
      console.log(`⏳ Attempting reconnect in ${delay}ms (attempt ${this.reconnectAttempts})`);
      
      setTimeout(() => {
        this.connectWebSocket();
      }, delay);
    } else {
      this.emit('error', { type: 'websocket_max_reconnect_attempts', attempts: this.config.reconnectAttempts });
    }
  }
  
  streamAudioChunk(frequencyData) {
    if (!this.wsReady || !this.ws) return;
    
    try {
      this.ws.send(JSON.stringify({
        type: 'audio_chunk',
        data: Array.from(frequencyData),
        timestamp: Date.now(),
        energy: this.calculateEnergy(frequencyData),
      }));
    } catch (error) {
      console.error('❌ Failed to stream audio chunk:', error);
    }
  }
  
  handleStreamMessage(rawData) {
    try {
      const message = JSON.parse(rawData);
      
      switch (message.type) {
        case 'transcription':
          this.handleTranscription(message);
          break;
        
        case 'response_started':
          this.handleResponseStarted(message);
          break;
        
        case 'response_chunk':
          this.handleResponseChunk(message);
          break;
        
        case 'response_complete':
          this.handleResponseComplete(message);
          break;
        
        case 'interrupt_detected':
          this.handleInterruptDetected(message);
          break;
        
        default:
          console.warn('Unknown message type:', message.type);
      }
    } catch (error) {
      console.error('❌ Failed to handle stream message:', error);
    }
  }
  
  // ======================================
  // TRANSCRIPTION HANDLING
  // ======================================
  
  handleTranscription(message) {
    const { text, isFinal, confidence } = message;
    
    // Update current transcription
    if (!isFinal) {
      this.state.currentTranscription = text;
    } else {
      this.state.currentTranscription = text;
      this.streamBuffers.text.push(text);
    }
    
    this.emit('transcription_update', {
      text,
      isFinal,
      confidence,
      timestamp: Date.now(),
    });
    
    console.log(`📝 Transcription: ${text} ${isFinal ? '✅' : '...'}`);
  }
  
  // ======================================
  // RESPONSE STREAMING
  // ======================================
  
  handleResponseStarted(message) {
    this.state.isStreaming = true;
    this.state.currentResponse = {
      id: message.responseId,
      startTime: Date.now(),
      chunks: [],
      complete: false,
    };
    
    this.emit('response_started', {
      responseId: message.responseId,
      timestamp: Date.now(),
    });
    
    console.log('🔄 Response streaming started');
  }
  
  handleResponseChunk(message) {
    const { responseId, chunk, index } = message;
    
    if (this.state.currentResponse?.id === responseId) {
      this.state.currentResponse.chunks.push(chunk);
      this.streamBuffers.responses.push({
        chunk,
        index,
        timestamp: Date.now(),
      });
      
      this.emit('response_chunk', {
        chunk,
        index,
        responseId,
        totalChunks: this.state.currentResponse.chunks.length,
      });
      
      console.log(`📤 Response chunk ${index}: ${chunk.substring(0, 50)}...`);
    }
  }
  
  handleResponseComplete(message) {
    const { responseId, duration } = message;
    
    if (this.state.currentResponse?.id === responseId) {
      this.state.currentResponse.complete = true;
      this.state.isStreaming = false;
      
      const fullResponse = this.state.currentResponse.chunks.join('');
      
      this.emit('response_complete', {
        responseId,
        fullResponse,
        duration,
        timestamp: Date.now(),
      });
      
      console.log('✅ Response streaming complete');
    }
  }
  
  // ======================================
  // INTERRUPT DETECTION
  // ======================================
  
  checkForInterrupt(currentEnergy) {
    const now = Date.now();
    if (now - this.state.lastInterruptCheck < this.config.interruptDebounce) {
      return; // Debounce checks
    }
    
    this.state.lastInterruptCheck = now;
    
    // Check if user is speaking (high energy)
    const avgEnergy = this.interruptDetector.energyHistory.reduce((a, b) => a + b, 0) 
                      / this.interruptDetector.energyHistory.length;
    
    const isUserSpeaking = currentEnergy > this.config.interruptThreshold;
    
    if (isUserSpeaking && this.state.isStreaming) {
      // User interrupted the AI response
      this.triggerInterrupt({
        type: 'voice_overlap',
        userEnergy: currentEnergy,
        avgEnergy,
      });
    }
  }
  
  triggerInterrupt(interruptData) {
    try {
      // Send interrupt signal to WebSocket
      if (this.wsReady && this.ws) {
        this.ws.send(JSON.stringify({
          type: 'interrupt_request',
          data: interruptData,
          timestamp: Date.now(),
        }));
      }
      
      // Stop current response streaming
      this.state.isStreaming = false;
      
      // Emit interrupt event
      this.emit('interrupt_triggered', {
        ...interruptData,
        responseId: this.state.currentResponse?.id,
        timestamp: Date.now(),
      });
      
      console.log('⚡ Interrupt triggered:', interruptData.type);
      
    } catch (error) {
      console.error('❌ Failed to trigger interrupt:', error);
    }
  }
  
  handleInterruptDetected(message) {
    const { reason, responseId } = message;
    
    this.emit('interrupt_acknowledged', {
      reason,
      responseId,
      timestamp: Date.now(),
    });
    
    console.log(`🚫 Interrupt acknowledged: ${reason}`);
  }
  
  // ======================================
  // PRIORITY & QUEUE MANAGEMENT
  // ======================================
  
  setPriority(priority) {
    // Priority levels: 'normal' (0), 'high' (1), 'urgent' (2)
    this.config.currentPriority = priority;
    
    if (this.wsReady && this.ws) {
      this.ws.send(JSON.stringify({
        type: 'set_priority',
        priority,
        timestamp: Date.now(),
      }));
    }
    
    this.emit('priority_changed', { priority, timestamp: Date.now() });
    console.log(`📊 Priority set to: ${priority}`);
  }
  
  // ======================================
  // STATE & DIAGNOSTICS
  // ======================================
  
  getState() {
    return {
      ...this.state,
      config: this.config,
      wsReady: this.wsReady,
      audioContextState: this.audioContext?.state,
      energy: this.interruptDetector.energyHistory[this.interruptDetector.energyHistory.length - 1] || 0,
      avgEnergy: this.interruptDetector.energyHistory.length > 0 
        ? this.interruptDetector.energyHistory.reduce((a, b) => a + b, 0) / this.interruptDetector.energyHistory.length
        : 0,
    };
  }
  
  getStreamStats() {
    return {
      audioChunksStreamed: this.streamBuffers.audio.length,
      transcriptionsReceived: this.streamBuffers.text.length,
      responseChunksReceived: this.streamBuffers.responses.length,
      currentTranscription: this.state.currentTranscription,
      isStreaming: this.state.isStreaming,
      wsConnected: this.wsReady,
    };
  }
  
  clearBuffers() {
    this.streamBuffers = {
      audio: [],
      text: [],
      responses: [],
    };
    this.state.currentTranscription = '';
    console.log('🗑️  Cleared stream buffers');
  }
  
  // ======================================
  // CLEANUP
  // ======================================
  
  async destroy() {
    try {
      this.stopListening();
      
      if (this.ws) {
        this.ws.close();
      }
      
      if (this.audioContext) {
        await this.audioContext.close();
      }
      
      this.removeAllListeners();
      this.emit('destroyed', { timestamp: Date.now() });
      
      console.log('🧹 ContinuousListening destroyed');
    } catch (error) {
      console.error('❌ Error during cleanup:', error);
    }
  }
}

// Export for Node.js environment
if (typeof module !== 'undefined' && module.exports) {
  module.exports = ContinuousListening;
}

/* ==========================================
   ARIA v2.0 – Transcription Processor
   Real-time speech-to-text streaming
   Intent detection and command extraction
   ========================================== */

const EventEmitter = require('events');

class TranscriptionProcessor extends EventEmitter {
  constructor(config = {}) {
    super();
    
    this.config = {
      // Recording settings
      sampleRate: 16000,
      channels: 1,
      bitDepth: 16,
      
      // Transcription settings
      engine: 'groq', // 'groq', 'openai', 'azure'
      apiEndpoint: config.apiEndpoint || 'https://api.groq.com/transcription',
      apiKey: config.apiKey || process.env.GROQ_API_KEY,
      language: 'en-US',
      
      // Processing settings
      autoDetectLanguage: true,
      enablePunctuation: true,
      confidence_threshold: 0.5,
      
      // Stream settings
      streamChunks: true,
      chunkDuration: 1000, // 1s chunks
      maxStreamDuration: 60000, // 1 minute max
      
      ...config
    };
    
    // State
    this.state = {
      isTranscribing: false,
      currentTranscription: '',
      finalizedTranscriptions: [],
      confidence: 0,
      lastUpdate: null,
      language: this.config.language,
      streamStarted: null,
    };
    
    // Audio buffer
    this.audioBuffer = [];
    this.maxBufferSize = Math.floor(this.config.sampleRate * (this.config.maxStreamDuration / 1000));
    
    // Intent detection
    this.intentPatterns = this.initializeIntentPatterns();
    this.commandPatterns = this.initializeCommandPatterns();
    
    // Streaming state
    this.streamTimer = null;
    this.chunkBuffer = [];
    
    console.log('✅ TranscriptionProcessor initialized');
  }
  
  // ======================================
  // INTENT PATTERNS
  // ======================================
  
  initializeIntentPatterns() {
    return {
      // Question intents
      'what': { intent: 'question_what', priority: 1 },
      'how': { intent: 'question_how', priority: 1 },
      'why': { intent: 'question_why', priority: 1 },
      'where': { intent: 'question_where', priority: 1 },
      'who': { intent: 'question_who', priority: 1 },
      'when': { intent: 'question_when', priority: 1 },
      
      // Command intents
      'search': { intent: 'command_search', priority: 2 },
      'find': { intent: 'command_search', priority: 2 },
      'look up': { intent: 'command_search', priority: 2 },
      'show me': { intent: 'command_show', priority: 2 },
      'display': { intent: 'command_show', priority: 2 },
      'open': { intent: 'command_open', priority: 2 },
      'launch': { intent: 'command_open', priority: 2 },
      'run': { intent: 'command_execute', priority: 2 },
      'execute': { intent: 'command_execute', priority: 2 },
      
      // Control intents
      'stop': { intent: 'control_stop', priority: 3 },
      'pause': { intent: 'control_pause', priority: 3 },
      'resume': { intent: 'control_resume', priority: 3 },
      'cancel': { intent: 'control_cancel', priority: 3 },
      'start': { intent: 'control_start', priority: 3 },
      
      // Affirmation
      'yes': { intent: 'affirmation', priority: 1 },
      'okay': { intent: 'affirmation', priority: 1 },
      'sure': { intent: 'affirmation', priority: 1 },
      'agreed': { intent: 'affirmation', priority: 1 },
      
      // Negation
      'no': { intent: 'negation', priority: 1 },
      'nope': { intent: 'negation', priority: 1 },
      'nah': { intent: 'negation', priority: 1 },
      'dont': { intent: 'negation', priority: 1 },
    };
  }
  
  initializeCommandPatterns() {
    return {
      // System commands
      'screenshot': { command: 'take_screenshot', category: 'system' },
      'capture': { command: 'take_screenshot', category: 'system' },
      'memory': { command: 'manage_memory', category: 'system' },
      'reminder': { command: 'set_reminder', category: 'system' },
      'notification': { command: 'send_notification', category: 'system' },
      
      // File commands
      'save': { command: 'save_file', category: 'file' },
      'open file': { command: 'open_file', category: 'file' },
      'delete': { command: 'delete_file', category: 'file' },
      'create': { command: 'create_file', category: 'file' },
      
      // Search commands
      'search': { command: 'web_search', category: 'search' },
      'google': { command: 'web_search', category: 'search' },
      'look up': { command: 'web_search', category: 'search' },
      
      // Calculation
      'calculate': { command: 'calculate', category: 'math' },
      'math': { command: 'calculate', category: 'math' },
      'solve': { command: 'calculate', category: 'math' },
    };
  }
  
  // ======================================
  // TRANSCRIPTION PROCESSING
  // ======================================
  
  async processAudioStream(audioChunks) {
    try {
      this.state.isTranscribing = true;
      this.state.streamStarted = Date.now();
      
      this.emit('transcription_started', {
        timestamp: this.state.streamStarted,
        engine: this.config.engine,
      });
      
      console.log('🎤 Starting audio transcription stream');
      
      // Combine audio chunks
      const audioBuffer = this.combineAudioChunks(audioChunks);
      
      // Send to transcription API
      const result = await this.callTranscriptionAPI(audioBuffer);
      
      return result;
      
    } catch (error) {
      this.emit('error', { type: 'transcription_failed', error });
      console.error('❌ Transcription error:', error);
      throw error;
    }
  }
  
  combineAudioChunks(chunks) {
    let totalLength = 0;
    for (const chunk of chunks) {
      totalLength += chunk.length;
    }
    
    const combined = new Int16Array(totalLength);
    let offset = 0;
    
    for (const chunk of chunks) {
      combined.set(chunk, offset);
      offset += chunk.length;
    }
    
    return combined;
  }
  
  async callTranscriptionAPI(audioBuffer) {
    try {
      const audioBlob = this.int16ToBlob(audioBuffer);
      
      const formData = new FormData();
      formData.append('file', audioBlob, 'audio.wav');
      formData.append('model', 'whisper-1');
      formData.append('language', this.state.language);
      formData.append('temperature', '0.5');
      
      const response = await fetch(this.config.apiEndpoint, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${this.config.apiKey}`,
        },
        body: formData,
      });
      
      if (!response.ok) {
        throw new Error(`API error: ${response.statusText}`);
      }
      
      const result = await response.json();
      
      return this.processTranscriptionResult(result);
      
    } catch (error) {
      console.error('❌ API call failed:', error);
      throw error;
    }
  }
  
  int16ToBlob(int16Array) {
    // Create WAV file header
    const channels = this.config.channels;
    const sampleRate = this.config.sampleRate;
    const bitDepth = this.config.bitDepth;
    
    const WAV_HEADER_SIZE = 44;
    const blob = new ArrayBuffer(WAV_HEADER_SIZE + int16Array.byteLength);
    const view = new DataView(blob);
    
    // Write WAV header
    const writeString = (offset, string) => {
      for (let i = 0; i < string.length; i++) {
        view.setUint8(offset + i, string.charCodeAt(i));
      }
    };
    
    writeString(0, 'RIFF');
    view.setUint32(4, 36 + int16Array.byteLength, true);
    writeString(8, 'WAVE');
    writeString(12, 'fmt ');
    view.setUint32(16, 16, true);
    view.setUint16(20, 1, true); // PCM format
    view.setUint16(22, channels, true);
    view.setUint32(24, sampleRate, true);
    view.setUint32(28, sampleRate * channels * (bitDepth / 8), true);
    view.setUint16(32, channels * (bitDepth / 8), true);
    view.setUint16(34, bitDepth, true);
    writeString(36, 'data');
    view.setUint32(40, int16Array.byteLength, true);
    
    // Copy audio data
    const audioView = new Int16Array(blob, WAV_HEADER_SIZE);
    audioView.set(int16Array);
    
    return new Blob([blob], { type: 'audio/wav' });
  }
  
  processTranscriptionResult(result) {
    const {
      text,
      confidence = this.config.confidence_threshold,
      language = this.state.language,
    } = result;
    
    this.state.currentTranscription = text;
    this.state.confidence = confidence;
    this.state.language = language;
    this.state.lastUpdate = Date.now();
    
    // Only finalize if confidence is high enough
    if (confidence >= this.config.confidence_threshold) {
      this.state.finalizedTranscriptions.push({
        text,
        confidence,
        timestamp: Date.now(),
      });
    }
    
    this.emit('transcription_complete', {
      text,
      confidence,
      language,
      isFinal: confidence >= 0.9,
      timestamp: Date.now(),
    });
    
    console.log(`📝 Transcription: "${text}" (confidence: ${(confidence * 100).toFixed(1)}%)`);
    
    return { text, confidence, language };
  }
  
  // ======================================
  // INTENT DETECTION
  // ======================================
  
  detectIntent(text) {
    text = text.toLowerCase().trim();
    let detectedIntents = [];
    
    // Check intent patterns
    for (const [trigger, intentData] of Object.entries(this.intentPatterns)) {
      if (text.includes(trigger)) {
        detectedIntents.push({
          ...intentData,
          trigger,
          confidence: this.calculateWordPosition(text, trigger),
        });
      }
    }
    
    // Sort by confidence
    detectedIntents.sort((a, b) => b.confidence - a.confidence);
    
    if (detectedIntents.length > 0) {
      const primaryIntent = detectedIntents[0];
      
      this.emit('intent_detected', {
        intent: primaryIntent,
        alternatives: detectedIntents.slice(1),
        text,
        timestamp: Date.now(),
      });
      
      console.log(`🎯 Intent detected: ${primaryIntent.intent}`);
      return primaryIntent;
    }
    
    return null;
  }
  
  calculateWordPosition(text, word) {
    // Earlier occurrence = higher confidence
    const index = text.indexOf(word);
    if (index === -1) return 0;
    
    // Normalize position (0-1, where 0 is end, 1 is beginning)
    return 1 - (index / text.length);
  }
  
  // ======================================
  // COMMAND EXTRACTION
  // ======================================
  
  extractCommand(text) {
    text = text.toLowerCase().trim();
    let detectedCommands = [];
    
    // Check command patterns
    for (const [trigger, commandData] of Object.entries(this.commandPatterns)) {
      if (text.includes(trigger)) {
        detectedCommands.push({
          ...commandData,
          trigger,
          matchPosition: text.indexOf(trigger),
        });
      }
    }
    
    // Sort by position (leftmost = highest priority)
    detectedCommands.sort((a, b) => a.matchPosition - b.matchPosition);
    
    if (detectedCommands.length > 0) {
      const primaryCommand = detectedCommands[0];
      const args = this.extractCommandArguments(text, primaryCommand.trigger);
      
      this.emit('command_detected', {
        command: primaryCommand.command,
        category: primaryCommand.category,
        arguments: args,
        text,
        timestamp: Date.now(),
      });
      
      console.log(`⌘ Command detected: ${primaryCommand.command}`);
      return { ...primaryCommand, arguments: args };
    }
    
    return null;
  }
  
  extractCommandArguments(text, trigger) {
    // Extract arguments after the command trigger
    const index = text.indexOf(trigger);
    const remaining = text.substring(index + trigger.length).trim();
    
    // Parse quoted strings
    const quotes = remaining.match(/"([^"]*)"/g) || [];
    
    // Parse key-value pairs
    const keyValues = {};
    const kvPattern = /(\w+)\s*[:=]\s*([^,]+)/g;
    let match;
    while ((match = kvPattern.exec(remaining)) !== null) {
      keyValues[match[1]] = match[2].trim();
    }
    
    return {
      text: remaining,
      quotes: quotes.map(q => q.slice(1, -1)),
      keyValues,
    };
  }
  
  // ======================================
  // ENTITIES & CONTEXT
  // ======================================
  
  extractEntities(text) {
    const entities = {
      numbers: [],
      urls: [],
      emails: [],
      dates: [],
    };
    
    // Extract numbers
    const numberPattern = /\b\d+\.?\d*\b/g;
    entities.numbers = (text.match(numberPattern) || []).map(Number);
    
    // Extract URLs
    const urlPattern = /https?:\/\/[^\s]+/g;
    entities.urls = text.match(urlPattern) || [];
    
    // Extract emails
    const emailPattern = /[^\s@]+@[^\s@]+\.[^\s@]+/g;
    entities.emails = text.match(emailPattern) || [];
    
    // Extract dates (simple patterns)
    const datePattern = /\d{1,2}\/\d{1,2}\/\d{2,4}|\d{4}-\d{2}-\d{2}/g;
    entities.dates = text.match(datePattern) || [];
    
    return entities;
  }
  
  // ======================================
  // CONTEXT & HISTORY
  // ======================================
  
  addToContext(text, metadata = {}) {
    return {
      text,
      intent: this.detectIntent(text),
      command: this.extractCommand(text),
      entities: this.extractEntities(text),
      metadata,
      timestamp: Date.now(),
    };
  }
  
  // ======================================
  // STATE & DIAGNOSTICS
  // ======================================
  
  getState() {
    return {
      isTranscribing: this.state.isTranscribing,
      currentTranscription: this.state.currentTranscription,
      confidence: this.state.confidence,
      language: this.state.language,
      lastUpdate: this.state.lastUpdate,
      finalizedCount: this.state.finalizedTranscriptions.length,
      streamDuration: this.state.streamStarted 
        ? Date.now() - this.state.streamStarted 
        : 0,
    };
  }
  
  getStatistics() {
    const totalChars = this.state.finalizedTranscriptions.reduce((sum, t) => sum + t.text.length, 0);
    const avgConfidence = this.state.finalizedTranscriptions.length > 0
      ? this.state.finalizedTranscriptions.reduce((sum, t) => sum + t.confidence, 0) / 
        this.state.finalizedTranscriptions.length
      : 0;
    
    return {
      transcriptionsProcessed: this.state.finalizedTranscriptions.length,
      totalCharacters: totalChars,
      averageConfidence: (avgConfidence * 100).toFixed(1) + '%',
      primaryLanguage: this.state.language,
    };
  }
  
  // ======================================
  // CLEANUP
  // ======================================
  
  async destroy() {
    try {
      this.state.isTranscribing = false;
      if (this.streamTimer) clearTimeout(this.streamTimer);
      
      this.removeAllListeners();
      this.emit('destroyed', { timestamp: Date.now() });
      
      console.log('🧹 TranscriptionProcessor destroyed');
    } catch (error) {
      console.error('❌ Error during cleanup:', error);
    }
  }
}

// Export for Node.js environment
if (typeof module !== 'undefined' && module.exports) {
  module.exports = TranscriptionProcessor;
}

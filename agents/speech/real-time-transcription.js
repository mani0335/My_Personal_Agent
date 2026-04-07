/* ==========================================
   REAL-TIME TRANSCRIPTION ENGINE
   Streaming speech-to-text with confidence scoring
   ========================================== */

class RealTimeTranscriptionEngine {
  constructor(options = {}) {
    this.provider = options.provider || 'groq'; // groq, openai, deepgram, google
    this.encoding = options.encoding || 'linear16'; // PCM encoding
    this.sampleRate = options.sampleRate || 16000; // 16kHz
    this.language = options.language || 'en-US';
    this.verbose = options.verbose || false;

    // Groq Whisper config
    this.groqApiKey = options.groqApiKey || process.env.GROQ_API_KEY;
    this.groqModel = 'whisper-large-v3-turbo';

    // Deepgram config
    this.deepgramApiKey = options.deepgramApiKey || process.env.DEEPGRAM_API_KEY;
    this.deepgramModel = options.deepgramModel || 'nova-2';
    this.deepgramEngine = null;

    // Initialize Deepgram if selected
    if (this.provider === 'deepgram') {
      this.initializeDeepgram();
    }

    // State
    this.sessions = new Map();
    this.isTranscribing = false;
    this.currentTranscript = '';
    this.confidenceScores = [];
  }

  /**
   * Initialize Deepgram engine
   */
  initializeDeepgram() {
    try {
      const DeepgramEngine = require('./deepgram-engine.js');
      this.deepgramEngine = new DeepgramEngine({
        apiKey: this.deepgramApiKey,
        language: this.language,
        model: this.deepgramModel,
        encoding: this.encoding,
        sampleRate: this.sampleRate,
        verbose: this.verbose
      });
      this.log('✅ Deepgram engine initialized');
    } catch (error) {
      this.log(`⚠️  Deepgram initialization error: ${error.message}`);
    }
  }

  /**
   * Start transcription session
   */
  async startSession(sessionId, options = {}) {
    const session = {
      id: sessionId,
      startTime: Date.now(),
      audioChunks: [],
      transcript: '',
      confidence: 0,
      language: options.language || this.language,
      status: 'active',
      metadata: options.metadata || {}
    };

    this.sessions.set(sessionId, session);
    this.isTranscribing = true;

    this.log(`🎤 Transcription session started: ${sessionId}`);
    return session;
  }

  /**
   * Add audio chunk to session
   */
  async addAudioChunk(sessionId, audioData, options = {}) {
    const session = this.sessions.get(sessionId);
    if (!session) {
      throw new Error(`Session not found: ${sessionId}`);
    }

    session.audioChunks.push({
      data: audioData,
      timestamp: Date.now(),
      duration: options.duration || 0
    });

    // Process if chunk buffer is large enough (e.g., 1 second of audio)
    const totalDuration = session.audioChunks.reduce((sum, c) => sum + c.duration, 0);
    if (totalDuration >= 1000 || options.force) {
      return await this.processChunks(sessionId);
    }

    return { status: 'buffering', chunkCount: session.audioChunks.length };
  }

  /**
   * Process accumulated audio chunks
   */
  async processChunks(sessionId) {
    const session = this.sessions.get(sessionId);
    if (!session || session.audioChunks.length === 0) {
      return { status: 'no_data' };
    }

    try {
      // Combine chunks
      const audioData = this.combineAudioChunks(session.audioChunks);

      // Send to transcription API
      const result = await this.transcribeAudio(audioData, session.language);

      // Update session
      session.transcript += (session.transcript ? ' ' : '') + result.text;
      session.confidence = (session.confidence + result.confidence) / 2;

      // Clear processed chunks
      session.audioChunks = [];

      this.log(`📝 Transcribed: "${result.text}" (${(result.confidence * 100).toFixed(1)}%)`);

      return {
        status: 'success',
        transcript: result.text,
        fullTranscript: session.transcript,
        confidence: result.confidence,
        isFinal: result.isFinal || false
      };
    } catch (error) {
      this.log(`❌ Transcription error: ${error.message}`);
      return {
        status: 'error',
        error: error.message
      };
    }
  }

  /**
   * Transcribe audio using API
   */
  async transcribeAudio(audioData, language) {
    if (this.provider === 'groq') {
      return await this.groqTranscribe(audioData, language);
    } else if (this.provider === 'deepgram') {
      return await this.deepgramTranscribe(audioData, language);
    } else if (this.provider === 'openai') {
      return await this.openaiTranscribe(audioData, language);
    } else {
      throw new Error(`Unknown provider: ${this.provider}`);
    }
  }

  /**
   * Groq Whisper transcription
   */
  async groqTranscribe(audioData, language) {
    try {
      const Groq = require('groq-sdk');
      const groq = new Groq({ apiKey: this.groqApiKey });

      // Convert audio to file if needed
      const file = new File([audioData], 'audio.wav', { type: 'audio/wav' });

      const transcription = await groq.audio.transcriptions.create({
        file,
        model: this.groqModel,
        language: language.split('-')[0], // en, es, fr, etc.
        response_format: 'json',
        temperature: 0.2
      });

      return {
        text: transcription.text || '',
        confidence: 0.95, // Groq doesn't provide confidence, estimate high
        isFinal: true
      };
    } catch (error) {
      throw new Error(`Groq transcription error: ${error.message}`);
    }
  }

  /**
   * Deepgram transcription (file-based)
   */
  async deepgramTranscribe(audioData, language) {
    try {
      if (!this.deepgramEngine) {
        throw new Error('Deepgram engine not initialized');
      }

      // For file transcription, we need to write to temp file
      const fs = require('fs');
      const path = require('path');
      const os = require('os');

      const tempDir = os.tmpdir();
      const tempFile = path.join(tempDir, `deepgram_${Date.now()}.wav`);

      // Write audio data to temp file
      fs.writeFileSync(tempFile, audioData);

      try {
        const result = await this.deepgramEngine.transcribeFile(tempFile, {
          language: language
        });

        return {
          text: result.transcript || '',
          confidence: result.confidence || 0.9,
          isFinal: true
        };
      } finally {
        // Clean up temp file
        try {
          fs.unlinkSync(tempFile);
        } catch (e) {
          // Ignore cleanup errors
        }
      }
    } catch (error) {
      throw new Error(`Deepgram transcription error: ${error.message}`);
    }
  }

  /**
   * Start Deepgram streaming session
   */
  async startDeepgramStream(sessionId, options = {}) {
    try {
      if (!this.deepgramEngine) {
        throw new Error('Deepgram engine not initialized');
      }

      const streamSession = await this.deepgramEngine.createStreamSession(sessionId, options);

      // Store reference in our sessions
      const session = this.sessions.get(sessionId);
      if (session) {
        session.deepgramSession = streamSession;
      }

      return streamSession;
    } catch (error) {
      this.log(`❌ Deepgram stream error: ${error.message}`);
      throw error;
    }
  }

  /**
   * Send audio to Deepgram stream
   */
  async sendToDeepgramStream(sessionId, audioData) {
    try {
      if (!this.deepgramEngine) {
        throw new Error('Deepgram engine not initialized');
      }

      return await this.deepgramEngine.sendAudioChunk(sessionId, audioData);
    } catch (error) {
      this.log(`❌ Deepgram send error: ${error.message}`);
      throw error;
    }
  }

  /**
   * OpenAI Whisper transcription
   */
  async openaiTranscribe(audioData, language) {
    try {
      const OpenAI = require('openai');
      const openai = new OpenAI({
        apiKey: process.env.OPENAI_API_KEY
      });

      const file = new File([audioData], 'audio.mp3', { type: 'audio/mpeg' });

      const transcription = await openai.audio.transcriptions.create({
        file,
        model: 'whisper-1',
        language: language.split('-')[0],
        response_format: 'json'
      });

      return {
        text: transcription.text || '',
        confidence: 0.92,
        isFinal: true
      };
    } catch (error) {
      throw new Error(`OpenAI transcription error: ${error.message}`);
    }
  }

  /**
   * Stream transcription (real-time)
   */
  async *streamTranscribe(audioStream, language) {
    const sessionId = `stream_${Date.now()}`;
    await this.startSession(sessionId);

    try {
      for await (const chunk of audioStream) {
        const result = await this.addAudioChunk(sessionId, chunk.data, {
          duration: chunk.duration,
          force: false
        });

        if (result.status === 'success') {
          yield result;
        }
      }

      // Final flush
      const final = await this.processChunks(sessionId);
      if (final.status === 'success') {
        yield final;
      }
    } finally {
      this.endSession(sessionId);
    }
  }

  /**
   * Combine audio chunks
   */
  combineAudioChunks(chunks) {
    // Concatenate raw audio data
    const totalLength = chunks.reduce((sum, c) => sum + c.data.length, 0);
    const combined = new Uint8Array(totalLength);

    let offset = 0;
    for (const chunk of chunks) {
      combined.set(chunk.data, offset);
      offset += chunk.data.length;
    }

    return combined;
  }

  /**
   * Extract intent from transcript
   */
  extractIntent(transcript) {
    const patterns = {
      'open': 'app_launch',
      'search': 'web_search',
      'send': 'send_message',
      'create': 'create_file',
      'read': 'read_file',
      'delete': 'delete_file',
      'play': 'play_media',
      'stop': 'stop_action',
      'remind': 'set_reminder',
      'set': 'set_option'
    };

    for (const [keyword, intent] of Object.entries(patterns)) {
      if (transcript.toLowerCase().includes(keyword)) {
        return { intent, confidence: 0.8 };
      }
    }

    return { intent: 'unknown', confidence: 0.1 };
  }

  /**
   * Extract entities from transcript
   */
  extractEntities(transcript) {
    const entities = {
      urls: [],
      emails: [],
      numbers: [],
      times: [],
      locations: []
    };

    // URL regex
    const urlRegex = /https?:\/\/[^\s]+/g;
    entities.urls = transcript.match(urlRegex) || [];

    // Email regex
    const emailRegex = /[\w\.-]+@[\w\.-]+\.\w+/g;
    entities.emails = transcript.match(emailRegex) || [];

    // Number regex
    const numberRegex = /\b\d+(?:\.\d+)?\b/g;
    entities.numbers = transcript.match(numberRegex) || [];

    // Time patterns
    const timeRegex = /\b([0-1]?[0-9]|2[0-3]):([0-5][0-9])\b/g;
    entities.times = transcript.match(timeRegex) || [];

    // Location detection (simple)
    const locationPatterns = ['new york', 'london', 'paris', 'tokyo', 'sydney', 'toronto'];
    for (const loc of locationPatterns) {
      if (transcript.toLowerCase().includes(loc)) {
        entities.locations.push(loc);
      }
    }

    return entities;
  }

  /**
   * End session
   */
  endSession(sessionId) {
    const session = this.sessions.get(sessionId);
    if (!session) return;

    session.status = 'completed';
    session.endTime = Date.now();
    session.duration = session.endTime - session.startTime;

    this.log(`🎤 Session ended: ${sessionId} (${session.duration}ms)`);

    return session;
  }

  /**
   * Get session
   */
  getSession(sessionId) {
    return this.sessions.get(sessionId) || null;
  }

  /**
   * Get session stats
   */
  getSessionStats(sessionId) {
    const session = this.sessions.get(sessionId);
    if (!session) return null;

    return {
      id: sessionId,
      duration: session.endTime ? (session.endTime - session.startTime) : 'ongoing',
      transcriptLength: session.transcript.length,
      transcript: session.transcript,
      confidence: (session.confidence * 100).toFixed(1) + '%',
      audioChunksCount: session.audioChunks.length,
      status: session.status
    };
  }

  /**
   * Get stats
   */
  getStats() {
    return {
      activeSessions: Array.from(this.sessions.values()).filter(s => s.status === 'active').length,
      totalSessions: this.sessions.size,
      provider: this.provider,
      model: this.groqModel,
      language: this.language,
      isTranscribing: this.isTranscribing
    };
  }

  /**
   * Log with prefix
   */
  log(...args) {
    if (this.verbose) {
      console.log('[Transcription]', ...args);
    }
  }
}

// === Export ===
if (typeof module !== 'undefined' && module.exports) {
  module.exports = RealTimeTranscriptionEngine;
}

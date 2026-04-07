/* ==========================================
   DEEPGRAM SPEECH-TO-TEXT ENGINE
   Real-time streaming transcription with WebSocket
   ========================================== */

const { createClient } = require('@deepgram/sdk');

class DeepgramEngine {
  constructor(options = {}) {
    this.apiKey = options.apiKey || process.env.DEEPGRAM_API_KEY;
    this.language = options.language || 'en-US';
    this.verbose = options.verbose || false;

    // Deepgram config
    this.model = options.model || 'nova-2';
    this.encoding = options.encoding || 'linear16';
    this.sampleRate = options.sampleRate || 16000;

    // Connection pool
    this.clients = new Map();
    this.connections = new Map();
    this.sessions = new Map();

    if (!this.apiKey) {
      throw new Error('DEEPGRAM_API_KEY is required');
    }

    this.log(`✅ Deepgram Engine initialized (${this.model})`);
  }

  /**
   * Create a transcription session with streaming
   */
  async createStreamSession(sessionId, options = {}) {
    try {
      // Create Deepgram client
      const client = createClient({ apiKey: this.apiKey });

      // Configure live transcription options
      const liveOptions = {
        model: this.model,
        language: options.language || this.language,
        encoding: this.encoding,
        sample_rate: this.sampleRate,
        punctuate: true,
        interim_results: true,
        utterance_end_ms: 1000, // End utterance after 1 second of silence
        vad_events: true, // Voice activity detection
        endpointing: 100, // Milliseconds of silence to trigger end
        smart_format: true,
        filler_words: true,
        keywords: options.keywords || [],
        profanity_filter: options.profanityFilter !== false
      };

      // Create live connection
      const connection = await client.listen.live(liveOptions);

      // Store session
      const session = {
        id: sessionId,
        connection,
        client,
        transcript: '',
        confidence: 0,
        startTime: Date.now(),
        isFinal: false,
        metadata: {},
        events: [],
        isConnected: true
      };

      this.sessions.set(sessionId, session);
      this.connections.set(sessionId, connection);

      // Setup event handlers
      this.setupEventHandlers(sessionId, connection);

      this.log(`🎤 Deepgram stream session created: ${sessionId}`);
      return session;
    } catch (error) {
      this.log(`❌ Failed to create stream session: ${error.message}`);
      throw error;
    }
  }

  /**
   * Setup Deepgram event handlers
   */
  setupEventHandlers(sessionId, connection) {
    const session = this.sessions.get(sessionId);

    // Handle open
    connection.addListener('open', () => {
      this.log(`🔌 Deepgram connection opened: ${sessionId}`);
      session.isConnected = true;
    });

    // Handle transcription results
    connection.addListener('results', (data) => {
      const transcript = data.channel.alternatives[0]?.transcript || '';
      const isFinal = !data.is_final;

      if (transcript) {
        session.transcript += (!session.transcript ? '' : ' ') + transcript;
        session.isFinal = isFinal;

        // Calculate confidence
        if (data.channel.alternatives[0]?.confidence) {
          session.confidence = (session.confidence + data.channel.alternatives[0].confidence) / 2;
        }

        this.log(
          `📝 [${isFinal ? 'FINAL' : 'interim'}] ${transcript} (${Math.round(session.confidence * 100)}%)`
        );
      }

      // Store event
      session.events.push({
        type: 'results',
        timestamp: Date.now(),
        isFinal,
        transcript,
        confidence: session.confidence
      });
    });

    // Handle speech started
    connection.addListener('speech_started', () => {
      this.log(`🗣️  Speech started: ${sessionId}`);
      session.events.push({
        type: 'speech_started',
        timestamp: Date.now()
      });
    });

    // Handle utterance end
    connection.addListener('utterance_end', () => {
      this.log(`⏹️  Utterance ended: ${sessionId}`);
      session.events.push({
        type: 'utterance_end',
        timestamp: Date.now()
      });
    });

    // Handle errors
    connection.addListener('error', (error) => {
      this.log(`❌ Deepgram error: ${error.message}`);
      session.events.push({
        type: 'error',
        timestamp: Date.now(),
        error: error.message
      });
    });

    // Handle close
    connection.addListener('close', () => {
      this.log(`🔌 Deepgram connection closed: ${sessionId}`);
      session.isConnected = false;
    });
  }

  /**
   * Send audio chunk to stream
   */
  async sendAudioChunk(sessionId, audioData) {
    const session = this.sessions.get(sessionId);
    if (!session) {
      throw new Error(`Session not found: ${sessionId}`);
    }

    if (!session.isConnected) {
      throw new Error(`Session not connected: ${sessionId}`);
    }

    try {
      session.connection.send(audioData);
      return { status: 'sent', sessionId };
    } catch (error) {
      this.log(`❌ Error sending audio: ${error.message}`);
      throw error;
    }
  }

  /**
   * Finish streaming and get final results
   */
  async finishStream(sessionId) {
    const session = this.sessions.get(sessionId);
    if (!session) {
      throw new Error(`Session not found: ${sessionId}`);
    }

    try {
      await session.connection.finish();

      this.log(`✅ Stream finished: ${sessionId}`);

      return {
        transcript: session.transcript,
        confidence: session.confidence,
        isFinal: true,
        duration: Date.now() - session.startTime,
        eventCount: session.events.length
      };
    } catch (error) {
      this.log(`❌ Error finishing stream: ${error.message}`);
      throw error;
    }
  }

  /**
   * Transcribe audio file (non-streaming)
   */
  async transcribeFile(filePath, options = {}) {
    try {
      const client = createClient({ apiKey: this.apiKey });
      const fs = require('fs');
      const audioData = fs.readFileSync(filePath);

      const preRecordedOptions = {
        model: this.model,
        language: options.language || this.language,
        punctuate: true,
        smart_format: true,
        filler_words: true
      };

      const result = await client.transcription.preRecorded(
        { buffer: audioData, mimetype: 'audio/wav' },
        preRecordedOptions
      );

      this.log(`📄 File transcribed: ${filePath}`);

      return {
        transcript: result.results.channels[0].alternatives[0]?.transcript || '',
        confidence: result.results.channels[0].alternatives[0]?.confidence || 0,
        isFinal: true
      };
    } catch (error) {
      this.log(`❌ File transcription error: ${error.message}`);
      throw error;
    }
  }

  /**
   * Close session
   */
  async closeSession(sessionId) {
    const session = this.sessions.get(sessionId);
    if (!session) return;

    try {
      if (session.isConnected) {
        await session.connection.finish();
      }

      this.sessions.delete(sessionId);
      this.connections.delete(sessionId);

      this.log(`🗑️  Session closed: ${sessionId}`);
      return true;
    } catch (error) {
      this.log(`⚠️  Error closing session: ${error.message}`);
    }
  }

  /**
   * Get session results
   */
  getSessionResults(sessionId) {
    const session = this.sessions.get(sessionId);
    if (!session) {
      throw new Error(`Session not found: ${sessionId}`);
    }

    return {
      transcript: session.transcript,
      confidence: session.confidence,
      duration: Date.now() - session.startTime,
      eventCount: session.events.length,
      events: session.events
    };
  }

  /**
   * List active sessions
   */
  listSessions() {
    return Array.from(this.sessions.values()).map((session) => ({
      id: session.id,
      isConnected: session.isConnected,
      transcript: session.transcript,
      confidence: session.confidence,
      uptime: Date.now() - session.startTime
    }));
  }

  // Logging utility
  log(message) {
    if (this.verbose) {
      console.log(`[Deepgram] ${message}`);
    }
  }
}

module.exports = DeepgramEngine;

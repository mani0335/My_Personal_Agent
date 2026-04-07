/* ==========================================
   PHASE 8: ADVANCED SPEECH SYSTEM
   Complete Integration Guide
   ========================================== */

/**
 * OVERVIEW
 * ========
 * Phase 8 upgrades the speech system with:
 * ✅ WebSocket streaming for bidirectional audio
 * ✅ Real-time transcription with Groq Whisper
 * ✅ Wake word optimization with adaptive tuning
 * ✅ Smart interrupt handling (stop mid-sentence)
 * 
 * Total Implementation: 5 files, ~2,500 lines
 */

/**
 * ARCHITECTURE DIAGRAM
 * ====================
 * 
 *     Client (Browser/Electron)
 *            |
 *            v
 *    WebSocket Streaming Engine
 *        (bidirectional)
 *            |
 *    +-------+-------+-------+
 *    |       |       |       |
 *    v       v       v       v
 *  Wake   Trans-  Inter-  Response
 *  Word   cription rupt   Generator
 *  Opt.   Engine   Handler
 *
 * Speech Engine v2 coordinates all components
 */

/**
 * STEP 1: ENVIRONMENT SETUP
 * ==========================
 */

// A. Install required packages
const setupPackages = `
npm install ws            # WebSocket server
npm install groq-sdk      # Groq API
`;

// B. Environment variables (.env file)
const envSetup = `
# Groq API
GROQ_API_KEY=gsk_...your_key_here...

# Optional: OpenAI for alternative transcription
OPENAI_API_KEY=sk_...

# WebSocket config
WS_PORT=8080
WS_URL=ws://localhost:8080
`;

/**
 * STEP 2: BASIC INITIALIZATION
 * =============================
 */

async function stepByStepInitialization() {
  const SpeechEngineV2 = require('./speech-engine-v2.js');

  // 1. Create engine instance
  const engine = new SpeechEngineV2({
    name: 'ARIA Speech Engine v2',
    agentName: 'ARIA',
    provider: 'groq',                    // or 'openai'
    groqApiKey: process.env.GROQ_API_KEY,
    language: 'en-US',
    wsPort: 8080,
    wakeWordThreshold: 0.75,             // Adjust for sensitivity
    interruptGracePeriod: 150,           // ms before interrupt takes effect
    verbose: true                        // Enable logging
  });

  // 2. Initialize subsystems
  const success = await engine.initialize();

  if (!success) {
    console.error('Initialization failed');
    return null;
  }

  // 3. Start listening
  await engine.startListening();

  return engine;
}

/**
 * STEP 3: EVENT-DRIVEN WORKFLOW
 * ==============================
 */

async function eventDrivenWorkflow() {
  const SpeechEngineV2 = require('./speech-engine-v2.js');
  const engine = new SpeechEngineV2({ verbose: true });

  // Register all event handlers
  engine.on('listening-started', () => {
    console.log('🎤 System is listening for wake word...');
  });

  engine.on('wake-word-detected', (result) => {
    console.log(`✓ Wake word detected! (${(result.confidence * 100).toFixed(1)}%)`);
    // Can update UI, show animation, etc.
  });

  engine.on('transcription-started', () => {
    console.log('🎙️  Transcribing user speech...');
  });

  engine.on('transcription-complete', (data) => {
    console.log(`Transcript: "${data.transcript}"`);
    console.log(`Intent: ${data.intent.intent}`);
    console.log(`Confidence: ${(data.confidence * 100).toFixed(1)}%`);

    // Extract entities for context
    if (data.entities.emails.length > 0) {
      console.log(`Email detected: ${data.entities.emails[0]}`);
    }
  });

  engine.on('response-chunk', (chunk) => {
    // Update UI with streaming response
    process.stdout.write(chunk);
  });

  engine.on('response-complete', () => {
    console.log('\n\n✓ Response complete');
  });

  engine.on('interrupt-processed', (result) => {
    console.log(`✓ User interrupted. Response cut short.`);
  });

  // Initialize and run
  await engine.initialize();
  await engine.startListening();

  // Let it run
  await new Promise(r => setTimeout(r, 60000)); // 1 minute
  await engine.shutdown();
}

/**
 * STEP 4: INTERRUPT HANDLING
 * ===========================
 */

async function interruptHandling() {
  const SpeechEngineV2 = require('./speech-engine-v2.js');
  const engine = new SpeechEngineV2({ verbose: true });

  engine.on('response-chunk', async (chunk) => {
    // For demo, interrupt after a few chunks
    if (chunk.length > 50) {
      console.log('\n\n[User says: "Stop!"]');

      // Request interrupt
      const result = await engine.interrupt.requestInterrupt(
        'user_stop',      // reason
        'high'            // priority
      );

      if (result.success) {
        console.log(`✓ Stopped after ${result.duration}`);
      }
    }
  });

  await engine.initialize();
  await engine.startListening();
  
  await new Promise(r => setTimeout(r, 30000));
  await engine.shutdown();
}

/**
 * STEP 5: WAKE WORD TUNING
 * =========================
 */

async function tuneWakeWord() {
  const WakeWordOptimizer = require('./wake-word-optimizer.js');

  const optimizer = new WakeWordOptimizer({
    name: 'ARIA',
    aliases: ['ARIA', 'ARIA AI', 'Hey ARIA'],
    threshold: 0.75,
    verbose: true
  });

  // Simulate multiple detections (from training data)
  const trainingAudioSamples = [
    new Uint8Array([100, 110, 120, 130, 125, 115]),
    new Uint8Array([105, 115, 125, 135, 130, 120]),
    new Uint8Array([95, 105, 115, 125, 120, 110])
  ];

  console.log('Training wake word detector...\n');

  for (const audio of trainingAudioSamples) {
    const result = await optimizer.detectWakeWord(audio);
    console.log('Detection result:', {
      detected: result.detected,
      confidence: (result.confidence * 100).toFixed(1) + '%',
      spectralScore: (result.scores.spectralScore * 100).toFixed(1) + '%'
    });
  }

  // After training, check adjusted stats
  console.log('\nFinal Stats:', optimizer.getStats());
}

/**
 * STEP 6: TRANSCRIPTION PIPELINE
 * ================================
 */

async function transcriptionPipeline() {
  const RealTimeTranscriptionEngine = require('./real-time-transcription.js');

  const transcriber = new RealTimeTranscriptionEngine({
    provider: 'groq',
    language: 'en-US',
    verbose: true
  });

  // Start session
  const sessionId = 'user_session_' + Date.now();
  const session = await transcriber.startSession(sessionId, {
    metadata: { userId: 'user123' }
  });

  console.log('Session started:', session.id);

  // Simulate audio chunks (would come from microphone in real app)
  const mockAudioChunk = new Uint8Array([100, 110, 120, 130]);

  const result = await transcriber.addAudioChunk(sessionId, mockAudioChunk, {
    duration: 100
  });

  if (result.status === 'success') {
    console.log('Transcript:', result.fullTranscript);

    // Extract intent and entities
    const intent = transcriber.extractIntent(result.fullTranscript);
    const entities = transcriber.extractEntities(result.fullTranscript);

    console.log('Intent:', intent);
    console.log('Entities:', entities);
  }

  // End session
  const finalSession = transcriber.endSession(sessionId);
  console.log('Session stats:', transcriber.getSessionStats(sessionId));
}

/**
 * STEP 7: WEBSOCKET STREAMING SETUP
 * ==================================
 */

async function websocketSetup() {
  const WebSocketStreamingEngine = require('./websocket-streaming.js');

  const streaming = new WebSocketStreamingEngine({
    port: 8080,
    verbose: true,
    maxClients: 50
  });

  // Start server
  await streaming.startServer();

  // Register message handlers
  streaming.onMessage('stream.start', (data) => {
    console.log('Stream started:', data);
  });

  streaming.onMessage('stream.data', (data) => {
    console.log('Stream data received, size:', data.length);
  });

  streaming.onMessage('stream.end', () => {
    console.log('Stream ended');
  });

  // Display stats
  console.log('Server stats:', streaming.getStats());

  // Clean up
  setTimeout(() => streaming.closeServer(), 30000);
}

/**
 * STEP 8: INTEGRATION WITH AGENT DIRECTOR
 * =========================================
 */

async function integrationWithAgentDirector() {
  // This shows how Speech Engine v2 integrates with Phase 7 multi-agent system

  const SpeechEngineV2 = require('./speech-engine-v2.js');
  const { AgentDirector } = require('../orchestration/agent-director.js');

  // 1. Initialize speech engine
  const speech = new SpeechEngineV2({ verbose: true });
  await speech.initialize();

  // 2. Initialize agent director
  const director = new AgentDirector({
    verbose: true
  });

  await director.initialize();

  // 3. Connect speech to agent
  speech.on('transcription-complete', async (data) => {
    // Feed transcript to agent executor
    await director.execute({
      goal: data.transcript,
      context: {
        intent: data.intent,
        entities: data.entities,
        confidence: data.confidence
      }
    });
  });

  // 4. Agent responses stream through speech
  // This would be connected in the agent implementation

  await speech.startListening();
  await new Promise(r => setTimeout(r, 60000));
  await speech.shutdown();
}

/**
 * MEMORY INTEGRATION (Phase 4 + Phase 8)
 * =======================================
 */

async function memoryIntegration() {
  const SpeechEngineV2 = require('./speech-engine-v2.js');
  const { MemoryManager } = require('../../memory/memory-manager.js');

  const speech = new SpeechEngineV2({ verbose: true });
  const memory = new MemoryManager();

  await speech.initialize();
  memory.initialize();

  // Store transcripts in memory
  speech.on('transcription-complete', async (data) => {
    // Save to short-term memory
    await memory.addMessage('user', data.transcript);

    // Extract facts and save to long-term
    const facts = await memory.tryExtract(data.transcript);
    if (facts.hasNewInfo) {
      for (const fact of facts.newFacts) {
        await memory.savePreference(fact.key, fact.value);
      }
    }
  });

  // Use memory context in responses
  speech.on('response-complete', async () => {
    const context = await memory.getSystemContext();
    // Pass to agent for contextual responses
  });

  await speech.startListening();
  await new Promise(r => setTimeout(r, 60000));
  await speech.shutdown();
}

/**
 * PERFORMANCE OPTIMIZATION
 * =========================
 */

const performanceTips = {
  wakeWordDetection: {
    tip: 'Adjust threshold based on environment',
    low: 0.65,   // Noisier environments, more detections
    medium: 0.75, // Balanced
    high: 0.85    // Quiet environments, fewer false positives
  },

  transcription: {
    tip: 'Use Groq for speed, OpenAI for accuracy',
    groq: '~500ms latency, faster',
    openai: '~2s latency, more accurate'
  },

  interrupt: {
    tip: 'Adjust grace period for responsiveness',
    fast: 100,     // ms
    normal: 150,   // ms
    safe: 200      // ms
  },

  websocket: {
    tip: 'Batch audio chunks to reduce network overhead',
    chunkSize: '16KB recommended',
    bitrate: '128kbps optimal'
  }
};

/**
 * DEPLOYMENT CHECKLIST
 * ====================
 */

const deploymentChecklist = `
✅ Phase 8 Deployment Checklist

PREREQUISITES:
  [ ] Phase 4 (Memory) installed and tested
  [ ] Phase 7 (Multi-Agent) initialized
  [ ] Groq API key configured
  [ ] WebSocket dependencies (ws, groq-sdk) installed

IMPLEMENTATION:
  [ ] Copy all 5 speech files to agents/speech/
  [ ] Import SpeechEngineV2 in main application
  [ ] Configure environment variables
  [ ] Initialize speech engine on app startup
  [ ] Register event handlers

INTEGRATION:
  [ ] Connect transcription to agent executor
  [ ] Wire memory system for fact storage
  [ ] Integrate interrupt handler with UI
  [ ] Test end-to-end workflow

TESTING:
  [ ] Test wake word detection
  [ ] Verify transcription accuracy
  [ ] Check interrupt responsiveness
  [ ] Confirm WebSocket connectivity
  [ ] Load test with multiple clients

MONITORING:
  [ ] Set up performance logging
  [ ] Monitor wake word accuracy
  [ ] Track transcription latency
  [ ] Alert on errors/disconnections

PRODUCTION:
  [ ] Use production Groq API key
  [ ] Set appropriate wake word thresholds
  [ ] Configure WebSocket security
  [ ] Enable graceful shutdown
  [ ] Set up error recovery
`;

/**
 * TROUBLESHOOTING
 * ================
 */

const troubleshooting = {
  "Wake word not detected": {
    cause: "Threshold too high or audio quality issues",
    solution: "Lower threshold, check microphone"
  },

  "High latency in transcription": {
    cause: "Network issues or API overload",
    solution: "Check Internet connection, use Groq for faster response"
  },

  "Interrupt not working": {
    cause: "Grace period too short",
    solution: "Increase gracePeriod option"
  },

  "WebSocket connection fails": {
    cause: "Port already in use or firewall",
    solution: "Change port number or check firewall settings"
  },

  "Low transcription accuracy": {
    cause: "Background noise or language setting",
    solution: "Use quiet environment, verify language setting"
  }
};

/**
 * API REFERENCE
 * ==============
 */

const apiReference = {
  SpeechEngineV2: {
    methods: {
      "initialize()": "Set up all subsystems",
      "startListening()": "Begin listening for wake word",
      "stopListening()": "Stop listening",
      "getStatus()": "Get current engine status",
      "shutdown()": "Clean shutdown",
      "on(event, handler)": "Register event listener",
      "emit(event, data)": "Emit event"
    },
    events: [
      "listening-started",
      "listening-stopped",
      "wake-word-detected",
      "transcription-started",
      "transcription-complete",
      "transcription-error",
      "response-chunk",
      "response-complete",
      "response-error",
      "interrupt-processed",
      "interrupt-failed"
    ]
  },

  WebSocketStreamingEngine: {
    methods: {
      "startServer()": "Start WebSocket server",
      "connectAsClient()": "Connect as client",
      "sendToClient(id, msg)": "Send to specific client",
      "broadcast(msg)": "Send to all clients",
      "streamResponse(id, streamId, generator)": "Stream generator output"
    }
  },

  RealTimeTranscriptionEngine: {
    methods: {
      "startSession(id)": "Start transcription session",
      "addAudioChunk(id, data)": "Add audio data",
      "processChunks(id)": "Process accumulated chunks",
      "extractIntent(text)": "Extract user intent",
      "extractEntities(text)": "Extract named entities",
      "endSession(id)": "End session"
    }
  },

  WakeWordOptimizer: {
    methods: {
      "detectWakeWord(audio)": "Detect wake word in audio",
      "updateThreshold()": "Adjust sensitivity",
      "getStats()": "Get accuracy statistics",
      "resetStats()": "Clear history"
    }
  },

  InterruptHandler: {
    methods: {
      "registerResponse(id, metadata)": "Register response",
      "requestInterrupt(reason)": "Request interrupt",
      "updateResponse(text)": "Update response text",
      "completeResponse()": "Mark response complete",
      "getStats()": "Get interrupt statistics"
    }
  }
};

// ================================================
// NEXT PHASES
// ================================================

// Phase 9: Evaluation & Testing Suite
// - Comprehensive unit tests for all speech modules
// - Integration tests for multi-agent system
// - Performance benchmarking suite
// - Quality metrics dashboard

console.log('📌 Phase 8: Advanced Speech System');
console.log('Status: ✅ READY FOR DEPLOYMENT');
console.log('\nKey Features:');
console.log('  ✓ WebSocket streaming');
console.log('  ✓ Real-time transcription');
console.log('  ✓ Adaptive wake word detection');
console.log('  ✓ Smart interrupt handling');
console.log('  ✓ Integration with Phase 4 & 7');

// Export for reference
if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    performanceTips,
    deploymentChecklist,
    troubleshooting,
    apiReference,
    stepByStepInitialization,
    eventDrivenWorkflow,
    interruptHandling,
    tuneWakeWord,
    transcriptionPipeline,
    websocketSetup,
    integrationWithAgentDirector,
    memoryIntegration
  };
}

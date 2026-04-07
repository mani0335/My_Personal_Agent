/* ==========================================
   PHASE 8: ADVANCED SPEECH SYSTEM EXAMPLES
   Real-world implementations
   ========================================== */

/**
 * 1. BASIC SETUP - Initialize and start listening
 */
async function example1_BasicSetup() {
  console.log('📌 Example 1: Basic Setup\n');

  const { initializeSpeechEngine, startSpeechListening, getSpeechEngineStatus } = require('./speech-engine-v2.js');

  // Initialize
  const engine = await initializeSpeechEngine({
    name: 'ARIA Speech Engine v2',
    agentName: 'ARIA',
    provider: 'groq',
    wakeWordThreshold: 0.75,
    verbose: true
  });

  if (!engine) {
    console.error('Initialization failed');
    return;
  }

  // Start listening
  await startSpeechListening(engine);

  // Check status
  const status = getSpeechEngineStatus(engine);
  console.log('Status:', status);

  // Simulate listening for 5 seconds
  await new Promise(r => setTimeout(r, 5000));

  // Shutdown
  await engine.shutdown();
}

// example1_BasicSetup().catch(console.error);

/**
 * 2. EVENT HANDLING - Listen to system events
 */
async function example2_EventHandling() {
  console.log('📌 Example 2: Event Handling\n');

  const SpeechEngineV2 = require('./speech-engine-v2.js');

  const engine = new SpeechEngineV2({
    verbose: true
  });

  await engine.initialize();

  // Register event handlers
  engine.on('listening-started', () => {
    console.log('✓ System is now listening');
  });

  engine.on('wake-word-detected', (result) => {
    console.log(`✓ Wake word detected! Confidence: ${(result.confidence * 100).toFixed(1)}%`);
  });

  engine.on('transcription-started', () => {
    console.log('✓ Transcription started');
  });

  engine.on('transcription-complete', (data) => {
    console.log(`✓ Transcribed: "${data.transcript}"`);
    console.log(`  Intent: ${data.intent.intent}`);
    console.log(`  Entities: ${JSON.stringify(data.entities)}`);
  });

  engine.on('response-chunk', (chunk) => {
    process.stdout.write(chunk);
  });

  engine.on('response-complete', () => {
    console.log('\n✓ Response complete');
  });

  engine.on('interrupt-processed', (result) => {
    console.log(`✓ Interrupt processed successfully`);
  });

  // Start listening
  await engine.startListening();

  // Listen for 10 seconds
  await new Promise(r => setTimeout(r, 10000));

  await engine.shutdown();
}

// example2_EventHandling().catch(console.error);

/**
 * 3. INTERRUPT HANDLING - Handle user interrupts
 */
async function example3_InterruptHandling() {
  console.log('📌 Example 3: Interrupt Handling\n');

  const SpeechEngineV2 = require('./speech-engine-v2.js');

  const engine = new SpeechEngineV2({ verbose: true });
  await engine.initialize();

  // Show how to request interrupt
  engine.on('response-chunk', async (chunk) => {
    process.stdout.write(chunk);

    // Simulate user saying "stop" after 3 chunks
    if (chunk.length > 15) {
      console.log('\n\n[User interrupts: "Stop!"]');

      const result = await engine.interrupt.requestInterrupt('user_stop', 'high');
      console.log('Interrupt result:', result);
    }
  });

  await engine.startListening();
  await new Promise(r => setTimeout(r, 8000));
  await engine.shutdown();
}

// example3_InterruptHandling().catch(console.error);

/**
 * 4. WAKE WORD TUNING - Optimize wake word detection
 */
async function example4_WakeWordTuning() {
  console.log('📌 Example 4: Wake Word Tuning\n');

  const WakeWordOptimizer = require('./wake-word-optimizer.js');

  const optimizer = new WakeWordOptimizer({
    name: 'ARIA',
    threshold: 0.75,
    verbose: true
  });

  // Simulate multiple detections
  const audioChunks = [
    new Uint8Array([100, 110, 120, 150, 140, 130]),
    new Uint8Array([150, 160, 170, 180, 175, 165]),
    new Uint8Array([80, 85, 90, 95, 92, 88])
  ];

  for (let i = 0; i < audioChunks.length; i++) {
    const result = await optimizer.detectWakeWord(audioChunks[i]);
    console.log(`Detection ${i + 1}:`, {
      detected: result.detected,
      confidence: (result.confidence * 100).toFixed(1) + '%'
    });
  }

  // Show stats
  console.log('\nOptimizer Stats:', optimizer.getStats());
}

// example4_WakeWordTuning().catch(console.error);

/**
 * 5. REAL-TIME TRANSCRIPTION - Stream audio for transcription
 */
async function example5_RealtimeTranscription() {
  console.log('📌 Example 5: Real-Time Transcription\n');

  const RealTimeTranscriptionEngine = require('./real-time-transcription.js');

  const transcriber = new RealTimeTranscriptionEngine({
    provider: 'groq',
    language: 'en-US',
    verbose: true
  });

  // Start session
  const sessionId = 'session_001';
  await transcriber.startSession(sessionId);

  // Simulate adding audio chunks
  const mockAudio = new Uint8Array([100, 110, 120, 130, 140]);

  const result = await transcriber.addAudioChunk(sessionId, mockAudio, {
    duration: 100,
    force: true
  });

  console.log('Transcription result:', result);

  // Get session stats
  const stats = transcriber.getSessionStats(sessionId);
  console.log('Session stats:', stats);

  transcriber.endSession(sessionId);
}

// example5_RealtimeTranscription().catch(console.error);

/**
 * 6. WEBSOCKET STREAMING - Multi-client streaming
 */
async function example6_WebSocketStreaming() {
  console.log('📌 Example 6: WebSocket Streaming\n');

  const WebSocketStreamingEngine = require('./websocket-streaming.js');

  const streaming = new WebSocketStreamingEngine({
    port: 8080,
    verbose: true,
    maxClients: 50
  });

  // Start server
  await streaming.startServer();

  // Register handlers
  streaming.onMessage('stream.data', (data) => {
    console.log('Stream data received:', {
      size: data.length,
      preview: data.slice(0, 5)
    });
  });

  // Simulate stream session
  console.log('Server running on port 8080');
  console.log('Stats:', streaming.getStats());

  // Clean up after 5 seconds
  setTimeout(() => {
    streaming.closeServer();
  }, 5000);
}

// example6_WebSocketStreaming().catch(console.error);

/**
 * 7. INTENT & ENTITY EXTRACTION - Parse user commands
 */
async function example7_IntentExtraction() {
  console.log('📌 Example 7: Intent & Entity Extraction\n');

  const RealTimeTranscriptionEngine = require('./real-time-transcription.js');

  const engine = new RealTimeTranscriptionEngine();

  // Test various transcripts
  const transcripts = [
    'Open Google Chrome and search for weather',
    'Send an email to john@example.com about the meeting',
    'Set a reminder for 3:30 PM tomorrow',
    'Delete the file named document.pdf',
    'Play music from Spotify'
  ];

  for (const transcript of transcripts) {
    console.log(`\nTranscript: "${transcript}"`);

    const intent = engine.extractIntent(transcript);
    const entities = engine.extractEntities(transcript);

    console.log(`  Intent: ${intent.intent} (${(intent.confidence * 100).toFixed(0)}%)`);
    console.log(`  Entities:`, {
      urls: entities.urls,
      emails: entities.emails,
      numbers: entities.numbers,
      times: entities.times
    });
  }
}

// example7_IntentExtraction().catch(console.error);

/**
 * 8. FULL WORKFLOW - Complete speech pipeline
 */
async function example8_FullWorkflow() {
  console.log('📌 Example 8: Full Speech Pipeline\n');

  const SpeechEngineV2 = require('./speech-engine-v2.js');

  const engine = new SpeechEngineV2({
    agentName: 'ARIA',
    verbose: true
  });

  // Setup event tracking
  let eventLog = [];

  engine.on('listening-started', () => eventLog.push('Listening started'));
  engine.on('wake-word-detected', (r) => eventLog.push(`Wake word detected (${(r.confidence*100).toFixed(0)}%)`));
  engine.on('transcription-complete', (d) => eventLog.push(`Transcribed: ${d.transcript}`));
  engine.on('response-complete', () => eventLog.push('Response complete'));

  await engine.initialize();
  await engine.startListening();

  // Let it run for a bit
  await new Promise(r => setTimeout(r, 3000));
  await engine.stopListening();

  // Print event log
  console.log('\n📋 Event Log:');
  eventLog.forEach((e, i) => console.log(`  ${i + 1}. ${e}`));

  // Print final stats
  console.log('\n📊 Final Stats:');
  const status = engine.getStatus();
  console.log(`  State: ${status.state}`);
  console.log(`  WebSocket clients: ${status.components.streaming.connectedClients}`);
  console.log(`  Active streams: ${status.components.streaming.activeStreams}`);
}

// example8_FullWorkflow().catch(console.error);

/**
 * 9. PERFORMANCE MONITORING - Track metrics
 */
async function example9_PerformanceMonitoring() {
  console.log('📌 Example 9: Performance Monitoring\n');

  const SpeechEngineV2 = require('./speech-engine-v2.js');

  const engine = new SpeechEngineV2({ verbose: false });
  await engine.initialize();

  // Collect metrics over time
  const metrics = [];

  for (let i = 0; i < 5; i++) {
    const status = engine.getStatus();
    metrics.push({
      timestamp: Date.now(),
      state: status.state,
      wakeWordThreshold: status.components.wakeWord.currentThreshold,
      wakeWordAccuracy: status.components.wakeWord.accuracyPercent
    });

    await new Promise(r => setTimeout(r, 1000));
  }

  console.log('📊 Metrics:');
  metrics.forEach((m, i) => {
    console.log(`  Sample ${i + 1}:`, {
      state: m.state,
      threshold: m.wakeWordThreshold,
      accuracy: m.wakeWordAccuracy
    });
  });

  await engine.shutdown();
}

// example9_PerformanceMonitoring().catch(console.error);

/**
 * 10. ERROR RECOVERY - Handle edge cases
 */
async function example10_ErrorRecovery() {
  console.log('📌 Example 10: Error Recovery\n');

  const SpeechEngineV2 = require('./speech-engine-v2.js');

  const engine = new SpeechEngineV2({ verbose: true });

  engine.on('transcription-error', (data) => {
    console.error('❌ Transcription error:', data.error);
    console.log('✓ Recovered - resuming...');
  });

  engine.on('response-error', (data) => {
    console.error('❌ Response error:', data.error);
    console.log('✓ Recovered - returning to listening...');
  });

  engine.on('interrupt-failed', (data) => {
    console.log('⚠️  Interrupt failed:', data.reason);
  });

  await engine.initialize();
  await engine.startListening();

  // Simulate error handling
  await new Promise(r => setTimeout(r, 2000));

  await engine.stopListening();
  await engine.shutdown();
}

// example10_ErrorRecovery().catch(console.error);

// === Export all examples ===
if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    example1_BasicSetup,
    example2_EventHandling,
    example3_InterruptHandling,
    example4_WakeWordTuning,
    example5_RealtimeTranscription,
    example6_WebSocketStreaming,
    example7_IntentExtraction,
    example8_FullWorkflow,
    example9_PerformanceMonitoring,
    example10_ErrorRecovery
  };
}

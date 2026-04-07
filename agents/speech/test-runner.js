/* ==========================================
   PHASE 8 TEST RUNNER
   Quick demo of speech system
   ========================================== */

const SpeechEngineV2 = require('./speech-engine-v2.js');
const WakeWordOptimizer = require('./wake-word-optimizer.js');
const RealTimeTranscriptionEngine = require('./real-time-transcription.js');

console.log('\n╔══════════════════════════════════════════╗');
console.log('║  PHASE 8 ADVANCED SPEECH SYSTEM - TEST  ║');
console.log('╚══════════════════════════════════════════╝\n');

/**
 * TEST 1: Engine Initialization
 */
async function test1_Initialization() {
  console.log('📌 TEST 1: Engine Initialization\n');

  try {
    const engine = new SpeechEngineV2({
      name: 'ARIA Speech Engine v2',
      agentName: 'ARIA',
      verbose: true
    });

    const success = await engine.initialize();
    
    if (success) {
      console.log('✅ Engine initialized successfully\n');
      await engine.shutdown();
      return true;
    } else {
      console.log('❌ Initialization failed\n');
      return false;
    }
  } catch (error) {
    console.error('❌ Error:', error.message, '\n');
    return false;
  }
}

/**
 * TEST 2: Wake Word Detection
 */
async function test2_WakeWordDetection() {
  console.log('📌 TEST 2: Wake Word Detection\n');

  try {
    const optimizer = new WakeWordOptimizer({
      name: 'ARIA',
      threshold: 0.75,
      verbose: true
    });

    // Simulate audio chunk
    const mockAudio = new Uint8Array([100, 110, 120, 130, 125, 115]);

    const result = await optimizer.detectWakeWord(mockAudio);

    console.log('Detection Result:');
    console.log(`  Detected: ${result.detected}`);
    console.log(`  Confidence: ${(result.confidence * 100).toFixed(1)}%`);
    console.log(`  Spectral Score: ${(result.scores.spectralScore * 100).toFixed(1)}%`);
    console.log(`  Phonetic Score: ${(result.scores.phoneticScore * 100).toFixed(1)}%`);
    console.log(`  Pattern Score: ${(result.scores.patternScore * 100).toFixed(1)}%\n`);

    console.log('Wake Word Stats:');
    console.log(`  Total Attempts: ${optimizer.getStats().totalAttempts}`);
    console.log(`  Successful Detections: ${optimizer.getStats().successfulDetections}\n`);

    return true;
  } catch (error) {
    console.error('❌ Error:', error.message, '\n');
    return false;
  }
}

/**
 * TEST 3: Transcription Session
 */
async function test3_TranscriptionSession() {
  console.log('📌 TEST 3: Transcription Session\n');

  try {
    const transcriber = new RealTimeTranscriptionEngine({
      provider: 'groq',
      language: 'en-US',
      verbose: true
    });

    const sessionId = `test_session_${Date.now()}`;
    const session = await transcriber.startSession(sessionId);

    console.log('Session Started:');
    console.log(`  ID: ${session.id}`);
    console.log(`  Language: ${session.language}`);
    console.log(`  Status: ${session.status}\n`);

    // Simulate audio chunk
    const mockAudio = new Uint8Array([100, 110, 120, 130]);
    const result = await transcriber.addAudioChunk(sessionId, mockAudio, {
      duration: 100
    });

    console.log('Transcription Result:');
    console.log(`  Status: ${result.status}`);
    console.log(`  Chunks buffered: ${result.chunkCount || 'N/A'}\n`);

    transcriber.endSession(sessionId);
    return true;
  } catch (error) {
    console.error('❌ Error:', error.message, '\n');
    return false;
  }
}

/**
 * TEST 4: Intent Extraction
 */
async function test4_IntentExtraction() {
  console.log('📌 TEST 4: Intent & Entity Extraction\n');

  try {
    const transcriber = new RealTimeTranscriptionEngine();

    const testCases = [
      'Open Google Chrome',
      'Send an email to john@example.com',
      'Search for weather in New York',
      'Set a reminder for 3:30 PM'
    ];

    for (const text of testCases) {
      const intent = transcriber.extractIntent(text);
      const entities = transcriber.extractEntities(text);

      console.log(`Text: "${text}"`);
      console.log(`  Intent: ${intent.intent}`);
      console.log(`  Entities: ${JSON.stringify({
        emails: entities.emails,
        locations: entities.locations,
        times: entities.times
      })}\n`);
    }

    return true;
  } catch (error) {
    console.error('❌ Error:', error.message, '\n');
    return false;
  }
}

/**
 * TEST 5: Engine Status
 */
async function test5_EngineStatus() {
  console.log('📌 TEST 5: Engine Status & Stats\n');

  try {
    const engine = new SpeechEngineV2({ verbose: false });
    await engine.initialize();

    const status = engine.getStatus();

    console.log('Engine Status:');
    console.log(`  State: ${status.state}`);
    console.log(`  Is Active: ${status.isActive}`);
    console.log(`  Is Listening: ${status.isListening}\n`);

    console.log('Component Stats:');
    console.log(`  WebSocket Clients: ${status.components.streaming.connectedClients}`);
    console.log(`  Active Streams: ${status.components.streaming.activeStreams}`);
    console.log(`  Wake Word Threshold: ${status.components.wakeWord.currentThreshold}`);
    console.log(`  Wake Word Accuracy: ${status.components.wakeWord.accuracyPercent}\n`);

    await engine.shutdown();
    return true;
  } catch (error) {
    console.error('❌ Error:', error.message, '\n');
    return false;
  }
}

/**
 * RUN ALL TESTS
 */
async function runAllTests() {
  const tests = [
    { name: 'Initialization', fn: test1_Initialization },
    { name: 'Wake Word Detection', fn: test2_WakeWordDetection },
    { name: 'Transcription Session', fn: test3_TranscriptionSession },
    { name: 'Intent Extraction', fn: test4_IntentExtraction },
    { name: 'Engine Status', fn: test5_EngineStatus }
  ];

  const results = [];

  for (const test of tests) {
    try {
      const result = await test.fn();
      results.push({ name: test.name, passed: result });
    } catch (error) {
      console.error(`Fatal error in ${test.name}:`, error.message);
      results.push({ name: test.name, passed: false });
    }
  }

  // Print summary
  console.log('╔══════════════════════════════════════════╗');
  console.log('║         TEST SUMMARY                     ║');
  console.log('╚══════════════════════════════════════════╝\n');

  let passed = 0;
  for (const result of results) {
    const icon = result.passed ? '✅' : '❌';
    console.log(`${icon} ${result.name}`);
    if (result.passed) passed++;
  }

  console.log(`\n📊 Results: ${passed}/${results.length} tests passed\n`);

  if (passed === results.length) {
    console.log('🎉 All tests passed! Phase 8 is ready.\n');
  } else {
    console.log(`⚠️  ${results.length - passed} test(s) failed.\n`);
  }

  process.exit(passed === results.length ? 0 : 1);
}

// Run tests
runAllTests().catch(error => {
  console.error('Fatal error:', error);
  process.exit(1);
});

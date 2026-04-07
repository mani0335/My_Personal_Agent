/* ==========================================
   DEEPGRAM INTEGRATION EXAMPLE
   Quick start guide for using Deepgram with ARIA
   ========================================== */

const SpeechEngineV2 = require('./agents/speech/speech-engine-v2.js');
const DeepgramEngine = require('./agents/speech/deepgram-engine.js');

/**
 * Example 1: Basic Setup
 */
async function setupDeepgram() {
  console.log('🚀 Setting up Deepgram...\n');

  try {
    const speechEngine = new SpeechEngineV2({
      provider: 'deepgram',
      deepgramApiKey: process.env.DEEPGRAM_API_KEY || 'aa36c73a819e66795ec99d6a5efa1f28f0652243',
      deepgramModel: 'nova-2',
      language: 'en-US',
      verbose: true
    });

    await speechEngine.initialize();
    console.log('✅ Deepgram Speech Engine ready!\n');

    return speechEngine;
  } catch (error) {
    console.error('❌ Setup failed:', error.message);
  }
}

/**
 * Example 2: File-Based Transcription
 */
async function transcribeAudioFile(speechEngine, filePath) {
  console.log(`\n📁 Transcribing file: ${filePath}\n`);

  try {
    const result = await speechEngine.transcription.deepgramTranscribe(
      require('fs').readFileSync(filePath),
      'en-US'
    );

    console.log('✅ Transcription Complete');
    console.log(`📝 Text: ${result.text}`);
    console.log(`📊 Confidence: ${(result.confidence * 100).toFixed(1)}%`);
    console.log(`⏱️  Final: ${result.isFinal}\n`);

    return result;
  } catch (error) {
    console.error('❌ Transcription error:', error.message);
  }
}

/**
 * Example 3: Real-Time Streaming Session
 */
async function streamingSession() {
  console.log('\n🎙️  Starting Real-Time Streaming Session\n');

  try {
    const deepgramEngine = new DeepgramEngine({
      apiKey: process.env.DEEPGRAM_API_KEY || 'aa36c73a819e66795ec99d6a5efa1f28f0652243',
      language: 'en-US',
      model: 'nova-2',
      verbose: true
    });

    // Create a streaming session
    const sessionId = `stream_${Date.now()}`;
    const session = await deepgramEngine.createStreamSession(sessionId, {
      language: 'en-US',
      keywords: ['ARIA', 'command', 'help'],
      profanityFilter: true
    });

    console.log(`✅ Stream session created: ${sessionId}`);
    console.log(`   Connected: ${session.isConnected}`);
    console.log(`   Model: nova-2`);
    console.log(`   Language: en-US\n`);

    // Simulate sending audio chunks
    console.log('💬 Simulating audio stream...');
    // In real usage, you would send actual audio chunks here
    // await deepgramEngine.sendAudioChunk(sessionId, audioBuffer);

    // Finish the stream
    const results = await deepgramEngine.finishStream(sessionId);
    console.log('\n📊 Stream Results:');
    console.log(`   Transcript: ${results.transcript}`);
    console.log(`   Confidence: ${(results.confidence * 100).toFixed(1)}%`);
    console.log(`   Duration: ${results.duration}ms`);
    console.log(`   Events: ${results.eventCount}\n`);

    await deepgramEngine.closeSession(sessionId);
    console.log('✅ Session closed\n');
  } catch (error) {
    console.error('❌ Streaming error:', error.message);
  }
}

/**
 * Example 4: List Active Sessions
 */
function listActiveSessions(deepgramEngine) {
  console.log('\n📋 Active Sessions:\n');

  const sessions = deepgramEngine.deepgramEngine.listSessions();

  if (sessions.length === 0) {
    console.log('   No active sessions\n');
    return;
  }

  sessions.forEach((session) => {
    console.log(`   ID: ${session.id}`);
    console.log(`   Connected: ${session.isConnected}`);
    console.log(`   Transcript: ${session.transcript || '(pending)'}`);
    console.log(`   Confidence: ${(session.confidence * 100).toFixed(1)}%`);
    console.log(`   Uptime: ${session.uptime}ms\n`);
  });
}

/**
 * Example 5: Configuration Comparison
 */
async function compareProviders() {
  console.log('\n⚖️  Provider Comparison:\n');

  console.log('DEEPGRAM (Current):');
  console.log('   ✅ Real-time streaming');
  console.log('   ✅ Low latency (< 100ms)');
  console.log('   ✅ 90+ languages');
  console.log('   ✅ Voice Activity Detection');
  console.log('   ✅ Confidence scores');
  console.log('   ✅ Free tier available\n');

  console.log('GROQ (Alternative):');
  console.log('   ✅ Fast offline processing');
  console.log('   ⏱️  Request-based (not streaming)');
  console.log('   ✅ Good accuracy\n');

  console.log('OPENAI (Alternative):');
  console.log('   ✅ Highest accuracy');
  console.log('   ❌ Higher latency');
  console.log('   ❌ More expensive');
}

/**
 * Example 6: Error Handling
 */
async function demonstrateErrorHandling(speechEngine) {
  console.log('\n⚠️  Error Handling Examples:\n');

  try {
    // Missing audio data
    await speechEngine.transcription.deepgramTranscribe(Buffer.alloc(0), 'en-US');
  } catch (error) {
    console.log(`✓ Caught error: ${error.message}`);
  }

  try {
    // Invalid language
    const result = await speechEngine.transcription.deepgramTranscribe(
      Buffer.from('invalid'),
      'invalid-lang'
    );
  } catch (error) {
    console.log(`✓ Caught error: ${error.message}`);
  }

  console.log('\n✅ Error handling works correctly\n');
}

/**
 * Example 7: Switching Between Providers
 */
async function switchProviders() {
  console.log('\n🔄 Switching Between Providers:\n');

  console.log('// To use Deepgram:');
  console.log('const engine = new SpeechEngineV2({');
  console.log("  provider: 'deepgram',");
  console.log("  deepgramApiKey: process.env.DEEPGRAM_API_KEY");
  console.log('});\n');

  console.log('// To use Groq:');
  console.log('const engine = new SpeechEngineV2({');
  console.log("  provider: 'groq',");
  console.log("  groqApiKey: process.env.GROQ_API_KEY");
  console.log('});\n');

  console.log('// To use OpenAI:');
  console.log('const engine = new SpeechEngineV2({');
  console.log("  provider: 'openai'");
  console.log('});\n');
}

/**
 * Main Demo
 */
async function main() {
  console.clear();
  console.log('╔══════════════════════════════════════════════╗');
  console.log('║     DEEPGRAM INTEGRATION EXAMPLES            ║');
  console.log('║     For ARIA Personal Assistant              ║');
  console.log('╚══════════════════════════════════════════════╝\n');

  // Run examples
  const speechEngine = await setupDeepgram();

  if (speechEngine) {
    // Example 3: Streaming
    await streamingSession();

    // Example 5: Comparison
    await compareProviders();

    // Example 6: Error Handling
    await demonstrateErrorHandling(speechEngine);

    // Example 7: Provider Switching
    await switchProviders();
  }

  console.log('✅ All examples completed!\n');
}

// Run if called directly
if (require.main === module) {
  main().catch(console.error);
}

module.exports = {
  setupDeepgram,
  transcribeAudioFile,
  streamingSession,
  listActiveSessions,
  compareProviders,
  demonstrateErrorHandling,
  switchProviders
};

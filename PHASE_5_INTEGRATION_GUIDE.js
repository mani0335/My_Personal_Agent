/* ==========================================
   ARIA v2.0 – PHASE 5 INTEGRATION GUIDE
   Step-by-Step Setup & Usage Instructions
   ========================================== */

console.log(`

╔════════════════════════════════════════════════════════════════╗
║        PHASE 5 INTEGRATION GUIDE                               ║
║   How to integrate Continuous Listening into ARIA v2 Core      ║
╚════════════════════════════════════════════════════════════════╝


═══════════════════════════════════════════════════════════════════
🚀 QUICK START (Copy & Run)
═══════════════════════════════════════════════════════════════════

// 1. Import Phase 5
const Phase5Integration = require('./phase-5-integration');
const ContinuousListening = require('./continuous-listening');
const WakeWordDetector = require('./wake-word-detector');
const InterruptManager = require('./interrupt-manager');
const TranscriptionProcessor = require('./transcription-processor');

// 2. Initialize
const phase5 = new Phase5Integration(ariaCore, {
  defaultWakeWords: ['aria', 'hey aria'],
  enableContinuousListening: true,
  enableWakeWord: true,
  enableInterrupts: true,
  autoStartListening: false,
});

await phase5.initialize();

// 3. Register handlers
phase5.modules.interruptManager.registerTaskHandler(
  'generate_response',
  async (task) => ariaCore.generateResponse(task.data.prompt)
);

// 4. Start listening
await phase5.startListening();

// 5. Handle events
phase5.on('wake_word_detected', (data) => {
  console.log('🎤 Wake word detected!');
});

phase5.on('transcription_complete', (data) => {
  console.log('📝 User said:', data.text);
  console.log('Intent:', data.intent?.intent);
  console.log('Command:', data.command?.command);
});

phase5.on('interrupt_handled', (data) => {
  console.log('⚡ Interrupt processed');
});

console.log('✅ Phase 5 is ready!');


═══════════════════════════════════════════════════════════════════
📦 FILE MANIFEST
═══════════════════════════════════════════════════════════════════

Core Modules (Add to your project):
  ✓ continuous-listening.js
  ✓ wake-word-detector.js
  ✓ interrupt-manager.js
  ✓ transcription-processor.js
  ✓ phase-5-integration.js

Documentation:
  ✓ PHASE_5_DOCUMENTATION.js
  ✓ PHASE_5_COMPLETION_SUMMARY.js
  ✓ PHASE_5_INTEGRATION_GUIDE.js (this file)


═══════════════════════════════════════════════════════════════════
🔌 INTEGRATION WITH ARIA v2 CORE
═══════════════════════════════════════════════════════════════════

Step 1: Add to ARIA_v2_Integration
──────────────────────────────────

In ARIA_v2_Integration.js, add:

// At initialization
this.phase5 = null;

async initialize() {
  // ... existing code ...
  
  // Initialize Phase 5
  if (this.config.enablePhase5) {
    const Phase5Integration = require('./phase-5-integration');
    this.phase5 = new Phase5Integration(this, {
      defaultWakeWords: this.config.wakeWords || ['aria'],
      autoStartListening: this.config.autoStartVoice || false,
    });
    
    await this.phase5.initialize();
    this.setupPhase5Handlers();
  }
}


Step 2: Register Event Handlers
───────────────────────────────

setupPhase5Handlers() {
  const phase5 = this.phase5;
  
  // Wake word detection
  phase5.on('wake_word_detected', async (data) => {
    console.log(\`🎤 Wake word: "\${data.word}"\`);
    
    // Play audio feedback
    await this.playAudioFeedback('wake_word');
    
    // Update UI
    this.updateUIState({ status: 'listening_for_command' });
    
    // Emit system event
    this.emit('wake_word_detected', data);
  });
  
  // Transcription complete
  phase5.on('transcription_complete', async (data) => {
    console.log(\`📝 Transcription: "\${data.text}"\`);
    
    // Add to memory
    this.memory.addConversationTurn({
      speaker: 'user',
      content: data.text,
      metadata: {
        confidence: data.confidence,
        intent: data.intent?.intent,
        command: data.command?.command,
      },
    });
    
    // Route to appropriate handler
    if (data.command) {
      // Execute command
      const result = await this.executeCommand(data.command);
      console.log('Command executed:', result);
    } else if (data.intent) {
      // Handle intent
      const response = await this.handleIntent(data.intent, data.text);
      console.log('Intent response:', response);
    } else {
      // Generate response
      const response = await this.processRequest({
        type: 'user_input',
        input: data.text,
      });
      console.log('Response:', response);
    }
  });
  
  // Interrupt handling
  phase5.on('interrupt_handled', async (data) => {
    console.log('⚡ Interrupt handled');
    
    // Stop current operation
    if (this.currentOperation) {
      this.currentOperation.stopped = true;
      this.currentOperation = null;
    }
    
    // Update UI
    this.updateUIState({ status: 'interrupt_acknowledged' });
    
    // Emit system event
    this.emit('interrupt_handled', data);
  });
  
  // Error handling
  phase5.on('error', (data) => {
    console.error('Phase 5 error:', data);
    this.emit('phase5_error', data);
  });
}


Step 3: Add to Tool Registry
────────────────────────────

In tool-registry.js, add Phase 5 tools:

this.registerTool({
  name: 'phase5_start_listening',
  description: 'Start continuous listening for voice commands',
  parameters: {
    immediate: { type: 'boolean', description: 'Start now vs after wake word' }
  },
  execute: async (params) => {
    return await this.phase5.startListening();
  }
});

this.registerTool({
  name: 'phase5_stop_listening',
  description: 'Stop continuous listening',
  parameters: {},
  execute: async (params) => {
    return await this.phase5.stopListening();
  }
});

this.registerTool({
  name: 'phase5_add_wake_word',
  description: 'Register custom wake word',
  parameters: {
    word: { type: 'string', description: 'Wake word to register' },
    confidence: { type: 'number', description: 'Detection confidence threshold (0-1)' }
  },
  execute: async (params) => {
    return this.phase5.addWakeWord(params.word, params.confidence);
  }
});

this.registerTool({
  name: 'phase5_set_wake_word_threshold',
  description: 'Adjust wake word detection sensitivity',
  parameters: {
    threshold: { type: 'number', description: 'Threshold value (0-1, higher=stricter)' }
  },
  execute: async (params) => {
    this.phase5.setWakeWordThreshold(params.threshold);
    return { status: 'threshold_updated', value: params.threshold };
  }
});

this.registerTool({
  name: 'phase5_get_status',
  description: 'Get current Phase 5 status',
  parameters: {
    detailed: { type: 'boolean', description: 'Include detailed diagnostics' }
  },
  execute: async (params) => {
    return params.detailed 
      ? this.phase5.getDetailedStatus()
      : this.phase5.getState();
  }
});


Step 4: Add Configuration Options
──────────────────────────────────

Update package.json or config file:

{
  "phase5": {
    "enabled": true,
    "wakeWords": ["aria", "hey aria", "listen aria"],
    "autoStartVoice": false,
    "enableInterrupts": true,
    "interruptThreshold": 0.6,
    "wake_word_threshold": 0.7,
    "verbose": false
  }
}


═══════════════════════════════════════════════════════════════════
🎯 COMMON INTEGRATION PATTERNS
═══════════════════════════════════════════════════════════════════

PATTERN 1: Conditional Response Based on Intent
───────────────────────────────────────────────

phase5.on('transcription_complete', async (data) => {
  const { text, intent, command } = data;
  
  if (command?.command === 'web_search') {
    // Route to search tool
    const results = await this.toolRegistry.execute('web_search', {
      query: command.arguments.text
    });
    await this.streamResponse(results);
    
  } else if (intent?.intent?.startsWith('question_')) {
    // Route to QA system
    const answer = await this.qaEngine.answer(text);
    await this.streamResponse(answer);
    
  } else {
    // Generic response
    const response = await this.generateResponse(text);
    await this.streamResponse(response);
  }
});


PATTERN 2: Context-Aware Processing
────────────────────────────────────

phase5.on('transcription_complete', async (data) => {
  const context = {
    userInput: data.text,
    entities: TranscriptionProcessor.extractEntities(data.text),
    intent: data.intent,
    command: data.command,
    confidence: data.confidence,
    timestamp: Date.now(),
    previousConversation: this.memory.getRecentHistory(5),
  };
  
  const response = await this.contextualProcessor.process(context);
  this.emit('response_generated', response);
});


PATTERN 3: Multi-Turn Conversation
───────────────────────────────────

phase5.on('transcription_complete', async (data) => {
  // Get conversation context
  const conversation = phase5.getConversation();
  
  // Process as multi-turn
  const response = await this.multiTurnEngine.process({
    currentInput: data.text,
    conversationHistory: conversation,
    intent: data.intent,
    command: data.command,
  });
  
  // Add to conversation
  phase5.state.currentConversation.push({
    role: 'assistant',
    content: response,
    timestamp: Date.now(),
  });
});


PATTERN 4: Custom Command Routing
──────────────────────────────────

phase5.modules.interruptManager.registerTaskHandler('execute_command', 
  async (task) => {
    const { command, arguments: args } = task.data;
    
    switch (command) {
      case 'web_search':
        return await googleSearch(args.query);
      
      case 'screenshot':
        return await takeScreenshot();
      
      case 'send_notification':
        return await sendNotification(args.message);
      
      case 'open_application':
        return await launchApp(args.appName);
      
      default:
        console.warn('Unknown command:', command);
        return null;
    }
  }
);


═══════════════════════════════════════════════════════════════════
⚙️ CONFIGURATION EXAMPLE
═══════════════════════════════════════════════════════════════════

// Full configuration example
const phase5Config = {
  // Module settings
  enableContinuousListening: true,
  enableWakeWord: true,
  enableInterrupts: true,
  enableTranscription: true,
  
  // Wake word settings
  defaultWakeWords: ['aria', 'hey aria', 'listen aria'],
  wakeWordThreshold: 0.75,
  enableFuzzyMatching: true,
  
  // Audio settings
  sampleRate: 16000,
  chunkDuration: 0.25,
  maxBufferSize: 160000,
  
  // Streaming settings
  enableStreaming: true,
  streamChunkSize: 1024,
  wsUrl: 'ws://localhost:3001',
  
  // Interrupt settings
  enableInterrupts: true,
  interruptThreshold: 0.6,
  interruptDebounce: 500,
  interruptLatency: 150,
  
  // Response settings
  responseTimeout: 30000,
  maxRetries: 3,
  retryDelay: 500,
  
  // Transcription settings
  transcriptionEngine: 'groq',
  language: 'en-US',
  confidence_threshold: 0.5,
  
  // UI settings
  autoStartListening: false,
  verboseMode: true,
  showTranscriptionInUI: true,
  showIntentInUI: true,
  showCommandInUI: true,
  
  // API keys
  apiKey: process.env.GROQ_API_KEY,
};

// Apply to Phase 5
const phase5 = new Phase5Integration(ariaCore, phase5Config);


═══════════════════════════════════════════════════════════════════
🧪 TESTING INTEGRATION
═══════════════════════════════════════════════════════════════════

Test 1: Wake Word Detection
───────────────────────────
const testWakeWord = async () => {
  const phase5 = new Phase5Integration(ariaCore);
  await phase5.initialize();
  
  let detected = false;
  phase5.on('wake_word_detected', () => {
    detected = true;
  });
  
  // Simulate transcription
  phase5.modules.wakeWordDetector.detectWakeWord('hey aria what time is it');
  
  console.assert(detected, '❌ Wake word not detected');
  console.log('✅ Test 1 passed: Wake word detection');
};

Test 2: Command Extraction
──────────────────────────
const testCommandExtraction = async () => {
  const phase5 = new Phase5Integration(ariaCore);
  await phase5.initialize();
  
  const tp = phase5.modules.transcriptionProcessor;
  const cmd = tp.extractCommand('search for python tutorials');
  
  console.assert(cmd?.command === 'web_search', '❌ Command not extracted');
  console.log('✅ Test 2 passed: Command extraction');
};

Test 3: Interrupt Handling
──────────────────────────
const testInterruptHandling = async () => {
  const phase5 = new Phase5Integration(ariaCore);
  await phase5.initialize();
  
  const im = phase5.modules.interruptManager;
  
  let interrupted = false;
  im.on('interrupt_handled', () => {
    interrupted = true;
  });
  
  await im.handleInterrupt({
    type: 'voice_interrupt',
    priority: im.config.priorityLevels.HIGH,
  });
  
  console.assert(interrupted, '❌ Interrupt not handled');
  console.log('✅ Test 3 passed: Interrupt handling');
};

Test 4: Full Integration
───────────────────────
const testFullIntegration = async () => {
  const phase5 = new Phase5Integration(ariaCore, {
    autoStartListening: false
  });
  
  await phase5.initialize();
  
  console.assert(phase5.state.initialized, '❌ Phase 5 not initialized');
  console.assert(phase5.modules.continuousListening !== null, '❌ No continuous listening');
  console.assert(phase5.modules.wakeWordDetector !== null, '❌ No wake word detector');
  console.assert(phase5.modules.interruptManager !== null, '❌ No interrupt manager');
  console.assert(phase5.modules.transcriptionProcessor !== null, '❌ No transcription processor');
  
  console.log('✅ Test 4 passed: Full integration');
};

// Run all tests
async function runTests() {
  console.log('🧪 Running Phase 5 integration tests...');
  await testWakeWord();
  await testCommandExtraction();
  await testInterruptHandling();
  await testFullIntegration();
  console.log('✅ All integration tests passed!');
}


═══════════════════════════════════════════════════════════════════
🐛 TROUBLESHOOTING INTEGRATION
═══════════════════════════════════════════════════════════════════

Problem: Phase 5 not initializing
─────────────────────────────────
Solution:
  1. Check all module files are in correct location
  2. Verify import paths and require()
  3. Check for syntax errors: node -c phase-5-integration.js
  4. Verify environment variables (GROQ_API_KEY)
  5. Check browser console for error details

Problem: Events not firing
──────────────────────────
Solution:
  1. Confirm event listener registered: phase5.on('event_name', ...)
  2. Check that emit is being called in modules
  3. Verify module instantiation completed
  4. Check for error events: phase5.on('error', console.error)
  5. Enable verbose mode: { verboseMode: true }

Problem: WebSocket connection fails
───────────────────────────────────
Solution:
  1. Verify server is running on specified URL
  2. Check firewall allows WebSocket
  3. Verify ws:// is being used (not http://)
  4. Check for CORS issues if remote
  5. Increase reconnect attempts in config

Problem: Microphone permission denied
────────────────────────────────────
Solution:
  1. Allow microphone access in browser settings
  2. Check HTTPS is enabled (required for getUserMedia)
  3. Try refreshing page and re-allowing permissions
  4. Check browser console for specific error
  5. Test with different browser

Problem: Low transcription accuracy
───────────────────────────────────
Solution:
  1. Check microphone quality
  2. Reduce background noise
  3. Speak clearly and at normal pace
  4. Verify API key is valid
  5. Check language setting matches spoken language
  6. Lower confidence threshold if too strict


═══════════════════════════════════════════════════════════════════
📊 MONITORING & LOGGING
═══════════════════════════════════════════════════════════════════

Enable Comprehensive Logging:
────────────────────────────

const phase5 = new Phase5Integration(ariaCore, {
  verboseMode: true,
});

// Access event log
setInterval(() => {
  const events = phase5.getEventLog(5);
  console.table(events);
}, 5000);

// Monitor state
setInterval(() => {
  const state = phase5.getDetailedStatus();
  console.log('Phase 5 Status:', JSON.stringify(state, null, 2));
}, 10000);

Custom Logging:
──────────────

phase5.on('wake_word_detected', (data) => {
  logger.info('Wake word detected', {
    word: data.word,
    confidence: data.confidence,
    timestamp: data.timestamp,
  });
});

phase5.on('transcription_complete', (data) => {
  logger.info('Transcription complete', {
    text: data.text,
    confidence: data.confidence,
    intent: data.intent?.intent,
    command: data.command?.command,
  });
});

phase5.on('error', (error) => {
  logger.error('Phase 5 error', {
    type: error.type,
    message: error.error?.message,
    timestamp: Date.now(),
  });
});


═══════════════════════════════════════════════════════════════════
✅ INTEGRATION CHECKLIST
═══════════════════════════════════════════════════════════════════

Before Production:

Code Integration:
  □ All 5 modules copied to project
  □ Import statements updated
  □ Environment variables configured
  □ API keys secured
  □ WebSocket server ready

System Integration:
  □ Phase 5 initialized in ARIA core
  □ Event handlers registered
  □ Tools added to registry
  □ Avatar system compatible
  □ Memory system integrated

Testing:
  □ Wake word detection works
  □ Transcription accurate
  □ Intent detection valid
  □ Command extraction working
  □ Interrupt handling responsive

Performance:
  □ CPU usage <5%
  □ Memory stable
  □ No memory leaks
  □ Latency acceptable
  □ Error recovery working

Monitoring:
  □ Event logging enabled
  □ Error tracking active
  □ Diagnostic tools ready
  □ Health checks running
  □ Alerts configured


═══════════════════════════════════════════════════════════════════
📞 SUPPORT RESOURCES
═══════════════════════════════════════════════════════════════════

Documentation Files:
  • PHASE_5_DOCUMENTATION.js - Complete reference
  • PHASE_5_COMPLETION_SUMMARY.js - Overview & status
  • PHASE_5_INTEGRATION_GUIDE.js - This file

API Reference:
  • continuous-listening.js - WebSocket streaming
  • wake-word-detector.js - Wake word detection
  • interrupt-manager.js - Priority queue & interrupts
  • transcription-processor.js - Speech-to-text
  • phase-5-integration.js - Main orchestration

Contact:
  • Check documentation first
  • Review troubleshooting section
  • Check event logs
  • Test with provided test suite
  • Review example workflows


═══════════════════════════════════════════════════════════════════
🎉 INTEGRATION COMPLETE!
═══════════════════════════════════════════════════════════════════

Phase 5 is fully integrated and ready to use!

Next steps:
  1. Copy all 5 module files to your project
  2. Update imports in your main ARIA file
  3. Follow the "Step 1-4" integration sequence
  4. Test with provided test cases
  5. Deploy to production

Questions? Check the documentation files or review the 
integration examples in this guide.

Happy voice-first development! 🎤

═══════════════════════════════════════════════════════════════════
`);

console.log('\\n✅ PHASE 5 INTEGRATION GUIDE LOADED');
console.log('📚 Follow the step-by-step instructions above');
console.log('🚀 Ready to integrate into ARIA v2 Core\\n');

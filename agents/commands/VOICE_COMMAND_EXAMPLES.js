/* ==========================================
   VOICE COMMAND SYSTEM - DEMO & EXAMPLES
   Shows how to use the voice command system
   ==========================================
*/

const VoiceCommandSystem = require('./voice-command-system.js');

async function runDemo() {
  console.log('\n╔════════════════════════════════════════╗');
  console.log('║  🎤 VOICE COMMAND SYSTEM DEMO        ║');
  console.log('╚════════════════════════════════════════╝\n');

  // Initialize
  const vcs = new VoiceCommandSystem({ verbose: true });
  await vcs.initialize();

  // Setup event listeners
  vcs.on('voice-command-success', ({ transcript, result }) => {
    console.log(`\n✅ Command successful: "${transcript}"`);
    console.log(`   Result: ${result.message || result.success}`);
  });

  vcs.on('voice-command-failed', ({ transcript, result }) => {
    console.log(`\n❌ Command failed: "${transcript}"`);
    console.log(`   Error: ${result.error}`);
  });

  vcs.on('voice-error', ({ transcript, error }) => {
    console.log(`\n❌ Processing error: ${error.message}`);
  });

  // Example commands
  const testCommands = [
    'Open notepad',
    'Open WhatsApp',
    'Write a file called test with content hello world',
    'Search for python tutorial',
    'Execute command ipconfig'
  ];

  console.log('\n📋 Running example commands:\n');

  for (let i = 0; i < testCommands.length; i++) {
    const command = testCommands[i];
    console.log(`\n[${i + 1}/${testCommands.length}] Processing: "${command}"`);
    
    const result = await vcs.processTranscript(command);
    
    // Add delay between commands
    if (i < testCommands.length - 1) {
      await new Promise(resolve => setTimeout(resolve, 1000));
    }
  }

  // Show statistics
  console.log('\n\n╔════════════════════════════════════════╗');
  console.log('║  📊 EXECUTION STATISTICS             ║');
  console.log('╚════════════════════════════════════════╝\n');

  const stats = vcs.getStats();
  console.log(`Total Commands: ${stats.totalCommands}`);
  console.log(`Successful: ${stats.successfulCommands}`);
  console.log(`Failed: ${stats.failedCommands}`);
  console.log(`Success Rate: ${stats.successRate}`);
  console.log(`Average Time: ${stats.averageExecutionTime}`);

  // Show supported commands
  console.log('\n\n╔════════════════════════════════════════╗');
  console.log('║  🎯 SUPPORTED COMMAND TYPES          ║');
  console.log('╚════════════════════════════════════════╝\n');

  const commands = vcs.getSupportedCommands();
  for (const [type, info] of Object.entries(commands)) {
    console.log(`\n${type.toUpperCase()}`);
    console.log(`  Description: ${info.description}`);
    console.log(`  Examples:`);
    info.examples.forEach(ex => console.log(`    • ${ex}`));
  }
}

// Test individual components
async function testComponents() {
  console.log('\n╔════════════════════════════════════════╗');
  console.log('║  🧪 COMPONENT TESTING                ║');
  console.log('╚════════════════════════════════════════╝\n');

  const CommandParser = require('./command-parser.js');
  const SystemExecutor = require('./system-executor.js');

  // Test 1: Parser
  console.log('\n[TEST 1] Command Parser');
  const parser = new CommandParser({ verbose: true });

  const testInputs = [
    'Open notepad',
    'Write a file called myfile with content hello',
    'Search for javascript tutorials',
    'Open Chrome and then open github dot com',
    'Execute command dir /s'
  ];

  for (const input of testInputs) {
    const result = parser.parse(input);
    console.log(`\n  Input: "${input}"`);
    console.log(`  Intent: ${result.intent}`);
    console.log(`  Confidence: ${(result.confidence * 100).toFixed(0)}%`);
  }

  // Test 2: Executor (dry run)
  console.log('\n\n[TEST 2] System Executor');
  const executor = new SystemExecutor({ verbose: true });

  // Test command objects (don't actually execute for demo)
  const sampleCommand = {
    intent: 'open_app',
    confidence: 0.95,
    action: 'open',
    target: 'notepad.exe',
    displayName: 'notepad',
    parameters: { app: 'notepad.exe' }
  };

  console.log(`\nCommand: ${JSON.stringify(sampleCommand, null, 2)}`);
}

// Interactive mode
async function interactiveMode() {
  console.log('\n╔════════════════════════════════════════╗');
  console.log('║  🎤 INTERACTIVE VOICE COMMAND MODE   ║');
  console.log('╚════════════════════════════════════════╝\n');

  const readline = require('readline');
  const vcs = new VoiceCommandSystem({ verbose: true });
  await vcs.initialize();

  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
  });

  const askCommand = () => {
    rl.question('\n📢 Say a command (or "quit" to exit): ', async (input) => {
      if (input.toLowerCase() === 'quit') {
        console.log('\nGoodbye! 👋');
        rl.close();
        return;
      }

      const result = await vcs.processTranscript(input);
      console.log(`\nResult: ${JSON.stringify(result, null, 2)}`);

      askCommand();
    });
  };

  askCommand();
}

// Main
if (require.main === module) {
  const args = process.argv.slice(2);

  if (args[0] === 'demo') {
    runDemo().catch(console.error);
  } else if (args[0] === 'test') {
    testComponents().catch(console.error);
  } else if (args[0] === 'interactive') {
    interactiveMode().catch(console.error);
  } else {
    console.log(`
╔════════════════════════════════════════╗
║  🎤 VOICE COMMAND SYSTEM              ║
╚════════════════════════════════════════╝

Usage:
  node VOICE_COMMAND_EXAMPLES.js [mode]

Modes:
  demo         - Run demo with sample commands
  test         - Test individual components
  interactive  - Interactive mode (input commands manually)
  (default)    - Show this help

Examples:
  node VOICE_COMMAND_EXAMPLES.js demo
  node VOICE_COMMAND_EXAMPLES.js test
  node VOICE_COMMAND_EXAMPLES.js interactive
    `);
  }
}

module.exports = { VoiceCommandSystem, runDemo, testComponents, interactiveMode };

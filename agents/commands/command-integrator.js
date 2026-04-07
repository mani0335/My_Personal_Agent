/* ==========================================
   COMMAND INTEGRATOR
   Bridges speech engine with command parser and executor
   Connects voice input -> command parsing -> system execution
   ==========================================
*/

const CommandParser = require('./command-parser.js');
const SystemExecutor = require('./system-executor.js');
const MultiAgentCommandHandler = require('./multi-agent-commands.js');
const PhoneCommandHandler = require('./phone-commands.js');

class CommandIntegrator {
  constructor(options = {}) {
    this.name = options.name || 'Command Integrator';
    this.verbose = options.verbose || false;

    // Initialize parser and executor
    this.parser = new CommandParser({
      verbose: this.verbose
    });

    this.executor = new SystemExecutor({
      verbose: this.verbose,
      allowedPaths: options.allowedPaths
    });

    // Initialize multi-agent handler (if OAuth available)
    this.multiAgentHandler = null;
    if (options.googleAuth || options.outlookAuth) {
      try {
        this.multiAgentHandler = new MultiAgentCommandHandler(options.googleAuth, options.outlookAuth);
        this.log('✅ Multi-agent handler initialized');
      } catch (err) {
        this.log(`⚠️  Multi-agent initialization skipped: ${err.message}`);
      }
    }

    // Initialize phone handler (if Twilio credentials available)
    this.phoneHandler = null;
    if (options.twilioAccountSid && options.twilioAuthToken && options.twilioPhoneNumber) {
      try {
        this.phoneHandler = new PhoneCommandHandler(
          options.twilioAccountSid,
          options.twilioAuthToken,
          options.twilioPhoneNumber
        );
        this.log('✅ Phone handler initialized');
      } catch (err) {
        this.log(`⚠️  Phone initialization skipped: ${err.message}`);
      }
    }

    // Event handlers
    this.eventHandlers = new Map();
    this.state = 'idle'; // idle, parsing, executing, complete
    this.executionQueue = [];
    this.isProcessing = false;

    this.log(`✅ ${this.name} initialized`);
  }

  /**
   * Process voice command from speech engine
   */
  async processVoiceCommand(text) {
    if (!text || typeof text !== 'string') {
      return {
        success: false,
        error: 'Invalid input text',
        type: 'invalid_input'
      };
    }

    this.state = 'parsing';
    this.emit('command-parsing-start', { text });

    try {
      // Step 0: Check for multi-agent commands first
      if (this.multiAgentHandler?.isReady()) {
        const patterns = MultiAgentCommandHandler.getCommandPatterns();
        for (const [commandType, pattern] of Object.entries(patterns)) {
          const match = text.match(pattern);
          if (match) {
            this.log(`🤖 Multi-agent command detected: ${commandType}`);
            this.state = 'executing';
            
            const result = await this.multiAgentHandler.handleCommand(commandType, match, text);
            
            this.state = 'complete';
            this.emit('multi-agent-command-executed', { commandType, result });
            
            return {
              success: true,
              type: 'multi_agent_command',
              commandType,
              data: result,
              message: result.message || 'Command completed'
            };
          }
        }
      }

      // Step 0b: Check for phone commands
      if (this.phoneHandler?.isReady()) {
        const patterns = PhoneCommandHandler.getCommandPatterns();
        for (const [commandType, pattern] of Object.entries(patterns)) {
          const match = text.match(pattern);
          if (match) {
            this.log(`📞 Phone command detected: ${commandType}`);
            this.state = 'executing';
            
            const result = await this.phoneHandler.handleCommand(commandType, match, text);
            
            this.state = 'complete';
            this.emit('phone-command-executed', { commandType, result });
            
            return {
              success: true,
              type: 'phone_command',
              commandType,
              data: result,
              message: result.message || 'Command completed'
            };
          }
        }
      }

      // Step 1: Parse natural language to command object
      const command = this.parser.parse(text);
      this.log(`📋 Parsed command: ${command.intent} (confidence: ${command.confidence})`);
      this.emit('command-parsed', { command });

      // If unknown command, return hint
      if (command.intent === this.parser.intents.UNKNOWN) {
        this.state = 'idle';
        return {
          success: false,
          error: 'I didn\'t understand that command',
          examples: this.getCommandExamples(),
          type: 'unknown_command'
        };
      }

      // Step 2: Execute the command
      this.state = 'executing';
      this.emit('command-executing', { command });

      const result = await this.executor.execute(command);

      this.state = 'complete';
      this.emit('command-executed', { command, result });

      this.log(`✓ Command executed: ${result.success ? '✓' : '✗'}`);
      return result;
    } catch (error) {
      this.state = 'idle';
      this.log(`❌ Error: ${error.message}`);
      this.emit('command-error', { error });

      return {
        success: false,
        error: error.message,
        type: 'processing_error'
      };
    }
  }

  /**
   * Handle multiple commands in sequence (chained)
   */
  async processMultipleCommands(texts) {
    if (!Array.isArray(texts)) {
      texts = [texts];
    }

    const results = [];
    for (const text of texts) {
      const result = await this.processVoiceCommand(text);
      results.push(result);

      // Small delay between commands
      await new Promise(resolve => setTimeout(resolve, 300));
    }

    return {
      success: results.every(r => r.success),
      results: results,
      total: results.length,
      type: 'multiple_commands_executed'
    };
  }

  /**
   * Get command examples for user feedback
   */
  getCommandExamples() {
    const basicExamples = [
      'Open notepad',
      'Open WhatsApp',
      'Write a file called notes with content hello world',
      'Read my document',
      'Execute command ipconfig',
      'Search for latest news',
      'Open Chrome and then open github',
      'Create a file called testing'
    ];

    const multiAgentExamples = [
      'Read my emails',
      'Search emails from John about the project',
      'Summarize my emails',
      'Schedule a meeting about quarterly planning',
      'Show me my upcoming tasks',
      'Generate my daily report',
      'Give me a weekly summary'
    ];

    const phoneExamples = [
      'Add contact Chandana +1-555-123-4567',
      'Call Chandana',
      'Text Mom I will be home soon',
      'Send WhatsApp to John hello from Buddy',
      'List my contacts',
      'Show my call history'
    ];

    let examples = basicExamples;
    if (this.multiAgentHandler?.isReady()) {
      examples = [...examples, ...multiAgentExamples];
    }
    if (this.phoneHandler?.isReady()) {
      examples = [...examples, ...phoneExamples];
    }
    return examples;
  }

  /**
   * Listen for voice input and process automatically
   * Called by speech engine when transcription completes
   */
  async onTranscriptionComplete(transcript) {
    this.log(`🎤 Transcription complete: "${transcript}"`);
    return await this.processVoiceCommand(transcript);
  }

  /**
   * Get current status
   */
  getStatus() {
    return {
      name: this.name,
      state: this.state,
      isProcessing: this.isProcessing,
      queuedCommands: this.executionQueue.length,
      recentHistory: this.executor.getHistory(5)
    };
  }

  /**
   * Get execution history
   */
  getHistory(limit = 20) {
    return this.executor.getHistory(limit);
  }

  /**
   * Event emitter
   */
  on(event, callback) {
    if (!this.eventHandlers.has(event)) {
      this.eventHandlers.set(event, []);
    }
    this.eventHandlers.get(event).push(callback);
  }

  /**
   * Emit event
   */
  emit(event, data) {
    const handlers = this.eventHandlers.get(event);
    if (handlers) {
      handlers.forEach(handler => {
        try {
          handler(data);
        } catch (error) {
          this.log(`❌ Event handler error: ${error.message}`);
        }
      });
    }
  }

  /**
   * Clear event handlers
   */
  removeListener(event, callback) {
    if (this.eventHandlers.has(event)) {
      const handlers = this.eventHandlers.get(event);
      const index = handlers.indexOf(callback);
      if (index > -1) {
        handlers.splice(index, 1);
      }
    }
  }

  /**
   * Logging utility
   */
  log(message) {
    if (this.verbose) {
      console.log(`[CommandIntegrator] ${message}`);
    }
  }
}

module.exports = CommandIntegrator;

/* ==========================================
   VOICE COMMAND SYSTEM
   Integrates speech engine with command parser and executor
   Listens to voice, translates to commands, executes instantly
   ==========================================
*/

const CommandIntegrator = require('./command-integrator.js');
const fs = require('fs');
const path = require('path');

class VoiceCommandSystem {
  constructor(options = {}) {
    this.name = options.name || 'Voice Command System';
    this.verbose = options.verbose || false;

    // Load Twilio credentials if available
    const twilioOptions = this._loadTwilioCredentials();

    // Initialize command integrator
    this.commandIntegrator = new CommandIntegrator({
      verbose: this.verbose,
      allowedPaths: options.allowedPaths,
      ...twilioOptions
    });

    // State
    this.isActive = false;
    this.state = 'standby'; // standby, listening, processing
    this.lastCommand = null;
    this.stats = {
      totalCommands: 0,
      successfulCommands: 0,
      failedCommands: 0,
      executionTime: []
    };

    // Event handlers for speech engine integration
    this.speechEventHandlers = new Map();

    this.log(`✅ ${this.name} initialized`);
  }

  /**
   * Load Twilio credentials from config file
   */
  _loadTwilioCredentials() {
    try {
      const configPath = path.join(__dirname, '../../credentials/twilio-config.json');
      if (fs.existsSync(configPath)) {
        const config = JSON.parse(fs.readFileSync(configPath, 'utf8'));
        this.log(`✅ Twilio credentials loaded`);
        return {
          twilioAccountSid: config.accountSid,
          twilioAuthToken: config.authToken,
          twilioPhoneNumber: config.phoneNumber
        };
      }
    } catch (err) {
      this.log(`⚠️  Could not load Twilio config: ${err.message}`);
    }
    return {};
  }

  /**
   * Initialize the system
   */
  async initialize() {
    this.isActive = true;
    this.state = 'standby';
    this.log('🚀 Voice Command System ready');
    return true;
  }

  /**
   * Process speech transcription and execute commands
   * Called by speech engine when text is transcribed
   */
  async processTranscript(transcript) {
    if (!transcript || transcript.trim().length === 0) {
      return { success: false, error: 'Empty transcript' };
    }

    this.state = 'processing';
    const startTime = Date.now();

    try {
      this.log(`🎤 Processing: "${transcript}"`);
      this.emit('voice-processing-start', { transcript });

      // Send to command integrator for parsing and execution
      const result = await this.commandIntegrator.processVoiceCommand(transcript);

      const executionTime = Date.now() - startTime;
      this.stats.executionTime.push(executionTime);
      this.stats.totalCommands++;

      if (result.success) {
        this.stats.successfulCommands++;
        this.emit('voice-command-success', { transcript, result, executionTime });
      } else {
        this.stats.failedCommands++;
        this.emit('voice-command-failed', { transcript, result });
      }

      this.lastCommand = {
        transcript,
        result,
        timestamp: new Date(),
        executionTime
      };

      this.state = 'standby';
      return result;
    } catch (error) {
      this.stats.failedCommands++;
      this.state = 'standby';

      this.log(`❌ Error processing transcript: ${error.message}`);
      this.emit('voice-error', { transcript, error });

      return {
        success: false,
        error: error.message,
        type: 'processing_error'
      };
    }
  }

  /**
   * Get supported commands (for help/hints)
   */
  getSupportedCommands() {
    return {
      open_app: {
        description: 'Open any application installed on your computer',
        examples: [
          'Open notepad',
          'Open WhatsApp',
          'Open Chrome',
          'Launch Visual Studio Code'
        ]
      },
      open_file: {
        description: 'Open a file from your Documents or Desktop',
        examples: [
          'Open my notebook',
          'Open document called test',
          'Show my file report.pdf'
        ]
      },
      write_file: {
        description: 'Create or write to a file',
        examples: [
          'Write a file called notes with content hello world',
          'Create a file called todo and write remember this',
          'Append to myfile the text add this'
        ]
      },
      read_file: {
        description: 'Read file content out loud or to console',
        examples: [
          'Read my document test',
          'Show the contents of notes.txt'
        ]
      },
      execute_cmd: {
        description: 'Run a PowerShell or terminal command',
        examples: [
          'Execute command ipconfig',
          'Run powershell get-process',
          'In terminal echo hello'
        ]
      },
      search: {
        description: 'Search the web for information',
        examples: [
          'Search for latest news',
          'Find out what is machine learning',
          'Look up Python documentation'
        ]
      },
      chained: {
        description: 'Run multiple commands in sequence',
        examples: [
          'Open Chrome and then search for github',
          'First open notepad, then write a file called test',
          'Open Excel and then open my budget spreadsheet'
        ]
      }
    };
  }

  /**
   * Get statistics
   */
  getStats() {
    const avgTime = this.stats.executionTime.length > 0
      ? (this.stats.executionTime.reduce((a, b) => a + b, 0) / this.stats.executionTime.length).toFixed(2)
      : 0;

    return {
      ...this.stats,
      averageExecutionTime: avgTime + 'ms',
      successRate: this.stats.totalCommands > 0
        ? ((this.stats.successfulCommands / this.stats.totalCommands) * 100).toFixed(2) + '%'
        : '0%',
      lastCommand: this.lastCommand
    };
  }

  /**
   * Get system status
   */
  getStatus() {
    return {
      isActive: this.isActive,
      state: this.state,
      commandIntegrator: this.commandIntegrator.getStatus(),
      stats: this.getStats()
    };
  }

  /**
   * Clear statistics
   */
  clearStats() {
    this.stats = {
      totalCommands: 0,
      successfulCommands: 0,
      failedCommands: 0,
      executionTime: []
    };
  }

  /**
   * Event emitter
   */
  on(event, callback) {
    if (!this.speechEventHandlers.has(event)) {
      this.speechEventHandlers.set(event, []);
    }
    this.speechEventHandlers.get(event).push(callback);
  }

  /**
   * Emit event
   */
  emit(event, data) {
    const handlers = this.speechEventHandlers.get(event);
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
   * Logging utility
   */
  log(message) {
    if (this.verbose) {
      console.log(`[VoiceCommandSystem] ${message}`);
    }
  }
}

module.exports = VoiceCommandSystem;

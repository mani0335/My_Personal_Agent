/* ==========================================
   COMMAND PARSER
   Converts natural language voice input into executable commands
   ==========================================
   
   Recognizes patterns like:
   - "Open notepad"
   - "Open WhatsApp"
   - "Write a file called test"
   - "Open my notebook"
   - "Execute this command: ipconfig"
   - "First open Chrome, then go to github.com"
*/

class CommandParser {
  constructor(options = {}) {
    this.name = options.name || 'Command Parser';
    this.verbose = options.verbose || false;

    // Intent classification
    this.intents = {
      OPEN_APP: 'open_app',
      OPEN_FILE: 'open_file',
      WRITE_FILE: 'write_file',
      READ_FILE: 'read_file',
      EXECUTE_CMD: 'execute_cmd',
      SEARCH: 'search',
      HELP: 'help',
      CHAINED: 'chained', // Multiple commands
      UNKNOWN: 'unknown'
    };

    // App aliases (case-insensitive mapping)
    this.appAliases = {
      'notepad': 'notepad.exe',
      'note': 'notepad.exe',
      'text': 'notepad.exe',
      'calculator': 'calc.exe',
      'calc': 'calc.exe',
      'browser': 'msedge.exe',
      'edge': 'msedge.exe',
      'chrome': 'chrome.exe',
      'firefox': 'firefox.exe',
      'whatsapp': 'WhatsApp.exe',
      'discord': 'Discord.exe',
      'slack': 'slack.exe',
      'teams': 'teams.exe',
      'teams.exe': 'teams.exe',
      'explorer': 'explorer.exe',
      'file explorer': 'explorer.exe',
      'files': 'explorer.exe',
      'powershell': 'powershell.exe',
      'terminal': 'powershell.exe',
      'command prompt': 'cmd.exe',
      'cmd': 'cmd.exe',
      'visual studio code': 'code.exe',
      'vscode': 'code.exe',
      'code': 'code.exe',
      'paint': 'mspaint.exe',
      'word': 'winword.exe',
      'excel': 'excel.exe',
      'spotify': 'spotify.exe',
      'youtube': 'msedge.exe',
      'photoshop': 'photoshop.exe',
      'vlc': 'vlc.exe'
    };

    // Common action verbs
    this.actionVerbs = {
      open: ['open', 'launch', 'start', 'run', 'open up'],
      create: ['create', 'write', 'make', 'new', 'generate'],
      read: ['read', 'show', 'display', 'open', 'view'],
      execute: ['execute', 'run', 'perform', 'do', 'command'],
      search: ['search', 'find', 'look for', 'look up'],
      close: ['close', 'quit', 'exit', 'stop', 'end'],
      help: ['help', 'how', 'what is', 'tell me about']
    };

    // File patterns
    this.filePatterns = {
      notebook: /notebook|ipynb|jupyter/i,
      document: /document|doc|docx|pdf/i,
      spreadsheet: /spreadsheet|excel|xlsx|csv/i,
      image: /image|jpg|png|gif|photo/i,
      video: /video|mp4|mov|avi/i,
      audio: /audio|mp3|wav|m4a/i
    };

    this.log(`✅ ${this.name} initialized`);
  }

  /**
   * Parse natural language command
   */
  parse(text) {
    if (!text || typeof text !== 'string') {
      return { intent: this.intents.UNKNOWN, confidence: 0, raw: text };
    }

    const cleanText = text.toLowerCase().trim();
    this.log(`📝 Parsing: "${cleanText}"`);

    // Check for multiple commands (chained)
    if (this.isChainedCommand(cleanText)) {
      return this.parseChainedCommand(cleanText);
    }

    // Check for specific intents (order matters - most specific first)
    const openMatch = this.matchOpenCommand(cleanText);
    if (openMatch.matches) {
      return openMatch;
    }

    const writeMatch = this.matchWriteCommand(cleanText);
    if (writeMatch.matches) {
      return writeMatch;
    }

    const readMatch = this.matchReadCommand(cleanText);
    if (readMatch.matches) {
      return readMatch;
    }

    const executeMatch = this.matchExecuteCommand(cleanText);
    if (executeMatch.matches) {
      return executeMatch;
    }

    const searchMatch = this.matchSearchCommand(cleanText);
    if (searchMatch.matches) {
      return searchMatch;
    }

    // Default: unknown
    return {
      intent: this.intents.UNKNOWN,
      confidence: 0.1,
      raw: text,
      action: null,
      target: null,
      parameters: {}
    };
  }

  /**
   * Check if text contains multiple commands
   */
  isChainedCommand(text) {
    const chainKeywords = [
      ' then ',
      ', then ',
      'and then',
      ', after that ',
      'next, ',
      'and open',
      'and write',
      'after that'
    ];
    return chainKeywords.some(keyword => text.includes(keyword));
  }

  /**
   * Parse chained commands like "Open Chrome and then go to github"
   */
  parseChainedCommand(text) {
    const parts = text.split(/\s+then\s+|,\s*and\s+then\s+|,\s*next\s+/i);
    
    const commands = parts.map(part => this.parse(part.trim())).filter(cmd => cmd.intent !== this.intents.UNKNOWN);

    return {
      intent: this.intents.CHAINED,
      confidence: 0.9,
      raw: text,
      commands: commands,
      count: commands.length
    };
  }

  /**
   * Match OPEN commands
   */
  matchOpenCommand(text) {
    const pattern = /^(open|launch|start|run)\s+(?:the\s+)?(.+?)(\s+for|$)/i;
    const match = text.match(pattern);

    if (!match) {
      return { matches: false };
    }

    const target = match[2].toLowerCase().trim();
    const appName = this.resolveAppName(target);

    if (appName) {
      return {
        matches: true,
        intent: this.intents.OPEN_APP,
        confidence: 0.95,
        action: 'open',
        target: appName,
        displayName: target,
        raw: text,
        parameters: { app: appName }
      };
    }

    // If it's a file
    if (target.includes('.') || target.includes('file') || target.includes('document')) {
      return {
        matches: true,
        intent: this.intents.OPEN_FILE,
        confidence: 0.9,
        action: 'open_file',
        target: target,
        raw: text,
        parameters: { filename: target }
      };
    }

    return { matches: false };
  }

  /**
   * Match WRITE commands
   */
  matchWriteCommand(text) {
    const patterns = [
      /^(?:write|create|make)\s+(?:a\s+)?(?:file|document)\s+(?:called|named)?\s+(.+?)(?:\s+with|$)/i,
      /^(?:write|create)\s+(?:to\s+)?(?:file)?\s+(.+?)(?:\s+the\s+content|$)/i,
      /^(?:create\s+)?(?:a\s+)?(?:note|file)\s+(?:called|named)?\s+(.+?)(?:\s+and\s+write|$)/i
    ];

    for (const pattern of patterns) {
      const match = text.match(pattern);
      if (match) {
        const filename = match[1].trim();
        const content = this.extractContentFromText(text, match[0]);

        return {
          matches: true,
          intent: this.intents.WRITE_FILE,
          confidence: 0.9,
          action: 'write_file',
          target: filename,
          raw: text,
          parameters: {
            filename: filename,
            content: content || '',
            append: text.includes('append') || text.includes('add to')
          }
        };
      }
    }

    return { matches: false };
  }

  /**
   * Match READ commands
   */
  matchReadCommand(text) {
    const patterns = [
      /^(?:read|show|display|open)\s+(?:the\s+)?(?:file|document)\s+(.+?)(?:\s+to\s+me|$)/i,
      /^(?:read|show)\s+(?:my\s+)?(.+?)(?:\s+file|$)/i
    ];

    for (const pattern of patterns) {
      const match = text.match(pattern);
      if (match) {
        const filename = match[1].trim();
        return {
          matches: true,
          intent: this.intents.READ_FILE,
          confidence: 0.9,
          action: 'read_file',
          target: filename,
          raw: text,
          parameters: { filename: filename }
        };
      }
    }

    return { matches: false };
  }

  /**
   * Match EXECUTE commands (for terminal/PowerShell)
   */
  matchExecuteCommand(text) {
    const patterns = [
      /^(?:execute|run|perform)\s+(?:this\s+)?(?:command|command:)\s+(.+?)$/i,
      /^(?:run\s+)?(?:powershell|ps)\s+(.+?)$/i,
      /^(?:in\s+)?terminal\s+(.+?)$/i
    ];

    for (const pattern of patterns) {
      const match = text.match(pattern);
      if (match) {
        const command = match[1].trim();
        return {
          matches: true,
          intent: this.intents.EXECUTE_CMD,
          confidence: 0.95,
          action: 'execute_command',
          target: command,
          raw: text,
          parameters: { command: command }
        };
      }
    }

    return { matches: false };
  }

  /**
   * Match SEARCH commands
   */
  matchSearchCommand(text) {
    const patterns = [
      /^(?:search|find|look\s+for)\s+(.+?)(?:\s+on|for)?(?:\s+(?:google|the\s+web))?$/i,
      /^(?:what\s+is|tell\s+me\s+about)\s+(.+?)$/i
    ];

    for (const pattern of patterns) {
      const match = text.match(pattern);
      if (match) {
        const query = match[1].trim();
        return {
          matches: true,
          intent: this.intents.SEARCH,
          confidence: 0.85,
          action: 'search',
          target: query,
          raw: text,
          parameters: { query: query }
        };
      }
    }

    return { matches: false };
  }

  /**
   * Resolve app name from aliases
   */
  resolveAppName(query) {
    const lower = query.toLowerCase().trim();
    
    // Direct match
    if (this.appAliases[lower]) {
      return this.appAliases[lower];
    }

    // Fuzzy match (partial)
    for (const [alias, exe] of Object.entries(this.appAliases)) {
      if (lower.includes(alias) || alias.includes(lower)) {
        return exe;
      }
    }

    return null;
  }

  /**
   * Extract content from text after keywords
   */
  extractContentFromText(text, prefix) {
    const contentPatterns = [
      /with\s+(?:content|text|body)?\s+["']?(.+?)["']?$/i,
      /and\s+(?:write|add|type)\s+["']?(.+?)["']?$/i,
      /saying\s+["']?(.+?)["']?$/i
    ];

    for (const pattern of contentPatterns) {
      const match = text.match(pattern);
      if (match) {
        return match[1].trim();
      }
    }

    return '';
  }

  /**
   * Clean up text for processing
   */
  cleanText(text) {
    return text
      .toLowerCase()
      .replace(/[^\w\s\-\.]/g, '')
      .trim();
  }

  /**
   * Logging utility
   */
  log(message) {
    if (this.verbose) {
      console.log(`[CommandParser] ${message}`);
    }
  }
}

module.exports = CommandParser;

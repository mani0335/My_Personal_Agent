/* ==========================================
   SYSTEM EXECUTOR
   Executes commands safely with permission checking
   ==========================================
   
   - Open applications
   - Open/create/read files
   - Run PowerShell commands
   - Browse the web
   - Safe command execution with validation
*/

const { spawn, exec } = require('child_process');
const fs = require('fs');
const path = require('path');
const os = require('os');

class SystemExecutor {
  constructor(options = {}) {
    this.name = options.name || 'System Executor';
    this.verbose = options.verbose || false;
    this.allowedPaths = options.allowedPaths || [
      os.homedir(),
      path.join(os.homedir(), 'Desktop'),
      path.join(os.homedir(), 'Documents'),
      'C:\\Users\\manish\\Desktop\\Agent'
    ];
    this.dangerousCommands = ['del ', 'rm ', 'format', 'mkfs', 'shutdown', 'restart'];
    this.executionHistory = [];
    this.maxHistory = 100;

    this.log(`✅ ${this.name} initialized`);
  }

  /**
   * Execute a parsed command
   */
  async execute(command) {
    if (!command || !command.intent) {
      return {
        success: false,
        error: 'Invalid command object',
        type: 'invalid_command'
      };
    }

    this.log(`⚡ Executing: ${command.intent}`);

    try {
      switch (command.intent) {
        case 'open_app':
          return await this.openApp(command);
        case 'open_file':
          return await this.openFile(command);
        case 'write_file':
          return await this.writeFile(command);
        case 'read_file':
          return await this.readFile(command);
        case 'execute_cmd':
          return await this.executeCommand(command);
        case 'search':
          return await this.search(command);
        case 'chained':
          return await this.executeChained(command);
        default:
          return {
            success: false,
            error: 'Unknown command intent',
            type: 'unknown_intent'
          };
      }
    } catch (error) {
      this.log(`❌ Execution error: ${error.message}`);
      return {
        success: false,
        error: error.message,
        stack: error.stack,
        type: 'execution_error'
      };
    }
  }

  /**
   * Open an application
   */
  async openApp(command) {
    const app = command.parameters.app;
    const displayName = command.displayName || app;

    return new Promise((resolve) => {
      try {
        // Check if running in Electron
        if (isElectron()) {
          const { ipcRenderer } = require('electron');
          ipcRenderer.invoke('system-open-app', app).then(result => {
            this.log(result.success ? `✓ Opened ${displayName}` : `❌ Failed to open ${displayName}`);
            this.recordExecution('open_app', command);
            resolve(result);
          }).catch(error => {
            this.log(`❌ Failed to open ${displayName}: ${error.message}`);
            resolve({
              success: false,
              error: `Failed to open ${displayName}`,
              details: error.message,
              type: 'app_launch_failed'
            });
          });
          return;
        }

        // Non-Electron path (original code)
        // Windows-specific app launching
        if (process.platform === 'win32') {
          // Use "start" command for Windows
          exec(`start ${app}`, (error, stdout, stderr) => {
            if (error) {
              this.log(`❌ Failed to open ${displayName}: ${error.message}`);
              resolve({
                success: false,
                error: `Failed to open ${displayName}`,
                details: error.message,
                type: 'app_launch_failed'
              });
            } else {
              this.log(`✓ Opened ${displayName}`);
              this.recordExecution('open_app', command);
              resolve({
                success: true,
                message: `Opened ${displayName}`,
                app: displayName,
                timestamp: new Date(),
                type: 'app_opened'
              });
            }
          });
        } else {
          // macOS/Linux
          exec(`open -a "${app}"`, (error) => {
            if (error) {
              resolve({
                success: false,
                error: `Failed to open ${displayName}`,
                details: error.message
              });
            } else {
              this.recordExecution('open_app', command);
              resolve({
                success: true,
                message: `Opened ${displayName}`,
                app: displayName,
                timestamp: new Date()
              });
            }
          });
        }
      } catch (error) {
        resolve({
          success: false,
          error: error.message,
          type: 'app_launch_error'
        });
      }
    });
  }

  /**
   * Open a file with default application
   */
  async openFile(command) {
    let filename = command.parameters.filename;

    // Try to find the file
    const foundPath = this.findFile(filename);
    if (!foundPath) {
      return {
        success: false,
        error: `File not found: ${filename}`,
        search_paths: this.allowedPaths,
        type: 'file_not_found'
      };
    }

    return new Promise((resolve) => {
      try {
        if (process.platform === 'win32') {
          exec(`start "" "${foundPath}"`, (error) => {
            if (error) {
              resolve({
                success: false,
                error: `Failed to open file: ${error.message}`,
                type: 'file_open_failed'
              });
            } else {
              this.log(`✓ Opened file: ${foundPath}`);
              this.recordExecution('open_file', command);
              resolve({
                success: true,
                message: `Opened ${filename}`,
                filepath: foundPath,
                timestamp: new Date(),
                type: 'file_opened'
              });
            }
          });
        } else {
          exec(`open "${foundPath}"`, (error) => {
            if (error) {
              resolve({
                success: false,
                error: `Failed to open file: ${error.message}`
              });
            } else {
              this.recordExecution('open_file', command);
              resolve({
                success: true,
                message: `Opened ${filename}`,
                filepath: foundPath,
                timestamp: new Date()
              });
            }
          });
        }
      } catch (error) {
        resolve({
          success: false,
          error: error.message
        });
      }
    });
  }

  /**
   * Write content to a file
   */
  async writeFile(command) {
    const filename = command.parameters.filename;
    const content = command.parameters.content || '';
    const append = command.parameters.append || false;

    // Sanitize filename
    if (!this.isSafeFilename(filename)) {
      return {
        success: false,
        error: 'Invalid filename',
        type: 'invalid_filename'
      };
    }

    try {
      // Use IPC if in Electron
      if (isElectron()) {
        const { ipcRenderer } = require('electron');
        const result = await ipcRenderer.invoke('system-write-file', { 
          filename, 
          content,
          append 
        });
        if (result.success) {
          this.log(`✓ File written: ${filename} (${content.length} bytes)`);
          this.recordExecution('write_file', command);
        }
        return result;
      }

      // Non-Electron path
      // Determine file path
      let filepath;
      if (filename.includes('/') || filename.includes('\\')) {
        // Full path provided
        filepath = filename;
      } else {
        // Use default directory (Desktop)
        filepath = path.join(os.homedir(), 'Desktop', filename);
      }

      // Check if path is safe
      if (!this.isSafePath(filepath)) {
        return {
          success: false,
          error: 'File path not allowed',
          allowed_paths: this.allowedPaths,
          type: 'path_not_allowed'
        };
      }

      const flag = append ? 'a' : 'w';
      fs.writeFileSync(filepath, content, { flag });

      this.log(`✓ File written: ${filepath} (${content.length} bytes)`);
      this.recordExecution('write_file', command);

      return {
        success: true,
        message: `File ${append ? 'appended to' : 'created'}: ${filename}`,
        filepath: filepath,
        size: content.length,
        timestamp: new Date(),
        type: 'file_written'
      };
    } catch (error) {
      return {
        success: false,
        error: `Failed to write file: ${error.message}`,
        type: 'write_error'
      };
    }
  }

  /**
   * Read file content
   */
  async readFile(command) {
    const filename = command.parameters.filename;

    const foundPath = this.findFile(filename);
    if (!foundPath) {
      return {
        success: false,
        error: `File not found: ${filename}`,
        type: 'file_not_found'
      };
    }

    try {
      const content = fs.readFileSync(foundPath, 'utf8');
      const lines = content.split('\n').length;

      this.log(`✓ File read: ${foundPath} (${lines} lines)`);
      this.recordExecution('read_file', command);

      return {
        success: true,
        content: content,
        filepath: foundPath,
        size: content.length,
        lines: lines,
        timestamp: new Date(),
        type: 'file_read'
      };
    } catch (error) {
      return {
        success: false,
        error: `Failed to read file: ${error.message}`,
        type: 'read_error'
      };
    }
  }

  /**
   * Execute a PowerShell command
   */
  async executeCommand(command) {
    let cmd = command.parameters.command;

    // Safety check - block dangerous commands
    for (const dangerous of this.dangerousCommands) {
      if (cmd.toLowerCase().includes(dangerous)) {
        this.log(`⚠️  Dangerous command blocked: ${cmd}`);
        return {
          success: false,
          error: 'Command blocked for safety reasons',
          blocked: true,
          command: cmd,
          type: 'command_blocked'
        };
      }
    }

    return new Promise((resolve) => {
      try {
        // Use PowerShell on Windows
        const shell = process.platform === 'win32' ? 'powershell.exe' : 'bash';
        const shellArg = process.platform === 'win32' ? '-Command' : '-c';

        const proc = spawn(shell, [shellArg, cmd], {
          timeout: 30000,
          shell: true
        });

        let stdout = '';
        let stderr = '';

        proc.stdout.on('data', (data) => {
          stdout += data.toString();
        });

        proc.stderr.on('data', (data) => {
          stderr += data.toString();
        });

        proc.on('close', (code) => {
          this.log(`✓ Command executed (exit code: ${code})`);
          this.recordExecution('execute_cmd', command);

          resolve({
            success: code === 0,
            output: stdout,
            error: stderr || null,
            exitCode: code,
            command: cmd,
            timestamp: new Date(),
            type: 'command_executed'
          });
        });

        proc.on('error', (error) => {
          resolve({
            success: false,
            error: error.message,
            command: cmd,
            type: 'command_error'
          });
        });
      } catch (error) {
        resolve({
          success: false,
          error: error.message,
          type: 'execution_error'
        });
      }
    });
  }

  /**
   * Search on the web (opens in browser)
   */
  async search(command) {
    const query = command.parameters.query;
    const url = `https://www.google.com/search?q=${encodeURIComponent(query)}`;

    return new Promise((resolve) => {
      try {
        if (process.platform === 'win32') {
          exec(`start ${url}`, (error) => {
            if (error) {
              resolve({
                success: false,
                error: `Failed to search: ${error.message}`
              });
            } else {
              this.recordExecution('search', command);
              resolve({
                success: true,
                message: `Searching for: ${query}`,
                url: url,
                timestamp: new Date(),
                type: 'search_executed'
              });
            }
          });
        } else {
          exec(`open "${url}"`, (error) => {
            if (error) {
              resolve({
                success: false,
                error: `Failed to search: ${error.message}`
              });
            } else {
              this.recordExecution('search', command);
              resolve({
                success: true,
                message: `Searching for: ${query}`,
                url: url,
                timestamp: new Date()
              });
            }
          });
        }
      } catch (error) {
        resolve({
          success: false,
          error: error.message
        });
      }
    });
  }

  /**
   * Execute chained commands sequentially
   */
  async executeChained(command) {
    const results = [];
    const count = command.count || 0;

    this.log(`🔗 Executing ${count} chained commands`);

    for (let i = 0; i < command.commands.length; i++) {
      const result = await this.execute(command.commands[i]);
      results.push({
        step: i + 1,
        ...result
      });

      // Add delay between commands (500ms)
      if (i < command.commands.length - 1) {
        await new Promise(resolve => setTimeout(resolve, 500));
      }
    }

    this.recordExecution('chained', command);

    return {
      success: results.every(r => r.success),
      results: results,
      total: results.length,
      timestamp: new Date(),
      type: 'chained_executed'
    };
  }

  /**
   * Find a file in allowed paths
   */
  findFile(filename) {
    // Check if it's a full path
    if ((filename.includes('/') || filename.includes('\\')) && fs.existsSync(filename)) {
      return filename;
    }

    // Search in allowed paths
    for (const base of this.allowedPaths) {
      const filepath = path.join(base, filename);
      if (fs.existsSync(filepath)) {
        return filepath;
      }
    }

    // Check current directory
    if (fs.existsSync(filename)) {
      return filename;
    }

    return null;
  }

  /**
   * Check if filename is safe
   */
  isSafeFilename(filename) {
    // Reject paths with .. or other dangerous patterns
    if (filename.includes('..') || filename.includes('~')) {
      return false;
    }
    return true;
  }

  /**
   * Check if file path is in allowed locations
   */
  isSafePath(filepath) {
    const resolvedPath = path.resolve(filepath);
    
    for (const allowed of this.allowedPaths) {
      if (resolvedPath.startsWith(path.resolve(allowed))) {
        return true;
      }
    }

    return false;
  }

  /**
   * Record execution for logging
   */
  recordExecution(type, command) {
    this.executionHistory.push({
      type,
      command,
      timestamp: new Date(),
      success: true
    });

    // Keep history bounded
    if (this.executionHistory.length > this.maxHistory) {
      this.executionHistory.shift();
    }
  }

  /**
   * Get execution history
   */
  getHistory(limit = 10) {
    return this.executionHistory.slice(-limit).reverse();
  }

  /**
   * Logging utility
   */
  log(message) {
    if (this.verbose) {
      console.log(`[SystemExecutor] ${message}`);
    }
  }
}

module.exports = SystemExecutor;

/* ==========================================
   ELECTRON IPC BRIDGE - SIMPLIFIED
   Connects Electron IPC to voice command system
   ==========================================
*/

const { ipcMain } = require('electron');
const { exec } = require('child_process');
const fs = require('fs');
const path = require('path');
const os = require('os');

class ElectronCommandBridge {
  constructor(mainWindow, options = {}) {
    this.mainWindow = mainWindow;
    this.verbose = options.verbose || false;
    
    console.log('🔧 Initializing ElectronCommandBridge...');
    this.setup();
    console.log('✅ ElectronCommandBridge ready');
  }

  /**
   * Setup IPC handlers
   */
  setup() {
    try {
      // Simple system commands without voice system dependency
      ipcMain.handle('system-open-app', async (event, appName) => {
        return await this.openApp(appName);
      });

      ipcMain.handle('system-write-file', async (event, { filename, content }) => {
        return await this.writeFile(filename, content);
      });

      ipcMain.handle('system-read-file', async (event, filename) => {
        return await this.readFile(filename);
      });

      ipcMain.handle('system-execute-cmd', async (event, command) => {
        return await this.executeCommand(command);
      });

      console.log('✓ IPC handlers registered');
    } catch (error) {
      console.error('❌ Error in IPC setup:', error.message);
    }
  }

  /**
   * Open an application
   */
  async openApp(appName) {
    return new Promise((resolve) => {
      try {
        console.log(`📂 Opening app: ${appName}`);
        
        if (process.platform === 'win32') {
          // Use cmd.exe instead of default shell to ensure 'start' command works
          exec(`cmd /c start "" "${appName}"`, { shell: 'cmd.exe' }, (error) => {
            if (error) {
              console.log(`❌ First attempt failed: ${error.message}, trying alternative...`);
              // Fallback: try direct execution
              exec(`powershell.exe -Command "Start-Process '${appName}'"`, (error2) => {
                if (error2) {
                  console.log(`❌ Failed to open ${appName}: ${error2.message}`);
                  resolve({
                    success: false,
                    error: `Failed to open ${appName}`,
                    details: error2.message
                  });
                } else {
                  console.log(`✅ Opened ${appName} (via PowerShell)`);
                  resolve({
                    success: true,
                    message: `Opened ${appName}`,
                    app: appName,
                    timestamp: new Date()
                  });
                }
              });
            } else {
              console.log(`✅ Opened ${appName}`);
              resolve({
                success: true,
                message: `Opened ${appName}`,
                app: appName,
                timestamp: new Date()
              });
            }
          });
        } else if (process.platform === 'darwin') {
          exec(`open -a "${appName}"`, (error) => {
            if (error) {
              resolve({
                success: false,
                error: `Failed to open ${appName}`,
                details: error.message
              });
            } else {
              console.log(`✅ Opened ${appName}`);
              resolve({
                success: true,
                message: `Opened ${appName}`,
                app: appName,
                timestamp: new Date()
              });
            }
          });
        } else {
          exec(`${appName}`, (error) => {
            if (error) {
              resolve({
                success: false,
                error: `Failed to open ${appName}`,
                details: error.message
              });
            } else {
              console.log(`✅ Opened ${appName}`);
              resolve({
                success: true,
                message: `Opened ${appName}`,
                app: appName,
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
   * Write to a file
   */
  async writeFile(filename, content) {
    try {
      console.log(`📝 Writing file: ${filename}`);
      
      const documentsPath = path.join(os.homedir(), 'Documents');
      
      if (!fs.existsSync(documentsPath)) {
        fs.mkdirSync(documentsPath, { recursive: true });
      }
      
      const filePath = path.join(documentsPath, filename);
      fs.writeFileSync(filePath, content, 'utf-8');
      
      console.log(`✅ File written to: ${filePath}`);
      
      return {
        success: true,
        message: `File created: ${filename}`,
        filepath: filePath,
        bytes: content.length,
        timestamp: new Date()
      };
    } catch (error) {
      console.log(`❌ Failed to write file: ${error.message}`);
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Read from a file
   */
  async readFile(filename) {
    try {
      console.log(`📖 Reading file: ${filename}`);
      
      const documentsPath = path.join(os.homedir(), 'Documents');
      const filePath = path.join(documentsPath, filename);
      
      if (!fs.existsSync(filePath)) {
        throw new Error(`File not found: ${filename}`);
      }
      
      const content = fs.readFileSync(filePath, 'utf-8');
      console.log(`✅ Read file: ${filePath}`);
      
      return {
        success: true,
        filename,
        filepath: filePath,
        content,
        size: content.length,
        timestamp: new Date()
      };
    } catch (error) {
      console.log(`❌ Failed to read file: ${error.message}`);
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Execute a command
   */
  async executeCommand(command) {
    return new Promise((resolve) => {
      try {
        console.log(`⚡ Executing: ${command}`);
        
        exec(command, { shell: true }, (error, stdout, stderr) => {
          if (error) {
            console.log(`❌ Command failed: ${error.message}`);
            resolve({
              success: false,
              error: error.message,
              stderr
            });
          } else {
            console.log(`✅ Command executed`);
            resolve({
              success: true,
              message: 'Command executed',
              command,
              stdout,
              timestamp: new Date()
            });
          }
        });
      } catch (error) {
        resolve({
          success: false,
          error: error.message
        });
      }
    });
  }
}

module.exports = ElectronCommandBridge;

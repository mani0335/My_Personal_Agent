/* ==========================================
   ARIA v2.0 – System Control Module
   OS-level automation: File ops, app launch, system info
   ========================================== */

// ═══════════════════════════════════════════════════════════════════
// NOTE: This module requires Node.js APIs (for Electron)
// Import in main.js: const SystemControl = require('./system-control.js');
// ═══════════════════════════════════════════════════════════════════

const SystemControl = (() => {
  let fs, path, { execSync, exec } = require('child_process');
  const os = require('os');

  try {
    fs = require('fs').promises;
    path = require('path');
  } catch (e) {
    console.warn('⚠️ Node.js APIs not available (browser mode)');
  }

  // ═══════════════════════════════════════════════════════════════════
  // FILE OPERATIONS
  // ═══════════════════════════════════════════════════════════════════

  async function openFile(filePath) {
    try {
      if (process.platform === 'win32') {
        execSync(`start "" "${filePath}"`);
      } else if (process.platform === 'darwin') {
        execSync(`open "${filePath}"`);
      } else {
        execSync(`xdg-open "${filePath}"`);
      }
      return { success: true, file: filePath };
    } catch (error) {
      throw new Error(`Failed to open file: ${error.message}`);
    }
  }

  async function createFolder(folderPath) {
    try {
      await fs.mkdir(folderPath, { recursive: true });
      return { success: true, path: folderPath };
    } catch (error) {
      throw new Error(`Failed to create folder: ${error.message}`);
    }
  }

  async function writeFile(filePath, content) {
    try {
      await fs.writeFile(filePath, content, 'utf-8');
      return { success: true, path: filePath, bytes: content.length };
    } catch (error) {
      throw new Error(`Failed to write file: ${error.message}`);
    }
  }

  async function readFile(filePath) {
    try {
      const content = await fs.readFile(filePath, 'utf-8');
      return { success: true, path: filePath, content };
    } catch (error) {
      throw new Error(`Failed to read file: ${error.message}`);
    }
  }

  async function deleteFile(filePath) {
    try {
      await fs.unlink(filePath);
      return { success: true, deleted: filePath };
    } catch (error) {
      throw new Error(`Failed to delete file: ${error.message}`);
    }
  }

  async function listFiles(folderPath) {
    try {
      const files = await fs.readdir(folderPath);
      return { success: true, folder: folderPath, files };
    } catch (error) {
      throw new Error(`Failed to list files: ${error.message}`);
    }
  }

  // ═══════════════════════════════════════════════════════════════════
  // APPLICATION LAUNCHING
  // ═══════════════════════════════════════════════════════════════════

  async function launchApp(appName) {
    const appMap = {
      vscode: process.platform === 'win32' ? 'code' : 'code',
      chrome: process.platform === 'win32' ? 'chrome' : 'google-chrome',
      firefox: 'firefox',
      notepad: process.platform === 'win32' ? 'notepad' : 'gedit',
      calculator: process.platform === 'win32' ? 'calc' : 'gnome-calculator',
      slack: 'slack',
      discord: 'discord',
      spotify: 'spotify',
      vscode_workspace: (path) => `code "${path}"`,
    };

    try {
      const cmd = appMap[appName.toLowerCase()] || appName;
      exec(typeof cmd === 'function' ? cmd(appName) : cmd);
      return { success: true, app: appName };
    } catch (error) {
      throw new Error(`Failed to launch app: ${error.message}`);
    }
  }

  async function launchURL(url) {
    try {
      if (process.platform === 'win32') {
        execSync(`start ${url}`);
      } else if (process.platform === 'darwin') {
        execSync(`open ${url}`);
      } else {
        execSync(`xdg-open ${url}`);
      }
      return { success: true, url };
    } catch (error) {
      throw new Error(`Failed to open URL: ${error.message}`);
    }
  }

  // ═══════════════════════════════════════════════════════════════════
  // SYSTEM INFORMATION
  // ═══════════════════════════════════════════════════════════════════

  function getSystemInfo() {
    const totalMemory = os.totalmem();
    const freeMemory = os.freemem();
    const usedMemory = totalMemory - freeMemory;

    return {
      platform: process.platform,
      arch: process.arch,
      cpus: os.cpus().length,
      cpu_model: os.cpus()[0].model,
      memory: {
        total: Math.round(totalMemory / 1024 / 1024 / 1024) + ' GB',
        used: Math.round(usedMemory / 1024 / 1024 / 1024) + ' GB',
        free: Math.round(freeMemory / 1024 / 1024 / 1024) + ' GB',
        usage_percent: Math.round((usedMemory / totalMemory) * 100) + '%',
      },
      uptime: Math.round(os.uptime() / 3600) + ' hours',
      hostname: os.hostname(),
      user: os.userInfo().username,
      home_dir: os.homedir(),
    };
  }

  function getDiskSpace() {
    // Note: Linux/Mac specific - use df command
    try {
      const result = execSync('df -h /').toString();
      return { success: true, diskInfo: result };
    } catch (error) {
      return { success: false, error: error.message };
    }
  }

  function getProcessList() {
    try {
      const cmd = process.platform === 'win32' 
        ? 'tasklist' 
        : 'ps aux';
      const result = execSync(cmd).toString();
      return { success: true, processes: result.split('\n').slice(0, 20) };
    } catch (error) {
      return { success: false, error: error.message };
    }
  }

  // ═══════════════════════════════════════════════════════════════════
  // CLIPBOARD OPERATIONS
  // ═══════════════════════════════════════════════════════════════════

  async function copyToClipboard(text) {
    try {
      if (process.platform === 'win32') {
        execSync(`echo ${text} | clip`);
      } else if (process.platform === 'darwin') {
        execSync(`echo "${text}" | pbcopy`);
      } else {
        execSync(`echo "${text}" | xclip -selection clipboard`);
      }
      return { success: true, copied: text.substring(0, 50) };
    } catch (error) {
      throw new Error(`Failed to copy to clipboard: ${error.message}`);
    }
  }

  async function getFromClipboard() {
    try {
      let result;
      if (process.platform === 'win32') {
        result = execSync('powershell -Command "Get-Clipboard"').toString();
      } else if (process.platform === 'darwin') {
        result = execSync('pbpaste').toString();
      } else {
        result = execSync('xclip -selection clipboard -o').toString();
      }
      return { success: true, content: result };
    } catch (error) {
      throw new Error(`Failed to read clipboard: ${error.message}`);
    }
  }

  // ═══════════════════════════════════════════════════════════════════
  // SCREENSHOT & SCREEN CAPTURE
  // ═══════════════════════════════════════════════════════════════════

  async function takeScreenshot(savePath = null) {
    try {
      const { screenshot } = await import('screenshot-desktop');
      const img = await screenshot();

      if (savePath) {
        // Save to file
        require('fs').writeFileSync(savePath, img);
        return { success: true, saved: savePath };
      }

      // Return as base64
      return { success: true, screenshot: img.toString('base64') };
    } catch (error) {
      throw new Error(`Screenshot failed: ${error.message}`);
    }
  }

  // ═══════════════════════════════════════════════════════════════════
  // NOTIFICATION SYSTEM
  // ═══════════════════════════════════════════════════════════════════

  async function showNotification(title, message, options = {}) {
    try {
      // For Electron
      if (typeof Notification !== 'undefined') {
        new Notification(title, {
          body: message,
          icon: options.icon || 'icon.png',
          ...options,
        });
        return { success: true };
      }

      // For Node.js (terminal)
      console.log(`\n🔔 ${title}\n${message}\n`);
      return { success: true };
    } catch (error) {
      throw new Error(`Notification failed: ${error.message}`);
    }
  }

  // ═══════════════════════════════════════════════════════════════════
  // ENVIRONMENT VARIABLES
  // ═══════════════════════════════════════════════════════════════════

  function getEnvVar(key) {
    return process.env[key] || null;
  }

  function setEnvVar(key, value) {
    process.env[key] = value;
    return { success: true, key, value };
  }

  // ═══════════════════════════════════════════════════════════════════
  // EXPORT
  // ═══════════════════════════════════════════════════════════════════

  return {
    // File ops
    openFile,
    createFolder,
    writeFile,
    readFile,
    deleteFile,
    listFiles,

    // Apps
    launchApp,
    launchURL,

    // System info
    getSystemInfo,
    getDiskSpace,
    getProcessList,

    // Clipboard
    copyToClipboard,
    getFromClipboard,

    // Screen
    takeScreenshot,

    // Notifications
    showNotification,

    // Environment
    getEnvVar,
    setEnvVar,
  };
})();

// Export for Node.js
if (typeof module !== 'undefined') {
  module.exports = SystemControl;
}

console.log('✅ System Control Module Ready');

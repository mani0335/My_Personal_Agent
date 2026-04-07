/* ==========================================
   ARIA – Electron Main Process (main.js)
   v2.0 - Enhanced with Speech System + Voice Commands
   ========================================== */

const { app, BrowserWindow, ipcMain, screen, Tray, Menu, nativeImage, session, shell } = require('electron');
const path = require('path');
const ElectronCommandBridge = require('./command-bridge.js');

let mainWindow = null;
let tray = null;
let commandBridge = null;

console.log('\n╔════════════════════════════════════════╗');
console.log('║  🚀 ARIA v2.0 - Electron Started    ║');
console.log('╚════════════════════════════════════════╝\n');
console.log('📍 Time:', new Date().toISOString());
console.log('📁 App:', app.getAppPath());
console.log('');

// ——— Prevent multiple instances ———
const gotLock = app.requestSingleInstanceLock();
if (!gotLock) {
  console.log('⚠️  Another instance running, exiting');
  app.quit();
} else {
  console.log('✓ Single instance lock acquired');
  app.on('second-instance', () => {
    console.log('→ Focusing main window');
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.show();
      mainWindow.focus();
    }
  });
}

// ——— Grant microphone permission BEFORE window creation ———
console.log('🔧 Setting up permissions...');
app.commandLine.appendSwitch('enable-speech-dispatcher');
app.commandLine.appendSwitch('use-fake-ui-for-media-stream', 'false');

// ——— Create the floating window ———
function createWindow() {
  console.log('\n🪟 Creating main window...');
  const { width: sw } = screen.getPrimaryDisplay().workAreaSize;

  // ✅ FIX: Grant mic + media permissions
  session.defaultSession.setPermissionRequestHandler((webContents, permission, callback) => {
    const allowed = ['media', 'microphone', 'audioCapture', 'notifications'];
    callback(allowed.includes(permission));
  });

  session.defaultSession.setPermissionCheckHandler((webContents, permission) => {
    const allowed = ['media', 'microphone', 'audioCapture'];
    return allowed.includes(permission);
  });

  mainWindow = new BrowserWindow({
    width: 600,             // Larger width for visibility
    height: 800,            // Larger height for visibility
    x: undefined,           // Center on screen
    y: undefined,           // Center on screen
    frame: true,            // Show frame for visibility
    transparent: false,
    alwaysOnTop: true,
    resizable: true,
    skipTaskbar: false,
    hasShadow: true,
    title: 'ARIA – AI Personal Agent',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      webSecurity: false,
    },
  });

  // Load the HTML UI
  mainWindow.loadFile(path.join(__dirname, '..', 'index.html'));
  mainWindow.setMenu(null);
  mainWindow.show();  // Make sure window is visible

  // ——— Initialize Voice Command System ———
  console.log('🎤 Initializing voice command system...');
  commandBridge = new ElectronCommandBridge(mainWindow, { verbose: true });
  console.log('✅ Voice commands ready\n');

  // ——— IPC: Window controls ———
  ipcMain.removeAllListeners('window-minimize');
  ipcMain.removeAllListeners('window-close');
  ipcMain.removeAllListeners('window-move');
  ipcMain.removeAllListeners('window-get-position');
  ipcMain.removeAllListeners('window-toggle-top');

  ipcMain.on('window-minimize', () => {
    mainWindow.hide();
    if (tray) tray.setToolTip('ARIA – Click to show');
  });

  ipcMain.on('window-close', () => {
    mainWindow.hide();
  });

  ipcMain.on('window-move', (event, { x, y }) => {
    mainWindow.setPosition(Math.round(x), Math.round(y));
  });

  ipcMain.on('window-get-position', (event) => {
    event.returnValue = mainWindow.getPosition();
  });

  ipcMain.on('window-toggle-top', (event, value) => {
    mainWindow.setAlwaysOnTop(value);
  });

  // ✅ Open URLs in system default browser (Chrome)
  ipcMain.on('open-external', (event, url) => {
    shell.openExternal(url);
  });

  // ✅ Execute system commands (notepad, chrome, file operations)
  ipcMain.handle('execute-command', async (event, { cmd, args }) => {
    const { exec, spawn } = require('child_process');
    const fs = require('fs');
    const os = require('os');
    
    console.log(`⚡ Execute command: ${cmd}`, args);
    
    try {
      switch(cmd) {
        case 'notepad-open':
          // Open Notepad
          exec('notepad.exe', (err) => {
            if (err) console.error('Notepad error:', err);
            else console.log('✅ Notepad opened');
          });
          return { success: true, message: 'Notepad opened' };
        
        case 'notepad-write':
          // Open Notepad with AI-generated content
          const content = args.content || 'No content provided';
          const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, -5);
          const desktopPath = path.join(os.homedir(), 'Desktop');
          const filename = `Buddy-Notes-${timestamp}.txt`;
          const filePath = path.join(desktopPath, filename);
          
          // Write to Desktop file (persistent)
          fs.writeFileSync(filePath, content, 'utf-8');
          console.log(`✅ Content saved to: ${filePath}`);
          
          // Also open in Notepad
          exec(`notepad.exe "${filePath}"`, (err) => {
            if (err) console.error('Notepad error:', err);
            else console.log('✅ Notepad opened with AI-generated content');
          });
          return { success: true, message: `Notepad opened and saved to: ${filename}` };
        
        case 'chrome-open':
          // Open Chrome
          const chromeCmd = 'start chrome';
          exec(chromeCmd, { shell: true }, (err) => {
            if (err) console.error('Chrome error:', err);
            else console.log('✅ Chrome opened');
          });
          return { success: true, message: 'Chrome launched' };
        
        case 'file-create':
          // Create a file on Desktop
          const fileName = args.filename || `aria-${Date.now()}.txt`;
          const desktopFilePath = path.join(os.homedir(), 'Desktop', fileName);
          fs.writeFileSync(desktopFilePath, `Created by ARIA - ${new Date().toLocaleString()}\n\nYou asked about: ${fileName}`);
          
          console.log(`✅ File created: ${desktopFilePath}`);
          return { success: true, message: `File created: ${fileName}` };
        
        default:
          return { success: false, error: `Unknown command: ${cmd}` };
      }
    } catch(err) {
      console.error('❌ Command execution error:', err);
      return { success: false, error: err.message };
    }
  });

  mainWindow.on('closed', () => {
    mainWindow = null;
  });

  return mainWindow;
}

// ——— System Tray ———
function createTray() {
  const iconPath = path.join(__dirname, '..', 'assets', 'tray-icon.png');
  let trayIcon;
  try {
    trayIcon = nativeImage.createFromPath(iconPath);
    if (trayIcon.isEmpty()) throw new Error('empty');
  } catch {
    trayIcon = nativeImage.createEmpty();
  }

  tray = new Tray(trayIcon);
  tray.setToolTip('ARIA – AI Personal Agent');

  const contextMenu = Menu.buildFromTemplate([
    {
      label: '👁  Show ARIA',
      click: () => {
        if (mainWindow) { mainWindow.show(); mainWindow.focus(); }
      }
    },
    {
      label: '🔝  Always on Top',
      type: 'checkbox',
      checked: true,
      click: (item) => {
        if (mainWindow) mainWindow.setAlwaysOnTop(item.checked);
      }
    },
    { type: 'separator' },
    {
      label: '🔁  Restart ARIA',
      click: () => { app.relaunch(); app.exit(0); }
    },
    { type: 'separator' },
    {
      label: '❌  Quit',
      click: () => { app.quit(); }
    }
  ]);

  tray.setContextMenu(contextMenu);
  tray.on('click', () => {
    if (mainWindow) {
      mainWindow.isVisible() ? mainWindow.hide() : (mainWindow.show(), mainWindow.focus());
    }
  });
}

// ——— App Events ———
app.whenReady().then(() => {
  console.log('✓ Electron app ready\n');
  createWindow();
  createTray();
  console.log('╔════════════════════════════════════════╗');
  console.log('║  ✅ ARIA v2.0 FULLY OPERATIONAL      ║');
  console.log('╚════════════════════════════════════════╝\n');
  console.log('🎤 Voice Command System: ACTIVE');
  console.log('   Try saying things like:');
  console.log('   • "Open notepad"');
  console.log('   • "Open WhatsApp"');
  console.log('   • "Write a file called test"');
  console.log('   • "Search for python"');
  console.log('   • "Open Chrome and search github"\n');
  
  app.on('activate', () => { 
    console.log('→ App reactivated');
    if (!mainWindow) createWindow(); 
  });
});

app.on('window-all-closed', () => {
  console.log('\n📭 All windows closed');
  if (process.platform === 'darwin') app.quit();
});

app.on('before-quit', () => {
  if (tray) { tray.destroy(); tray = null; }
});

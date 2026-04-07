#!/usr/bin/env node

/* ==========================================
   ARIA v2.0 - ELECTRON LAUNCHER
   Starts the desktop application
   ========================================== */

const { spawn } = require('child_process');
const path = require('path');

console.log('\n╔════════════════════════════════════════╗');
console.log('║  🚀 ARIA v2.0 - ELECTRON LAUNCHER    ║');
console.log('╚════════════════════════════════════════╝\n');

console.log('📦 Starting ARIA Desktop Agent...\n');

const electronPath = path.join(__dirname, 'node_modules', '.bin', 'electron');
const mainPath = path.join(__dirname);

const electron = spawn('electron', [mainPath], {
  cwd: __dirname,
  stdio: 'inherit',
  shell: true
});

electron.on('error', (error) => {
  console.error('Error launching Electron:', error);
  process.exit(1);
});

electron.on('close', (code) => {
  console.log('\n✓ ARIA application closed');
  process.exit(code);
});

process.on('SIGTERM', () => {
  electron.kill();
});

process.on('SIGINT', () => {
  electron.kill();
});

#!/usr/bin/env node

/**
 * Test voice command execution
 * Run this to verify system commands work
 */

const { exec } = require('child_process');
const fs = require('fs');
const path = require('path');
const os = require('os');

async function test() {
  console.log('\n🧪 Testing System Command Execution\n');
  
  // Test 1: Direct exec test - Open Notepad
  console.log('Test 1: Testing direct exec to open Notepad...');
  exec('start notepad.exe', (error, stdout, stderr) => {
    if (error) {
      console.log('❌ Error:', error.message);
      console.log('stderr:', stderr);
    } else {
      console.log('✅ Notepad command executed!');
      console.log('stdout:', stdout);
    }
  });
  
  // Wait a bit
  await new Promise(r => setTimeout(r, 2000));
  
  // Test 2: Write a file
  console.log('\nTest 2: Writing a file to Documents...');
  try {
    const documentsPath = path.join(os.homedir(), 'Documents');
    const filePath = path.join(documentsPath, 'aria_test.txt');
    
    console.log('Documents path:', documentsPath);
    console.log('File path:', filePath);
    
    const content = 'This is a test file created by ARIA voice command system!\n\nLLMs are Large Language Models...';
    
    fs.writeFileSync(filePath, content, 'utf-8');
    console.log('✅ File written successfully to:', filePath);
    console.log('File size:', content.length, 'bytes');
  } catch (error) {
    console.log('❌ Error writing file:', error.message);
  }
  
  console.log('\n✅ Tests complete!\n');
}

test().catch(console.error);

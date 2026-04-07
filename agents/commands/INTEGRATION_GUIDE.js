/* ==========================================
   VOICE COMMAND SYSTEM - INTEGRATION GUIDE
   Complete guide for voice-to-action execution
   ==========================================
   
   THIS IS THE COMPLETE SYSTEM THAT MAKES ARIA
   DO WHATEVER YOU SAY!
*/

/*
═══════════════════════════════════════════════════════════════════
  ARCHITECTURE OVERVIEW
═══════════════════════════════════════════════════════════════════

Your Voice Input
       ↓
Microphone (Hardware)
       ↓
Speech Engine (Phase 8)
       ↓
Transcription → "Open WhatsApp"
       ↓
Voice Command System
       ├─ Parser → Identifies intent + target
       ├─ Integrator → Routes to executor
       └─ Executor → Performs the action
       ↓
System Action Performed
       ↓
Confirmation sent back to UI

═══════════════════════════════════════════════════════════════════
  KEY COMPONENTS
═══════════════════════════════════════════════════════════════════

1. CommandParser (command-parser.js)
   - Converts natural language to command objects
   - Recognizes 7 types of intents:
     * OPEN_APP: "Open notepad", "Launch Chrome"
     * OPEN_FILE: "Open my document", "Show test.txt"
     * WRITE_FILE: "Create file called notes", "Write to file"
     * READ_FILE: "Read my document"
     * EXECUTE_CMD: "Run ipconfig", "Execute command"
     * SEARCH: "Search for python"
     * CHAINED: "Open Chrome and search github"
   - Handles multiple commands in sequence

2. SystemExecutor (system-executor.js)
   - Executes parsed commands safely
   - Features:
     * Open 50+ apps (notepad, WhatsApp, Chrome, etc.)
     * Create/read/write files
     * Run PowerShell commands
     * Open URLs and search web
     * Execution history & statistics
   - Built-in safety checks (blocks dangerous commands)

3. CommandIntegrator (command-integrator.js)
   - Bridges parser and executor
   - Handles event emissions
   - Manages execution queue
   - Provides status and history

4. VoiceCommandSystem (voice-command-system.js)
   - Master orchestrator
   - Connects to speech engine
   - Event-driven architecture
   - Tracks statistics (execution time, success rate)
   - Provides status and command hints

5. ElectronCommandBridge (electron/command-bridge.js)
   - IPC bridge between Electron main and renderer
   - Exposes commands to JavaScript UI
   - Forwards voice command events to UI

═══════════════════════════════════════════════════════════════════
  SUPPORTED COMMANDS
═══════════════════════════════════════════════════════════════════

OPEN APPLICATIONS
─────────────────
"Open notepad"
"Launch WhatsApp"
"Start Chrome"
"Run Visual Studio Code"
"Open Spotify"
"Start PowerShell"

OPEN FILES
──────────
"Open my notebook"
"Show the file test.pdf"
"Open document called budget"
"Read my notes"

WRITE FILES
───────────
"Write a file called test"
"Create a file called notes with content hello world"
"Write to myfile the text add this line"
"Append to document the text add more"

READ FILES
──────────
"Read my document"
"Show the contents of notes"
"Display file called report.txt"

EXECUTE COMMANDS (PowerShell)
──────────────────────────────
"Execute command ipconfig"
"Run powershell get-process"
"In terminal echo hello"

SEARCH THE WEB
──────────────
"Search for python tutorial"
"Find machine learning articles"
"Look up Node.js documentation"

CHAINED COMMANDS (Multiple actions)
───────────────────────────────────
"Open Chrome and then search github"
"First open notepad, then write a file"
"Open calculator and then start timer"

═══════════════════════════════════════════════════════════════════
  HOW IT WORKS - STEP BY STEP
═══════════════════════════════════════════════════════════════════

EXAMPLE: "Open WhatsApp"

Step 1: Speech Recognition
  - User speaks: "Open WhatsApp"
  - Speech Engine (Phase 8) transcribes to text

Step 2: Parser Analysis
  - CommandParser analyzes: "Open WhatsApp"
  - Detects intent: OPEN_APP
  - Extracts target: "WhatsApp"
  - Looks up in appAliases: WhatsApp → WhatsApp.exe
  - Returns command object:
    {
      intent: 'open_app',
      confidence: 0.95,
      action: 'open',
      target: 'WhatsApp.exe',
      displayName: 'WhatsApp',
      parameters: { app: 'WhatsApp.exe' }
    }

Step 3: Execution
  - SystemExecutor receives command
  - Validates safety (no dangerous commands)
  - Executes: start WhatsApp.exe
  - Measures execution time

Step 4: Result
  - Returns success/failure status
  - Updates UI with result
  - Records in execution history

Step 5: Feedback
  - UI shows: "✓ Opened WhatsApp"
  - Updates statistics
  - Ready for next command

═══════════════════════════════════════════════════════════════════
  INTEGRATION WITH SPEECH ENGINE (Phase 8)
═══════════════════════════════════════════════════════════════════

The Voice Command System integrates at the "transcription complete" point:

Speech Engine Flow:
  Audio → WebSocket → Transcription → ✓ VOICE_COMMAND_SYSTEM ← 
                                       ↓
                                    Parser
                                       ↓
                                    Executor
                                       ↓
                                    Response

The speech engine calls:
  voiceCommandSystem.processTranscript(transcript)

And receives back:
  {
    success: true/false,
    message: "Action performed",
    type: "app_opened" | "file_written" | etc.
  }

═══════════════════════════════════════════════════════════════════
  ELECTRON IPC INTEGRATION
═══════════════════════════════════════════════════════════════════

The ElectronCommandBridge creates these IPC handlers:

FROM RENDERER (UI) → MAIN PROCESS:
─────────────────────────────────
ipcRenderer.invoke('voice-command-init')           → Initialize system
ipcRenderer.invoke('voice-command-execute', text)  → Execute command
ipcRenderer.invoke('voice-command-examples')       → Get examples
ipcRenderer.invoke('voice-command-status')         → Get status
ipcRenderer.invoke('voice-command-stats')          → Get statistics

FROM MAIN PROCESS → RENDERER (UI):
──────────────────────────────────
ipcRenderer.on('voice-processing-start', (data))   → Processing started
ipcRenderer.on('voice-command-success', (data))    → Command succeeded
ipcRenderer.on('voice-command-failed', (data))     → Command failed
ipcRenderer.on('voice-error', (data))              → Error occurred

═══════════════════════════════════════════════════════════════════
  USAGE EXAMPLES IN CODE
═══════════════════════════════════════════════════════════════════

BACKEND (Node.js):
──────────────────

// Initialize
const vcs = new VoiceCommandSystem({ verbose: true });
await vcs.initialize();

// Process voice command
const result = await vcs.processTranscript("Open WhatsApp");
console.log(result);
// Output: { success: true, message: "Opened WhatsApp", ... }

// Get status
const status = vcs.getStatus();
console.log(status.state); // 'idle', 'processing', 'complete'

// Get statistics
const stats = vcs.getStats();
console.log(stats.successRate); // "85.50%"

// Listen to events
vcs.on('voice-command-success', (data) => {
  console.log(`✓ Success: ${data.transcript}`);
});


FRONTEND (Renderer/UI):
──────────────────────

// Initialize voice command system
window.electronAPI.invoke('voice-command-init');

// When transcription is complete from speech engine:
const transcript = "Open notepad"; // from speech engine
const result = await window.electronAPI.invoke('voice-command-execute', transcript);

if (result.success) {
  console.log(`✓ ${result.message}`);
} else {
  console.log(`✗ ${result.error}`);
}

// Listen to voice command events
window.electronAPI.receive('voice-command-success', (data) => {
  updateUI(`✓ ${data.result.message}`);
});

═══════════════════════════════════════════════════════════════════
  COMMAND PARSER INTERNAL LOGIC
═══════════════════════════════════════════════════════════════════

The parser uses pattern matching to identify commands:

OPEN_APP Pattern:
  /^(open|launch|start|run)\s+(?:the\s+)?(.+?)(\s+for|$)/i
  
  Match: "Open Chrome" → verb: "open", target: "chrome"
  
  Then looks up in appAliases:
  appAliases = {
    'chrome': 'chrome.exe',
    'whatsapp': 'WhatsApp.exe',
    'notepad': 'notepad.exe',
    ... 50+ more
  }

WRITE_FILE Pattern:
  /^(?:write|create|make)\s+(?:a\s+)?(?:file|document)...
  
  Match: "Write a file called test with content hello"
  → filename: "test"
  → content: "hello"
  → append: false

EXECUTE_CMD Pattern:
  /^(?:execute|run|perform)\s+(?:this\s+)?(?:command|command:)\s+(.+?)$/i
  
  Match: "Execute command ipconfig"
  → command: "ipconfig"

═══════════════════════════════════════════════════════════════════
  SYSTEM EXECUTOR - SAFETY & CONSTRAINTS
═══════════════════════════════════════════════════════════════════

ALLOWED PATHS:
  - User home directory (~)
  - Desktop
  - Documents
  - C:\Users\manish\Desktop\Agent

DANGEROUS COMMANDS (BLOCKED):
  - 'del ' (delete)
  - 'rm '  (remove)
  - 'format'
  - 'mkfs' (make filesystem)
  - 'shutdown'
  - 'restart'

EXECUTION LIMITS:
  - Max 100 items in history
  - 30 second timeout per command
  - No parallel dangerous operations

═══════════════════════════════════════════════════════════════════
  EVENT FLOW DIAGRAM
═══════════════════════════════════════════════════════════════════

User speaks "Open WhatsApp"
         ↓
  [Speech Engine]
         ↓
  Transcription: "Open WhatsApp"
         ↓
  emit: 'voice-processing-start'
         ↓
  [CommandParser]
         ↓
  Parse using regex patterns
  Detect: OPEN_APP intent
  Target: WhatsApp.exe
         ↓
  emit: 'command-parsed'
         ↓
  [SystemExecutor]
         ↓
  Safety check ✓
  Execute: start WhatsApp.exe
         ↓
  Result: { success: true, ... }
         ↓
  Record in history
  Update stats
         ↓
  emit: 'voice-command-success'
         ↓
  Send to Electron IPC
         ↓
  Renderer receives: 'voice-command-success'
         ↓
  Update UI: ✓ Opened WhatsApp
         ↓
  Play confirmation sound (optional)

═══════════════════════════════════════════════════════════════════
  TESTING THE SYSTEM
═══════════════════════════════════════════════════════════════════

Run demos:

1. Full Demo (with actual command execution):
   node agents/commands/VOICE_COMMAND_EXAMPLES.js demo

2. Component Testing (parser & executor separately):
   node agents/commands/VOICE_COMMAND_EXAMPLES.js test

3. Interactive Mode (type commands manually):
   node agents/commands/VOICE_COMMAND_EXAMPLES.js interactive

═══════════════════════════════════════════════════════════════════
  FUTURE ENHANCEMENTS
═══════════════════════════════════════════════════════════════════

✨ Ideas to expand:

1. More App Aliases (50+ more applications)
2. Advanced File Management:
   - Directory navigation
   - File copying/moving
   - Batch operations

3. Web Automation:
   - Fill forms
   - Click buttons
   - Take screenshots

4. System Control:
   - Adjust volume
   - Change display brightness
   - Lock/shutdown computer

5. Context Awareness:
   - Remember previous commands
   - Learn user preferences
   - Multi-step workflows

6. Voice Feedback:
   - Text-to-speech confirmation
   - Spoken error messages
   - Audio cues

═══════════════════════════════════════════════════════════════════
  TROUBLESHOOTING
═══════════════════════════════════════════════════════════════════

Issue: "Command not recognized"
Solution: Check if intent confidence is too low (< 0.5)

Issue: "App didn't open"
Solution: Check if app is in appAliases or provide full path

Issue: "File not found"
Solution: Check if file exists in allowed paths (Desktop, Documents)

Issue: "Command blocked"
Solution: Command contains dangerous keywords (del, rm, shutdown)

Issue: "Permission denied"
Solution: Check if file path is outside allowed directories

═══════════════════════════════════════════════════════════════════
*/

/**
 * QUICK START
 * 
 * To use the Voice Command System:
 * 
 * 1. INITIALIZATION:
 *    const vcs = new VoiceCommandSystem({ verbose: true });
 *    await vcs.initialize();
 * 
 * 2. LISTEN TO TRANSCRIPTION:
 *    When speech engine transcribes voice to text, pass it here:
 *    const result = await vcs.processTranscript("Open notepad");
 * 
 * 3. HANDLE RESULT:
 *    if (result.success) {
 *      console.log(result.message);
 *    } else {
 *      console.log(result.error);
 *    }
 * 
 * 4. IN ELECTRON (FROM UI):
 *    const result = await window.electronAPI.invoke(
 *      'voice-command-execute',
 *      'Open Chrome'
 *    );
 * 
 * 5. LISTEN TO EVENTS:
 *    window.electronAPI.receive(
 *      'voice-command-success',
 *      (data) => updateUI(data)
 *    );
 */

module.exports = {
  guide: 'See inline comments for full documentation'
};

/* ==========================================
   FIREBASE & MEMORY INTEGRATION GUIDE
   Step-by-step setup and usage
   ========================================== */

console.log(`

╔════════════════════════════════════════════════════════════════╗
║        🧠 MEMORY SYSTEM UPGRADE - INTEGRATION GUIDE            ║
║         Firebase Long-Term + Short-Term Memory                  ║
╚════════════════════════════════════════════════════════════════╝


═══════════════════════════════════════════════════════════════════
🔥 STEP 1: SETUP FIREBASE PROJECT
═══════════════════════════════════════════════════════════════════

1. Go to https://console.firebase.google.com/
2. Click "Create Project"
   • Project name: "aria-ai-agent" (or your choice)
   • Google Analytics: Enable (optional)
3. Wait for project creation (1-2 minutes)

4. Enable Firestore Database:
   • In left menu → "Firestore Database"
   • Click "Create Database"
   • Start in production mode
   • Choose region closest to you (us-central1 recommended)

5. Enable Authentication:
   • In left menu → "Authentication"
   • Click "Get Started"
   • Enable "Email/Password" in Sign-in method

6. Get Your Config:
   • In left menu → "Project Settings" (gear icon)
   • Choose your app or create one
   • Copy the Firebase config object:

   const firebaseConfig = {
     apiKey: "xxx...",
     authDomain: "your-project.firebaseapp.com",
     projectId: "your-project-id",
     storageBucket: "your-project.appspot.com",
     messagingSenderId: "xxx...",
     appId: "xxx...",
     measurementId: "xxx..."
   };


═══════════════════════════════════════════════════════════════════
🔧 STEP 2: CONFIGURE IN ARIA
═══════════════════════════════════════════════════════════════════

You have 3 options to set Firebase config:

OPTION A: Environment Variables (Recommended)
─────────────────────────────────────────────
Create .env file in project root:

  FIREBASE_API_KEY=your_api_key
  FIREBASE_AUTH_DOMAIN=your-project.firebaseapp.com
  FIREBASE_PROJECT_ID=your-project-id
  FIREBASE_STORAGE_BUCKET=your-project.appspot.com
  FIREBASE_MESSAGING_SENDER_ID=xxx
  FIREBASE_APP_ID=xxx
  FIREBASE_MEASUREMENT_ID=xxx

Then load .env at app startup.


OPTION B: Direct in memory/firebase-config.js
──────────────────────────────────────────────
Edit memory/firebase-config.js and replace:

  const FIREBASE_CONFIG = {
    apiKey: "YOUR_ACTUAL_KEY",
    authDomain: "your-project.firebaseapp.com",
    // ... etc
  };


OPTION C: Runtime Configuration
────────────────────────────────
Initialize with config in your agent:

  const memoryManager = new MemoryManager();
  const firebaseConfig = {
    apiKey: "xxx...",
    authDomain: "...",
    // ... etc
  };
  await memoryManager.initialize(firebaseConfig);


═══════════════════════════════════════════════════════════════════
📱 STEP 3: ADD FIREBASE TO HTML
═══════════════════════════════════════════════════════════════════

Add these to index.html <head> section:

  <!-- Firebase SDK -->
  <script src="https://www.gstatic.com/firebasejs/10.0.0/firebase-app.js"></script>
  <script src="https://www.gstatic.com/firebasejs/10.0.0/firebase-firestore.js"></script>
  <script src="https://www.gstatic.com/firebasejs/10.0.0/firebase-auth.js"></script>
  <script src="https://www.gstatic.com/firebasejs/10.0.0/firebase-analytics.js"></script>

  <!-- Memory System Scripts -->
  <script src="memory/short-term-memory.js"></script>
  <script src="memory/long-term-memory.js"></script>
  <script src="memory/memory-manager.js"></script>
  <script src="memory/firebase-config.js"></script>


═══════════════════════════════════════════════════════════════════
💻 STEP 4: INITIALIZE IN YOUR AGENT
═══════════════════════════════════════════════════════════════════

In your agent.js or main initialization:

  // Create memory manager
  const memoryManager = new MemoryManager();

  // Initialize with Firebase config
  const firebaseConfig = {
    apiKey: "...",
    authDomain: "...",
    projectId: "...",
    storageBucket: "...",
    messagingSenderId: "...",
    appId: "...",
    measurementId: "..."
  };

  await memoryManager.initialize(firebaseConfig);

  // Set current user (after authentication)
  memoryManager.setUser('user-123', 'user@example.com');

  console.log('✅ Memory system initialized!');


═══════════════════════════════════════════════════════════════════
🎯 MEMORY MANAGER QUICK API
═══════════════════════════════════════════════════════════════════

SHORT-TERM MEMORY (Current Conversation)
─────────────────────────────────────────
  
  // Add message to conversation
  memoryManager.addMessage('user', 'Hello');
  memoryManager.addMessage('assistant', 'Hi there!');

  // Get conversation
  const conversation = memoryManager.getConversationHistory();
  console.log(conversation);
  // Output: [{ role: 'user', content: 'Hello' }, ...]

  // Get recent messages
  const recent = memoryManager.getRecentMessages(5);

  // Get as string for LLM context
  const contextStr = memoryManager.getConversationString();

  // Set topic
  memoryManager.setTopic('weather');


LONG-TERM MEMORY (Firebase Storage)
────────────────────────────────────

  // Save user preferences (stored in Firebase)
  await memoryManager.savePreference('favorite_color', 'blue');
  await memoryManager.savePreference('language', 'english');

  // Get preferences
  const color = await memoryManager.getPreference('favorite_color');
  const allPrefs = await memoryManager.getPreferences();

  // Save behavior pattern
  await memoryManager.saveBehavior({
    type: 'commandFreq',
    key: 'youtube',
    value: 15,
    frequency: 1
  });

  // Get behaviors
  const behaviors = await memoryManager.getBehaviors('commandFreq');

  // Archive current conversation to long-term
  await memoryManager.endSession();

  // Retrieve past conversations
  const pastConvs = await memoryManager.getPastConversations(10);

  // Search conversations
  const results = await memoryManager.searchConversations('weather');


FACTS & RECALL
──────────────

  // Extract facts from user input
  const extracted = await memoryManager.tryExtract("My name is John");
  // Output: { key: 'name', value: 'John', label: 'name' }

  // Recall facts from queries
  const recall = await memoryManager.tryRecall("What's my name?");
  // Output: "Your name is John!"


═══════════════════════════════════════════════════════════════════
📊 EXAMPLE: COMPLETE WORKFLOW
═══════════════════════════════════════════════════════════════════

\`\`\`javascript
// 1. Initialize
const memory = new MemoryManager();
await memory.initialize(firebaseConfig);
memory.setUser('user-123', 'user@example.com');

// 2. Start session
memory.startSession('user-123');

// 3. Add conversation
memory.addMessage('user', 'My name is Sarah and I like programming');

// Extract facts automatically
const fact = await memory.tryExtract('My name is Sarah');
// Saved to preferences!

// 4. Get context for AI system prompt
const context = await memory.getSystemContext();
// "User preferences: name: Sarah, ..."

// 5. Add assistant response
memory.addMessage('assistant', 'Nice to meet you, Sarah!');

// 6. End session (archive to Firebase)
await memory.endSession();

// 7. Later: Load past conversations
const conversations = await memory.getPastConversations(5);

// 8. Get stats
const stats = await memory.getMemoryStats();
console.log(stats);
// {
//   shortTerm: { totalMessages: 2, ... },
//   longTerm: { totalConversations: 5, totalBehaviors: 12, ... }
// }
\`\`\`


═══════════════════════════════════════════════════════════════════
🔒 FIRESTORE SECURITY RULES
═══════════════════════════════════════════════════════════════════

Paste this in Firestore → Rules:

\`\`\`javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    // Users can only read/write their own data
    match /users/{userId} {
      allow read, write: if request.auth.uid == userId;
      
      // Subcollections
      match /conversations/{document=**} {
        allow read, write: if request.auth.uid == userId;
      }
      match /preferences/{document=**} {
        allow read, write: if request.auth.uid == userId;
      }
      match /behaviors/{document=**} {
        allow read, write: if request.auth.uid == userId;
      }
    }
  }
}
\`\`\`


═══════════════════════════════════════════════════════════════════
⚠️ FIRESTORE LIMITS & COSTS
═══════════════════════════════════════════════════════════════════

Free Tier:
  • 1 GB storage
  • 50K reads/day
  • 20K writes/day
  • 20K deletes/day

Pricing (after free tier):
  • Reads: $0.06 per 100K
  • Writes: $0.18 per 100K
  • Deletes: $0.02 per 100K

Optimization Tips:
  1. Batch operations (use transactions)
  2. Cache locally when possible
  3. Use .where() for filtering (not client-side)
  4. Delete old conversations: await memory.cleanupOldConversations(30);


═══════════════════════════════════════════════════════════════════
🧪 TESTING YOUR SETUP
═══════════════════════════════════════════════════════════════════

Create test-memory.html:

\`\`\`html
<!DOCTYPE html>
<html>
<head>
  <!-- Firebase -->
  <script src="https://www.gstatic.com/firebasejs/10.0.0/firebase-app.js"></script>
  <script src="https://www.gstatic.com/firebasejs/10.0.0/firebase-firestore.js"></script>
  <script src="https://www.gstatic.com/firebasejs/10.0.0/firebase-auth.js"></script>

  <!-- Memory -->
  <script src="memory/short-term-memory.js"></script>
  <script src="memory/long-term-memory.js"></script>
  <script src="memory/memory-manager.js"></script>
</head>
<body>
  <h1>Memory Test</h1>
  <div id="output"></div>

  <script>
    const output = document.getElementById('output');

    async function test() {
      const memory = new MemoryManager();
      const config = {
        apiKey: "YOUR_API_KEY",
        authDomain: "your-project.firebaseapp.com",
        projectId: "your-project-id",
        storageBucket: "your-project.appspot.com",
        messagingSenderId: "xxx",
        appId: "xxx",
        measurementId: "xxx"
      };

      output.innerHTML += '<p>Initializing...</p>';
      await memory.initialize(config);
      memory.setUser('test-user');

      // Test short-term
      memory.addMessage('user', 'Hello');
      memory.addMessage('assistant', 'Hi!');

      output.innerHTML += '<p>✅ Memory initialized!</p>';
      output.innerHTML += '<p>Conversation: ' + JSON.stringify(memory.getConversationHistory()) + '</p>';

      // Test long-term
      await memory.savePreference('test', 'value');
      const pref = await memory.getPreference('test');
      output.innerHTML += '<p>✅ Preference saved: ' + pref + '</p>';
    }

    test().catch(e => {
      output.innerHTML += '<p>❌ Error: ' + e.message + '</p>';
    });
  </script>
</body>
</html>
\`\`\`

Open in browser and check console!


═══════════════════════════════════════════════════════════════════
📚 MEMORY FEATURES SUMMARY
═══════════════════════════════════════════════════════════════════

✅ SHORT-TERM MEMORY:
   • Stores current conversation (up to 100 messages)
   • Auto 1-hour timeout
   • Context stack for execution flow
   • Session IDs for tracking
   • Memory stats & diagnostics

✅ LONG-TERM MEMORY (Firebase):
   • Persistent user preferences
   • Past conversations (searchable)
   • Behavior patterns & trends
   • Auto-cleanup for old data
   • Full export capabilities

✅ UNIFIED API:
   • Single MemoryManager class
   • Works with/without Firebase
   • Fallback storage if offline
   • Easy fact extraction & recall
   • LLM context generation


═══════════════════════════════════════════════════════════════════
🚀 NEXT STEPS
═══════════════════════════════════════════════════════════════════

1. Create Firebase project (Step 1)
2. Configure in ARIA (Step 2-4)
3. Test the setup (Step 6)
4. Integrate into agent.js
5. Start archiving conversations!


═══════════════════════════════════════════════════════════════════

Questions? Check:
  • Firebase docs: https://firebase.google.com/docs
  • Firestore queries: https://firebase.google.com/docs/firestore/query-data
  • Authentication: https://firebase.google.com/docs/auth

`);

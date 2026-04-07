/* ==========================================
   INTEGRATION EXAMPLE
   How to use the new Memory System in ARIA
   ========================================== */

/**
 * EXAMPLE 1: Initialize in agent.js
 */
async function initializeARIAWithMemory() {
  // Firebase config from .env or directly
  const firebaseConfig = {
    apiKey: process.env.FIREBASE_API_KEY || "YOUR_API_KEY",
    authDomain: process.env.FIREBASE_AUTH_DOMAIN || "your-project.firebaseapp.com",
    projectId: process.env.FIREBASE_PROJECT_ID || "your-project-id",
    storageBucket: process.env.FIREBASE_STORAGE_BUCKET || "your-project.appspot.com",
    messagingSenderId: process.env.FIREBASE_MESSAGING_SENDER_ID || "YOUR_SENDER_ID",
    appId: process.env.FIREBASE_APP_ID || "YOUR_APP_ID",
    measurementId: process.env.FIREBASE_MEASUREMENT_ID || "YOUR_MEASUREMENT_ID"
  };

  // Initialize memory system
  const memoryInitialized = await initializeMemorySystem(firebaseConfig);
  
  if (memoryInitialized) {
    console.log('✅ Memory system ready');
    
    // Start new session
    const sessionId = startSession('current-user');
    console.log('Started session:', sessionId);
  } else {
    console.warn('Memory system may use fallback (offline) mode');
  }
}


/**
 * EXAMPLE 2: Process user message with memory
 */
async function processUserMessage(userText) {
  // Add to conversation
  addMessage('user', userText);

  // Extract facts (name, age, preferences, etc.)
  const extracted = await tryExtract(userText);
  if (extracted) {
    console.log(`📝 Learned: ${extracted.label} = ${extracted.value}`);
  }

  // Recall if user asks about their info
  const recalled = await tryRecall(userText);
  if (recalled) {
    return recalled;
  }

  // Get context for AI system prompt
  const context = await getSystemContext();
  
  // Now send to AI with enhanced context
  const aiResponse = await callGroqAPI(userText, context);
  
  // Store AI response
  addMessage('assistant', aiResponse);
  
  return aiResponse;
}


/**
 * EXAMPLE 3: Handle user authentication & load profile
 */
async function onUserSignIn(userId, email, name) {
  const memory = getMemory();
  if (!memory) return false;

  // Set user in memory
  memory.setUser(userId, email);

  // Load user profile from Firebase
  const profile = await memory.loadProfile();
  
  if (!profile) {
    // First time user - create profile
    await memory.saveProfile({
      name: name || 'Friend',
      email: email,
      preferences: {
        language: 'english',
        theme: 'dark'
      },
      settings: {
        notifications: true,
        soundEnabled: true
      }
    });
    console.log('✅ Created user profile');
  } else {
    console.log('✅ Loaded existing profile:', profile);
  }

  // Start new session
  startSession(userId);
}


/**
 * EXAMPLE 4: Track user behavior patterns
 */
async function trackUserBehavior(action, details) {
  const memory = getMemory();
  if (!memory) return;

  // Record behavior
  await memory.saveBehavior({
    type: 'user_action',
    key: action,
    value: details,
    frequency: 1,
    createdAt: new Date()
  });

  console.log(`📊 Tracked: ${action}`);
}


/**
 * EXAMPLE 5: Save user preferences over time
 */
async function updateUserPreferences(preferences) {
  const memory = getMemory();
  if (!memory) return;

  for (const [key, value] of Object.entries(preferences)) {
    await memory.savePreference(key, value);
  }

  console.log('✅ Updated preferences:', preferences);
}


/**
 * EXAMPLE 6: End session and archive conversation
 */
async function onSessionEnd() {
  // Archive current conversation to Firebase
  const archived = await endSession();
  
  if (archived) {
    console.log('✅ Conversation archived to Firebase');
  }

  // Get stats before reset
  const stats = await getMemoryStats();
  console.log('Session stats:', stats);
}


/**
 * EXAMPLE 7: Load and review past conversations
 */
async function reviewPastConversations() {
  const memory = getMemory();
  if (!memory) return;

  const conversations = await memory.getPastConversations(10);
  
  console.log(`Found ${conversations.length} past conversations:`);
  
  conversations.forEach(conv => {
    console.log(`
      Topic: ${conv.topic}
      Messages: ${conv.messageCount}
      Time: ${new Date(conv.endTime).toLocaleString()}
    `);
  });

  return conversations;
}


/**
 * EXAMPLE 8: Search conversations for specific topics
 */
async function searchTopicInHistory(topic) {
  const memory = getMemory();
  if (!memory) return [];

  const results = await memory.searchConversations(topic);
  
  console.log(`Found ${results.length} conversations about "${topic}"`);
  results.forEach(conv => {
    console.log(`- ${conv.topic}: ${conv.messageCount} messages`);
  });

  return results;
}


/**
 * EXAMPLE 9: Export all user data (for backup/migration)
 */
async function exportUserData() {
  const memory = getMemory();
  if (!memory) return null;

  const allData = await memory.exportAll();
  
  if (allData) {
    // Save to file (in Electron: use fs module)
    const filename = `aria-backup-${Date.now()}.json`;
    console.log(`Exporting to ${filename}`);
    
    // In Electron:
    // const fs = require('fs');
    // fs.writeFileSync(filename, JSON.stringify(allData, null, 2));
    
    return allData;
  }
}


/**
 * EXAMPLE 10: Show memory panel in UI
 */
async function showMemoryPanel() {
  // Render preferences in UI
  await renderMemoryPanel();

  // Also show stats
  const stats = await getMemoryStats();
  console.log('Memory stats:', stats);
}


/**
 * EXAMPLE 11: Integration in HTML (index.html)
 */
const HTML_INTEGRATION_EXAMPLE = `
<!DOCTYPE html>
<html>
<head>
  <!-- Firebase -->
  <script src="https://www.gstatic.com/firebasejs/10.0.0/firebase-app.js"></script>
  <script src="https://www.gstatic.com/firebasejs/10.0.0/firebase-firestore.js"></script>
  <script src="https://www.gstatic.com/firebasejs/10.0.0/firebase-auth.js"></script>

  <!-- Memory System -->
  <script src="memory/short-term-memory.js"></script>
  <script src="memory/long-term-memory.js"></script>
  <script src="memory/memory-manager.js"></script>
  <script src="memory/firebase-config.js"></script>
  <script src="memory/memory-v2.js"></script>
</head>
<body>
  <!-- Memory Panel -->
  <div id="memory-panel">
    <h3>My Memories</h3>
    <div id="memory-list"></div>
  </div>

  <script>
    // Initialize on page load
    window.addEventListener('load', async () => {
      await initializeARIAWithMemory();
      await showMemoryPanel();
    });
  </script>
</body>
</html>
`;


/**
 * EXAMPLE 12: Full conversation flow with memory
 */
async function fullConversationExample() {
  console.log('=== FULL CONVERSATION FLOW ===\n');

  // 1. User signs in
  await onUserSignIn('user-123', 'john@example.com', 'John');

  // 2. User says: "My name is John and I'm a developer"
  const response1 = await processUserMessage('My name is John and I\'m a developer');
  console.log('Response:', response1);

  // 3. User asks: "What do you remember about me?"
  const response2 = await processUserMessage('What do you remember about me?');
  console.log('Response:', response2);

  // 4. User asks: "Open YouTube"
  await trackUserBehavior('opened_youtube', { timestamp: Date.now() });

  // 5. Later: End session
  await onSessionEnd();

  // 6. Next day: Load past conversations
  await reviewPastConversations();
}


/**
 * EXAMPLE 13: Environment variables (.env file)
 */
const ENV_EXAMPLE = `
# Copy to .env file

FIREBASE_API_KEY=AIzaSyD...
FIREBASE_AUTH_DOMAIN=aria-ai.firebaseapp.com
FIREBASE_PROJECT_ID=aria-ai-12345
FIREBASE_STORAGE_BUCKET=aria-ai-12345.appspot.com
FIREBASE_MESSAGING_SENDER_ID=123456789
FIREBASE_APP_ID=1:123456789:web:abc123...
FIREBASE_MEASUREMENT_ID=G-ABC123

GROQ_API_KEY=gsk_...
`;


/**
 * QUICK START CHECKLIST
 */
console.log(`

╔════════════════════════════════════════════════════════════════╗
║            QUICK START CHECKLIST                               ║
╚════════════════════════════════════════════════════════════════╝

☐ 1. Create Firebase project
     https://console.firebase.google.com/

☐ 2. Copy Firebase config to .env file
     (See ENV_EXAMPLE above)

☐ 3. Add Firebase scripts to index.html

☐ 4. Copy memory/ folder to your project

☐ 5. In agent.js:
     await initializeARIAWithMemory();

☐ 6. Use memory functions:
     addMessage('user', 'Hello');
     await tryExtract(userText);
     await getPreference('name');

☐ 7. Archive conversation at session end:
     await endSession();


BENEFITS:
✅ User preferences remembered across sessions
✅ Past conversations searchable
✅ Behavior patterns tracked
✅ Facts extracted automatically
✅ Works offline (fallback storage)
✅ Full data export available


Need help? Check MEMORY_INTEGRATION_GUIDE.js

`);

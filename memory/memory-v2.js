/* ==========================================
   ARIA – Memory System (UPGRADED v2.0)
   Uses MemoryManager for persistent storage
   ========================================== */

// Global memory manager instance
let globalMemory = null;

/**
 * Initialize global memory system
 * Call this once at app startup
 */
async function initializeMemorySystem(firebaseConfig = null) {
  try {
    // Import MemoryManager
    const MemoryManager = window.MemoryManager || require('./memory/memory-manager.js');
    
    globalMemory = new MemoryManager();
    await globalMemory.initialize(firebaseConfig);
    
    console.log('✅ Memory system initialized');
    return true;
  } catch (error) {
    console.error('Memory initialization error:', error);
    return false;
  }
}

/**
 * Get global memory instance
 */
function getMemory() {
  if (!globalMemory) {
    console.warn('Memory not initialized. Call initializeMemorySystem first.');
    return null;
  }
  return globalMemory;
}

/**
 * Add message to conversation
 */
function addMessage(role, content, metadata = {}) {
  const memory = getMemory();
  if (!memory) return null;
  return memory.addMessage(role, content, metadata);
}

/**
 * Get conversation history
 */
function getConversationHistory() {
  const memory = getMemory();
  if (!memory) return [];
  return memory.getConversationHistory();
}

/**
 * Try extract facts from user input
 */
async function tryExtract(text) {
  const memory = getMemory();
  if (!memory) return null;
  return await memory.tryExtract(text);
}

/**
 * Try recall facts
 */
async function tryRecall(text) {
  const memory = getMemory();
  if (!memory) return null;
  return await memory.tryRecall(text);
}

/**
 * Save user preference
 */
async function savePreference(key, value) {
  const memory = getMemory();
  if (!memory) return false;
  return await memory.savePreference(key, value);
}

/**
 * Get user preference
 */
async function getPreference(key) {
  const memory = getMemory();
  if (!memory) return null;
  return await memory.getPreference(key);
}

/**
 * Get all preferences
 */
async function getPreferences() {
  const memory = getMemory();
  if (!memory) return {};
  return await memory.getPreferences();
}

/**
 * Get system context for AI prompt
 */
async function getSystemContext() {
  const memory = getMemory();
  if (!memory) return '';
  return await memory.getSystemContext();
}

/**
 * Start new session
 */
function startSession(userId = null) {
  const memory = getMemory();
  if (!memory) return null;
  return memory.startSession(userId);
}

/**
 * End session (archive to Firebase)
 */
async function endSession() {
  const memory = getMemory();
  if (!memory) return false;
  return await memory.endSession();
}

/**
 * Get session metadata
 */
function getSessionMetadata() {
  const memory = getMemory();
  if (!memory) return null;
  return memory.getSessionMetadata();
}

/**
 * Get past conversations
 */
async function getPastConversations(limit = 10) {
  const memory = getMemory();
  if (!memory) return [];
  return await memory.getPastConversations(limit);
}

/**
 * Search conversations
 */
async function searchConversations(query, limit = 20) {
  const memory = getMemory();
  if (!memory) return [];
  return await memory.searchConversations(query, limit);
}

/**
 * Get memory stats
 */
async function getMemoryStats() {
  const memory = getMemory();
  if (!memory) return null;
  return await memory.getMemoryStats();
}

/**
 * Render memory panel in UI
 */
async function renderMemoryPanel() {
  const list = document.getElementById('memory-list');
  if (!list) return;

  const memory = getMemory();
  if (!memory) {
    list.innerHTML = '<div style="color:red;">Memory not initialized</div>';
    return;
  }

  const prefs = await getPreferences();
  const entries = Object.entries(prefs);

  if (entries.length === 0) {
    list.innerHTML = '<div style="color:var(--text-secondary);font-size:12px;text-align:center;padding:20px 0;">No memories yet. Tell me about yourself!</div>';
    return;
  }

  list.innerHTML = entries.map(([k, v]) =>
    `<div class="memory-item">
      <span class="mem-key">${k}</span>
      <span>${v}</span>
    </div>`
  ).join('');
}

/**
 * Clear all memory
 */
async function clearMemory() {
  const memory = getMemory();
  if (!memory) return false;
  return await memory.clearAll();
}

// === Export for Node.js/modules ===
if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    initializeMemorySystem,
    getMemory,
    addMessage,
    getConversationHistory,
    tryExtract,
    tryRecall,
    savePreference,
    getPreference,
    getPreferences,
    getSystemContext,
    startSession,
    endSession,
    getSessionMetadata,
    getPastConversations,
    searchConversations,
    getMemoryStats,
    renderMemoryPanel,
    clearMemory
  };
}

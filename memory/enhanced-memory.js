/* ==========================================
   ARIA v2.0 – Enhanced Memory System
   Three-tier memory: Short-term + Long-term + Semantic
   ========================================== */

const EnhancedMemory = (() => {
  // SHORT-TERM: Current session context (in RAM)
  const shortTermMemory = {
    currentConversation: [],
    recentActions: [],
    activeContext: {},
    maxItems: 50,
  };

  // LONG-TERM: Persistent data (localStorage for now, upgrade to MongoDB)
  const LONG_TERM_KEY = 'aria_long_term_memory';
  const SEMANTIC_KEY = 'aria_semantic_memory';

  // ═══════════════════════════════════════════════════════════════════
  // SHORT-TERM MEMORY (Current Session)
  // ═══════════════════════════════════════════════════════════════════

  function addConversationEntry(role, content, timestamp = Date.now()) {
    shortTermMemory.currentConversation.push({
      role, // 'user' or 'assistant'
      content,
      timestamp,
    });

    // Keep only recent entries
    if (shortTermMemory.currentConversation.length > shortTermMemory.maxItems) {
      shortTermMemory.currentConversation.shift();
    }
  }

  function getConversationContext(messagesToInclude = 10) {
    return shortTermMemory.currentConversation
      .slice(-messagesToInclude)
      .map((msg) => `${msg.role}: ${msg.content}`)
      .join('\n');
  }

  function addAction(actionName, params, result, duration) {
    shortTermMemory.recentActions.push({
      action: actionName,
      params,
      result,
      duration,
      timestamp: Date.now(),
    });

    if (shortTermMemory.recentActions.length > 20) {
      shortTermMemory.recentActions.shift();
    }
  }

  function setContext(key, value) {
    shortTermMemory.activeContext[key] = {
      value,
      set: Date.now(),
    };
  }

  function getContext(key) {
    return shortTermMemory.activeContext[key]?.value;
  }

  function clearShortTerm() {
    shortTermMemory.currentConversation.length = 0;
    shortTermMemory.recentActions.length = 0;
    shortTermMemory.activeContext = {};
  }

  // ═══════════════════════════════════════════════════════════════════
  // LONG-TERM MEMORY (Persistent)
  // ═══════════════════════════════════════════════════════════════════

  function loadLongTerm() {
    try {
      const data = localStorage.getItem(LONG_TERM_KEY);
      return data ? JSON.parse(data) : {};
    } catch (e) {
      console.error('Error loading long-term memory:', e);
      return {};
    }
  }

  function saveLongTerm(data) {
    try {
      localStorage.setItem(LONG_TERM_KEY, JSON.stringify(data));
    } catch (e) {
      console.error('Error saving long-term memory:', e);
    }
  }

  function storeFact(category, key, value) {
    const data = loadLongTerm();
    if (!data[category]) data[category] = {};

    data[category][key] = {
      value,
      stored: Date.now(),
      accessed: Date.now(),
    };

    saveLongTerm(data);
  }

  function retrieveFact(category, key) {
    const data = loadLongTerm();
    const item = data[category]?.[key];

    if (item) {
      // Update last accessed
      item.accessed = Date.now();
      saveLongTerm(data);
      return item.value;
    }

    return null;
  }

  function getAllFacts(category) {
    const data = loadLongTerm();
    if (!data[category]) return {};

    return Object.fromEntries(
      Object.entries(data[category]).map(([k, v]) => [k, v.value])
    );
  }

  function getMemorySummary() {
    const longTerm = loadLongTerm();
    const categories = Object.keys(longTerm);
    const totalFacts = Object.values(longTerm).reduce(
      (sum, cat) => sum + Object.keys(cat).length,
      0
    );

    return {
      categories,
      totalFacts,
      shortTermActive: shortTermMemory.currentConversation.length,
      recentActions: shortTermMemory.recentActions.length,
    };
  }

  // ═══════════════════════════════════════════════════════════════════
  // SEMANTIC MEMORY (Vector-based, powered by embeddings)
  // ═══════════════════════════════════════════════════════════════════

  function storeSemanticMemory(content, metadata = {}) {
    const data = loadSemanticMemory();

    const entry = {
      id: Math.random().toString(36).substr(2, 9),
      content,
      metadata,
      stored: Date.now(),
      embedding: null, // Will be filled by embedder
    };

    data.push(entry);
    saveSemanticMemory(data);
    return entry.id;
  }

  function loadSemanticMemory() {
    try {
      const data = localStorage.getItem(SEMANTIC_KEY);
      return data ? JSON.parse(data) : [];
    } catch (e) {
      console.error('Error loading semantic memory:', e);
      return [];
    }
  }

  function saveSemanticMemory(data) {
    try {
      localStorage.setItem(SEMANTIC_KEY, JSON.stringify(data));
    } catch (e) {
      console.error('Error saving semantic memory:', e);
    }
  }

  function getRelevantMemories(query, topK = 5) {
    // TODO: Integrate with actual vector similarity search
    // For now, simple keyword matching
    const data = loadSemanticMemory();
    const keywords = query.toLowerCase().split(' ');

    const scored = data.map((entry) => {
      const score = keywords.filter((kw) =>
        entry.content.toLowerCase().includes(kw)
      ).length;
      return { ...entry, score };
    });

    return scored
      .filter((e) => e.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, topK)
      .map((e) => e.content);
  }

  // ═══════════════════════════════════════════════════════════════════
  // MEMORY CONSOLIDATION
  // ═══════════════════════════════════════════════════════════════════

  /**
   * Convert short-term memory into long-term facts
   * Called periodically to consolidate learning
   */
  function consolidateMemory() {
    const facts = {
      preferences: [],
      habits: [],
      knowledge: [],
    };

    // Extract preferences from recent actions
    shortTermMemory.recentActions.forEach((action) => {
      if (action.action.includes('setting') || action.action.includes('preference')) {
        facts.preferences.push(action);
      }
    });

    // Extract habits (repeated actions)
    const actionCounts = {};
    shortTermMemory.recentActions.forEach((action) => {
      actionCounts[action.action] = (actionCounts[action.action] || 0) + 1;
    });

    Object.entries(actionCounts)
      .filter(([_, count]) => count > 2)
      .forEach(([action, count]) => {
        facts.habits.push({ action, frequency: count });
      });

    // Store consolidated facts
    storeFact('consolidated', 'session_facts', facts);

    return facts;
  }

  // ═══════════════════════════════════════════════════════════════════
  // EXPORT API
  // ═══════════════════════════════════════════════════════════════════

  return {
    // Short-term
    addConversationEntry,
    getConversationContext,
    addAction,
    setContext,
    getContext,
    clearShortTerm,

    // Long-term
    storeFact,
    retrieveFact,
    getAllFacts,
    getMemorySummary,

    // Semantic
    storeSemanticMemory,
    getRelevantMemories,

    // Consolidation
    consolidateMemory,
  };
})();

console.log('✅ Enhanced Memory System Ready');

/* ==========================================
   ARIA v2.0 – RAG System Quick Reference
   API Cheat Sheet & Command Reference
   ========================================== */

/**
 * Quick reference for RAG system - all APIs at a glance
 * Print this or bookmark for quick lookup
 */

// ═══════════════════════════════════════════════════════════════
// RAG ENGINE API REFERENCE
// ═══════════════════════════════════════════════════════════════

const RAG_API_REFERENCE = `

╔═══════════════════════════════════════════════════════════════╗
║          ARIA v2.0 – RAG System Quick Reference              ║
║              All APIs & Methods at a Glance                   ║
╚═══════════════════════════════════════════════════════════════╝

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
📚 CORE OPERATIONS
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

1️⃣  LOAD DOCUMENT
━━━━━━━━━━━━━━━━━
Signature:
  async loadDocument(source, metadata = {})

Parameters:
  source (string)     - Text content or URL
  metadata (object)   - { title, type, author, etc }

Returns:
  {
    success: boolean,
    documentId: string,
    chunks: number,
    size: number,
    metadata: object
  }

Examples:
  // Plain text
  await RAGEngine.loadDocument(
    'Machine learning is...',
    { title: 'ML Basics' }
  );

  // From URL (when available)
  await RAGEngine.loadDocument(
    'https://example.com/article',
    { title: 'Article', type: 'web' }
  );

Common Patterns:
  • Load once on startup for static docs
  • Load on-demand for user uploads
  • Store metadata for source attribution


2️⃣  GENERATE EMBEDDINGS
━━━━━━━━━━━━━━━━━━━━━━
Signature:
  async generateEmbeddings()

Parameters:
  (none)

Returns:
  {
    success: boolean,
    chunks: number,
    duration: number  // milliseconds
  }

Examples:
  await RAGEngine.generateEmbeddings();
  // Returns: { success: true, chunks: 4, duration: 245 }

Notes:
  • Call after loading documents
  • Must be done before querying
  • Creates TF-IDF vectors (upgrades to real embeddings in Phase 4)


3️⃣  RETRIEVE RELEVANT
━━━━━━━━━━━━━━━━━━━━
Signature:
  async retrieveRelevant(query, topK = 3)

Parameters:
  query (string)      - Search query
  topK (number)       - Number of results [1-20]

Returns:
  Array of:
  {
    chunkId: string,
    documentId: string,
    content: string,
    score: number,  // 0-1 similarity
    metadata: object
  }

Examples:
  // Get top 3 results
  const results = await RAGEngine.retrieveRelevant(
    'What is machine learning?',
    3
  );

  // Get more results for broad queries
  const results = await RAGEngine.retrieveRelevant(
    'artificial intelligence overview',
    10
  );

Configuration:
  Default topK = 3   (recommended for most uses)
  Increase for: broad topics, low specificity
  Decrease for: specific factual questions


4️⃣  ANSWER QUESTION (QA PIPELINE)
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
Signature:
  async answerQuestion(question, options = {})

Parameters:
  question (string)   - The question to answer
  options (object)    - Configuration
    - top_results (number, default 3)
    - max_tokens (number, default 500)
    - include_sources (boolean, default true)

Returns:
  {
    success: boolean,
    question: string,
    answer: string,
    sources: [
      {
        documentId: string,
        chunkId: string,
        score: number,
        preview: string
      }
    ],
    chunksUsed: number,
    duration: number
  }

Examples:
  // Simple question
  const result = await RAGEngine.answerQuestion(
    'What is machine learning?'
  );

  // Custom configuration
  const result = await RAGEngine.answerQuestion(
    'Explain neural networks in detail',
    {
      top_results: 5,
      max_tokens: 1000,
      include_sources: true
    }
  );

  // Access the answer
  console.log(result.answer);
  console.log(result.sources);


━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
🔍 DATA RETRIEVAL
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

5️⃣  GET DOCUMENTS
━━━━━━━━━━━━━━━
Signature:
  getDocuments()

Returns:
  Array of:
  {
    id: string,
    title: string,
    type: string,
    chunks: number,
    size: number,
    created: string,
    metadata: object
  }

Usage:
  const docs = RAGEngine.getDocuments();
  console.log(docs);


6️⃣  GET CHUNKS
━━━━━━━━━━━
Signature:
  getChunks()

Returns:
  Array of:
  {
    id: string,
    documentId: string,
    content: string,
    embedding: Array,
    position: number,
    metadata: object
  }

Usage:
  const chunks = RAGEngine.getChunks();
  chunks.forEach(chunk => console.log(chunk.content));


7️⃣  GET STATS
━━━━━━━━━━
Signature:
  getStats()

Returns:
  {
    documents: number,
    chunks: number,
    totalSize: number,
    embeddingsReady: boolean,
    avgChunkSize: number,
    lastUpdated: string
  }

Usage:
  const stats = RAGEngine.getStats();
  console.log(\`Loaded \${stats.documents} documents\`);


━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
🛠️  MANAGEMENT OPERATIONS
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

8️⃣  CHUNK DOCUMENT
━━━━━━━━━━━━━━━
Signature:
  chunkDocument(document, chunkSize = 500, overlap = 50)

Parameters:
  document (string)   - Text to chunk
  chunkSize (number)  - Target chunk size
  overlap (number)    - Overlap between chunks

Returns:
  Array of chunk strings

Usage:
  const chunks = RAGEngine.chunkDocument(
    'Long document text...',
    400,  // Smaller chunks
    100   // More overlap
  );


9️⃣  CLEAR RAG (DELETE ALL)
━━━━━━━━━━━━━━━━━━━━━━
Signature:
  clearRag()

Returns:
  {
    success: boolean,
    documentsDeleted: number,
    message: string
  }

Usage:
  await RAGEngine.clearRag();
  console.log('Knowledge base cleared');

⚠️  WARNING: This cannot be undone!


━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
🔧 TOOL REGISTRY INTEGRATION
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

All RAG operations available as tools for planning engine:

🔹 rag_ask
   Tool ID: 'rag_ask'
   Input: { question: string, top_results?: number }
   Output: Q&A result

🔹 rag_load_document
   Tool ID: 'rag_load_document'
   Input: { source: string, metadata?: object }
   Output: Document loading result

🔹 rag_prepare
   Tool ID: 'rag_prepare'
   Input: {}
   Output: Embedding generation status

🔹 rag_documents
   Tool ID: 'rag_documents'
   Input: {}
   Output: List of loaded documents

🔹 rag_clear
   Tool ID: 'rag_clear'
   Input: {}
   Output: Clear operation result


Usage through ToolRegistry:
  const result = await ToolRegistry.execute('rag_ask', {
    question: 'What is in my documents?'
  });

Usage through PlanningEngine:
  const plan = await PlanningEngine.createPlan(
    'Answer: What is the key insight?'
  );
  // LLM will select rag_ask tool automatically


━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
📊 CONFIGURATION & TUNING
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

CHUNK SIZE (default: 500 chars)
  Small:   250-300  → More chunks, precise retrieval
  Medium:  400-600  → Balanced (recommended)
  Large:   800-1000 → Fewer chunks, broader context

CHUNK OVERLAP (default: 50 chars)
  Low:     0-25     → More isolated chunks
  Medium:  50-100   → Good context preservation
  High:    150+     → Maximum continuity

TOP-K RESULTS (default: 3)
  1-2     → Specific factual questions
  3-5     → Most queries (recommended)
  5-10    → Broad/complex questions
  10+     → Multi-document analysis

SIMILARITY THRESHOLD (tuning via score)
  0.9+    → Very high confidence
  0.7-0.9 → Good match
  0.5-0.7 → Possible match
  <0.5    → Poor match


━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
⚡ PERFORMANCE TIPS
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

✅ DO:
  • Load documents at startup when possible
  • Generate embeddings once after loading
  • Use appropriate chunk size for domain
  • Cache question results for common queries
  • Monitor memory usage with getStats()
  • Use topK=3-5 for most queries

❌ DON'T:
  • Load same document multiple times
  • Generate embeddings repeatedly
  • Use unreasonably small chunk sizes
  • Set topK > 10 without reason
  • Keep huge documents in memory
  • Ignore error responses


━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
🎯 COMMON RECIPES
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

Recipe 1: Load and Query
──────────────────────────
async function loadAndAnswer(text, question) {
  await RAGEngine.loadDocument(text);
  await RAGEngine.generateEmbeddings();
  return await RAGEngine.answerQuestion(question);
}


Recipe 2: Multi-Document Analysis
───────────────────────────────────
async function analyzeMultiple(docs, question) {
  for (const doc of docs) {
    await RAGEngine.loadDocument(doc.content, { 
      title: doc.title 
    });
  }
  await RAGEngine.generateEmbeddings();
  return await RAGEngine.answerQuestion(question, {
    top_results: 5
  });
}


Recipe 3: Quality Control
──────────────────────────
async function getRobustAnswer(question) {
  const results = await RAGEngine.retrieveRelevant(question, 5);
  
  // Check confidence
  const confident = results.every(r => r.score > 0.7);
  
  if (confident) {
    return await RAGEngine.answerQuestion(question);
  } else {
    return 'Need more specific information';
  }
}


━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
📈 INTEGRATION PATTERNS
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

Pattern 1: Direct Usage
  RAGEngine.answerQuestion() → Direct result

Pattern 2: Tool System
  ToolRegistry.execute('rag_ask') → Tool result

Pattern 3: Plan Execution
  PlanningEngine.createPlan() → Auto-uses RAG tools

Pattern 4: Agent Routing
  AgentDirector.executeWorkflow() → RAG Agent handles it

Pattern 5: ARIA Integration
  ARIA.processRequest() → Routes to appropriate system


━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
🐛 DEBUGGING COMMANDS
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

System State:
  RAG_DEBUG.printState()

Test Retrieval Quality:
  RAG_DEBUG.testRetrievalQuality()

Performance Benchmark:
  RAG_DEBUG.benchmark()

Check Tool Registration:
  RAG_DEBUG.checkTools()

Run Full Tests:
  RAG_QUICK_TEST()
  RAG_COMPREHENSIVE_TEST()

Troubleshooting:
  RAG_TROUBLESHOOT.diagnose()


━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
💡 BEST PRACTICES
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

1. STARTUP INITIALIZATION
   Load static documents once at app start
   Generate embeddings immediately
   Cache results in memory

2. DOCUMENT MANAGEMENT
   Use meaningful titles for source attribution
   Store metadata with each document
   Monitor memory usage
   Implement auto-cleanup for old docs

3. QUERY OPTIMIZATION
   Use specific language in questions
   Adjust topK based on query complexity
   Include domain context in questions
   Retry with expanded topK if needed

4. RESULT VALIDATION
   Check source scores for confidence
   Preview sources before returning
   Handle Low-confidence gracefully
   Provide attribution to users

5. PERFORMANCE MONITORING
   Log query times for analysis
   Track cache hit rates
   Monitor embedding quality
   Build performance dashboard


═══════════════════════════════════════════════════════════════════
QUICK START: 3-STEP SETUP
═══════════════════════════════════════════════════════════════════

Step 1: Load
  await RAGEngine.loadDocument('Your text here', { title: 'Doc' });

Step 2: Prepare
  await RAGEngine.generateEmbeddings();

Step 3: Query
  const answer = await RAGEngine.answerQuestion('Your question?');

That's it! 🎉

═══════════════════════════════════════════════════════════════════
`;

console.log(RAG_API_REFERENCE);

// ═══════════════════════════════════════════════════════════════
// PRINT REFERENCE CARD
// ═══════════════════════════════════════════════════════════════

window.PRINT_RAG_REFERENCE = function() {
  console.log(RAG_API_REFERENCE);
  return RAG_API_REFERENCE;
};

// ═══════════════════════════════════════════════════════════════
// EXPORT FOR COPY/PASTE
// ═══════════════════════════════════════════════════════════════

window.RAG_METHODS = {
  load: 'RAGEngine.loadDocument(source, metadata)',
  prepare: 'RAGEngine.generateEmbeddings()',
  retrieve: 'RAGEngine.retrieveRelevant(query, topK)',
  ask: 'RAGEngine.answerQuestion(question, options)',
  getDocs: 'RAGEngine.getDocuments()',
  getChunks: 'RAGEngine.getChunks()',
  getStats: 'RAGEngine.getStats()',
  clear: 'RAGEngine.clearRag()'
};

console.log('✅ RAG Quick Reference Loaded');
console.log('💡 Commands:');
console.log('  PRINT_RAG_REFERENCE()  - Show full reference');
console.log('  RAG_METHODS            - Quick method list');

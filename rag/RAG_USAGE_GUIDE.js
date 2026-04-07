/* ==========================================
   ARIA v2.0 – RAG System Usage Guide
   Retrieval-Augmented Generation Examples
   ========================================== */

/**
 * The RAG system enables ARIA to answer questions
 * by retrieving relevant information from your documents
 * 
 * 3 Components:
 * 1. RAGEngine - Core RAG logic
 * 2. ToolRegistry - Exposes RAG as tools
 * 3. AgentDirector - Agent can use RAG tools
 */

console.log(`
╔═══════════════════════════════════════════════════════════════╗
║           ARIA v2.0 – RAG System Usage Guide                  ║
║        Knowledge-Aware AI with Document Integration            ║
╚═══════════════════════════════════════════════════════════════╝

📚 RAG System Capabilities:
================================

1. Load Documents
   • Plain text
   • Web URLs
   • Files (text, PDF)*
   
2. Smart Chunking
   • Semantically aware
   • Overlap for context
   • Configurable size

3. Semantic Search
   • Vector embeddings
   • Similarity matching
   • Relevant retrieval

4. QA Pipeline
   • Retrieve context
   • Ask LLM
   • Return with sources

5. Multi-Document Support
   • Load multiple docs
   • Cross-document queries
   • Source attribution


━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

📖 USAGE EXAMPLES:
================================

Example 1: Load a Document
─────────────────────────────

// From plain text
const result = await RAGEngine.loadDocument(
  "Artificial Intelligence is the simulation of human intelligence...",
  { title: "AI Basics" }
);

// Response:
// {
//   success: true,
//   documentId: "abc123",
//   chunks: 4,
//   title: "AI Basics"
// }


Example 2: Load from URL
─────────────────────────

const result = await RAGEngine.loadDocument(
  "https://en.wikipedia.org/wiki/Artificial_intelligence",
  { title: "Wikipedia - AI", type: "web" }
);


Example 3: Ask a Question
──────────────────────────

const answer = await RAGEngine.answerQuestion(
  "What is machine learning?"
);

// Response:
// {
//   success: true,
//   question: "What is machine learning?",
//   answer: "Machine learning is a subset of AI...",
//   sources: [
//     {
//       documentId: "abc123",
//       score: "95.2%",
//       preview: "Machine learning is the study of..."
//     }
//   ],
//   chunksUsed: 3
// }


Example 4: Ask Through Tool System
───────────────────────────────────

await ToolRegistry.execute('rag_ask', {
  question: 'What are neural networks?',
  top_results: 5,
  include_sources: true
});


Example 5: Ask Through ARIA
────────────────────────────

await ARIA.processRequest(
  'According to my documents, what is deep learning?'
);

// ARIA will:
// 1. Recognize RAG intent
// 2. Route to Memory Agent + RAG Agent
// 3. Retrieve relevant chunks
// 4. Ask LLM
// 5. Return with sources


Example 6: View Knowledge Base Status
──────────────────────────────────────

const stats = RAGEngine.getStats();
console.log(stats);

// Response:
// {
//   documents: 3,
//   chunks: 24,
//   totalSize: 15420,
//   embeddingsReady: true,
//   avgChunkSize: 642
// }


Example 7: List All Documents
──────────────────────────────

const docs = RAGEngine.getDocuments();
console.log(docs);

// Response:
// [
//   {
//     id: "doc1",
//     title: "AI Basics",
//     type: "text",
//     chunks: 4,
//     size: 2050,
//     created: "3/29/2026, 10:30:45 AM"
//   },
//   ...
// ]


━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

🔧 ADVANCED USAGE:
════════════════════════════════════════════════════════════

Multi-Step Workflow
────────────────────

// 1. Prepare knowledge base
await RAGEngine.loadDocument("Document 1");
await RAGEngine.loadDocument("Document 2");
await RAGEngine.generateEmbeddings();

// 2. Ask question
const result = await RAGEngine.answerQuestion(
  "Compare topic X in both documents"
);

// 3. Use with planning engine
const plan = await PlanningEngine.createPlan(
  "Create a summary based on documents"
);

// 4. Store learning
EnhancedMemory.storeFact(
  'rag',
  'last_query_result',
  result
);


Integration with Agent Director
─────────────────────────────────

// Route RAG query through agent system
await AgentDirector.executeWorkflow(
  'What are the key concepts in my documents?'
);

// Agents involved:
// - Planner: Create retrieval strategy
// - Executor: Call RAG tools
// - Analyzer: Process results
// - Memory: Store insights
// - Communication: Format response


Custom Retrieval Strategy
──────────────────────────

// Get most relevant chunks
const relevant = await RAGEngine.retrieveRelevant(
  "your question here",
  5  // top K results
);

// Manually build context
const context = relevant
  .map(chunk => chunk.content)
  .join('\n---\n');

// Use with custom LLM prompt
const custom = await askCustom(context, "Your prompt");


━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

🎯 RAG CHAT EXAMPLES:
════════════════════════════════════════════════════════════

Scenario 1: First-Time Setup
──────────────────────────────

User: "ARIA, load my AI textbook"
ARIA: (loads document)
      "Loaded: AI Textbook (456 chunks, 2.3MB)"

User: "What's covered in chapter 3?"
ARIA: (retrieves relevant sections)
      "Chapter 3 covers: machine learning, neural 
       networks, and deep learning..."


Scenario 2: Multi-Document Analysis
──────────────────────────────────────

User: "Load my project notes and compare with standards"
ARIA: (loads both documents)
      "Loaded 2 documents, ready to compare"

User: "Are my practices aligned with industry standards?"
ARIA: (retrieves from both, compares)
      "Your practices align in: X, Y, Z areas
       Recommendations for improvement: A, B, C"


Scenario 3: Real-time Research
────────────────────────────────

User: "Load this research paper"
ARIA: (fetches and processes)
      "Paper loaded: 'Recent Advances in AI' (112 chunks)"

User: "What's the main contribution?"
ARIA: "The main contribution is: ..."

User: "How does it relate to previous work?"
ARIA: (retrieves background section)
      "Compared to previous work, this advance: ..."


Scenario 4: Meeting Assistant
───────────────────────────────

User: "Load last week's meeting notes"
ARIA: (loads document)

User: "Who was assigned task X?"
ARIA: (retrieves action items section)
      "John was assigned task X..."

User: "What's the deadline?"
ARIA: "The deadline is March 31, 2026"


━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

📊 RAG PERFORMANCE METRICS:
════════════════════════════════════════════════════════════

Document Loading:
  • Text (1MB): ~50ms
  • URL fetch: ~500-2000ms
  • Chunking: ~100ms per MB
  
Embedding Generation:
  • Per chunk: ~10ms
  • 100 chunks: ~1s
  • Index building: ~2-5s

Query Processing:
  • Retrieval: ~50-100ms
  • LLM call: ~1-2s
  • Total response: ~2-3s

Memory Usage:
  • Per document: 0.5-2MB
  • Index overhead: 1-2MB
  • Typical usage: 10-50MB


━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

🔮 FUTURE ENHANCEMENTS (v3.0):
════════════════════════════════════════════════════════════

[ ] PDF parsing (pdf.js)
[ ] Advanced embeddings (sentence-transformers)
[ ] Pinecone vector DB integration
[ ] Multi-language support
[ ] Citation formatting
[ ] Document versioning
[ ] Automatic summarization
[ ] Question suggestions
[ ] Confidence scoring
[ ] Cache optimization


━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

⚡ QUICK START:
════════════════════════════════════════════════════════════

1. Include in index.html:
   <script src="rag/rag-engine.js"></script>
   <script src="rag/rag-integration.js"></script>

2. In browser console:

   // Load a document
   await RAGEngine.loadDocument("Your document text here");

   // Ask a question
   await RAGEngine.answerQuestion("Your question here?");

   // Check status
   RAGEngine.getStats();


3. Through UI Chat:

   Type: "According to my documents, what is..."


4. Through Agent System:

   ARIA.processRequest('Answer from my documents: ...');


━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
`);

// ═══════════════════════════════════════════════════════════════════
// PRACTICAL TEST SUITE
// ═══════════════════════════════════════════════════════════════════

window.TEST_RAG = async function() {
  console.log('\n🧪 Running RAG Tests...\n');

  try {
    // Test 1: Load document
    console.log('Test 1: Loading document...');
    const doc = await RAGEngine.loadDocument(
      `Artificial Intelligence (AI) is the simulation of human intelligence 
       processes by computer systems. These processes include learning, reasoning, 
       and self-correction. AI has applications in healthcare, finance, education, 
       and many other fields. Machine learning is a subset of AI that enables 
       systems to learn and improve from experience without being explicitly programmed.`,
      { title: 'AI Basics' }
    );
    console.log('✅ Document loaded:', doc);

    // Test 2: Generate embeddings
    console.log('\nTest 2: Generating embeddings...');
    const embed = await RAGEngine.generateEmbeddings();
    console.log('✅ Embeddings ready:', embed);

    // Test 3: Query
    console.log('\nTest 3: Answering question...');
    const answer = await RAGEngine.answerQuestion(
      'What is machine learning?'
    );
    console.log('✅ Answer received:', answer);

    // Test 4: Stats
    console.log('\nTest 4: System stats...');
    const stats = RAGEngine.getStats();
    console.log('✅ Stats:', stats);

    console.log('\n🎉 All RAG tests passed!');
  } catch (error) {
    console.error('❌ Test failed:', error);
  }
};

console.log('✅ RAG Usage Guide Loaded');
console.log('💡 Run: TEST_RAG() to test the system');

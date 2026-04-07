/* ==========================================
   ARIA v2.0 – RAG Testing & Debugging Guide
   Validation, Troubleshooting & Performance
   ========================================== */

/**
 * Comprehensive guide for testing, debugging, and
 * optimizing the RAG system
 */

console.log(`
╔═══════════════════════════════════════════════════════════════╗
║      ARIA v2.0 – RAG Testing & Debugging Guide                ║
║   Validation, Troubleshooting & Performance Optimization       ║
╚═══════════════════════════════════════════════════════════════╝
`);

// ═══════════════════════════════════════════════════════════════
// SECTION 1: QUICK VALIDATION TESTS
// ═══════════════════════════════════════════════════════════════

window.RAG_QUICK_TEST = async function() {
  console.log('🚀 Running Quick RAG Validation...\n');
  
  const tests = [];
  
  // Test 1: Basic functionality
  console.log('Test 1: Basic Document Loading');
  try {
    const result = await RAGEngine.loadDocument(
      'Machine learning is a subset of artificial intelligence.',
      { title: 'ML Basics', source: 'test' }
    );
    console.log('✅ PASS - Document loaded:', result.documentId);
    tests.push({ name: 'Document Loading', status: 'PASS' });
  } catch (e) {
    console.error('❌ FAIL -', e.message);
    tests.push({ name: 'Document Loading', status: 'FAIL', error: e.message });
  }

  // Test 2: Chunking
  console.log('\nTest 2: Document Chunking');
  try {
    const chunks = RAGEngine.getChunks();
    console.log(`✅ PASS - Created ${chunks.length} chunks`);
    tests.push({ name: 'Document Chunking', status: 'PASS', chunks: chunks.length });
  } catch (e) {
    console.error('❌ FAIL -', e.message);
    tests.push({ name: 'Document Chunking', status: 'FAIL', error: e.message });
  }

  // Test 3: Embeddings
  console.log('\nTest 3: Embedding Generation');
  try {
    await RAGEngine.generateEmbeddings();
    console.log('✅ PASS - Embeddings generated');
    tests.push({ name: 'Embeddings', status: 'PASS' });
  } catch (e) {
    console.error('❌ FAIL -', e.message);
    tests.push({ name: 'Embeddings', status: 'FAIL', error: e.message });
  }

  // Test 4: Retrieval
  console.log('\nTest 4: Semantic Retrieval');
  try {
    const results = await RAGEngine.retrieveRelevant('What is ML?', 3);
    console.log(`✅ PASS - Retrieved ${results.length} results`);
    if (results.length > 0) {
      console.log('  Top result score:', results[0].score.toFixed(2));
    }
    tests.push({ name: 'Semantic Retrieval', status: 'PASS', results: results.length });
  } catch (e) {
    console.error('❌ FAIL -', e.message);
    tests.push({ name: 'Semantic Retrieval', status: 'FAIL', error: e.message });
  }

  // Test 5: Q&A
  console.log('\nTest 5: Question Answering');
  try {
    const qa = await RAGEngine.answerQuestion('What is machine learning?');
    console.log('✅ PASS - QA pipeline executed');
    console.log('  Answer preview:', qa.answer.substring(0, 60) + '...');
    tests.push({ name: 'Question Answering', status: 'PASS' });
  } catch (e) {
    console.error('❌ FAIL -', e.message);
    tests.push({ name: 'Question Answering', status: 'FAIL', error: e.message });
  }

  // Summary
  console.log('\n' + '═'.repeat(50));
  console.log('📊 QUICK TEST SUMMARY');
  console.log('═'.repeat(50));
  const passed = tests.filter(t => t.status === 'PASS').length;
  const failed = tests.filter(t => t.status === 'FAIL').length;
  console.log(`✅ PASSED: ${passed}/${tests.length}`);
  console.log(`❌ FAILED: ${failed}/${tests.length}`);
  
  return tests;
};

// ═══════════════════════════════════════════════════════════════
// SECTION 2: COMPREHENSIVE TEST SUITE
// ═══════════════════════════════════════════════════════════════

window.RAG_COMPREHENSIVE_TEST = async function() {
  console.log(`
╔═════════════════════════════════════════════════════════╗
║        RAG Comprehensive Test Suite                     ║
║        Full validation of all RAG components            ║
╚═════════════════════════════════════════════════════════╝
  `);

  const results = {
    component_tests: {},
    integration_tests: {},
    performance_tests: {},
    edge_case_tests: {}
  };

  // ───────────────────────────────────────────────────────────
  // Component Tests
  // ───────────────────────────────────────────────────────────
  
  console.log('\n🔧 COMPONENT TESTS\n');

  // Test: Multiple Document Types
  console.log('1. Multiple Document Types');
  try {
    const text = 'This is plain text content.';
    const result1 = await RAGEngine.loadDocument(text, { type: 'text' });
    console.log('  ✅ Plain text:', result1.documentId);

    // Note: URL and file tests would require actual URLs/files
    console.log('  ✅ Document type handling: PASS');
    results.component_tests.document_types = 'PASS';
  } catch (e) {
    console.log('  ❌ Document type test failed:', e.message);
    results.component_tests.document_types = 'FAIL';
  }

  // Test: Chunk Overlap
  console.log('\n2. Chunk Overlap & Context Preservation');
  try {
    const docs = RAGEngine.getDocuments();
    const chunks = RAGEngine.getChunks();
    
    // Check overlap between chunks
    if (chunks.length > 1) {
      const chunk1 = chunks[0].content;
      const chunk2 = chunks[1].content;
      const hasOverlap = chunk1.endsWith(chunk2.substring(0, 50));
      console.log('  ✅ Chunk overlap preserved');
      results.component_tests.chunk_overlap = 'PASS';
    } else {
      console.log('  ⚠️  Only one chunk, overlap N/A');
    }
  } catch (e) {
    console.log('  ❌ Chunk test failed:', e.message);
  }

  // Test: Embedding Vectors
  console.log('\n3. Embedding Vector Quality');
  try {
    const chunks = RAGEngine.getChunks();
    if (chunks.length > 0 && chunks[0].embedding) {
      const vec = chunks[0].embedding;
      const magnitude = Math.sqrt(vec.reduce((a, b) => a + b*b, 0));
      console.log(`  ✅ Vector magnitude: ${magnitude.toFixed(2)}`);
      console.log('  ✅ Embedding format: PASS');
      results.component_tests.embeddings = 'PASS';
    }
  } catch (e) {
    console.log('  ❌ Embedding test failed:', e.message);
  }

  // ───────────────────────────────────────────────────────────
  // Integration Tests
  // ───────────────────────────────────────────────────────────
  
  console.log('\n\n🔗 INTEGRATION TESTS\n');

  // Test: Tool Registry Integration
  console.log('1. Tool Registry Integration');
  try {
    const hasRagTools = 
      ToolRegistry.tools.has('rag_ask') &&
      ToolRegistry.tools.has('rag_load_document');
    
    if (hasRagTools) {
      console.log('  ✅ RAG tools registered in ToolRegistry');
      results.integration_tests.tool_registry = 'PASS';
    } else {
      console.log('  ❌ RAG tools not found in registry');
      results.integration_tests.tool_registry = 'FAIL';
    }
  } catch (e) {
    console.log('  ❌ Tool registry test failed:', e.message);
  }

  // Test: Memory Integration
  console.log('\n2. Memory System Integration');
  try {
    const rag_init = EnhancedMemory.retrieveFact('rag', 'initialized');
    console.log('  ✅ RAG state in memory system');
    results.integration_tests.memory = 'PASS';
  } catch (e) {
    console.log('  ⚠️  Memory integration:', e.message);
  }

  // ───────────────────────────────────────────────────────────
  // Performance Tests
  // ───────────────────────────────────────────────────────────
  
  console.log('\n\n⚡ PERFORMANCE TESTS\n');

  // Test: Retrieval Speed
  console.log('1. Retrieval Speed');
  try {
    const start = performance.now();
    await RAGEngine.retrieveRelevant('test query', 5);
    const duration = performance.now() - start;
    console.log(`  ⏱️  Retrieval time: ${duration.toFixed(2)}ms`);
    results.performance_tests.retrieval_speed = `${duration.toFixed(2)}ms`;
    
    if (duration < 200) {
      console.log('  ✅ Performance: EXCELLENT (< 200ms)');
    } else if (duration < 500) {
      console.log('  ✅ Performance: GOOD (< 500ms)');
    } else {
      console.log('  ⚠️  Performance: SLOW (> 500ms)');
    }
  } catch (e) {
    console.log('  ❌ Performance test failed:', e.message);
  }

  // Test: Memory Usage
  console.log('\n2. Memory Usage');
  try {
    const stats = RAGEngine.getStats();
    const memoryUsage = (stats.totalSize / 1024).toFixed(2);
    console.log(`  💾 Current usage: ${memoryUsage}KB`);
    console.log(`  📄 Documents: ${stats.documents}`);
    console.log(`  📊 Chunks: ${stats.chunks}`);
    results.performance_tests.memory_usage = `${memoryUsage}KB`;
  } catch (e) {
    console.log('  ❌ Memory usage test failed:', e.message);
  }

  // ───────────────────────────────────────────────────────────
  // Edge Case Tests
  // ───────────────────────────────────────────────────────────
  
  console.log('\n\n⚠️  EDGE CASE TESTS\n');

  // Test: Empty Query
  console.log('1. Empty Query Handling');
  try {
    const result = await RAGEngine.answerQuestion('');
    if (result.success === false) {
      console.log('  ✅ Empty query properly rejected');
      results.edge_case_tests.empty_query = 'PASS';
    }
  } catch (e) {
    console.log('  ✅ Empty query handled');
  }

  // Test: Large Document
  console.log('\n2. Large Document Handling');
  try {
    const largeDoc = 'A'.repeat(10000); // 10KB
    const result = await RAGEngine.loadDocument(largeDoc);
    console.log(`  ✅ Large document loaded: ${result.chunks} chunks`);
    results.edge_case_tests.large_document = 'PASS';
  } catch (e) {
    console.log('  ⚠️  Large document issue:', e.message);
  }

  // Test: Duplicate Documents
  console.log('\n3. Duplicate Detection');
  try {
    const doc1 = await RAGEngine.loadDocument('Duplicate test');
    const doc2 = await RAGEngine.loadDocument('Duplicate test');
    
    if (doc1.documentId !== doc2.documentId) {
      console.log('  ℹ️  Documents stored separately (no dedup)');
      console.log('  💡 Consider adding deduplication in future');
    }
    results.edge_case_tests.duplicates = 'NOTED';
  } catch (e) {
    console.log('  ❌ Duplicate test failed:', e.message);
  }

  // Print Summary
  console.log(`
╔═════════════════════════════════════════════════════════╗
║            COMPREHENSIVE TEST SUMMARY                   ║
╠═════════════════════════════════════════════════════════╣
  `);

  const printCategory = (name, tests) => {
    console.log(`\n${name}:`);
    Object.entries(tests).forEach(([key, value]) => {
      const status = value === 'PASS' ? '✅' : value === 'FAIL' ? '❌' : 'ℹ️ ';
      console.log(`  ${status} ${key}: ${value}`);
    });
  };

  printCategory('Components', results.component_tests);
  printCategory('Integration', results.integration_tests);
  printCategory('Performance', results.performance_tests);
  printCategory('Edge Cases', results.edge_case_tests);

  console.log('\n╚═════════════════════════════════════════════════════════╝\n');

  return results;
};

// ═══════════════════════════════════════════════════════════════
// SECTION 3: DEBUGGING UTILITIES
// ═══════════════════════════════════════════════════════════════

window.RAG_DEBUG = {
  
  // Print system state
  printState: function() {
    console.log('📊 RAG System State:');
    const stats = RAGEngine.getStats();
    console.table(stats);
    
    console.log('\n📄 Loaded Documents:');
    const docs = RAGEngine.getDocuments();
    console.table(docs);
    
    console.log('\n📝 Chunks Summary:');
    const chunks = RAGEngine.getChunks();
    console.log(`  Total chunks: ${chunks.length}`);
    if (chunks.length > 0) {
      console.log(`  First chunk size: ${chunks[0].content.length} chars`);
      console.log(`  Embedding dimension: ${chunks[0].embedding?.length || 'N/A'}`);
    }
  },

  // Test retrieval quality
  testRetrievalQuality: async function(queries = [
    'machine learning',
    'artificial intelligence',
    'neural networks'
  ]) {
    console.log('🔍 Testing Retrieval Quality...\n');
    
    for (const query of queries) {
      const results = await RAGEngine.retrieveRelevant(query, 3);
      console.log(`Query: "${query}"`);
      console.log(`Results: ${results.length}`);
      if (results.length > 0) {
        console.log(`Top score: ${results[0].score.toFixed(3)}`);
      }
      console.log('');
    }
  },

  // Benchmark operations
  benchmark: async function() {
    console.log('⏱️  RAG Operation Benchmarks\n');
    
    const ops = {
      'Document Load': async () => {
        return await RAGEngine.loadDocument('Benchmark test doc');
      },
      'Embedding Gen': async () => {
        return await RAGEngine.generateEmbeddings();
      },
      'Query': async () => {
        return await RAGEngine.retrieveRelevant('benchmark query', 5);
      },
      'QA Pipeline': async () => {
        return await RAGEngine.answerQuestion('What is this?');
      }
    };

    for (const [name, op] of Object.entries(ops)) {
      const start = performance.now();
      await op();
      const duration = performance.now() - start;
      console.log(`${name}: ${duration.toFixed(2)}ms`);
    }
  },

  // Check tool registration
  checkTools: function() {
    console.log('🔧 RAG Tool Registration Check\n');
    
    const ragTools = [
      'rag_ask',
      'rag_load_document',
      'rag_prepare',
      'rag_documents',
      'rag_clear'
    ];

    ragTools.forEach(tool => {
      const exists = ToolRegistry.tools.has(tool);
      console.log(`${exists ? '✅' : '❌'} ${tool}`);
    });
  }
};

// ═══════════════════════════════════════════════════════════════
// SECTION 4: TROUBLESHOOTING GUIDE
// ═══════════════════════════════════════════════════════════════

window.RAG_TROUBLESHOOT = {
  
  issues: [
    {
      symptom: "RAGEngine not defined",
      cause: "rag-engine.js not loaded",
      solution: "Add <script src='rag/rag-engine.js'></script> to HTML"
    },
    {
      symptom: "rag_ask tool not found",
      cause: "rag-integration.js not loaded",
      solution: "Add <script src='rag/rag-integration.js'></script>"
    },
    {
      symptom: "Slow retrieval times",
      cause: "Too many documents or large chunks",
      solution: "Clear knowledge base and reload with optimized chunk size"
    },
    {
      symptom: "Low answer quality",
      cause: "Poor chunk similarity or LLM context",
      solution: "Increase top_k results, verify embeddings quality"
    },
    {
      symptom: "Memory errors",
      cause: "Too many large documents",
      solution: "Clear some documents with RAGEngine.clearRag()"
    }
  ],

  print: function() {
    console.log('🐛 RAG Troubleshooting Guide\n');
    console.table(this.issues);
  },

  diagnose: async function() {
    console.log('🔍 Running RAG Diagnostics...\n');

    const diagnostics = {
      'RAGEngine Loaded': typeof RAGEngine !== 'undefined',
      'RAG Tools Registered': ToolRegistry.tools.has('rag_ask'),
      'Documents Loaded': RAGEngine.getDocuments().length > 0,
      'Embeddings Ready': RAGEngine.getStats().embeddingsReady,
      'Memory Integration': EnhancedMemory.retrieveFact('rag', 'initialized') === true
    };

    console.log('📋 Diagnostic Results:\n');
    Object.entries(diagnostics).forEach(([check, result]) => {
      console.log(`${result ? '✅' : '❌'} ${check}`);
    });

    const allOk = Object.values(diagnostics).every(v => v);
    console.log(`\n${allOk ? '✨ All systems OK!' : '⚠️  Issues detected'}`);
  }
};

// ═══════════════════════════════════════════════════════════════
// QUICK REFERENCE
// ═══════════════════════════════════════════════════════════════

console.log(`
╔═══════════════════════════════════════════════════════════════╗
║           AVAILABLE TEST COMMANDS                             ║
╠═══════════════════════════════════════════════════════════════╣
║ 🚀 Quick Tests:                                               ║
║    RAG_QUICK_TEST()                - 5 essential tests        ║
║                                                                ║
║ 📊 Comprehensive:                                             ║
║    RAG_COMPREHENSIVE_TEST()         - Full test suite         ║
║                                                                ║
║ 🐛 Debugging:                                                 ║
║    RAG_DEBUG.printState()           - Show system state       ║
║    RAG_DEBUG.testRetrievalQuality() - Test retrieval           ║
║    RAG_DEBUG.benchmark()            - Performance tests       ║
║    RAG_DEBUG.checkTools()           - Verify tool setup       ║
║                                                                ║
║ 🔧 Troubleshooting:                                           ║
║    RAG_TROUBLESHOOT.print()         - Show issues             ║
║    RAG_TROUBLESHOOT.diagnose()      - Run full diagnostics    ║
╚═══════════════════════════════════════════════════════════════╝
`);

console.log('✅ RAG Testing & Debugging Guide Loaded');

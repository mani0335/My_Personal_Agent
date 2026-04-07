/* ==========================================
   ARIA v2.0 – RAG Integration with Tool Registry
   Registers RAG as tools the agent can use
   ========================================== */

// After RAG is initialized, register it as tools for the agent to use

if (typeof ToolRegistry !== 'undefined' && typeof RAGEngine !== 'undefined') {
  // 1. Load Document Tool
  ToolRegistry.register('rag_load_document', {
    description: 'Load a document into the knowledge base (text, URL, or file)',
    parameters: [
      {
        name: 'document_source',
        type: 'string',
        description: 'Document content, URL, or file path',
        required: true,
      },
      {
        name: 'title',
        type: 'string',
        description: 'Document title',
        required: false,
      },
      {
        name: 'document_type',
        type: 'string',
        description: 'Type: text, url, pdf',
        required: false,
      },
    ],
    category: 'knowledge',
    execute: async ({ document_source, title, document_type }) => {
      return await RAGEngine.loadDocument(document_source, {
        title: title || 'Untitled Document',
        type: document_type || 'text',
      });
    },
  });

  // 2. Answer Question Tool
  ToolRegistry.register('rag_ask', {
    description: 'Ask a question about loaded documents',
    parameters: [
      {
        name: 'question',
        type: 'string',
        description: 'Your question about the documents',
        required: true,
      },
      {
        name: 'top_results',
        type: 'number',
        description: 'Number of relevant chunks to retrieve (1-10)',
        required: false,
      },
      {
        name: 'include_sources',
        type: 'boolean',
        description: 'Whether to include source references',
        required: false,
      },
    ],
    category: 'knowledge',
    execute: async ({ question, top_results, include_sources }) => {
      return await RAGEngine.answerQuestion(question, {
        topK: top_results || 3,
        includeSource: include_sources !== false,
      });
    },
  });

  // 3. Generate Embeddings Tool
  ToolRegistry.register('rag_prepare', {
    description: 'Prepare loaded documents for semantic search',
    parameters: [],
    category: 'knowledge',
    execute: async () => {
      return await RAGEngine.generateEmbeddings();
    },
  });

  // 4. List Documents Tool
  ToolRegistry.register('rag_documents', {
    description: 'List all loaded documents in knowledge base',
    parameters: [],
    category: 'knowledge',
    execute: async () => {
      return {
        documents: RAGEngine.getDocuments(),
        stats: RAGEngine.getStats(),
      };
    },
  });

  // 5. Clear Knowledge Base Tool
  ToolRegistry.register('rag_clear', {
    description: 'Clear all documents from knowledge base',
    parameters: [],
    category: 'knowledge',
    execute: async () => {
      RAGEngine.clearRag();
      return { success: true, message: 'Knowledge base cleared' };
    },
  });

  console.log('✅ RAG Tools registered with ToolRegistry');
}

// ═══════════════════════════════════════════════════════════════════
// Integration with Agent Director
// ═══════════════════════════════════════════════════════════════════

if (typeof AgentDirector !== 'undefined') {
  // The existing RAG agent can now use these tools
  console.log('✅ RAG Agent can now access knowledge tools');
}

// ═══════════════════════════════════════════════════════════════════
// Integration with Enhanced Memory
// ═══════════════════════════════════════════════════════════════════

if (typeof EnhancedMemory !== 'undefined') {
  // Store RAG stats in memory
  EnhancedMemory.storeFact('system', 'rag_initialized', true);
  EnhancedMemory.storeFact('system', 'rag_version', '2.0');
}

console.log('✅ RAG System fully integrated');

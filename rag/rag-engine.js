/* ==========================================
   ARIA v2.0 – RAG Engine (Retrieval-Augmented Generation)
   Document knowledge + semantic search
   ========================================== */

const RAGEngine = (() => {
  const documentStore = [];
  const chunkStore = [];
  let embedderReady = false;

  // ═══════════════════════════════════════════════════════════════════
  // DOCUMENT INGESTION
  // ═══════════════════════════════════════════════════════════════════

  /**
   * Load a document into the RAG system
   * Supports: text, PDFs, web URLs
   */
  async function loadDocument(source, metadata = {}) {
    try {
      let content;
      let type = metadata.type || 'text';

      // Parse different source types
      if (typeof source === 'string') {
        if (source.startsWith('http')) {
          // URL
          content = await fetchWebContent(source);
          type = 'web';
        } else if (source.endsWith('.pdf')) {
          // PDF file
          throw new Error('PDF parsing requires pdfjs (Phase 4)');
        } else {
          // Plain text
          content = source;
          type = 'text';
        }
      } else if (source instanceof File) {
        // File upload
        content = await source.text();
        type = source.type.includes('pdf') ? 'pdf' : 'text';
      }

      if (!content) {
        throw new Error('Could not extract content from source');
      }

      const document = {
        id: Math.random().toString(36).substr(2, 9),
        content,
        type,
        source: metadata.source || source,
        title: metadata.title || `Document ${documentStore.length + 1}`,
        created: Date.now(),
        chunks: [],
        metadata,
      };

      documentStore.push(document);
      console.log(`✅ Document loaded: ${document.title}`);

      // Auto-chunk the document
      const chunks = await chunkDocument(document);
      document.chunks = chunks.map((c) => c.id);

      return {
        success: true,
        documentId: document.id,
        chunks: chunks.length,
        title: document.title,
      };
    } catch (error) {
      console.error('Document loading error:', error);
      throw error;
    }
  }

  /**
   * Fetch and extract content from web URL
   */
  async function fetchWebContent(url) {
    try {
      const response = await fetch(url);
      if (!response.ok) throw new Error(`HTTP ${response.status}`);

      const html = await response.text();

      // Simple HTML to text extraction
      const text = html
        .replace(/<script[^>]*>.*?<\/script>/gi, '') // Remove scripts
        .replace(/<style[^>]*>.*?<\/style>/gi, '') // Remove styles
        .replace(/<[^>]+>/g, '\n') // Remove HTML tags
        .replace(/\s+/g, ' ') // Normalize whitespace
        .trim();

      return text;
    } catch (error) {
      throw new Error(`Web fetch failed: ${error.message}`);
    }
  }

  // ═══════════════════════════════════════════════════════════════════
  // DOCUMENT CHUNKING
  // ═══════════════════════════════════════════════════════════════════

  /**
   * Split document into semantic chunks
   */
  async function chunkDocument(document, chunkSize = 500, overlap = 50) {
    const text = document.content;
    const chunks = [];

    // Simple chunking: split by sentences/paragraphs
    const sentences = text.match(/[^.!?]+[.!?]+/g) || [text];
    let currentChunk = '';
    let chunkNumber = 0;

    for (const sentence of sentences) {
      currentChunk += sentence;

      if (currentChunk.length >= chunkSize) {
        const chunk = {
          id: `${document.id}-chunk-${chunkNumber}`,
          documentId: document.id,
          content: currentChunk.trim(),
          index: chunkNumber,
          size: currentChunk.length,
          created: Date.now(),
          embedding: null, // Will be filled by embedder
        };

        chunks.push(chunk);
        chunkStore.push(chunk);

        // Keep overlap for context
        const overlapStart = Math.max(0, currentChunk.length - overlap);
        currentChunk = currentChunk.substring(overlapStart);
        chunkNumber++;
      }
    }

    // Add final chunk
    if (currentChunk.trim()) {
      const chunk = {
        id: `${document.id}-chunk-${chunkNumber}`,
        documentId: document.id,
        content: currentChunk.trim(),
        index: chunkNumber,
        size: currentChunk.length,
        created: Date.now(),
        embedding: null,
      };
      chunks.push(chunk);
      chunkStore.push(chunk);
    }

    console.log(`📊 Created ${chunks.length} chunks from document`);
    return chunks;
  }

  // ═══════════════════════════════════════════════════════════════════
  // EMBEDDING & SEMANTIC SEARCH
  // ═══════════════════════════════════════════════════════════════════

  /**
   * Generate embeddings for all chunks
   * Uses simple TF-IDF for now, upgrades to actual embeddings later
   */
  async function generateEmbeddings() {
    console.log(`🔄 Generating embeddings for ${chunkStore.length} chunks...`);

    for (const chunk of chunkStore) {
      // TODO: Replace with actual embedding model
      // For now: simple TF-IDF vector representation
      chunk.embedding = generateSimpleEmbedding(chunk.content);
    }

    embedderReady = true;
    console.log(`✅ Embeddings ready`);

    return { success: true, chunks: chunkStore.length };
  }

  /**
   * Simple embedding (TF-IDF-like)
   * In production: use OpenAI, Cohere, or local model
   */
  function generateSimpleEmbedding(text) {
    const words = text.toLowerCase().split(/\W+/);
    const embedding = {};

    words.forEach((word) => {
      embedding[word] = (embedding[word] || 0) + 1;
    });

    return embedding;
  }

  /**
   * Calculate similarity between two embeddings
   */
  function calculateSimilarity(emb1, emb2) {
    if (!emb1 || !emb2) return 0;

    const keys1 = Object.keys(emb1);
    const keys2 = Object.keys(emb2);
    const commonKeys = keys1.filter((k) => keys2.includes(k));

    let dotProduct = 0;
    commonKeys.forEach((key) => {
      dotProduct += emb1[key] * emb2[key];
    });

    const magnitude1 = Math.sqrt(
      keys1.reduce((sum, k) => sum + emb1[k] ** 2, 0)
    );
    const magnitude2 = Math.sqrt(
      keys2.reduce((sum, k) => sum + emb2[k] ** 2, 0)
    );

    if (magnitude1 === 0 || magnitude2 === 0) return 0;

    return dotProduct / (magnitude1 * magnitude2);
  }

  /**
   * Retrieve relevant chunks for a query
   */
  async function retrieveRelevant(query, topK = 3) {
    if (!embedderReady) {
      await generateEmbeddings();
    }

    const queryEmbedding = generateSimpleEmbedding(query);

    // Score all chunks
    const scored = chunkStore.map((chunk) => ({
      ...chunk,
      score: calculateSimilarity(queryEmbedding, chunk.embedding),
    }));

    // Sort by score and return top K
    return scored
      .filter((c) => c.score > 0.1) // Minimum threshold
      .sort((a, b) => b.score - a.score)
      .slice(0, topK);
  }

  // ═══════════════════════════════════════════════════════════════════
  // RAG QA PIPELINE
  // ═══════════════════════════════════════════════════════════════════

  /**
   * Answer a question using RAG
   * Retrieves relevant context, then asks LLM
   */
  async function answerQuestion(question, options = {}) {
    try {
      const topK = options.topK || 3;
      const includeSource = options.includeSource !== false;

      // 1. Retrieve relevant chunks
      console.log(`🔍 Searching ${chunkStore.length} chunks for: "${question}"`);
      const relevant = await retrieveRelevant(question, topK);

      if (relevant.length === 0) {
        return {
          success: false,
          error: 'No relevant documents found',
          question,
        };
      }

      // 2. Build context from retrieved chunks
      const context = relevant
        .map((chunk) => chunk.content)
        .join('\n---\n');

      // 3. Ask LLM with context
      const answer = await askWithContext(question, context);

      // 4. Format response
      const response = {
        success: true,
        question,
        answer,
        sources: includeSource
          ? relevant.map((chunk) => ({
              documentId: chunk.documentId,
              score: (chunk.score * 100).toFixed(1) + '%',
              preview: chunk.content.substring(0, 100) + '...',
            }))
          : [],
        chunksUsed: relevant.length,
      };

      return response;
    } catch (error) {
      console.error('RAG QA error:', error);
      throw error;
    }
  }

  /**
   * Ask LLM with retrieved context
   */
  async function askWithContext(question, context) {
    const apiKey = localStorage.getItem('aria_api_key');
    const GROQ_API_URL = 'https://api.groq.com/openai/v1/chat/completions';

    const systemPrompt = `You are a helpful assistant answering questions based on provided documents.
Use only the information from the provided context to answer. If the information is not in 
the context, say "I don't have this information in the provided documents."

CONTEXT:
${context}`;

    try {
      const response = await fetch(GROQ_API_URL, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: 'llama-3.3-70b-versatile',
          messages: [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: question },
          ],
          temperature: 0.7,
          max_tokens: 1000,
        }),
      });

      if (!response.ok) {
        throw new Error(`API error: ${response.statusText}`);
      }

      const data = await response.json();
      return data.choices[0].message.content;
    } catch (error) {
      throw new Error(`LLM request failed: ${error.message}`);
    }
  }

  // ═══════════════════════════════════════════════════════════════════
  // UTILITY FUNCTIONS
  // ═══════════════════════════════════════════════════════════════════

  function getDocuments() {
    return documentStore.map((doc) => ({
      id: doc.id,
      title: doc.title,
      type: doc.type,
      chunks: doc.chunks.length,
      size: doc.content.length,
      created: new Date(doc.created).toLocaleString(),
    }));
  }

  function getChunks(documentId = null) {
    if (documentId) {
      return chunkStore.filter((c) => c.documentId === documentId);
    }
    return chunkStore;
  }

  function getStats() {
    return {
      documents: documentStore.length,
      chunks: chunkStore.length,
      totalSize: chunkStore.reduce((sum, c) => sum + c.size, 0),
      embeddingsReady: embedderReady,
      avgChunkSize: chunkStore.length > 0
        ? Math.round(chunkStore.reduce((sum, c) => sum + c.size, 0) / chunkStore.length)
        : 0,
    };
  }

  function clearRag() {
    documentStore.length = 0;
    chunkStore.length = 0;
    embedderReady = false;
    console.log('🗑️ RAG cleared');
  }

  // ═══════════════════════════════════════════════════════════════════
  // EXPORT
  // ═══════════════════════════════════════════════════════════════════

  return {
    // Core methods
    loadDocument,
    answerQuestion,
    generateEmbeddings,

    // Utilities
    getDocuments,
    getChunks,
    getStats,
    clearRag,

    // Internal (for advanced use)
    retrieveRelevant,
    chunkDocument,
  };
})();

console.log('✅ RAG Engine Ready');

/* ==========================================
   WEBSOCKET STREAMING ENGINE
   Real-time bidirectional communication
   ========================================== */

class WebSocketStreamingEngine {
  constructor(options = {}) {
    this.port = options.port || 8080;
    this.url = options.url || 'ws://localhost:8080';
    this.clients = new Map();
    this.streams = new Map();
    this.maxClients = options.maxClients || 100;
    this.verbose = options.verbose || false;
    this.messageHandlers = new Map();
    this.isServer = typeof require !== 'undefined'; // Node.js detection
  }

  /**
   * Start WebSocket server (Node.js)
   */
  async startServer() {
    if (!this.isServer) {
      console.warn('WebSocket server requires Node.js');
      return false;
    }

    try {
      const WebSocket = require('ws');
      const http = require('http');

      this.server = http.createServer();
      this.wss = new WebSocket.Server({ server: this.server });

      this.wss.on('connection', (ws, req) => {
        this.handleClientConnection(ws, req);
      });

      this.server.listen(this.port, () => {
        this.log(`✅ WebSocket server listening on port ${this.port}`);
      });

      return true;
    } catch (error) {
      console.error('Server startup error:', error);
      return false;
    }
  }

  /**
   * Handle new client connection
   */
  handleClientConnection(ws, req) {
    const clientId = this.generateClientId();
    const client = {
      id: clientId,
      ws,
      ip: req.socket.remoteAddress,
      connectedAt: Date.now(),
      messageCount: 0,
      activeStreams: []
    };

    this.clients.set(clientId, client);
    this.log(`👤 Client connected: ${clientId}`);

    // Send welcome message
    this.sendToClient(clientId, {
      type: 'connection',
      clientId,
      message: 'Connected to speech engine'
    });

    // Set up message handlers
    ws.on('message', (data) => {
      try {
        const message = JSON.parse(data);
        this.handleMessage(clientId, message);
      } catch (e) {
        this.log(`Invalid message from ${clientId}: ${e.message}`);
      }
    });

    ws.on('close', () => {
      this.clients.delete(clientId);
      this.log(`👤 Client disconnected: ${clientId}`);
    });

    ws.on('error', (error) => {
      this.log(`WebSocket error (${clientId}): ${error.message}`);
    });
  }

  /**
   * Connect as client (Browser/Electron)
   */
  async connectAsClient() {
    if (this.isServer) {
      // Use ws module in Node.js
      try {
        const WebSocket = require('ws');
        this.ws = new WebSocket(this.url);

        return new Promise((resolve, reject) => {
          this.ws.on('open', () => {
            this.log('Connected to WebSocket server');
            this.setupClientHandlers();
            resolve(true);
          });

          this.ws.on('error', () => {
            reject(new Error('Failed to connect'));
          });
        });
      } catch (error) {
        console.error('Client connection error:', error);
        return false;
      }
    } else {
      // Browser WebSocket
      return new Promise((resolve, reject) => {
        try {
          this.ws = new WebSocket(this.url);

          this.ws.onopen = () => {
            this.log('Connected to WebSocket server');
            this.setupClientHandlers();
            resolve(true);
          };

          this.ws.onerror = () => {
            reject(new Error('Failed to connect'));
          };
        } catch (error) {
          reject(error);
        }
      });
    }
  }

  /**
   * Setup client message handlers
   */
  setupClientHandlers() {
    const handler = (data) => {
      const message = typeof data === 'string' ? JSON.parse(data) : data;
      this.handleClientMessage(message);
    };

    if (this.isServer) {
      this.ws.on('message', handler);
    } else {
      this.ws.onmessage = (event) => handler(event.data);
    }
  }

  /**
   * Handle incoming message
   */
  handleMessage(clientId, message) {
    const client = this.clients.get(clientId);
    if (!client) return;

    client.messageCount++;

    const { type, data, streamId, id } = message;

    // Route to specific handler
    if (type === 'stream.start') {
      this.startStream(clientId, streamId, data);
    } else if (type === 'stream.data') {
      this.handleStreamData(clientId, streamId, data);
    } else if (type === 'stream.end') {
      this.endStream(clientId, streamId);
    } else if (type === 'request') {
      this.handleRequest(clientId, message);
    } else if (this.messageHandlers.has(type)) {
      const handler = this.messageHandlers.get(type);
      const response = handler(data);
      if (id) {
        this.sendToClient(clientId, { type: `${type}.response`, id, data: response });
      }
    }
  }

  /**
   * Handle client-side messages
   */
  handleClientMessage(message) {
    const { type, data } = message;

    if (type === 'connection') {
      this.log(`Server message: ${message.message}`);
    } else if (type === 'stream.chunk') {
      // Emit stream chunk event
      if (this.onStreamChunk) {
        this.onStreamChunk(data);
      }
    } else if (type === 'stream.end') {
      if (this.onStreamEnd) {
        this.onStreamEnd();
      }
    } else if (this.messageHandlers.has(type)) {
      const handler = this.messageHandlers.get(type);
      handler(data);
    }
  }

  /**
   * Start streaming session
   */
  startStream(clientId, streamId, metadata = {}) {
    const stream = {
      id: streamId,
      clientId,
      startTime: Date.now(),
      chunks: [],
      metadata,
      status: 'active'
    };

    this.streams.set(streamId, stream);
    this.log(`📡 Stream started: ${streamId}`);

    this.sendToClient(clientId, {
      type: 'stream.started',
      streamId,
      message: `Stream ${streamId} started`
    });
  }

  /**
   * Handle stream data chunk
   */
  handleStreamData(clientId, streamId, chunk) {
    const stream = this.streams.get(streamId);
    if (!stream) return;

    stream.chunks.push({
      data: chunk,
      timestamp: Date.now()
    });

    // Broadcast chunk to other clients interested in this stream
    this.broadcastStreamChunk(streamId, chunk);
  }

  /**
   * End stream
   */
  endStream(clientId, streamId) {
    const stream = this.streams.get(streamId);
    if (!stream) return;

    stream.status = 'completed';
    stream.endTime = Date.now();
    stream.duration = stream.endTime - stream.startTime;

    this.log(`📡 Stream ended: ${streamId} (${stream.duration}ms)`);

    // Broadcast stream end
    this.broadcastStreamEnd(streamId);
  }

  /**
   * Broadcast stream chunk to clients
   */
  broadcastStreamChunk(streamId, chunk) {
    for (const client of this.clients.values()) {
      this.sendToClient(client.id, {
        type: 'stream.chunk',
        streamId,
        data: chunk
      });
    }
  }

  /**
   * Broadcast stream end to clients
   */
  broadcastStreamEnd(streamId) {
    for (const client of this.clients.values()) {
      this.sendToClient(client.id, {
        type: 'stream.end',
        streamId
      });
    }
  }

  /**
   * Handle request (similar to RPC)
   */
  async handleRequest(clientId, request) {
    const { method, params, id } = request;

    try {
      const handler = this.messageHandlers.get(`request.${method}`);
      if (!handler) {
        throw new Error(`Method not found: ${method}`);
      }

      const result = await handler(params);

      this.sendToClient(clientId, {
        type: 'response',
        id,
        method,
        result
      });
    } catch (error) {
      this.sendToClient(clientId, {
        type: 'error',
        id,
        error: error.message
      });
    }
  }

  /**
   * Send message to specific client
   */
  sendToClient(clientId, message) {
    const client = this.clients.get(clientId);
    if (!client) return false;

    try {
      const data = JSON.stringify(message);
      if (this.isServer) {
        client.ws.send(data);
      } else {
        this.ws.send(data);
      }
      return true;
    } catch (error) {
      this.log(`Send error to ${clientId}: ${error.message}`);
      return false;
    }
  }

  /**
   * Broadcast message to all clients
   */
  broadcast(message) {
    const data = JSON.stringify(message);
    
    for (const client of this.clients.values()) {
      try {
        client.ws.send(data);
      } catch (error) {
        this.log(`Broadcast error to ${client.id}: ${error.message}`);
      }
    }

    return this.clients.size;
  }

  /**
   * Register message handler
   */
  onMessage(type, handler) {
    this.messageHandlers.set(type, handler);
  }

  /**
   * Send streaming response (server → client)
   */
  async streamResponse(clientId, streamId, generator) {
    try {
      // Start stream
      this.startStream(clientId, streamId);

      // Send chunks
      for await (const chunk of generator) {
        this.sendToClient(clientId, {
          type: 'stream.chunk',
          streamId,
          data: chunk
        });
      }

      // End stream
      this.endStream(clientId, streamId);
    } catch (error) {
      this.log(`Stream error: ${error.message}`);
      this.sendToClient(clientId, {
        type: 'stream.error',
        streamId,
        error: error.message
      });
    }
  }

  /**
   * Get client info
   */
  getClientInfo(clientId) {
    const client = this.clients.get(clientId);
    if (!client) return null;

    return {
      id: client.id,
      connectedAt: client.connectedAt,
      uptime: Date.now() - client.connectedAt,
      messageCount: client.messageCount,
      activeStreams: client.activeStreams.length
    };
  }

  /**
   * Get server stats
   */
  getStats() {
    return {
      connectedClients: this.clients.size,
      maxClients: this.maxClients,
      activeStreams: this.streams.size,
      totalMessageHandlers: this.messageHandlers.size,
      uptime: process.uptime?.() || 0
    };
  }

  /**
   * Close server
   */
  closeServer() {
    if (this.wss) {
      this.wss.close();
      this.server.close();
      this.log('Server closed');
    }
  }

  /**
   * Close client connection
   */
  closeClient() {
    if (this.ws) {
      this.ws.close();
      this.log('Client disconnected');
    }
  }

  /**
   * Generate unique client ID
   */
  generateClientId() {
    return `client_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  /**
   * Log with prefix
   */
  log(...args) {
    if (this.verbose) {
      console.log('[WebSocket]', ...args);
    }
  }
}

// === Export ===
if (typeof module !== 'undefined' && module.exports) {
  module.exports = WebSocketStreamingEngine;
}

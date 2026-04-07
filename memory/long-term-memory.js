/* ==========================================
   LONG-TERM MEMORY
   Firebase integration for persistent storage
   Stores: preferences, past conversations, behavior
   ========================================== */

class LongTermMemory {
  constructor(firebaseConfig = null) {
    this.firebaseConfig = firebaseConfig;
    this.db = null;
    this.user = null;
    this.isInitialized = false;
    this.fallbackStorage = {}; // Local fallback if Firebase unavailable
    this.syncQueue = [];
    this.syncInProgress = false;
  }

  /**
   * Initialize Firebase connection
   */
  async initialize(config) {
    try {
      // Dynamically load Firebase if available
      if (typeof firebase === 'undefined') {
        console.warn('Firebase not loaded. Using fallback storage.');
        return false;
      }

      this.firebaseConfig = config;
      this.db = firebase.firestore();
      this.isInitialized = true;
      console.log('✅ Firebase initialized for long-term memory');
      return true;
    } catch (error) {
      console.error('Firebase initialization error:', error);
      this.isInitialized = false;
      return false;
    }
  }

  /**
   * Set current user
   */
  setUser(userId, email = null) {
    this.user = { id: userId, email };
    return true;
  }

  /**
   * Get current user
   */
  getUser() {
    return this.user;
  }

  /**
   * Store user profile/preferences
   */
  async saveProfile(profileData) {
    if (!this.user) {
      console.warn('No user set. Cannot save profile.');
      return false;
    }

    const data = {
      userId: this.user.id,
      email: this.user.email,
      name: profileData.name,
      preferences: profileData.preferences || {},
      settings: profileData.settings || {},
      updatedAt: new Date(),
      ...profileData
    };

    try {
      if (this.isInitialized) {
        await this.db.collection('users').doc(this.user.id).set(data, { merge: true });
      }
      // Fallback storage
      this.fallbackStorage[`profile_${this.user.id}`] = data;
      return true;
    } catch (error) {
      console.error('Error saving profile:', error);
      return false;
    }
  }

  /**
   * Load user profile/preferences
   */
  async loadProfile() {
    if (!this.user) return null;

    try {
      if (this.isInitialized) {
        const doc = await this.db.collection('users').doc(this.user.id).get();
        if (doc.exists) return doc.data();
      }
      // Fallback storage
      return this.fallbackStorage[`profile_${this.user.id}`] || null;
    } catch (error) {
      console.error('Error loading profile:', error);
      return this.fallbackStorage[`profile_${this.user.id}`] || null;
    }
  }

  /**
   * Archive conversation session
   */
  async archiveConversation(sessionData) {
    if (!this.user) {
      console.warn('No user set. Cannot archive conversation.');
      return false;
    }

    const archiveData = {
      userId: this.user.id,
      sessionId: sessionData.sessionId,
      messages: sessionData.messages,
      topic: sessionData.topic,
      startTime: sessionData.createdAt,
      endTime: sessionData.endedAt,
      messageCount: sessionData.messages.length,
      archivedAt: new Date(),
      metadata: sessionData.metadata
    };

    try {
      if (this.isInitialized) {
        await this.db
          .collection('users')
          .doc(this.user.id)
          .collection('conversations')
          .doc(sessionData.sessionId)
          .set(archiveData);
      }
      // Fallback storage
      this.fallbackStorage[`conv_${sessionData.sessionId}`] = archiveData;
      return true;
    } catch (error) {
      console.error('Error archiving conversation:', error);
      return false;
    }
  }

  /**
   * Get past conversations
   */
  async getPastConversations(limit = 10) {
    if (!this.user) return [];

    try {
      if (this.isInitialized) {
        const snapshot = await this.db
          .collection('users')
          .doc(this.user.id)
          .collection('conversations')
          .orderBy('endTime', 'desc')
          .limit(limit)
          .get();
        
        return snapshot.docs.map(doc => doc.data());
      }
      // Fallback storage
      return Object.values(this.fallbackStorage).filter(v => v.userId === this.user.id);
    } catch (error) {
      console.error('Error loading conversations:', error);
      return [];
    }
  }

  /**
   * Get conversation by ID
   */
  async getConversation(sessionId) {
    if (!this.user) return null;

    try {
      if (this.isInitialized) {
        const doc = await this.db
          .collection('users')
          .doc(this.user.id)
          .collection('conversations')
          .doc(sessionId)
          .get();
        
        return doc.exists ? doc.data() : null;
      }
      return this.fallbackStorage[`conv_${sessionId}`] || null;
    } catch (error) {
      console.error('Error loading conversation:', error);
      return this.fallbackStorage[`conv_${sessionId}`] || null;
    }
  }

  /**
   * Store behavior/patterns
   */
  async saveBehaviorPattern(pattern) {
    if (!this.user) return false;

    const behaviorData = {
      userId: this.user.id,
      type: pattern.type, // 'commandFreq', 'timePattern', 'preference', etc.
      key: pattern.key,
      value: pattern.value,
      frequency: pattern.frequency || 1,
      lastSeen: new Date(),
      createdAt: pattern.createdAt || new Date()
    };

    try {
      if (this.isInitialized) {
        await this.db
          .collection('users')
          .doc(this.user.id)
          .collection('behaviors')
          .doc(`${pattern.type}_${pattern.key}`)
          .set(behaviorData, { merge: true });
      }
      this.fallbackStorage[`behavior_${pattern.type}_${pattern.key}`] = behaviorData;
      return true;
    } catch (error) {
      console.error('Error saving behavior:', error);
      return false;
    }
  }

  /**
   * Get behavior patterns
   */
  async getBehaviorPatterns(type = null) {
    if (!this.user) return [];

    try {
      if (this.isInitialized) {
        let query = this.db
          .collection('users')
          .doc(this.user.id)
          .collection('behaviors');
        
        if (type) {
          query = query.where('type', '==', type);
        }
        
        const snapshot = await query.get();
        return snapshot.docs.map(doc => doc.data());
      }
      // Fallback
      return Object.values(this.fallbackStorage).filter(v => 
        v.userId === this.user.id && (!type || v.type === type)
      );
    } catch (error) {
      console.error('Error loading behaviors:', error);
      return [];
    }
  }

  /**
   * Store learned preference
   */
  async savePreference(key, value) {
    if (!this.user) return false;

    const prefData = {
      userId: this.user.id,
      key,
      value,
      updatedAt: new Date()
    };

    try {
      if (this.isInitialized) {
        await this.db
          .collection('users')
          .doc(this.user.id)
          .collection('preferences')
          .doc(key)
          .set(prefData);
      }
      this.fallbackStorage[`pref_${key}`] = prefData;
      return true;
    } catch (error) {
      console.error('Error saving preference:', error);
      return false;
    }
  }

  /**
   * Get all preferences
   */
  async getPreferences() {
    if (!this.user) return {};

    try {
      if (this.isInitialized) {
        const snapshot = await this.db
          .collection('users')
          .doc(this.user.id)
          .collection('preferences')
          .get();
        
        const prefs = {};
        snapshot.docs.forEach(doc => {
          prefs[doc.data().key] = doc.data().value;
        });
        return prefs;
      }
      // Fallback
      const prefs = {};
      Object.entries(this.fallbackStorage).forEach(([k, v]) => {
        if (k.startsWith('pref_') && v.userId === this.user.id) {
          prefs[v.key] = v.value;
        }
      });
      return prefs;
    } catch (error) {
      console.error('Error loading preferences:', error);
      return {};
    }
  }

  /**
   * Get preference by key
   */
  async getPreference(key) {
    const prefs = await this.getPreferences();
    return prefs[key] || null;
  }

  /**
   * Search past conversations
   */
  async searchConversations(query, limit = 20) {
    if (!this.user) return [];

    try {
      if (this.isInitialized) {
        // Firebase doesn't support full-text search, so we do client-side filtering
        const snapshot = await this.db
          .collection('users')
          .doc(this.user.id)
          .collection('conversations')
          .limit(100)
          .get();
        
        const results = snapshot.docs.map(doc => doc.data()).filter(conv => {
          return conv.messages.some(msg => 
            msg.content.toLowerCase().includes(query.toLowerCase())
          );
        });
        return results.slice(0, limit);
      }
      return [];
    } catch (error) {
      console.error('Error searching conversations:', error);
      return [];
    }
  }

  /**
   * Delete old conversations (older than days)
   */
  async cleanupOldConversations(daysOld = 30) {
    if (!this.user || !this.isInitialized) return 0;

    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - daysOld);

    try {
      const snapshot = await this.db
        .collection('users')
        .doc(this.user.id)
        .collection('conversations')
        .where('endTime', '<', cutoffDate)
        .get();

      let count = 0;
      for (const doc of snapshot.docs) {
        await doc.ref.delete();
        count++;
      }
      return count;
    } catch (error) {
      console.error('Error cleaning up conversations:', error);
      return 0;
    }
  }

  /**
   * Export all user data
   */
  async exportAllData() {
    if (!this.user) return null;

    try {
      const profile = await this.loadProfile();
      const conversations = await this.getPastConversations(1000);
      const behaviors = await this.getBehaviorPatterns();
      const preferences = await this.getPreferences();

      return {
        userId: this.user.id,
        profile,
        conversations,
        behaviors,
        preferences,
        exportedAt: new Date()
      };
    } catch (error) {
      console.error('Error exporting data:', error);
      return null;
    }
  }

  /**
   * Get memory stats
   */
  async getStats() {
    if (!this.user) return null;

    try {
      const conversations = await this.getPastConversations(1000);
      const behaviors = await this.getBehaviorPatterns();
      const prefs = await this.getPreferences();

      return {
        userId: this.user.id,
        totalConversations: conversations.length,
        totalBehaviors: behaviors.length,
        totalPreferences: Object.keys(prefs).length,
        firebaseReady: this.isInitialized,
        storageBackend: this.isInitialized ? 'firebase' : 'fallback'
      };
    } catch (error) {
      console.error('Error getting stats:', error);
      return null;
    }
  }
}

// === Export ===
if (typeof module !== 'undefined' && module.exports) {
  module.exports = LongTermMemory;
}

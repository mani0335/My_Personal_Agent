/* ==========================================
   ARIA v2.0 – Wake Word Detection
   real-time keyword spotting and activation
   optimized for voice command triggering
   ========================================== */

const EventEmitter = require('events');

class WakeWordDetector extends EventEmitter {
  constructor(config = {}) {
    super();
    
    this.config = {
      // Wake words
      wakeWords: ['aria', 'hey aria', 'listen aria', 'okay aria'],
      customWakeWords: [],
      
      // Detection settings
      confidenceThreshold: 0.7,
      minPhonemeMatch: 0.6,
      enableFuzzyMatching: true,
      
      // Audio settings
      sampleRate: 16000,
      fftSize: 2048,
      
      // State
      enabled: true,
      active: false,
      
      ...config
    };
    
    this.allWakeWords = [
      ...this.config.wakeWords,
      ...this.config.customWakeWords
    ];
    
    // Detection state
    this.state = {
      detected: false,
      lastDetection: null,
      detectionCount: 0,
      confidenceScore: 0,
      matchedWord: null,
      consecutiveMatches: 0,
    };
    
    // Phoneme library for matching
    this.phonemes = this.initializePhonemes();
    
    // Recent transcription buffer
    this.transcriptionBuffer = [];
    this.maxBufferLength = 10; // Last 10 words
    
    console.log('✅ WakeWordDetector initialized');
  }
  
  // ======================================
  // PHONEME DATABASE
  // ======================================
  
  initializePhonemes() {
    return {
      // Vowels
      'a': { formants: [700, 1200], energy: 0.8 },
      'e': { formants: [550, 1800], energy: 0.75 },
      'i': { formants: [270, 2200], energy: 0.7 },
      'o': { formants: [570, 860], energy: 0.75 },
      'u': { formants: [440, 1020], energy: 0.7 },
      
      // Fricatives
      's': { formants: [3500, 4500], energy: 0.6 },
      'sh': { formants: [2500, 3500], energy: 0.5 },
      'f': { formants: [2000, 3000], energy: 0.4 },
      'th': { formants: [1500, 2500], energy: 0.45 },
      'z': { formants: [3500, 4500], energy: 0.55 },
      
      // Stops
      'p': { formants: [1000, 2000], energy: 0.3 },
      't': { formants: [1500, 2500], energy: 0.35 },
      'k': { formants: [2000, 3000], energy: 0.4 },
      'b': { formants: [1000, 2000], energy: 0.35 },
      'd': { formants: [1500, 2500], energy: 0.4 },
      'g': { formants: [2000, 3000], energy: 0.45 },
      
      // Nasals
      'm': { formants: [500, 1500], energy: 0.6 },
      'n': { formants: [1200, 2000], energy: 0.65 },
      'ng': { formants: [800, 1800], energy: 0.6 },
      
      // Approximants
      'l': { formants: [800, 1500], energy: 0.65 },
      'r': { formants: [400, 1800], energy: 0.7 },
      'y': { formants: [300, 2000], energy: 0.65 },
      'w': { formants: [600, 1200], energy: 0.65 },
    };
  }
  
  // ======================================
  // WAKE WORD DETECTION
  // ======================================
  
  detectWakeWord(text, confidence = null) {
    if (!this.config.enabled) {
      return { detected: false, reason: 'detector_disabled' };
    }
    
    const normalizedText = text.toLowerCase().trim();
    
    // Direct match check
    for (const wakeWord of this.allWakeWords) {
      if (this.matchesWakeWord(normalizedText, wakeWord)) {
        return this.triggerDetection(wakeWord, confidence || 0.95);
      }
    }
    
    // Fuzzy matching (accent tolerance, slight misspellings)
    if (this.config.enableFuzzyMatching) {
      for (const wakeWord of this.allWakeWords) {
        const similarity = this.calculateSimilarity(normalizedText, wakeWord);
        if (similarity >= this.config.confidenceThreshold) {
          return this.triggerDetection(wakeWord, similarity);
        }
      }
    }
    
    return { detected: false, reason: 'no_match' };
  }
  
  matchesWakeWord(text, wakeWord) {
    // Exact match
    if (text === wakeWord) return true;
    
    // Contains match (at start or as full phrase)
    if (text.startsWith(wakeWord)) return true;
    if (text.endsWith(wakeWord)) return true;
    
    // Split and check for phrase matches
    const words = text.split(/\s+/);
    const wakeWordParts = wakeWord.split(/\s+/);
    
    // All parts must be present
    return wakeWordParts.every(part => words.includes(part));
  }
  
  calculateSimilarity(text1, text2) {
    // Levenshtein distance-based similarity
    const maxLen = Math.max(text1.length, text2.length);
    const distance = this.levenshteinDistance(text1, text2);
    return 1 - (distance / maxLen);
  }
  
  levenshteinDistance(str1, str2) {
    const matrix = Array(str2.length + 1)
      .fill(null)
      .map(() => Array(str1.length + 1).fill(0));
    
    for (let i = 0; i <= str1.length; i++) matrix[0][i] = i;
    for (let j = 0; j <= str2.length; j++) matrix[j][0] = j;
    
    for (let j = 1; j <= str2.length; j++) {
      for (let i = 1; i <= str1.length; i++) {
        const indicator = str1[i - 1] === str2[j - 1] ? 0 : 1;
        matrix[j][i] = Math.min(
          matrix[j][i - 1] + 1,
          matrix[j - 1][i] + 1,
          matrix[j - 1][i - 1] + indicator
        );
      }
    }
    
    return matrix[str2.length][str1.length];
  }
  
  triggerDetection(matchedWord, confidence) {
    this.state.detected = true;
    this.state.lastDetection = Date.now();
    this.state.detectionCount++;
    this.state.confidenceScore = confidence;
    this.state.matchedWord = matchedWord;
    this.state.consecutiveMatches++;
    
    this.emit('wake_word_detected', {
      word: matchedWord,
      confidence,
      timestamp: Date.now(),
      detectionCount: this.state.detectionCount,
    });
    
    console.log(`🎤 Wake word detected: "${matchedWord}" (confidence: ${(confidence * 100).toFixed(1)}%)`);
    
    // Reset after being handled
    setTimeout(() => {
      this.state.detected = false;
      this.state.consecutiveMatches = 0;
    }, 100);
    
    return { detected: true, word: matchedWord, confidence };
  }
  
  // ======================================
  // PHONEME-BASED MATCHING
  // ======================================
  
  matchPhonetically(audioPhonemes, wakeWordPhonemes) {
    // Convert words to phonemes
    const audioPhonemeList = this.wordToPhonemes(audioPhonemes);
    const wakeWordPhonemeList = this.wordToPhonemes(wakeWordPhonemes);
    
    // Calculate match score
    let matchCount = 0;
    const minLength = Math.min(audioPhonemeList.length, wakeWordPhonemeList.length);
    
    for (let i = 0; i < minLength; i++) {
      if (this.phonemesSimilar(audioPhonemeList[i], wakeWordPhonemeList[i])) {
        matchCount++;
      }
    }
    
    const matchScore = minLength > 0 ? matchCount / minLength : 0;
    return matchScore >= this.config.minPhonemeMatch;
  }
  
  wordToPhonemes(word) {
    // Simple phoneme breakdown (production version would use IPA)
    const phonemeSequence = [];
    word = word.toLowerCase();
    
    // Basic phoneme extraction
    for (let i = 0; i < word.length; i++) {
      const char = word[i];
      const nextChar = word[i + 1];
      
      // Digraphs (two-character phonemes)
      if (char === 'th') {
        phonemeSequence.push('th');
        i++;
      } else if (char === 's' && nextChar === 'h') {
        phonemeSequence.push('sh');
        i++;
      } else if (char === 'n' && nextChar === 'g') {
        phonemeSequence.push('ng');
        i++;
      } else if (this.phonemes[char]) {
        phonemeSequence.push(char);
      }
    }
    
    return phonemeSequence;
  }
  
  phonemesSimilar(phoneme1, phoneme2) {
    if (phoneme1 === phoneme2) return true;
    
    // Define phoneme similarity groups
    const vowelGroup = ['a', 'e', 'i', 'o', 'u'];
    const fricativeGroup = ['s', 'sh', 'f', 'th', 'z'];
    const stopGroup = ['p', 't', 'k', 'b', 'd', 'g'];
    const nasalGroup = ['m', 'n', 'ng'];
    
    const groups = [vowelGroup, fricativeGroup, stopGroup, nasalGroup];
    
    for (const group of groups) {
      if (group.includes(phoneme1) && group.includes(phoneme2)) {
        return true;
      }
    }
    
    return false;
  }
  
  // ======================================
  // FREQUENCY-BASED DETECTION
  // ======================================
  
  analyzeAudioFrequencies(frequencyData, spectralInfo = {}) {
    if (!frequencyData || frequencyData.length === 0) {
      return { detected: false, reason: 'no_audio_data' };
    }
    
    // Extract formant frequencies
    const peaks = this.findFrequencyPeaks(frequencyData);
    
    // Match against known wake word patterns
    for (const wakeWord of this.allWakeWords) {
      const wakeWordPhonemes = this.wordToPhonemes(wakeWord);
      
      // Score based on phoneme formant matching
      let score = 0;
      for (const phoneme of wakeWordPhonemes) {
        if (this.phonemes[phoneme]) {
          const { formants } = this.phonemes[phoneme];
          const matchScore = this.matchFormants(peaks, formants);
          score += matchScore;
        }
      }
      
      const avgScore = score / wakeWordPhonemes.length;
      if (avgScore >= this.config.confidenceThreshold) {
        return this.triggerDetection(wakeWord, avgScore);
      }
    }
    
    return { detected: false, reason: 'no_phoneme_match' };
  }
  
  findFrequencyPeaks(frequencyData, threshold = 128) {
    const peaks = [];
    
    for (let i = 1; i < frequencyData.length - 1; i++) {
      if (frequencyData[i] > threshold &&
          frequencyData[i] > frequencyData[i - 1] &&
          frequencyData[i] > frequencyData[i + 1]) {
        peaks.push({
          index: i,
          magnitude: frequencyData[i],
          frequency: (i * this.config.sampleRate) / this.config.fftSize,
        });
      }
    }
    
    return peaks.sort((a, b) => b.magnitude - a.magnitude).slice(0, 3);
  }
  
  matchFormants(peaks, targetFormants) {
    if (peaks.length === 0) return 0;
    
    let matchScore = 0;
    for (const peak of peaks) {
      for (const formant of targetFormants) {
        // Allow ±20% frequency tolerance
        const tolerance = formant * 0.2;
        if (Math.abs(peak.frequency - formant) < tolerance) {
          matchScore += 0.5;
        }
      }
    }
    
    return Math.min(matchScore, 1);
  }
  
  // ======================================
  // BUFFER MANAGEMENT
  // ======================================
  
  addTranscription(text) {
    this.transcriptionBuffer.push(text.toLowerCase());
    if (this.transcriptionBuffer.length > this.maxBufferLength) {
      this.transcriptionBuffer.shift();
    }
    
    // Check for wake words in buffer
    const bufferText = this.transcriptionBuffer.join(' ');
    return this.detectWakeWord(bufferText);
  }
  
  getTranscriptionBuffer() {
    return this.transcriptionBuffer.join(' ');
  }
  
  clearBuffer() {
    this.transcriptionBuffer = [];
  }
  
  // ======================================
  // CONFIGURATION
  // ======================================
  
  addCustomWakeWord(word, confidence = 0.7) {
    if (!this.allWakeWords.includes(word.toLowerCase())) {
      this.allWakeWords.push(word.toLowerCase());
      this.config.customWakeWords.push(word.toLowerCase());
      
      this.emit('custom_wake_word_added', { word, confidence });
      console.log(`➕ Custom wake word added: "${word}"`);
      
      return { status: 'added', word, confidence };
    }
    
    return { status: 'already_exists', word };
  }
  
  removeWakeWord(word) {
    const index = this.allWakeWords.indexOf(word.toLowerCase());
    if (index > -1) {
      this.allWakeWords.splice(index, 1);
      
      this.emit('wake_word_removed', { word });
      console.log(`➖ Wake word removed: "${word}"`);
      
      return { status: 'removed', word };
    }
    
    return { status: 'not_found', word };
  }
  
  setThreshold(threshold) {
    this.config.confidenceThreshold = Math.min(1, Math.max(0, threshold));
    console.log(`🎯 Confidence threshold set to: ${(this.config.confidenceThreshold * 100).toFixed(1)}%`);
  }
  
  enable() {
    this.config.enabled = true;
    this.emit('enabled', { timestamp: Date.now() });
    console.log('🔓 Wake word detection enabled');
  }
  
  disable() {
    this.config.enabled = false;
    this.emit('disabled', { timestamp: Date.now() });
    console.log('🔒 Wake word detection disabled');
  }
  
  // ======================================
  // STATE & DIAGNOSTICS
  // ======================================
  
  getState() {
    return {
      enabled: this.config.enabled,
      detectionCount: this.state.detectionCount,
      lastDetection: this.state.lastDetection,
      lastMatchedWord: this.state.matchedWord,
      confidenceScore: this.state.confidenceScore,
      detectedWakeWords: this.allWakeWords,
      bufferContent: this.getTranscriptionBuffer(),
    };
  }
  
  getStatistics() {
    const now = Date.now();
    const timeSinceLastDetection = this.state.lastDetection 
      ? now - this.state.lastDetection 
      : 'never';
    
    return {
      totalDetections: this.state.detectionCount,
      timeSinceLastDetection,
      currentThreshold: (this.config.confidenceThreshold * 100).toFixed(1) + '%',
      registeredWakeWords: this.allWakeWords.length,
      fuzzyMatchingEnabled: this.config.enableFuzzyMatching,
    };
  }
}

// Export for Node.js environment
if (typeof module !== 'undefined' && module.exports) {
  module.exports = WakeWordDetector;
}

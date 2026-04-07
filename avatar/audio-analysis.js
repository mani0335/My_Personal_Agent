/* ==========================================
   ARIA v2.0 – Audio Analysis Engine
   Real-time Audio Processing for Lip-Sync
   ========================================== */

/**
 * Analyzes audio streams to extract:
 * - Phonemes for lip-sync timing
 * - Volume/energy for mouth openness
 * - Prosody (pitch, rhythm) for expression
 * - Voice characteristics for emotion
 */

// ═══════════════════════════════════════════════════════════════
// AUDIO CONTEXT & ANALYZER SETUP
// ═══════════════════════════════════════════════════════════════

const AudioAnalysisEngine = {
  
  // Audio context
  audioContext: null,
  mediaStream: null,
  analyser: null,
  processor: null,
  
  // Analysis data
  frequencyData: null,
  timeData: null,
  
  // Phoneme detection
  phonemeBuffer: [],
  phonemeThreshold: 0.3,
  
  // Pitch detection (fundamental frequency)
  pitch: 0,
  pitchConfidence: 0,
  
  // Volume/Energy
  currentVolume: 0,
  volumeHistory: [],
  
  // Speech characteristics
  voiceCharacteristics: {
    pitch: 0,
    energy: 0,
    voicing: 0,
    spectralCentroid: 0
  },

  // ───────────────────────────────────────────────────────────
  // INITIALIZATION
  // ───────────────────────────────────────────────────────────

  async initialize() {
    try {
      console.log('🎤 Initializing Audio Analysis Engine...');
      
      // Create audio context
      this.audioContext = new (window.AudioContext || window.webkitAudioContext)();
      
      // Get microphone stream
      if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
        this.mediaStream = await navigator.mediaDevices.getUserMedia({ 
          audio: {
            echoCancellation: true,
            noiseSuppression: true,
            autoGainControl: false
          }
        });
      } else {
        console.warn('⚠️ Microphone not available');
        return false;
      }

      // Create analyser
      const source = this.audioContext.createMediaStreamSource(this.mediaStream);
      this.analyser = this.audioContext.createAnalyser();
      
      this.analyser.fftSize = 2048;
      this.analyser.smoothingTimeConstant = 0.8;
      
      source.connect(this.analyser);
      this.analyser.connect(this.audioContext.destination);
      
      // Allocate data arrays
      const bufferLength = this.analyser.frequencyBinCount;
      this.frequencyData = new Uint8Array(bufferLength);
      this.timeData = new Uint8Array(bufferLength);
      
      console.log('✅ Audio Analysis Engine initialized');
      return true;
    } catch (error) {
      console.error('❌ Failed to initialize audio:', error);
      return false;
    }
  },

  // ───────────────────────────────────────────────────────────
  // REAL-TIME ANALYSIS
  // ───────────────────────────────────────────────────────────

  /**
   * Update analysis data each frame
   */
  update() {
    if (!this.analyser) return;

    // Get current frequency/time data
    this.analyser.getByteFrequencyData(this.frequencyData);
    this.analyser.getByteTimeDomainData(this.timeData);

    // Update metrics
    this.updateVolume();
    this.updatePitch();
    this.detectPhonemes();
    this.updateVoiceCharacteristics();
  },

  // ───────────────────────────────────────────────────────────
  // VOLUME / ENERGY ANALYSIS
  // ───────────────────────────────────────────────────────────

  /**
   * Calculate RMS (root mean square) volume
   */
  updateVolume() {
    let sum = 0;
    for (let i = 0; i < this.timeData.length; i++) {
      const normalized = (this.timeData[i] - 128) / 128;
      sum += normalized * normalized;
    }
    
    const rms = Math.sqrt(sum / this.timeData.length);
    this.currentVolume = Math.max(0, Math.min(1, rms * 2));
    
    // Keep history for smoothing
    this.volumeHistory.push(this.currentVolume);
    if (this.volumeHistory.length > 10) {
      this.volumeHistory.shift();
    }
  },

  /**
   * Get smoothed volume (average of recent values)
   */
  getSmoothedVolume(windowSize = 5) {
    const window = this.volumeHistory.slice(-windowSize);
    const avg = window.reduce((a, b) => a + b, 0) / window.length;
    return avg;
  },

  // ───────────────────────────────────────────────────────────
  // PITCH DETECTION (Autocorrelation Method)
  // ───────────────────────────────────────────────────────────

  /**
   * Detect fundamental frequency (pitch)
   * Uses autocorrelation algorithm
   */
  updatePitch() {
    const SIZE = 4096;
    let MAX_SAMPLES = Math.floor(this.audioContext.sampleRate / 40);
    
    if (MAX_SAMPLES > SIZE) {
      MAX_SAMPLES = SIZE;
    }

    let best_offset = -1;
    let best_correlation = 0;
    let rms = 0;

    // Calculate RMS for confidence
    for (let i = 0; i < MAX_SAMPLES; i++) {
      const val = this.timeData[i];
      rms += val * val;
    }
    rms = Math.sqrt(rms / MAX_SAMPLES);

    // Not enough signal
    if (rms < 0.02) {
      this.pitch = 0;
      this.pitchConfidence = 0;
      return;
    }

    // Find the best correlation offset
    let lastCorrelation = 1;
    for (let offset = 1; offset < MAX_SAMPLES; offset++) {
      let correlation = 0;

      for (let i = 0; i < MAX_SAMPLES - offset; i++) {
        correlation += Math.abs(
          this.timeData[i] - this.timeData[i + offset]
        );
      }

      correlation = 1 - correlation / MAX_SAMPLES;
      
      if (correlation > 0.9 && correlation > lastCorrelation) {
        let foundGoodCorrelation = false;
        if (correlation > best_correlation) {
          best_correlation = correlation;
          best_offset = offset;
          foundGoodCorrelation = true;
        }
        
        if (foundGoodCorrelation) {
          // Interpolate to get a more accurate offset
          const shift = (
            this.timeData[best_offset + 1] - 
            this.timeData[best_offset - 1]
          ) / this.timeData[best_offset];
          
          const hz = this.audioContext.sampleRate / (best_offset + 8 * shift);
          this.pitch = hz;
          this.pitchConfidence = best_correlation;
          return;
        }
      }
      
      lastCorrelation = correlation;
    }

    if (best_correlation > 0.01) {
      this.pitch = this.audioContext.sampleRate / best_offset;
      this.pitchConfidence = best_correlation;
    } else {
      this.pitch = 0;
      this.pitchConfidence = 0;
    }
  },

  // ───────────────────────────────────────────────────────────
  // PHONEME DETECTION
  // ───────────────────────────────────────────────────────────

  /**
   * Detect probable phonemes from audio characteristics
   */
  detectPhonemes() {
    const phonemes = [];

    // Analyze frequency bands for phoneme characteristics
    const lowFreq = this.getFrequencyBandEnergy(0, 500);
    const midFreq = this.getFrequencyBandEnergy(500, 2000);
    const highFreq = this.getFrequencyBandEnergy(2000, 8000);

    const volume = this.getSmoothedVolume();
    const voicingStrength = this.pitch > 60 ? 1 : 0;

    // Fricative sounds (high frequency, unvoiced)
    if (highFreq > 0.7 && voicingStrength < 0.5) {
      if (highFreq > midFreq) {
        phonemes.push({ phoneme: 'S', confidence: highFreq });
      }
    }

    // Stops (sudden onset)
    if (this.hasOnset()) {
      phonemes.push({ phoneme: 'T', confidence: 0.5 });
    }

    // Vowels (mid-low voiced with strong energy)
    if (voicingStrength > 0.5 && volume > 0.3) {
      if (this.pitch > 150) {
        phonemes.push({ phoneme: 'AA', confidence: 0.6 });
      } else if (this.pitch > 100) {
        phonemes.push({ phoneme: 'AE', confidence: 0.6 });
      } else {
        phonemes.push({ phoneme: 'AH', confidence: 0.6 });
      }
    }

    return phonemes;
  },

  /**
   * Get energy in frequency band
   */
  getFrequencyBandEnergy(minHz, maxHz) {
    const nyquist = this.audioContext.sampleRate / 2;
    const minBin = Math.floor((minHz / nyquist) * this.frequencyData.length);
    const maxBin = Math.floor((maxHz / nyquist) * this.frequencyData.length);

    let energy = 0;
    for (let i = minBin; i < maxBin; i++) {
      energy += this.frequencyData[i];
    }

    return energy / (maxBin - minBin) / 255;
  },

  /**
   * Detect sudden audio onset (attack)
   */
  hasOnset(threshold = 0.1) {
    if (this.volumeHistory.length < 2) return false;
    
    const current = this.currentVolume;
    const previous = this.volumeHistory[this.volumeHistory.length - 2] || 0;
    
    return (current - previous) > threshold;
  },

  // ───────────────────────────────────────────────────────────
  // VOICE CHARACTERISTICS ANALYSIS
  // ───────────────────────────────────────────────────────────

  /**
   * Update overall voice characteristics
   */
  updateVoiceCharacteristics() {
    // Pitch (fundamental frequency)
    this.voiceCharacteristics.pitch = this.pitch;

    // Energy (volume)
    this.voiceCharacteristics.energy = this.getSmoothedVolume();

    // Voicing (presence of fundamental frequency)
    this.voiceCharacteristics.voicing = this.pitchConfidence;

    // Spectral centroid (brightness of voice)
    this.voiceCharacteristics.spectralCentroid = 
      this.calculateSpectralCentroid();
  },

  /**
   * Calculate spectral centroid (weighted average frequency)
   */
  calculateSpectralCentroid() {
    let numerator = 0;
    let denominator = 0;

    const nyquist = this.audioContext.sampleRate / 2;

    for (let i = 0; i < this.frequencyData.length; i++) {
      const freq = (i * nyquist) / this.frequencyData.length;
      const magnitude = this.frequencyData[i];
      
      numerator += freq * magnitude;
      denominator += magnitude;
    }

    return denominator > 0 ? numerator / denominator : 0;
  },

  // ───────────────────────────────────────────────────────────
  // EMOTION & SENTIMENT FROM VOICE
  // ───────────────────────────────────────────────────────────

  /**
   * Estimate emotion from voice characteristics
   */
  detectEmotion() {
    const pitch = this.pitch;
    const energy = this.voiceCharacteristics.energy;
    const brightness = this.voiceCharacteristics.spectralCentroid;

    let emotion = 'neutral';
    let confidence = 0.5;

    // Happy: high pitch, high energy, bright
    if (pitch > 150 && energy > 0.5 && brightness > 2000) {
      emotion = 'happy';
      confidence = 0.8;
    }
    // Sad: low pitch, low energy, dark
    else if (pitch < 100 && energy < 0.3 && brightness < 1500) {
      emotion = 'sad';
      confidence = 0.7;
    }
    // Excited: very high pitch, very high energy
    else if (pitch > 180 && energy > 0.7) {
      emotion = 'excited';
      confidence = 0.75;
    }
    // Angry: moderate-high pitch, high energy, harsh
    else if (pitch > 120 && energy > 0.6 && brightness > 2500) {
      emotion = 'angry';
      confidence = 0.7;
    }
    // Confused: unstable pitch, variable energy
    else if (Math.abs(pitch - 120) > 30) {
      emotion = 'confused';
      confidence = 0.6;
    }

    return { emotion, confidence };
  },

  /**
   * Get dominant spectral characteristics (timbre signature)
   */
  getTimbreSignature() {
    const mfcc = this.calculateMFCC();
    return mfcc.slice(0, 13); // 13 MFCC coefficients
  },

  /**
   * Simplified MFCC calculation
   */
  calculateMFCC() {
    // Placeholder: simplified MFCC (Mel-Frequency Cepstral Coefficients)
    // Full implementation would use Mel filterbank
    const coefficients = [];
    
    for (let i = 0; i < 13; i++) {
      const bandStart = Math.floor((i / 13) * this.frequencyData.length);
      const bandEnd = Math.floor(((i + 1) / 13) * this.frequencyData.length);
      
      let bandEnergy = 0;
      for (let j = bandStart; j < bandEnd; j++) {
        bandEnergy += this.frequencyData[j];
      }
      
      coefficients.push(bandEnergy / (bandEnd - bandStart));
    }
    
    return coefficients;
  },

  // ───────────────────────────────────────────────────────────
  // REAL-TIME LIP-SYNC STREAM
  // ───────────────────────────────────────────────────────────

  /**
   * Get current viseme for lip-sync
   */
  getCurrentViseme() {
    const phonemes = this.detectPhonemes();
    
    if (phonemes.length === 0) {
      return this.currentVolume > 0.1 ? 'A' : 'X';
    }

    // Pick phoneme with highest confidence
    const best = phonemes.reduce((a, b) => 
      a.confidence > b.confidence ? a : b
    );

    // Map to viseme
    const visemeMap = {
      'S': 'H', 'T': 'C', 'AA': 'A', 'AE': 'A', 'AH': 'A'
    };

    return visemeMap[best.phoneme] || 'A';
  },

  /**
   * Get mouth openness value (0-1)
   */
  getMouthOpenness() {
    return this.getSmoothedVolume() * 0.7 + 0.1;
  },

  // ───────────────────────────────────────────────────────────
  // STATISTICS & STATUS
  // ───────────────────────────────────────────────────────────

  getStats() {
    return {
      pitch: this.pitch.toFixed(1),
      pitchConfidence: this.pitchConfidence.toFixed(2),
      volume: this.getSmoothedVolume().toFixed(2),
      currentViseme: this.getCurrentViseme(),
      mouthOpenness: this.getMouthOpenness().toFixed(2),
      emotion: this.detectEmotion().emotion,
      spectralCentroid: this.voiceCharacteristics.spectralCentroid.toFixed(0)
    };
  },

  /**
   * Get audio stream ready status
   */
  isReady() {
    return this.mediaStream !== null && this.analyser !== null;
  },

  /**
   * Stop audio analysis
   */
  stop() {
    if (this.mediaStream) {
      this.mediaStream.getTracks().forEach(track => track.stop());
      this.mediaStream = null;
    }
    console.log('🛑 Audio analysis stopped');
  }
};

// ═══════════════════════════════════════════════════════════════
// EXPORT & INITIALIZATION
// ═══════════════════════════════════════════════════════════════

if (typeof module !== 'undefined' && module.exports) {
  module.exports = AudioAnalysisEngine;
}

console.log('✅ Audio Analysis Engine Loaded');
console.log('💡 Usage: await AudioAnalysisEngine.initialize()');
console.log('💡 Then: AudioAnalysisEngine.update() in animation loop');

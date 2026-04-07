/* ==========================================
   ARIA v2.0 – Phase 4: Avatar Engine v2.0
   Advanced Avatar with Expression & Control
   ========================================== */

/**
 * Enhanced avatar system with:
 * - Lip-sync animation
 * - Eye tracking and blinking
 * - Emotional expressions
 * - Head gestures and movements
 * - Audio analysis for mouth timing
 * - Real-time animation control
 */

// ═══════════════════════════════════════════════════════════════
// AVATAR EXPRESSION DEFINITIONS
// ═══════════════════════════════════════════════════════════════

const AVATAR_EXPRESSIONS = {
  neutral: {
    name: 'Neutral',
    eyes: { scale: 1.0, rotation: 0, openness: 1.0 },
    mouth: { scale: 0.5, openness: 0.0 },
    eyebrows: { height: 0, angle: 0 },
    head: { tilt: 0, turn: 0 }
  },
  
  happy: {
    name: 'Happy',
    eyes: { scale: 1.1, rotation: 0, openness: 0.8, crinkle: 0.3 },
    mouth: { scale: 1.2, openness: 0.6, corners_up: true },
    eyebrows: { height: 0.3, angle: 10 },
    head: { tilt: 2, turn: 0 }
  },
  
  sad: {
    name: 'Sad',
    eyes: { scale: 0.9, rotation: 0, openness: 0.7, moisture: 0.2 },
    mouth: { scale: 0.8, openness: -0.3, corners_down: true },
    eyebrows: { height: -0.2, angle: -10 },
    head: { tilt: -5, turn: 0 }
  },
  
  surprised: {
    name: 'Surprised',
    eyes: { scale: 1.3, rotation: 0, openness: 1.5, wide: true },
    mouth: { scale: 1.0, openness: 0.8, o_shape: true },
    eyebrows: { height: 0.5, angle: 0 },
    head: { tilt: -8, turn: 0 }
  },
  
  confused: {
    name: 'Confused',
    eyes: { scale: 1.0, rotation: 0, openness: 1.0, gaze_direction: 'up' },
    mouth: { scale: 0.8, openness: 0.1, tilt: -5 },
    eyebrows: { height: 0.2, angle: -15, close_together: true },
    head: { tilt: -5, turn: 0 }
  },
  
  excited: {
    name: 'Excited',
    eyes: { scale: 1.2, rotation: 0, openness: 1.2, brightness: 1.3 },
    mouth: { scale: 1.3, openness: 0.7, smile_strength: 0.8 },
    eyebrows: { height: 0.4, angle: 15 },
    head: { tilt: 3, turn: 0 }
  },
  
  thinking: {
    name: 'Thinking',
    eyes: { scale: 1.0, rotation: 0, openness: 1.0, gaze_direction: 'up_right' },
    mouth: { scale: 0.6, openness: 0.1 },
    eyebrows: { height: 0.1, angle: 5 },
    head: { tilt: 10, turn: 15 }
  },
  
  listening: {
    name: 'Listening',
    eyes: { scale: 1.0, rotation: 0, openness: 1.1, focus: true },
    mouth: { scale: 0.5, openness: 0.0 },
    eyebrows: { height: 0.1, angle: 0 },
    head: { tilt: 5, turn: 0 }
  }
};

// ═══════════════════════════════════════════════════════════════
// MOUTH SHAPES FOR LIP-SYNC (VISEMES)
// ═══════════════════════════════════════════════════════════════

const VISEMES = {
  // Viseme A: "a", "e", "i", "o", "u"
  'A': { mouth_open: 0.7, lip_round: 0.2 },
  // Viseme B: "b", "m", "p"
  'B': { mouth_open: 0.0, lip_round: 0.9, lips_together: true },
  // Viseme C: "c", "d", "g", "j", "k", "n", "s", "t", "y", "z"
  'C': { mouth_open: 0.2, lip_round: 0.3 },
  // Viseme D: "f", "v"
  'D': { mouth_open: 0.3, lip_round: 0.0, bottom_lip_in: true },
  // Viseme E: "L"
  'E': { mouth_open: 0.3, lip_round: 0.2, tongue_up: true },
  // Viseme F: "r", "w"
  'F': { mouth_open: 0.4, lip_round: 0.8 },
  // Viseme G: "th"
  'G': { mouth_open: 0.4, lip_round: 0.0, tongue_out: 0.3 },
  // Viseme H: "sh", "ch", "j"
  'H': { mouth_open: 0.3, lip_round: 0.5 },
  // Silence
  'X': { mouth_open: 0.0, lip_round: 0.0 }
};

// ═══════════════════════════════════════════════════════════════
// AVATAR ENGINE
// ═══════════════════════════════════════════════════════════════

const AvatarEngine = {
  
  // State
  currentExpression: 'neutral',
  targetExpression: 'neutral',
  expressionBlendTime: 0.5,
  currentMorphs: {},
  animationState: {},
  
  // Animation
  animations: {
    blink: {
      duration: 150,
      frequency: 5000,
      nextBlink: 0
    },
    breathing: {
      amplitude: 0.15,
      frequency: 3000,
      offset: 0
    },
    headShake: {
      active: false,
      duration: 400,
      angle: 15
    }
  },
  
  // Eye tracking
  eyeTracking: {
    enabled: true,
    targetX: 0,
    targetY: 0,
    smoothness: 0.1,
    currentX: 0,
    currentY: 0
  },

  // Lip-sync
  lipSync: {
    enabled: true,
    currentViseme: 'X',
    targetViseme: 'X',
    blendTime: 0.1,
    blendProgress: 0,
    phonemeData: []
  },

  // ───────────────────────────────────────────────────────────
  // INITIALIZATION
  // ───────────────────────────────────────────────────────────

  initialize: function() {
    console.log('🎭 Initializing Avatar Engine v2.0...');
    
    // Set initial morph targets
    this.setExpression('neutral');
    
    // Start animation loop
    this.startAnimationLoop();
    
    // Initialize microphone listener (for lip-sync)
    if (typeof VoiceInput !== 'undefined') {
      this.setupMicrophoneListener();
    }
    
    console.log('✅ Avatar Engine initialized');
    return true;
  },

  // ───────────────────────────────────────────────────────────
  // EXPRESSION CONTROL
  // ───────────────────────────────────────────────────────────

  /**
   * Set avatar expression with smooth blending
   * @param {string} expression - expression name
   * @param {number} blendTime - transition time in seconds
   */
  setExpression: function(expression, blendTime = 0.5) {
    if (!AVATAR_EXPRESSIONS[expression]) {
      console.warn(`⚠️ Unknown expression: ${expression}`);
      return false;
    }

    this.targetExpression = expression;
    this.expressionBlendTime = blendTime;
    
    console.log(`😊 Transitioning to: ${expression}`);
    
    // Update morph targets
    this.blendExpressions(expression, blendTime);
    
    return true;
  },

  /**
   * Blend between two expressions
   */
  blendExpressions: function(targetExpr, blendTime) {
    const target = AVATAR_EXPRESSIONS[targetExpr];
    const current = AVATAR_EXPRESSIONS[this.currentExpression];
    
    if (!target || !current) return;

    // Interpolate morph targets
    const blendedMorphs = {};
    Object.keys(target).forEach(key => {
      if (typeof target[key] === 'number') {
        const start = current[key] || 0;
        const end = target[key];
        
        // Animate over blendTime
        this.animateMorphTarget(key, start, end, blendTime);
      } else if (typeof target[key] === 'object') {
        Object.keys(target[key]).forEach(subKey => {
          const morphKey = `${key}_${subKey}`;
          const start = current[key]?.[subKey] || 0;
          const end = target[key][subKey];
          
          this.animateMorphTarget(morphKey, start, end, blendTime);
        });
      }
    });

    this.currentExpression = targetExpr;
  },

  /**
   * Animate individual morph target
   */
  animateMorphTarget: function(morphName, startValue, endValue, duration) {
    const startTime = Date.now();
    
    const animate = () => {
      const elapsed = (Date.now() - startTime) / 1000;
      const progress = Math.min(elapsed / duration, 1.0);
      
      // Easing function (ease-in-out)
      const eased = progress < 0.5 
        ? 2 * progress * progress 
        : -1 + (4 - 2 * progress) * progress;
      
      const value = startValue + (endValue - startValue) * eased;
      this.currentMorphs[morphName] = value;
      
      if (progress < 1.0) {
        requestAnimationFrame(animate);
      }
    };
    
    animate();
  },

  /**
   * Get emotion from sentiment analysis
   * Maps sentiment to avatar expression
   */
  emotionFromSentiment: function(sentiment) {
    const emotions = {
      positive: 'happy',
      neutral: 'listening',
      negative: 'sad',
      excited: 'excited',
      confused: 'confused',
      thinking: 'thinking',
      surprised: 'surprised'
    };
    
    return emotions[sentiment] || 'neutral';
  },

  /**
   * React to user sentiment in real-time
   */
  respondToSentiment: function(sentiment, intensity = 0.5) {
    const emotion = this.emotionFromSentiment(sentiment);
    const blendTime = intensity * 0.5 + 0.3;
    
    this.setExpression(emotion, blendTime);
    console.log(`💭 Sentiment detected: ${sentiment} → ${emotion}`);
  },

  // ───────────────────────────────────────────────────────────
  // LIP-SYNC SYSTEM
  // ───────────────────────────────────────────────────────────

  /**
   * Set current viseme (mouth shape for speech sound)
   */
  setViseme: function(viseme, duration = 100) {
    if (!VISEMES[viseme]) {
      console.warn(`⚠️ Unknown viseme: ${viseme}`);
      viseme = 'X';
    }

    this.lipSync.targetViseme = viseme;
    
    // Blend to new viseme
    const start = this.lipSync.blendProgress;
    const startTime = Date.now();
    
    const animate = () => {
      const elapsed = Date.now() - startTime;
      const progress = Math.min(elapsed / this.lipSync.blendTime, 1.0);
      
      this.lipSync.blendProgress = start + (1 - start) * progress;
      
      const current = VISEMES[this.lipSync.currentViseme] || VISEMES['X'];
      const target = VISEMES[viseme] || VISEMES['X'];
      
      // Apply blended viseme
      Object.keys(target).forEach(key => {
        const value = current[key] * (1 - progress) + target[key] * progress;
        this.currentMorphs[`mouth_${key}`] = value;
      });
      
      if (progress < 1.0) {
        requestAnimationFrame(animate);
      } else {
        this.lipSync.currentViseme = viseme;
        this.lipSync.blendProgress = 0;
      }
    };
    
    animate();
  },

  /**
   * Analyze audio for phonemes and apply lip-sync
   */
  analyzeAudioForLipSync: function(audioBuffer, sampleRate) {
    // Convert audio to phoneme sequence
    const phonemes = this.extractPhonemes(audioBuffer, sampleRate);
    
    // Map phonemes to visemes
    const visemeSequence = phonemes.map(ph => this.phonemeToViseme(ph.phoneme));
    
    // Apply lip-sync animation
    this.applyLipSyncSequence(visemeSequence, phonemes);
  },

  /**
   * Convert phoneme to viseme
   */
  phonemeToViseme: function(phoneme) {
    const mapping = {
      'AA': 'A', 'AE': 'A', 'AH': 'A', 'AO': 'A', 'AW': 'A',
      'AY': 'A', 'EH': 'A', 'ER': 'F', 'EY': 'A',
      'IH': 'A', 'IY': 'A', 'OW': 'F', 'OY': 'A',
      'UH': 'F', 'UW': 'F',
      'B': 'B', 'M': 'B', 'P': 'B',
      'D': 'C', 'G': 'C', 'K': 'C', 'N': 'C', 'S': 'C', 'T': 'C', 'Z': 'C',
      'F': 'D', 'V': 'D',
      'L': 'E',
      'R': 'F', 'W': 'F',
      'CH': 'H', 'JH': 'H', 'SH': 'H',
      'TH': 'G',
      'SIL': 'X'
    };
    
    return mapping[phoneme] || 'X';
  },

  /**
   * Extract phonemes from audio (simplified - would use speech recognition in production)
   */
  extractPhonemes: function(audioBuffer, sampleRate) {
    // Placeholder for advanced audio analysis
    // In production, would use speech-to-text with phoneme timing
    return [
      { phoneme: 'SIL', start: 0, end: 100 },
      { phoneme: 'H', start: 100, end: 200 }
    ];
  },

  /**
   * Apply lip-sync sequence to avatar
   */
  applyLipSyncSequence: function(visemeSequence, timings) {
    let currentTime = 0;
    
    visemeSequence.forEach((viseme, index) => {
      const timing = timings[index] || { end: currentTime + 100 };
      const duration = timing.end - currentTime;
      
      setTimeout(() => {
        this.setViseme(viseme, duration);
      }, currentTime);
      
      currentTime = timing.end;
    });
  },

  // ───────────────────────────────────────────────────────────
  // EYE TRACKING & BLINKING
  // ───────────────────────────────────────────────────────────

  /**
   * Update eye gaze towards target position
   */
  setEyeGaze: function(x, y) {
    // Normalize to -1 to 1 range
    x = Math.max(-1, Math.min(1, x));
    y = Math.max(-1, Math.min(1, y));
    
    this.eyeTracking.targetX = x;
    this.eyeTracking.targetY = y;
  },

  /**
   * Make avatar look at specific position on screen
   */
  lookAt: function(screenX, screenY, screenWidth, screenHeight) {
    // Convert screen coordinates to normalized eye gaze
    const x = (screenX / screenWidth) * 2 - 1;
    const y = (screenY / screenHeight) * 2 - 1;
    
    this.setEyeGaze(x, y);
  },

  /**
   * Blink animation
   */
  blink: function(duration = 150) {
    const startTime = Date.now();
    
    const animate = () => {
      const elapsed = Date.now() - startTime;
      const progress = Math.min(elapsed / duration, 1.0);
      
      // Blink: close then open
      const blinkPhase = progress < 0.5 ? progress * 2 : (1 - progress) * 2;
      const closedness = Math.sin(blinkPhase * Math.PI);
      
      this.currentMorphs.eye_closedness = closedness;
      
      if (progress < 1.0) {
        requestAnimationFrame(animate);
      } else {
        this.currentMorphs.eye_closedness = 0;
      }
    };
    
    animate();
  },

  /**
   * Start automatic blinking
   */
  startBlinking: function(frequency = 5000) {
    const blink = () => {
      this.blink(150);
      setTimeout(blink, frequency + Math.random() * 2000 - 1000);
    };
    
    blink();
  },

  // ───────────────────────────────────────────────────────────
  // HEAD GESTURES & MOVEMENT
  // ───────────────────────────────────────────────────────────

  /**
   * Head tilt/nod
   */
  nod: function(count = 1, speed = 400) {
    for (let i = 0; i < count; i++) {
      setTimeout(() => {
        this.animateHeadMovement('nod', speed);
      }, i * speed);
    }
  },

  /**
   * Head shake (side to side)
   */
  shake: function(count = 1, speed = 400) {
    for (let i = 0; i < count; i++) {
      setTimeout(() => {
        this.animateHeadMovement('shake', speed);
      }, i * speed);
    }
  },

  /**
   * Head tilt (left/right)
   */
  tilt: function(direction = 'left', angle = 20, duration = 500) {
    const sign = direction === 'left' ? 1 : -1;
    const startTime = Date.now();
    
    const animate = () => {
      const elapsed = (Date.now() - startTime) / 1000;
      const progress = Math.min(elapsed / (duration / 1000), 1.0);
      
      // Easing
      const eased = progress < 0.5 
        ? 2 * progress * progress 
        : -1 + (4 - 2 * progress) * progress;
      
      const rotation = sign * angle * Math.sin(eased * Math.PI);
      this.currentMorphs.head_rotation_z = rotation;
      
      if (progress < 1.0) {
        requestAnimationFrame(animate);
      } else {
        this.currentMorphs.head_rotation_z = 0;
      }
    };
    
    animate();
  },

  /**
   * Animate head movement
   */
  animateHeadMovement: function(type, duration) {
    const startTime = Date.now();
    
    const animate = () => {
      const elapsed = Date.now() - startTime;
      const progress = Math.min(elapsed / duration, 1.0);
      
      if (type === 'nod') {
        // Nod: up (positive) then down (negative)
        const phase = progress < 0.5 ? progress * 2 : (1 - progress) * 2;
        const tilt = Math.sin(phase * Math.PI) * 15;
        this.currentMorphs.head_tilt = tilt;
      } else if (type === 'shake') {
        // Shake: left-right oscillation
        const turns = 3;
        const turn = Math.sin(progress * Math.PI * turns * 2) * 20;
        this.currentMorphs.head_turn = turn;
      }
      
      if (progress < 1.0) {
        requestAnimationFrame(animate);
      } else {
        this.currentMorphs.head_tilt = 0;
        this.currentMorphs.head_turn = 0;
      }
    };
    
    animate();
  },

  // ───────────────────────────────────────────────────────────
  // IDLE BEHAVIORS & BREATHING
  // ───────────────────────────────────────────────────────────

  /**
   * Start idle breathing animation
   */
  startBreathing: function() {
    const startTime = Date.now();
    
    const animate = () => {
      const elapsed = (Date.now() - startTime) / 1000;
      const phase = (elapsed / 3) % 1;
      
      // Subtle chest/body breathing
      const breathAmount = Math.sin(phase * Math.PI * 2) * 0.1;
      this.currentMorphs.body_scale_y = 1.0 + breathAmount;
      
      requestAnimationFrame(animate);
    };
    
    animate();
  },

  /**
   * Random idle movements (head micro-movements)
   */
  startIdleMovements: function() {
    const randomMove = () => {
      const moves = [
        () => this.tilt('left', 5, 800),
        () => this.tilt('right', 5, 800),
        () => this.nod(1, 400)
      ];
      
      const randomIndex = Math.floor(Math.random() * moves.length);
      moves[randomIndex]();
      
      setTimeout(randomMove, 3000 + Math.random() * 3000);
    };
    
    randomMove();
  },

  // ───────────────────────────────────────────────────────────
  // SMOOTH EYE TRACKING UPDATE
  // ───────────────────────────────────────────────────────────

  /**
   * Smooth interpolation for eye tracking
   */
  updateEyeTracking: function() {
    const smoothness = this.eyeTracking.smoothness;
    
    this.eyeTracking.currentX += 
      (this.eyeTracking.targetX - this.eyeTracking.currentX) * smoothness;
    this.eyeTracking.currentY += 
      (this.eyeTracking.targetY - this.eyeTracking.currentY) * smoothness;
    
    this.currentMorphs.eye_gaze_x = this.eyeTracking.currentX;
    this.currentMorphs.eye_gaze_y = this.eyeTracking.currentY;
  },

  // ───────────────────────────────────────────────────────────
  // MICROPHONE INTEGRATION FOR LIP-SYNC
  // ───────────────────────────────────────────────────────────

  setupMicrophoneListener: function() {
    if (!navigator.mediaDevices?.getUserMedia) {
      console.warn('⚠️ Microphone not available for lip-sync');
      return;
    }

    // Would be fully implemented with Web Audio API
    console.log('🎤 Microphone listener ready (placeholder)');
  },

  // ───────────────────────────────────────────────────────────
  // ANIMATION LOOP
  // ───────────────────────────────────────────────────────────

  startAnimationLoop: function() {
    const animate = () => {
      // Update eye tracking
      this.updateEyeTracking();
      
      // Update morph targets in avatar renderer
      if (typeof updateAvatarMorphs === 'function') {
        updateAvatarMorphs(this.currentMorphs);
      }
      
      requestAnimationFrame(animate);
    };
    
    animate();
    console.log('🎬 Animation loop started');
  },

  // ───────────────────────────────────────────────────────────
  // COMPLEX SEQUENCES
  // ───────────────────────────────────────────────────────────

  /**
   * Thinking gesture sequence
   */
  think: function() {
    this.setExpression('thinking', 0.3);
    this.tilt('left', 15, 500);
  },

  /**
   * Greeting gesture sequence
   */
  greet: function() {
    this.setExpression('happy', 0.3);
    this.nod(2, 400);
  },

  /**
   * Confused gesture sequence
   */
  confused: function() {
    this.setExpression('confused', 0.3);
    this.shake(1, 400);
  },

  /**
   * Agreement gesture sequence
   */
  agree: function() {
    this.setExpression('happy', 0.3);
    this.nod(3, 300);
  },

  /**
   * Disagreement gesture sequence
   */
  disagree: function() {
    this.setExpression('sad', 0.3);
    this.shake(2, 400);
  },

  /**
   * Listening gesture (maintain expression, subtle movements)
   */
  listen: function() {
    this.setExpression('listening', 0.3);
    this.startIdleMovements();
  },

  // ───────────────────────────────────────────────────────────
  // SYSTEM STATUS & STATS
  // ───────────────────────────────────────────────────────────

  getStats: function() {
    return {
      currentExpression: this.currentExpression,
      targetExpression: this.targetExpression,
      eyeTrackingEnabled: this.eyeTracking.enabled,
      lipSyncEnabled: this.lipSync.enabled,
      currentViseme: this.lipSync.currentViseme,
      morphTargets: Object.keys(this.currentMorphs).length,
      eyeGazeX: this.eyeTracking.currentX.toFixed(2),
      eyeGazeY: this.eyeTracking.currentY.toFixed(2)
    };
  },

  /**
   * Reset to neutral state
   */
  reset: function() {
    this.setExpression('neutral', 0.5);
    this.currentMorphs = {};
    this.lipSync.currentViseme = 'X';
    console.log('🔄 Avatar reset to neutral');
  }
};

// ═══════════════════════════════════════════════════════════════
// EXPORT & INITIALIZATION
// ═══════════════════════════════════════════════════════════════

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { AvatarEngine, AVATAR_EXPRESSIONS, VISEMES };
}

console.log('✅ Avatar Engine v2.0 Loaded');
console.log('💡 Expressions: ' + Object.keys(AVATAR_EXPRESSIONS).join(', '));
console.log('💡 Usage: AvatarEngine.initialize() then AvatarEngine.setExpression(...)');

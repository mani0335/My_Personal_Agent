/* ==========================================
   ARIA – Main Agent Brain (agent.js)
   Connects: Avatar + Voice + AI + Memory + Commands + UI
   ========================================== */

(function () {
  'use strict';

  // ============================================================
  // STATE
  // ============================================================
  // Groq API config (for AI and voice transcription)
  const GROQ_API_URL = 'https://api.groq.com/openai/v1/chat/completions';
  const GROQ_WHISPER_URL = 'https://api.groq.com/openai/v1/audio/transcriptions';
  const GROQ_MODEL = 'llama-3.3-70b-versatile';
  const DEEPGRAM_API_URL = 'https://api.deepgram.com/v1/listen';
  
  // API Keys (load from localStorage or use placeholder for demo)
  const GROQ_API_KEY = 'gsk_demo_key_replace_with_your_api_key';
  const DEEPGRAM_API_KEY = 'deepgram_demo_key_replace_with_your_api_key';

  const state = {
    groqKey: localStorage.getItem('aria_groq_key') || GROQ_API_KEY,
    deepgramKey: localStorage.getItem('aria_deepgram_key') || DEEPGRAM_API_KEY,
    apiKey: localStorage.getItem('aria_api_key') || GROQ_API_KEY, // Fallback for backwards compat
    isListening: false,
    isSpeaking: false,
    isThinking: false,
    alwaysListening: localStorage.getItem('aria_always_listening') !== 'false', // ✅ DEFAULT: Always Listening ON
    voiceSpeed: parseFloat(localStorage.getItem('aria_voice_speed')) || 1,
    voicePitch: parseFloat(localStorage.getItem('aria_voice_pitch')) || 1.1,
    voiceLang: localStorage.getItem('aria_voice_lang') || 'en-US',
    isDragging: false,
    dragStart: { x: 0, y: 0 },
    windowStart: { x: 0, y: 0 },
    currentPanel: 'chat',
    conversationHistory: [],
    recognition: null,
    currentUtterance: null,
    accentRGB: [0, 245, 255],
  };

  // ============================================================
  // 🔊 GLOBAL AUDIO MANAGEMENT (Single context + queue)
  // ============================================================
  let globalAudioContext = null;
  let currentAudioSource = null;
  let voiceQueue = [];
  let isPlayingVoice = false;

  function getAudioContext() {
    if (!globalAudioContext) {
      globalAudioContext = new (window.AudioContext || window.webkitAudioContext)();
      console.log('✅ Global audio context created');
    }
    return globalAudioContext;
  }

  async function queueVoiceOutput(text, callback) {
    voiceQueue.push({ text, callback });
    console.log(`📋 Voice queued (${voiceQueue.length} items). Current playing: ${isPlayingVoice}`);
    
    if (!isPlayingVoice) {
      processVoiceQueue();
    }
  }

  async function processVoiceQueue() {
    if (voiceQueue.length === 0 || isPlayingVoice) return;
    
    const { text, callback } = voiceQueue.shift();
    isPlayingVoice = true;
    
    console.log(`🎤 Processing voice: "${text.substring(0, 50)}..."`);
    await playAudio(text);
    
    isPlayingVoice = false;
    callback?.();
    
    // Process next in queue
    if (voiceQueue.length > 0) {
      setTimeout(processVoiceQueue, 300);
    }
  }

  async function playAudio(text) {
    try {
      state.isSpeaking = true;
      setStatus('Speaking...', 'speak');

      const cleanText = text.replace(/\*\*(.*?)\*\*/g, '$1').replace(/[🎤🧠🔊🤖✨🌟💪🚀🔍▶📅🕐🧮🌤😄💸🐛📚🌊🍫👓🎬🎵📧💼🐙🐦📷👋😊🌐💼]/gu, '');

      console.log('🎤 Fetching Deepgram audio...');

      const response = await fetch('https://api.deepgram.com/v1/speak?model=aura-asteria-en&encoding=linear16', {
        method: 'POST',
        headers: {
          'Authorization': `Token ${state.deepgramKey}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ text: cleanText })
      });

      if (!response.ok) throw new Error(`HTTP ${response.status}`);

      const audioBuffer = await response.arrayBuffer();
      console.log('✅ Audio received, size:', audioBuffer.byteLength);

      const ctx = getAudioContext();
      const audioData = await ctx.decodeAudioData(audioBuffer);
      const source = ctx.createBufferSource();
      
      source.buffer = audioData;
      source.connect(ctx.destination);

      const duration = audioData.duration;
      console.log(`📊 Audio duration: ${duration.toFixed(2)}s`);

      return new Promise((resolve) => {
        source.onended = () => {
          console.log('✅ Audio finished playing');
          state.isSpeaking = false;
          setStatus('Ready', 'idle');
          resolve();
        };

        source.start(0);
        
        // Safety timeout (1.5x duration)
        setTimeout(() => {
          if (source) {
            try { source.stop(); } catch (e) {}
          }
          state.isSpeaking = false;
          setStatus('Ready', 'idle');
          resolve();
        }, Math.max((duration + 2) * 1000, 500));
      });
    } catch (err) {
      console.error('❌ Audio error:', err);
      state.isSpeaking = false;
      setStatus('Ready', 'idle');
    }
  }

  // ============================================================
  // DOM REFS
  // ============================================================
  const $ = id => document.getElementById(id);
  const dom = {
    window:         $('agent-window'),
    pill:           $('agent-pill'),
    dragHandle:     $('drag-handle'),
    chatLog:        $('chat-log'),
    statusText:     $('status-text'),
    statusDot:      $('status-dot'),
    micBtn:         $('btn-mic'),
    textInput:      $('text-input'),
    sendBtn:        $('btn-send'),
    minimizeBtn:    $('btn-minimize'),
    closeBtn:       $('btn-close'),
    apiKeyInput:    $('api-key-input'),
    saveKeyBtn:     $('btn-save-key'),
    testMicBtn:     $('btn-test-mic'),
    micTestResult:  $('mic-test-result'),
    voiceSpeed:     $('voice-speed'),
    voicePitch:     $('voice-pitch'),
    voiceLang:      $('voice-lang'),
    speedVal:       $('speed-val'),
    pitchVal:       $('pitch-val'),
    waveCanvas:     $('wave-canvas'),
    settingsPanel:  $('settings-panel'),
    memoryPanel:    $('memory-panel'),
    memoryList:     $('memory-list'),
    clearMemBtn:    $('btn-clear-memory'),
    navBtns:        document.querySelectorAll('.nav-btn'),
    cmdChips:       document.querySelectorAll('.cmd-chip'),
    colorPicks:     document.querySelectorAll('.color-pick'),
    ripples:        [document.getElementById('ripple1'), document.getElementById('ripple2'), document.getElementById('ripple3')],
    quickCmds:      $('quick-commands'),
    avatarGlow:     $('avatar-glow'),
  };

  // ============================================================
  // AVATAR
  // ============================================================
  const avatar = new ARIAAvatar('avatar-canvas');
  if (dom.apiKeyInput) dom.apiKeyInput.value = state.groqKey;

  avatar.start();
  
  // Debug startup
  console.log('🚀 ARIA Startup Debug:');
  console.log('   Groq Key exists:', !!state.groqKey);
  console.log('   Groq Key preview:', state.groqKey ? state.groqKey.substring(0, 15) + '...' : 'NONE');
  console.log('   Deepgram Key:', !!state.deepgramKey);
  
  // Add guidance if no real Groq API key
  if (!state.groqKey || state.groqKey === 'gsk_gsk' || state.groqKey.length < 20) {
    console.warn('⚠️  No valid Groq API key! Go to Settings and enter your Groq API key');
    setTimeout(() => {
      if (dom.navBtns && dom.navBtns.length > 0) {
        addMessage('aria', '🔑 **Setup Required:**\\n1. Go to ⚙️ Settings\\n2. Paste your Groq API key (starts with **gsk_**)\\n3. Click **Save**\\n\\nGet free key at **groq.com**');
      }
    }, 2000);
  }

  // Start listening based on user preference (continuous or wake word)
  setTimeout(() => {
    if (state.alwaysListening) {
      console.log('🎤 🎤 🎤 ALWAYS LISTENING MODE - ACTIVE (no wake word needed)');
      addMessage('aria', '🎤 **Always Listening - ACTIVE!** Just speak naturally. Say "**stop**" to pause.');
      startContinuousListening();
    } else {
      console.log('🔔 Starting Wake Word Detection (say "Buddy")');
      addMessage('aria', '🎙️ Say "**Hey Buddy**" to activate!');
      startWakeWordDetection();
    }
  }, 2500);

  // ============================================================
  // WAVE VISUALIZER
  // ============================================================
  const waveCtx = dom.waveCanvas.getContext('2d');
  let wavePhase = 0;
  let waveActive = false;
  let waveAmplitude = 0;

  function drawWave() {
    const W = dom.waveCanvas.width;
    const H = dom.waveCanvas.height;
    const [ar, ag, ab] = state.accentRGB;

    waveCtx.clearRect(0, 0, W, H);

    if (!waveActive) {
      waveAmplitude *= 0.9;
    }

    if (waveAmplitude < 0.5 && !waveActive) {
      // Draw flat line
      waveCtx.strokeStyle = `rgba(${ar},${ag},${ab},0.2)`;
      waveCtx.lineWidth = 1;
      waveCtx.beginPath();
      waveCtx.moveTo(0, H / 2);
      waveCtx.lineTo(W, H / 2);
      waveCtx.stroke();
    } else {
      // Animated wave
      waveCtx.strokeStyle = `rgba(${ar},${ag},${ab},0.7)`;
      waveCtx.lineWidth = 2;
      waveCtx.shadowColor = `rgba(${ar},${ag},${ab},0.4)`;
      waveCtx.shadowBlur = 6;
      waveCtx.beginPath();

      for (let x = 0; x <= W; x++) {
        const t = x / W;
        const amp = waveAmplitude * (1 - Math.abs(t - 0.5) * 2);
        const y = H / 2
          + Math.sin(t * Math.PI * 8 + wavePhase) * amp * 0.6
          + Math.sin(t * Math.PI * 4 - wavePhase * 1.3) * amp * 0.4;
        if (x === 0) waveCtx.moveTo(x, y);
        else waveCtx.lineTo(x, y);
      }
      waveCtx.stroke();
      waveCtx.shadowBlur = 0;

      wavePhase += 0.15;
      if (waveActive) waveAmplitude = Math.min(20, waveAmplitude + 1);
    }

    requestAnimationFrame(drawWave);
  }

  drawWave();

  // ============================================================
  // STATUS
  // ============================================================
  function setStatus(text, mode) {
    dom.statusText.textContent = text;
    dom.statusDot.style.background = mode === 'listen' ? '#a855f7'
      : mode === 'speak' ? '#f59e0b'
        : mode === 'think' ? '#f43f5e'
          : 'var(--accent)';

    // Ripples
    dom.ripples.forEach(r => r.classList.toggle('active', mode === 'listen' || mode === 'speak'));

    // Avatar state
    avatar.setState(
      mode === 'listen' ? 'listening'
        : mode === 'speak' ? 'speaking'
          : mode === 'think' ? 'thinking'
            : 'idle'
    );

    // Wave
    waveActive = (mode === 'listen' || mode === 'speak');
    if (mode === 'speak') waveAmplitude = 15;
    if (mode === 'listen') waveAmplitude = 10;

    // Mic button
    dom.micBtn.classList.toggle('listening', mode === 'listen');
    dom.micBtn.classList.toggle('speaking', mode === 'speak');
  }

  // ============================================================
  // CHAT MESSAGES
  // ============================================================
  function addMessage(who, text) {
    const div = document.createElement('div');
    div.className = `message ${who === 'aria' ? 'aria-msg' : 'user-msg'}`;

    const bubble = document.createElement('div');
    bubble.className = 'msg-bubble';

    // Support **bold** markdown
    bubble.innerHTML = text
      .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
      .replace(/\n/g, '<br>');

    div.appendChild(bubble);
    dom.chatLog.appendChild(div);
    dom.chatLog.scrollTop = dom.chatLog.scrollHeight;

    // Animate in
    bubble.style.opacity = '0';
    bubble.style.transform = 'translateY(8px)';
    requestAnimationFrame(() => {
      bubble.style.transition = 'opacity 0.3s ease, transform 0.3s ease';
      bubble.style.opacity = '1';
      bubble.style.transform = 'translateY(0)';
    });
  }

  function addTypingIndicator() {
    const div = document.createElement('div');
    div.className = 'message aria-msg';
    div.id = 'typing-indicator';
    div.innerHTML = '<div class="msg-bubble"><div class="typing-bubble"><span></span><span></span><span></span></div></div>';
    dom.chatLog.appendChild(div);
    dom.chatLog.scrollTop = dom.chatLog.scrollHeight;
  }

  function removeTypingIndicator() {
    const ind = document.getElementById('typing-indicator');
    if (ind) ind.remove();
  }

  function showToast(msg) {
    const t = document.createElement('div');
    t.className = 'toast';
    t.textContent = msg;
    document.body.appendChild(t);
    setTimeout(() => t.remove(), 2500);
  }

  // ============================================================
  // SPEECH SYNTHESIS (TTS)
  // ============================================================
  // ============================================================
  // TEXT-TO-SPEECH (TTS) — Deepgram + Browser Fallback
  // ============================================================
  async function speakWithDeepgram(text, onEnd) {
    if (!state.deepgramKey || state.deepgramKey === 'gsk_gsk' || state.deepgramKey.length < 20) {
      console.error('❌ No valid Deepgram key');
      onEnd?.();
      return;
    }

    // Queue this voice output (prevents overlapping audio)
    queueVoiceOutput(text, onEnd);
  }

  function speak(text, onEnd) {
    if (!('speechSynthesis' in window)) {
      if (onEnd) onEnd();
      return;
    }

    window.speechSynthesis.cancel();
    const cleanText = text.replace(/\*\*(.*?)\*\*/g, '$1').replace(/[🎤🧠🔊🤖✨🌟💪🚀🔍▶📅🕐🧮🌤😄💸🐛📚🌊🍫👓🎬🎵📧💼🐙🐦📷👋😊🌐💼]/gu, '');

    const utterance = new SpeechSynthesisUtterance(cleanText);
    utterance.rate = state.voiceSpeed;
    utterance.pitch = state.voicePitch;
    utterance.volume = 1;
    utterance.lang = state.voiceLang;

    // Pick voice matching language preference
    const voices = window.speechSynthesis.getVoices();
    const preferred =
      voices.find(v => v.lang === state.voiceLang && v.name.includes('Google')) ||
      voices.find(v => v.lang === state.voiceLang) ||
      voices.find(v => v.name.includes('Google') && v.lang.startsWith('en')) ||
      voices.find(v => v.lang.startsWith('en')) ||
      voices[0];

    if (preferred) utterance.voice = preferred;

    state.currentUtterance = utterance;
    state.isSpeaking = true;
    setStatus('Speaking...', 'speak');

    utterance.onend = () => {
      state.isSpeaking = false;
      setStatus('Ready', 'idle');
      if (onEnd) onEnd();
    };

    utterance.onerror = () => {
      state.isSpeaking = false;
      setStatus('Ready', 'idle');
      if (onEnd) onEnd();
    };

    window.speechSynthesis.speak(utterance);
  }

  // ============================================================
  // SPEECH RECOGNITION — Deepgram via MediaRecorder
  // (Web SpeechRecognition does NOT work in Electron natively)
  // ============================================================
  let mediaRecorder  = null;
  let audioChunks    = [];
  let micStream      = null;
  let audioContext   = null;
  let silenceTimer   = null;
  let maxTimer       = null;
  let hasHeardVoice  = false;   // true once mic picks up sound above threshold

  // Tuning knobs
  const SILENCE_THRESHOLD  = 18;   // RMS below this = silence  (0-255)
  const SILENCE_AFTER_MS   = 1000; // ✅ OPTIMIZED: Reduced from 1600ms to 1000ms for faster response
  const MIN_SPEECH_MS      = 300;  // ✅ OPTIMIZED: Reduced from 400ms to 300ms (respond sooner)
  const MAX_RECORD_MS      = 8000; // hard cap — stop even if still speaking

  async function startListening() {
    if (state.isListening || state.isSpeaking || state.isThinking) return;

    // Check for Groq API key first
    if (!state.groqKey || state.groqKey === 'gsk_gsk' || state.groqKey.includes('aa36c73a8')) {
      setStatus('🔑 API key needed', 'idle');
      addMessage('aria', '🔑 I need your Groq API key to transcribe speech! Go to ⚙️ Settings and add it.');
      return;
    }

    // ── 1. Open microphone ──────────────────────────────────────
    try {
      micStream = await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
      console.log('✅ Microphone access granted');
    } catch (err) {
      console.error('❌ Microphone error:', err);
      setStatus('❌ Mic denied', 'idle');
      
      if (err.name === 'NotAllowedError') {
        showToast('🎤 Microphone permission denied. Check your system settings.');
        addMessage('aria', '⚠️ Microphone permission denied. Please allow microphone access in your system settings.');
      } else if (err.name === 'NotFoundError') {
        showToast('🎤 No microphone device found.');
        addMessage('aria', '⚠️ No microphone detected. Check your audio device.');
      } else {
        showToast('🎤 Microphone error: ' + err.message);
        addMessage('aria', '❌ Microphone error: ' + err.message);
      }
      return;
    }

    // ── 2. Set up Web Audio for volume monitoring ───────────────
    audioContext = new AudioContext();
    const source   = audioContext.createMediaStreamSource(micStream);
    const analyser = audioContext.createAnalyser();
    analyser.fftSize = 512;
    source.connect(analyser);
    const freqData = new Uint8Array(analyser.frequencyBinCount);

    // ── 3. MediaRecorder ────────────────────────────────────────
    audioChunks = [];
    mediaRecorder = new MediaRecorder(micStream, { mimeType: 'audio/webm' });
    mediaRecorder.ondataavailable = (e) => {
      if (e.data.size > 0) audioChunks.push(e.data);
    };
    mediaRecorder.onstop = async () => {
      _cleanupMic();
      const blob = new Blob(audioChunks, { type: 'audio/webm' });
      audioChunks = [];
      if (blob.size < 800) {
        setStatus('Ready', 'idle');
        // Restart wake word if nothing was said
        setTimeout(startWakeWordDetection, 500);
        return;
      }
      await transcribeWithWhisper(blob);
    };

    mediaRecorder.start(100); // emit data every 100ms
    state.isListening = true;
    hasHeardVoice = false;
    setStatus('🎙️ Listening...', 'listen');

    // ── 4. Silence / volume monitoring loop ─────────────────────
    const recordStart = Date.now();

    const volumeLoop = setInterval(() => {
      if (!state.isListening) { clearInterval(volumeLoop); return; }

      analyser.getByteFrequencyData(freqData);
      // RMS of frequency bins
      let sum = 0;
      for (let i = 0; i < freqData.length; i++) sum += freqData[i] * freqData[i];
      const rms = Math.sqrt(sum / freqData.length);

      const elapsed = Date.now() - recordStart;

      if (rms > SILENCE_THRESHOLD) {
        // ── Voice detected ───────────────────────────────────
        hasHeardVoice = true;
        clearTimeout(silenceTimer);
        silenceTimer = null;

        // Update wave visualiser amplitude
        waveAmplitude = Math.min(20, rms * 0.5);

      } else if (hasHeardVoice && elapsed > MIN_SPEECH_MS) {
        // ── Silence after speaking ───────────────────────────
        if (!silenceTimer) {
          silenceTimer = setTimeout(() => {
            clearInterval(volumeLoop);
            clearTimeout(maxTimer);
            stopListening();
          }, SILENCE_AFTER_MS);
        }
      }
    }, 80);

    // ── 5. Hard max-duration cap ─────────────────────────────────
    maxTimer = setTimeout(() => {
      clearInterval(volumeLoop);
      clearTimeout(silenceTimer);
      if (state.isListening) stopListening();
    }, MAX_RECORD_MS);
  }

  function _cleanupMic() {
    clearTimeout(silenceTimer);
    clearTimeout(maxTimer);
    silenceTimer = null; maxTimer = null;
    if (micStream) { micStream.getTracks().forEach(t => t.stop()); micStream = null; }
    if (audioContext) { audioContext.close().catch(() => {}); audioContext = null; }
  }

  function stopListening() {
    state.isListening = false;
    if (mediaRecorder && mediaRecorder.state === 'recording') {
      mediaRecorder.stop();   // triggers onstop → transcribeWithWhisper
    } else {
      _cleanupMic();
    }
    if (!state.isSpeaking && !state.isThinking) setStatus('Transcribing...', 'think');
  }


  async function transcribeWithWhisper(audioBlob) {
    if (!state.groqKey) {
      setStatus('Ready', 'idle');
      setTimeout(startWakeWordDetection, 500);
      return;
    }

    setStatus('Transcribing...', 'think');

    try {
      console.log('📤 Transcribing with Groq Whisper...');
      
      const formData = new FormData();
      formData.append('file', audioBlob, 'audio.webm');
      formData.append('model', 'whisper-large-v3-turbo');
      formData.append('language', 'en');
      
      const res = await fetch(GROQ_WHISPER_URL, {
        method: 'POST',
        headers: { 
          'Authorization': `Bearer ${state.groqKey}`,
        },
        body: formData,
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error?.message || `HTTP ${res.status}`);
      }

      const data = await res.json();
      const transcript = (data.text || '').trim();
      console.log(`📝 User said: "${transcript}"`);

      if (!transcript) {
        setStatus('Ready', 'idle');
        showToast("🤔 Didn't catch that — try again!");
        setTimeout(startWakeWordDetection, 600);
        return;
      }

      addMessage('user', transcript);
      processInput(transcript);   // → handleResponse → speak → restarts wake word

    } catch (err) {
      console.error('❌ Transcription error:', err);
      setStatus('Ready', 'idle');
      
      let errorMsg = err.message;
      if (err.message.includes('401')) {
        errorMsg = '🔑 Invalid API key';
      } else if (err.message.includes('429')) {
        errorMsg = '⚡ Rate limit - wait a moment';
      }
      
      showToast('⚠️ Voice error: ' + errorMsg);
      addMessage('aria', `⚠️ Voice error: ${errorMsg}. Try again!`);
      setTimeout(startWakeWordDetection, 1000);
    }
  }

  // ============================================================
  // PROCESS INPUT (main brain)
  // ============================================================
  async function processInput(text) {
    if (!text.trim()) return;

    // 0. Check for STOP command (highest priority)
    if (text.toLowerCase().trim() === 'stop' || text.toLowerCase().includes('stop listening')) {
      console.log('⏹️ STOP command detected');
      stopListening();
      if (state.isSpeaking) {
        window.speechSynthesis.cancel();
        state.isSpeaking = false;
      }
      state.isThinking = false;
      setStatus('Stopped', 'idle');
      addMessage('aria', '⏹️ Stopped listening. Ready when you need me!');
      // Auto-restart after 500ms
      setTimeout(() => {
        if (state.alwaysListening) {
          console.log('🔄 Restarting continuous listening...');
          startContinuousListening();
        } else {
          console.log('🔄 Restarting wake word detection...');
          startWakeWordDetection();
        }
      }, 500);
      return;
    }

    // 1. Check memory recall
    const memRecall = Memory.tryRecall(text);
    if (memRecall) {
      handleResponse(memRecall);
      return;
    }

    // 2. Check memory extraction (save info)
    const extracted = Memory.tryExtract(text);
    if (extracted) {
      const reply = `Got it! I've remembered your ${extracted.label}: **${extracted.value}** 🧠`;
      handleResponse(reply);
      renderMemoryPanel();
      return;
    }

    // 3. Agent commands
    const cmdReply = await Commands.process(text);
    if (cmdReply) {
      handleResponse(cmdReply);
      return;
    }

    // 4. Demo mode (if no API key)
    if (!state.groqKey || state.groqKey === 'gsk_gsk' || state.groqKey.length < 20) {
      const demoResponses = {
        'hi': '👋 Hi there! I\'m ready to help. Go to ⚙️ Settings and add your **Groq API key** to unlock my full AI brain!',
        'hello': '🎉 Hello! Need a Groq key? Get yours free at **groq.com** - then paste it in ⚙️ Settings!',
        'hey': '👍 Hey! Once you add an API key, I can help with anything!',
        'test': '✅ My interface is working! Pop your API key in the Settings (⚙️) to activate full features.',
        'what is groq': '🔑 Groq is a fast API for AI models. Get a free key at groq.com to power me up!',
        'setup': '⚙️ Setup guide: 1) Get free key from groq.com 2) Click ⚙️ Settings 3) Paste key 4) Click Save',
        'help': '📚 Click ⚙️ (Settings) → Enter your Groq API key → Click Save → Then ask me anything!',
        'deepgram': '🎙️ Deepgram is installed! For voice, use it with the @deepgram/sdk.',
      };
      
      // Check for keywords
      const lowerText = text.toLowerCase();
      for (const [trigger, response] of Object.entries(demoResponses)) {
        if (lowerText.includes(trigger)) {
          handleResponse(response);
          return;
        }
      }
      
      // Default demo response
      const defaultResponses = [
        '🔑 Need an API key! Go to ⚙️ Settings and add your Groq key to unlock full AI.',
        '💡 Pro tip: Visit **groq.com** to get a free API key!',
        '⚡ Want full features? Set up your Groq API key in Settings!',
      ];
      handleResponse(defaultResponses[Math.floor(Math.random() * defaultResponses.length)]);
      return;
    }

    // 5. AI Brain (Groq – llama-3.3-70b)
    await askAI(text);
  }

  // ============================================================
  // AI RESPONSE (Groq – llama-3.3-70b)
  // ============================================================
  async function askAI(userText) {
    if (!state.groqKey) {
      handleResponse("I don't have an API key connected. Go to ⚙️ Settings and add your Groq key!");
      return;
    }

    state.isThinking = true;
    setStatus('Thinking...', 'think');
    addTypingIndicator();

    // Build messages with memory context
    const memCtx = Memory.toContextString();
    const systemPrompt = `You are Buddy, a friendly, witty, and helpful AI personal assistant. You live as a floating desktop agent on the user's screen. Keep responses concise (2-3 sentences max), warm, and conversational. Use emojis occasionally. When greeted, be enthusiastic! ${memCtx ? '\n\n' + memCtx : ''}`;

    state.conversationHistory.push({ role: 'user', content: userText });

    // Limit history to last 10 exchanges
    const historySlice = state.conversationHistory.slice(-20);

    try {
      const response = await fetch(GROQ_API_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${state.groqKey}`,
        },
        body: JSON.stringify({
          model: GROQ_MODEL,
          messages: [
            { role: 'system', content: systemPrompt },
            ...historySlice,
          ],
          max_tokens: 400,
          temperature: 0.85,
        }),
      });

      removeTypingIndicator();

      if (!response.ok) {
        const err = await response.json().catch(() => ({}));
        throw new Error(err.error?.message || `HTTP ${response.status}`);
      }

      const data = await response.json();
      const reply = data.choices[0].message.content.trim();

      state.conversationHistory.push({ role: 'assistant', content: reply });
      handleResponse(reply);

    } catch (err) {
      removeTypingIndicator();
      state.isThinking = false;
      setStatus('Ready', 'idle');

      let errMsg = '⚠️ AI error: ' + err.message;
      if (err.message.includes('401')) {
        errMsg = '🔑 Invalid Groq API key! Check your key in ⚙ Settings (should start with gsk_).';
      } else if (err.message.includes('429')) {
        errMsg = '⚡ Rate limit hit! Please wait a moment and try again.';
      } else if (err.message.includes('Failed to fetch') || err.message.includes('NetworkError')) {
        errMsg = '🌐 Network error. Make sure you are connected to the internet.';
      }

      addMessage('aria', errMsg);
      setStatus('Error', 'idle');
    }
  }

  function handleResponse(reply) {
    state.isThinking = false;
    removeTypingIndicator();
    addMessage('aria', reply);
    // Use Deepgram TTS via audio queue (prevents overlapping audio)
    queueVoiceOutput(reply, () => {
      // After speaking is done, restart listening based on mode
      if (state.alwaysListening) {
        console.log('✅ Speech finished, restarting continuous listening...');
        restartContinuousListeningAfterResponse();
      } else {
        console.log('✅ Speech finished, restarting wake word detection in 500ms...');
        setTimeout(startWakeWordDetection, 500);
      }
    });
  }

  // ============================================================
  // 🎤 WAKE WORD — Always listening for "Buddy"
  // ============================================================
  let wakeStream = null;
  let wakeRecorder = null;
  let wakeChunks = [];
  let wakeActive = false;
  let wakeChunkTimeout = null;  // ← NEW: Track timeout for cleanup

  const WAKE_WORDS = ['buddy', 'budi', 'buddi', 'body', 'baddy', 'bady', 'buddie',
                      'hey buddy', 'hi buddy', 'ok buddy', 'hello buddy', 'yo buddy'];

  function isWakeWord(text) {
    const t = text.toLowerCase().trim();
    // Check for any wake word - be more lenient with matching
    const isMatch = WAKE_WORDS.some(w => {
      if (w.length === 1) return false; // skip single char
      const regex = new RegExp(`\\b${w}\\b|${w}`);
      return regex.test(t);
    });
    console.log(`  📝 Wake check: "${text}" → ${isMatch ? '✅ MATCH' : '❌ no match'}`);
    return isMatch;
  }

  function extractCommandAfterWake(text) {
    const t = text.toLowerCase();
    const cleaned = t.replace(/(?:hey|hi|ok|yo|hello)?\s*buddy[,.]?\s*/i, '').trim();
    return cleaned.length > 3 ? cleaned : '';
  }

  // ============================================================
  // 🎤 CONTINUOUS LISTENING (No wake word needed)
  // ============================================================
  let continuousListeningActive = false;
  let continuousListeningTimeout = null;

  async function startContinuousListening() {
    if (!state.alwaysListening || !state.groqKey || state.groqKey.length < 20) {
      console.warn('⚠️ Cannot start continuous listening - check settings');
      return;
    }

    if (state.isListening || state.isSpeaking || state.isThinking) {
      console.log('⏳ Waiting for previous action to complete...');
      continuousListeningTimeout = setTimeout(startContinuousListening, 1000);
      return;
    }

    console.log('🎤 Starting continuous listening (no wake word needed)...');
    continuousListeningActive = true;
    setStatus('🎤 Listening...', 'listen');
    await startListening();
  }

  function stopContinuousListening() {
    console.log('⏹️ Stopping continuous listening');
    continuousListeningActive = false;
    clearTimeout(continuousListeningTimeout);
    if (state.isListening) {
      stopListening();
    }
  }

  function restartContinuousListeningAfterResponse() {
    if (state.alwaysListening && !state.isListening && !state.isSpeaking && !state.isThinking) {
      console.log('🔄 Auto-restarting continuous listening...');
      continuousListeningTimeout = setTimeout(startContinuousListening, 800);
    }
  }

  async function startWakeWordDetection() {
    if (wakeActive || state.isListening || state.isSpeaking || state.isThinking) {
      console.log(`⏭️ Wake detection blocked: wakeActive=${wakeActive}, listening=${state.isListening}, speaking=${state.isSpeaking}, thinking=${state.isThinking}`);
      return;
    }
    
    if (!state.deepgramKey || state.deepgramKey === 'gsk_gsk') {
      setStatus('❌ Set Deepgram API key in settings', 'idle');
      console.warn('⚠️ Wake word detection skipped - no API key');
      return;
    }
    
    wakeActive = true;
    setStatus('🎤 Listening for "Buddy"...', 'idle');
    console.log('🎙️ Wake word detection STARTED ✨');
    
    try {
      wakeStream = await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
      console.log('✅ Microphone access granted');
      recordWakeChunk();
    } catch (err) {
      wakeActive = false;
      setStatus('🎤 Mic permission denied!', 'idle');
      console.warn('❌ Microphone error:', err);
    }
  }

  function stopWakeWordDetection() {
    console.log('⏹️ Stopping wake word detection...');
    wakeActive = false;
    
    // Clear any pending timeouts
    if (wakeChunkTimeout) {
      clearTimeout(wakeChunkTimeout);
      wakeChunkTimeout = null;
      console.log('  ✓ Cleared pending chunk timeout');
    }
    
    // Stop recorder
    if (wakeRecorder && wakeRecorder.state === 'recording') {
      try { 
        wakeRecorder.stop(); 
        console.log('  ✓ Stopped recorder');
      } catch (_) {}
    }
    
    // Stop all tracks
    if (wakeStream) {
      wakeStream.getTracks().forEach(t => {
        t.stop();
      });
      wakeStream = null;
      console.log('  ✓ Stopped all audio tracks');
    }
    
    wakeChunks = [];
    wakeRecorder = null;
    console.log('✅ Wake detection fully stopped');
  }

  function recordWakeChunk() {
    if (!wakeActive || !wakeStream) {
      console.log('⏭️ recordWakeChunk skipped: wakeActive=' + wakeActive + ', stream=' + (wakeStream ? 'ok' : 'null'));
      return;
    }
    wakeChunks = [];
    try {
      wakeRecorder = new MediaRecorder(wakeStream, { mimeType: 'audio/webm' });
    } catch {
      wakeActive = false;
      console.error('❌ MediaRecorder not supported');
      return;
    }
    
    wakeRecorder.ondataavailable = (e) => {
      if (e.data.size > 0) {
        wakeChunks.push(e.data);
        console.log(`📊 Wake chunk data: ${e.data.size} bytes`);
      }
    };
    
    wakeRecorder.onstop = async () => {
      if (!wakeActive) {
        console.log('⏭️ onstop: wakeActive is false, skipping');
        return;
      }
      const blob = new Blob(wakeChunks, { type: 'audio/webm' });
      console.log(`🎙️ Wake chunk: ${blob.size} bytes (threshold: 600)`);
      
      if (blob.size > 600 && state.deepgramKey && state.deepgramKey !== 'gsk_gsk') {
        console.log('📤 Sending to Deepgram API...');
        try {
          const hit = await checkWakeWord(blob);
          if (hit) return;  // Wake word found!
        } catch (err) {
          console.error('❌ Wake check error:', err);
          setStatus('⚠️ Voice processing error', 'idle');
        }
      } else {
        if (blob.size <= 600) console.log(`⚠️ Audio chunk too small (${blob.size}B < 600B)`);
        if (!state.deepgramKey || state.deepgramKey === 'gsk_gsk') {
          console.log('⚠️ NO API KEY SET - Go to Settings → Enter your Groq API key');
          setStatus('🔑 API key needed', 'idle');
        }
      }
      
      // Schedule next chunk ONLY if still active
      if (wakeActive && !state.isListening && !state.isSpeaking && !state.isThinking) {
        console.log('📅 Scheduling next wake chunk (50ms delay for faster detection)...');
        wakeChunkTimeout = setTimeout(recordWakeChunk, 50);  // ✅ OPTIMIZED: Faster chunk loop (50ms instead of 100ms)
      } else {
        console.log('⏹️ Not scheduling next chunk (some state is active)');
        wakeActive = false;
      }
    };
    
    console.log('🔴 Recording wake chunk (1.5s max)...');
    wakeRecorder.start();
    wakeChunkTimeout = setTimeout(() => {
      if (wakeRecorder && wakeRecorder.state === 'recording') {
        try { 
          wakeRecorder.stop(); 
        } catch (_) {}
      }
    }, 1500);  // ✅ OPTIMIZED: Reduced from 3500ms to 1500ms for faster response
  }

  async function checkWakeWord(audioBlob) {
    try {
      // Check if API key is set
      if (!state.deepgramKey || state.deepgramKey === 'gsk_gsk') {
        console.warn('⚠️ No valid Deepgram API key set. Wake word detection disabled.');
        setStatus('🔑 Setup API key to enable voice', 'idle');
        return false;
      }

      console.log(`🎤 Wake word check: blob size = ${audioBlob.size} bytes`);
      console.log(`📡 Using API key: ${state.apiKey.substring(0, 10)}...`);
      
      const res = await fetch(DEEPGRAM_API_URL + '?model=nova-2&language=en&smart_format=true', {
        method: 'POST',
        headers: { 
          'Authorization': `Token ${state.deepgramKey}`,
          'Content-Type': 'audio/webm'
        },
        body: audioBlob,
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        console.error(`❌ API error: ${res.status} ${res.statusText}`, errData);
        
        if (res.status === 401) {
          setStatus('🔑 Invalid API key!', 'idle');
          addMessage('aria', '🔑 API key error (401). Go to Settings and verify your key.');
        } else if (res.status === 429) {
          setStatus('⚡ Rate limited', 'idle');
          console.warn('Rate limit: wait a moment before trying again');
        } else if (res.status === 400) {
          setStatus('🎙️ Voice processing error', 'idle');
          console.warn('Bad request - audio format issue?');
        } else {
          setStatus(`❌ Error ${res.status}`, 'idle');
        }
        return false;
      }

      const data = await res.json();
      const text = (data.results?.channels[0]?.alternatives[0]?.transcript || '').trim();
      console.log(`📝 Transcription: "${text}"`);

      if (!text || !isWakeWord(text)) {
        console.log(`❌ Not a wake word: "${text}"`);
        return false;
      }

      // 🔥 Wake word detected!
      console.log('✅ WAKE WORD DETECTED! (Instant response mode)');
      stopWakeWordDetection();
      avatar.setState('listening');
      dom.ripples.forEach(r => r.classList.add('active'));
      
      // ✅ OPTIMIZED: Immediate visual feedback
      showToast('🎤 Listening for your command...');

      const cmd = extractCommandAfterWake(text);
      if (cmd.length > 3) {
        // Command was in the same utterance: "Buddy open YouTube"
        console.log('⚡ Instant command detected:', cmd);
        setStatus('Processing...', 'think');
        addMessage('user', cmd);
        await processInput(cmd);
      } else {
        // Just "Buddy" — start recording their actual request (with shorter timeout)
        console.log('⏳ Waiting for command after wake word...');
        setStatus('Yes? I\'m listening...', 'listen');
        await startListening();
      }
      return true;
    } catch (error) {
      console.error('❌ Wake word check exception:', error);
      setStatus('❌ Voice error', 'idle');
      return false;
    }
  }

  // ============================================================
  // DRAG TO MOVE WINDOW
  // ============================================================
  dom.dragHandle.addEventListener('mousedown', (e) => {
    if (e.target.classList.contains('win-btn')) return;
    state.isDragging = true;
    const rect = dom.window.getBoundingClientRect();
    state.dragStart = { x: e.clientX, y: e.clientY };
    state.windowStart = { x: rect.left, y: rect.top };
    dom.window.style.transition = 'none';
    document.body.style.cursor = 'grabbing';
  });

  document.addEventListener('mousemove', (e) => {
    if (!state.isDragging) return;
    const dx = e.clientX - state.dragStart.x;
    const dy = e.clientY - state.dragStart.y;
    let nx = state.windowStart.x + dx;
    let ny = state.windowStart.y + dy;

    // Clamp to viewport
    const maxX = window.innerWidth - dom.window.offsetWidth;
    const maxY = window.innerHeight - dom.window.offsetHeight;
    nx = Math.max(0, Math.min(maxX, nx));
    ny = Math.max(0, Math.min(maxY, ny));

    dom.window.style.left = nx + 'px';
    dom.window.style.top = ny + 'px';
    dom.window.style.right = 'auto';
  });

  document.addEventListener('mouseup', () => {
    state.isDragging = false;
    dom.window.style.transition = '';
    document.body.style.cursor = '';
  });

  // Touch drag support
  dom.dragHandle.addEventListener('touchstart', (e) => {
    const touch = e.touches[0];
    const rect = dom.window.getBoundingClientRect();
    state.isDragging = true;
    state.dragStart = { x: touch.clientX, y: touch.clientY };
    state.windowStart = { x: rect.left, y: rect.top };
    dom.window.style.transition = 'none';
  }, { passive: true });

  document.addEventListener('touchmove', (e) => {
    if (!state.isDragging) return;
    const touch = e.touches[0];
    const dx = touch.clientX - state.dragStart.x;
    const dy = touch.clientY - state.dragStart.y;
    const nx = Math.max(0, state.windowStart.x + dx);
    const ny = Math.max(0, state.windowStart.y + dy);
    dom.window.style.left = nx + 'px';
    dom.window.style.top = ny + 'px';
    dom.window.style.right = 'auto';
    e.preventDefault();
  }, { passive: false });

  document.addEventListener('touchend', () => {
    state.isDragging = false;
    dom.window.style.transition = '';
  });

  // ============================================================
  // MINIMIZE / RESTORE
  // ============================================================
  dom.minimizeBtn.addEventListener('click', () => {
    dom.window.style.display = 'none';
    dom.pill.style.display = 'flex';
    window.speechSynthesis.cancel();
    stopListening();
    setStatus('Ready', 'idle');
  });

  dom.pill.addEventListener('click', () => {
    dom.window.style.display = '';
    dom.pill.style.display = 'none';
  });

  dom.closeBtn.addEventListener('click', () => {
    window.speechSynthesis.cancel();
    stopListening();
    dom.window.style.animation = 'none';
    dom.window.style.opacity = '0';
    dom.window.style.transform = 'scale(0.8) translateY(20px)';
    dom.window.style.transition = 'opacity 0.3s, transform 0.3s';
    setTimeout(() => {
      dom.window.style.display = 'none';
      dom.pill.style.display = 'flex';
      dom.window.style.opacity = '';
      dom.window.style.transform = '';
    }, 300);
  });

  // ============================================================
  // MIC BUTTON
  // ============================================================
  dom.micBtn.addEventListener('click', () => {
    if (state.isSpeaking) {
      window.speechSynthesis.cancel();
      state.isSpeaking = false;
      setStatus('Ready', 'idle');
      return;
    }
    if (state.isListening) {
      // Click again to STOP recording and send
      stopListening();
    } else {
      startListening();
    }
  });

  // ============================================================
  // TEXT INPUT
  // ============================================================
  dom.textInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendText();
    }
  });

  dom.sendBtn.addEventListener('click', sendText);

  function sendText() {
    const text = dom.textInput.value.trim();
    if (!text) return;
    console.log('📝 User input:', text, 'Groq Key set:', !!state.groqKey);
    dom.textInput.value = '';
    addMessage('user', text);
    
    // Debug: Show API status
    if (!state.groqKey || state.groqKey === 'gsk_gsk') {
      showToast('⚠️ Groq API key needed!');
      addMessage('aria', '🔑 I need your Groq API key to respond. Go to ⚙️ Settings and save it!');
      return;
    }
    
    processInput(text);
  }

  // ============================================================
  // QUICK COMMAND CHIPS
  // ============================================================
  dom.cmdChips.forEach(chip => {
    chip.addEventListener('click', () => {
      const cmd = chip.dataset.cmd;
      addMessage('user', cmd);
      processInput(cmd);
    });
  });

  // ============================================================
  // NAVIGATION
  // ============================================================
  dom.navBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      dom.navBtns.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');

      const panel = btn.dataset.panel;
      state.currentPanel = panel;

      // Show/hide panels
      const chatSection = document.querySelector('.chat-section');
      const voiceViz = document.querySelector('.voice-visualizer');
      const controls = document.querySelector('.controls-section');
      const quickCmds = dom.quickCmds;
      const settings = dom.settingsPanel;
      const memory = dom.memoryPanel;

      if (panel === 'chat') {
        chatSection.style.display = '';
        voiceViz.style.display = '';
        controls.style.display = '';
        quickCmds.style.display = '';
        settings.style.display = 'none';
        memory.style.display = 'none';
      } else if (panel === 'settings') {
        chatSection.style.display = 'none';
        voiceViz.style.display = 'none';
        controls.style.display = 'none';
        quickCmds.style.display = 'none';
        settings.style.display = '';
        memory.style.display = 'none';
      } else if (panel === 'memory') {
        chatSection.style.display = 'none';
        voiceViz.style.display = 'none';
        controls.style.display = 'none';
        quickCmds.style.display = 'none';
        settings.style.display = 'none';
        memory.style.display = '';
        renderMemoryPanel();
      }
    });
  });

  // ============================================================
  // SETTINGS
  // ============================================================
  dom.saveKeyBtn.addEventListener('click', () => {
    const key = dom.apiKeyInput.value.trim() || GROQ_API_KEY;
    if (!key.startsWith('gsk_')) {
      showToast('⚠️ Invalid key format! Must start with gsk_ (Groq key)');
      return;
    }
    state.groqKey = key;
    state.apiKey = key; // Fallback
    localStorage.setItem('aria_groq_key', key);
    localStorage.setItem('aria_api_key', key);
    showToast('✅ Groq API key saved! Full AI & voice active.');
    addMessage('aria', '✅ Groq key saved! AI (Llama 3.3-70B) + Voice active! 🧠🎤');
    console.log('✅ Groq API key saved:', key.substring(0, 15) + '...');
    dom.navBtns[0].click();
  });

  // ============================================================
  // 🎤 ALWAYS LISTENING MODE TOGGLE
  // ============================================================
  const alwaysListeningToggle = document.createElement('input');
  alwaysListeningToggle.id = 'always-listening-toggle';
  alwaysListeningToggle.type = 'checkbox';
  alwaysListeningToggle.checked = state.alwaysListening;
  alwaysListeningToggle.style.cursor = 'pointer';
  alwaysListeningToggle.style.marginRight = '10px';

  const toggleLabel = document.createElement('label');
  toggleLabel.style.display = 'flex';
  toggleLabel.style.alignItems = 'center';
  toggleLabel.style.marginTop = '15px';
  toggleLabel.style.padding = '10px';
  toggleLabel.style.background = 'rgba(0,245,255,0.05)';
  toggleLabel.style.borderRadius = '8px';
  toggleLabel.style.cursor = 'pointer';
  toggleLabel.appendChild(alwaysListeningToggle);
  
  const toggleText = document.createElement('span');
  toggleText.textContent = '🎤 Always Listening Mode (No "Buddy" Needed)';
  toggleText.style.flex = '1';
  toggleLabel.appendChild(toggleText);

  const voiceControlsSection = dom.voiceSpeed?.parentElement?.parentElement;
  if (voiceControlsSection) {
    voiceControlsSection.appendChild(toggleLabel);
    console.log('✅ Always Listening toggle added to settings');
  }

  alwaysListeningToggle.addEventListener('change', () => {
    state.alwaysListening = alwaysListeningToggle.checked;
    localStorage.setItem('aria_always_listening', state.alwaysListening);
    
    if (state.alwaysListening) {
      console.log('✅ Always Listening Mode ENABLED');
      showToast('🎤 Always Listening Mode ON - speak anytime!');
      addMessage('aria', '🎤 **Always Listening Mode Enabled!** Just speak naturally, no need to say "Buddy"!');
      stopWakeWordDetection();
      setTimeout(() => startContinuousListening(), 500);
    } else {
      console.log('⏹️ Always Listening Mode DISABLED');
      showToast('🎙️ Wake Word Mode ON - say "Buddy" to activate');
      addMessage('aria', '🎙️ **Wake Word Mode Enabled.** Say "Buddy" to activate!');
      stopContinuousListening();
      setTimeout(startWakeWordDetection, 500);
    }
  });

  // Microphone test
  if (dom.testMicBtn) {
    dom.testMicBtn.addEventListener('click', async () => {
      dom.testMicBtn.disabled = true;
      dom.testMicBtn.textContent = '🎤 Testing...';
      dom.micTestResult.textContent = '';
      
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
        stream.getTracks().forEach(t => t.stop());
        
        dom.micTestResult.textContent = '✅ Microphone working!';
        dom.micTestResult.style.color = '#10b981';
        console.log('✅ Microphone test passed');
      } catch (error) {
        dom.micTestResult.textContent = `❌ ${error.name}: ${error.message}`;
        dom.micTestResult.style.color = '#f43f5e';
        console.error('❌ Microphone test failed:', error);
      } finally {
        dom.testMicBtn.disabled = false;
        dom.testMicBtn.textContent = '🎤 Test Microphone';
      }
    });
  }

  dom.voiceSpeed.value = state.voiceSpeed;
  dom.voicePitch.value = state.voicePitch;
  if (dom.speedVal) dom.speedVal.textContent = parseFloat(state.voiceSpeed).toFixed(1) + '×';
  if (dom.pitchVal) dom.pitchVal.textContent = parseFloat(state.voicePitch).toFixed(1) + '×';
  if (dom.voiceLang) dom.voiceLang.value = state.voiceLang;

  dom.voiceSpeed.addEventListener('input', () => {
    state.voiceSpeed = parseFloat(dom.voiceSpeed.value);
    localStorage.setItem('aria_voice_speed', state.voiceSpeed);
    if (dom.speedVal) dom.speedVal.textContent = state.voiceSpeed.toFixed(1) + '×';
  });

  dom.voicePitch.addEventListener('input', () => {
    state.voicePitch = parseFloat(dom.voicePitch.value);
    localStorage.setItem('aria_voice_pitch', state.voicePitch);
    if (dom.pitchVal) dom.pitchVal.textContent = state.voicePitch.toFixed(1) + '×';
  });

  if (dom.voiceLang) {
    dom.voiceLang.addEventListener('change', () => {
      state.voiceLang = dom.voiceLang.value;
      localStorage.setItem('aria_voice_lang', state.voiceLang);
      showToast('🌐 Voice language updated!');
    });
  }

  // ============================================================
  // ACCENT COLOR PICKER
  // ============================================================
  const accentMap = {
    cyan: { r: 0, g: 245, b: 255, cls: '' },
    violet: { r: 168, g: 85, b: 247, cls: 'theme-violet' },
    gold: { r: 245, g: 158, b: 11, cls: 'theme-gold' },
    rose: { r: 244, g: 63, b: 94, cls: 'theme-rose' },
    emerald: { r: 16, g: 185, b: 129, cls: 'theme-emerald' },
  };

  dom.colorPicks.forEach(pick => {
    pick.addEventListener('click', () => {
      dom.colorPicks.forEach(p => p.classList.remove('active'));
      pick.classList.add('active');

      const color = pick.dataset.color;
      const cfg = accentMap[color];

      // Remove all theme classes
      document.body.classList.remove(...Object.values(accentMap).map(c => c.cls).filter(Boolean));
      if (cfg.cls) document.body.classList.add(cfg.cls);

      state.accentRGB = [cfg.r, cfg.g, cfg.b];
      avatar.setAccent(cfg.r, cfg.g, cfg.b);
      bgNet.setAccent(cfg.r, cfg.g, cfg.b);

      localStorage.setItem('aria_theme', color);
    });
  });

  // Restore theme
  const savedTheme = localStorage.getItem('aria_theme');
  if (savedTheme && accentMap[savedTheme]) {
    document.querySelector(`.color-pick[data-color="${savedTheme}"]`)?.click();
  }

  // ============================================================
  // MEMORY
  // ============================================================
  dom.clearMemBtn.addEventListener('click', () => {
    Memory.clear();
    renderMemoryPanel();
    showToast('🗑 Memory cleared.');
    addMessage('aria', 'Memory wiped clean! I\'ve forgotten everything. Tell me about yourself again? 😊');
  });

  // ============================================================
  // VOICES (load async in some browsers)
  // ============================================================
  if (typeof speechSynthesis !== 'undefined') {
    speechSynthesis.addEventListener('voiceschanged', () => {
      // Voices loaded — nothing to do, will be picked on next speak
    });
  }

  // ============================================================
  // KEYBOARD SHORTCUT
  // ============================================================
  document.addEventListener('keydown', (e) => {
    // Space to toggle mic (when not typing in text box)
    if (e.code === 'Space' && e.target !== dom.textInput) {
      e.preventDefault();
      if (state.isListening) stopListening();
      else startListening();
    }
    // Escape to stop speaking or cancel recording
    if (e.code === 'Escape') {
      window.speechSynthesis.cancel();
      if (state.isListening) stopListening();
      setStatus('Ready', 'idle');
    }
  });

  // ============================================================
  // INITIAL GREETING
  // ============================================================
  const savedName = Memory.get('name');
  const hour = new Date().getHours();
  const timeGreet = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';
  const greeting = `${timeGreet}${savedName ? ', **' + savedName + '**' : ''}! 🌟\n\nI'm **Buddy**, your AI Personal Agent powered by **Groq + Llama 3.3**!\n\n🎤 Just say **“Buddy”** anytime and I’ll respond!\n• 🌐 Open Chrome tabs for you\n• 🧠 Answer anything with AI\n• 🧠 Remember things about you\n\n🔥 AI is active — I’m always listening!`;

  setTimeout(() => {
    addMessage('aria', greeting);
    setTimeout(() => {
      queueVoiceOutput(
        `${timeGreet}${savedName ? ' ' + savedName : ''}! I am Buddy, your personal AI agent. Just say Buddy anytime and I will respond!`,
        () => {
          // Start wake word detection after greeting
          setTimeout(startWakeWordDetection, 500);
        }
      );
    }, 400);
  }, 800);

})();

/* ==========================================
   ARIA – Agent Commands (commands.js)
   Opens URLs in your REAL Chrome browser
   via Electron shell.openExternal
   ========================================== */

const Commands = (() => {

  // Smart URL opener — uses your real Chrome if in Electron, else browser tab
  function openURL(url) {
    if (window.electronAPI && window.electronAPI.openExternal) {
      window.electronAPI.openExternal(url);
    } else {
      window.open(url, '_blank');
    }
  }

  const handlers = [
    // === BROWSER / WEBSITES ===
    {
      match: /open youtube/i,
      run: () => { openURL('https://youtube.com'); return '▶ Opening YouTube in Chrome!'; }
    },
    {
      match: /open google/i,
      run: () => { openURL('https://google.com'); return '🔍 Opening Google in Chrome!'; }
    },
    {
      match: /open github/i,
      run: () => { openURL('https://github.com'); return '🐙 Opening GitHub!'; }
    },
    {
      match: /open twitter|open x\.com/i,
      run: () => { openURL('https://twitter.com'); return '🐦 Opening X (Twitter)!'; }
    },
    {
      match: /open instagram/i,
      run: () => { openURL('https://instagram.com'); return '📷 Opening Instagram!'; }
    },
    {
      match: /open linkedin/i,
      run: () => { openURL('https://linkedin.com'); return '💼 Opening LinkedIn!'; }
    },
    {
      match: /open netflix/i,
      run: () => { openURL('https://netflix.com'); return '🎬 Opening Netflix!'; }
    },
    {
      match: /open spotify/i,
      run: () => { openURL('https://spotify.com'); return '🎵 Opening Spotify!'; }
    },
    {
      match: /open chatgpt/i,
      run: () => { openURL('https://chat.openai.com'); return '🤖 Opening ChatGPT!'; }
    },
    {
      match: /open gmail|check mail|open email/i,
      run: () => { openURL('https://gmail.com'); return '📧 Opening Gmail!'; }
    },
    {
      match: /open whatsapp/i,
      run: () => { openURL('https://web.whatsapp.com'); return '💬 Opening WhatsApp Web!'; }
    },
    {
      match: /open amazon/i,
      run: () => { openURL('https://amazon.in'); return '🛒 Opening Amazon!'; }
    },
    {
      match: /open maps|open google maps/i,
      run: () => { openURL('https://maps.google.com'); return '🗺 Opening Google Maps!'; }
    },

    // === SEARCH ===
    {
      match: /search(?:\s+for)?\s+(.+)/i,
      run: (m) => {
        const query = m[1].trim();
        openURL(`https://www.google.com/search?q=${encodeURIComponent(query)}`);
        return `🔍 Searching Chrome for: "${query}"`;
      }
    },
    {
      match: /(?:youtube|yt)\s+search\s+(.+)/i,
      run: (m) => {
        const query = m[1].trim();
        openURL(`https://www.youtube.com/results?search_query=${encodeURIComponent(query)}`);
        return `▶ Searching YouTube for: "${query}"`;
      }
    },

    // === TIME & DATE ===
    {
      match: /what(?:'s| is)(?: the)? time|current time|tell me the time/i,
      run: () => {
        const t = new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true });
        return `🕐 It's ${t} right now!`;
      }
    },
    {
      match: /what(?:'s| is)(?: the)? date|today(?:'s)? date|what day is it/i,
      run: () => {
        const d = new Date().toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
        return `📅 Today is ${d}.`;
      }
    },

    // === CALCULATOR ===
    {
      match: /(?:calculate|compute|what is)\s+([\d\s\+\-\*\/\(\)\.]+)/i,
      run: (m) => {
        try {
          const result = Function('"use strict"; return (' + m[1] + ')')();
          return `🧮 ${m[1].trim()} = **${result}**`;
        } catch {
          return "🧮 I couldn't calculate that. Try: 'calculate 5 * 8'";
        }
      }
    },

    // === WEATHER ===
    {
      match: /(?:what(?:'s| is)(?: the)? weather|weather (?:today|now|forecast))/i,
      run: () => {
        openURL('https://weather.com');
        return '🌤 Opening weather in Chrome!';
      }
    },

    // === JOKES ===
    {
      match: /tell me a joke|say a joke|make me laugh/i,
      run: () => {
        const jokes = [
          "Why don't scientists trust atoms? Because they make up everything! 😄",
          "Why did the developer go broke? Because he used up all his cache! 💸",
          "Why do programmers prefer dark mode? Because light attracts bugs! 🐛",
          "Why was the math book sad? It had too many problems! 📚",
          "What did the ocean say to the beach? Nothing, it just waved! 🌊",
          "Why do Java developers wear glasses? Because they don't C#! 👓",
          "I asked my AI assistant to fix my code. Now I have 2 problems! 😂",
        ];
        return jokes[Math.floor(Math.random() * jokes.length)];
      }
    },

    // === MOTIVATIONAL ===
    {
      match: /motivate me|give me motivation|inspire me|i need motivation/i,
      run: () => {
        const quotes = [
          "💪 Every expert was once a beginner. Keep going, Buddy!",
          "🚀 The only way to do great work is to love what you do. – Steve Jobs",
          "⚡ Code, learn, build, repeat. You've got this!",
          "🌟 Don't wish it were easier. Wish you were better. – Jim Rohn",
          "🔥 Small progress every day adds up to big results. Keep going!",
        ];
        return quotes[Math.floor(Math.random() * quotes.length)];
      }
    },

    // === GREETINGS ===
    {
      match: /^(?:hello|hi|hey|howdy|greetings|what's up|sup)\b/i,
      run: () => {
        const name = Memory.get('name');
        const greets = [
          `Hey${name ? ' ' + name : ''}! 👋 Great to see you! What can I do for you?`,
          `Hello${name ? ' ' + name : ''}! 😊 I'm here and ready. What do you need?`,
          `Hi there${name ? ' ' + name : ''}! 🌟 How can I help you today?`,
        ];
        return greets[Math.floor(Math.random() * greets.length)];
      }
    },

    // === WHO ARE YOU ===
    {
      match: /who are you|what are you|introduce yourself|your name/i,
      run: () => {
        const name = Memory.get('name');
        return `I'm **ARIA** — your AI Personal Agent! 🤖✨\n\nI can:\n• 🎤 Listen to your voice\n• 🌐 Open Chrome tabs for you\n• 🧠 Answer with Groq AI\n• 🧠 Remember things about you\n\n${name ? `Nice to work with you, ${name}!` : 'Tell me your name!'}`;
      }
    },

    // === GOODBYE ===
    {
      match: /(?:bye|goodbye|see you|take care|quit|exit)/i,
      run: () => {
        const name = Memory.get('name');
        return `Goodbye${name ? ' ' + name : ''}! 👋 Take care and come back soon! 😊`;
      }
    },

    // === THANKS ===
    {
      match: /thank(?:s| you)|cheers|great job|well done/i,
      run: () => {
        const replies = [
          "You're welcome! 😊 Anything else?",
          "Happy to help! 🌟 What else do you need?",
          "Anytime! That's what I'm here for. 💪",
        ];
        return replies[Math.floor(Math.random() * replies.length)];
      }
    },

    // === SEARCH WITH CHROME (Advanced) ===
    {
      match: /(?:search|find|look up|research|google)\s+(?:about\s+)?(?:for\s+)?(.+?)(?:\s+(?:on|in|using)\s+(?:chrome|google|web))?$/i,
      run: (m) => {
        const query = m[1].trim();
        openURL(`https://www.google.com/search?q=${encodeURIComponent(query)}`);
        return `🔍 Searching Chrome for: **"${query}"** — opening in new tab!`;
      }
    },

    // === OPEN NOTEPAD & WRITE (with AI content generation) ===
    {
      match: /(?:open\s+)?notepad(?:\s+and\s+write|\s+to\s+write)?\s+(?:about\s+)?(.+)/i,
      run: async (m) => {
        const topic = m[1].trim();
        console.log('📝 Notepad request - topic:', topic);
        
        if (!window.electronAPI || !window.electronAPI.executeCommand) {
          return `⚠️ Cannot execute in non-Electron environment.`;
        }

        // ✅ Generate AI content about the topic using Groq
        try {
          console.log('🤖 Generating content about:', topic);
          
          // Access Groq API details from parent scope
          const GROQ_API_URL = 'https://api.groq.com/openai/v1/chat/completions';
          const GROQ_MODEL = 'llama-3.3-70b-versatile';
          
          // Get API key from localStorage
          const groqKey = localStorage.getItem('aria_groq_key') || 'gsk_demo_key_replace_with_your_api_key';
          
          if (!groqKey) {
            return `❌ No Groq API key found. Cannot generate content.`;
          }

          const response = await fetch(GROQ_API_URL, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${groqKey}`,
            },
            body: JSON.stringify({
              model: GROQ_MODEL,
              messages: [
                {
                  role: 'system',
                  content: 'You are a helpful assistant that writes clear, well-structured documents. Generate professional and informative content. Use bullet points and sections where appropriate. Keep it concise but comprehensive.'
                },
                {
                  role: 'user',
                  content: `Write comprehensive and well-structured content about: ${topic}\n\nPlease provide detailed information with clear sections and bullet points.`
                }
              ],
              max_tokens: 2000,
              temperature: 0.7,
            }),
          });

          if (!response.ok) {
            const errData = await response.json().catch(() => ({}));
            throw new Error(errData.error?.message || `HTTP ${response.status}`);
          }

          const data = await response.json();
          const generatedContent = data.choices[0].message.content.trim();
          
          console.log('✅ AI-generated content ready for notepad');
          
          // Send generated content to notepad
          window.electronAPI.executeCommand('notepad-write', { content: generatedContent }).catch(err => {
            console.error('Notepad error:', err);
          });
          
          return `📝 Opening Notepad with AI-generated content about: **"${topic}"** 🤖✨`;
        } catch (err) {
          console.error('❌ Error generating content:', err);
          return `⚠️ Could not generate content. Error: ${err.message}`;
        }
      }
    },

    // === OPEN NOTEPAD (Simple) ===
    {
      match: /(?:open|start)\s+notepad/i,
      run: () => {
        if (window.electronAPI && window.electronAPI.executeCommand) {
          window.electronAPI.executeCommand('notepad-open', {}).catch(err => {
            console.error('Notepad error:', err);
          });
          return `📝 Opening Notepad for you! ✨`;
        } else {
          return `⚠️ Cannot execute in non-Electron environment.`;
        }
      }
    },

    // === WRITE FILE ===
    {
      match: /(?:write|create)\s+(?:a\s+)?(?:file|document|text)(?:\s+(?:called|named|about))?\s+(.+)/i,
      run: (m) => {
        const filename = m[1].trim();
        if (window.electronAPI && window.electronAPI.executeCommand) {
          window.electronAPI.executeCommand('file-create', { filename }).catch(err => {
            console.error('File creation error:', err);
          });
          return `📁 Creating file: **"${filename}"** on your Desktop! 💾`;
        } else {
          return `⚠️ Cannot create files in browser mode.`;
        }
      }
    },

    // === OPEN CHROME ===
    {
      match: /(?:open|start|launch)\s+(?:google\s+)?chrome/i,
      run: () => {
        if (window.electronAPI && window.electronAPI.executeCommand) {
          window.electronAPI.executeCommand('chrome-open', {}).catch(err => {
            console.error('Chrome error:', err);
          });
          return `🌐 Launching Chrome for you! 🚀`;
        } else {
          return `⚠️ Cannot execute Chrome from browser environment.`;
        }
      }
    },

    // === CLEAR CHAT ===
    {
      match: /clear chat|clear conversation|clear history|reset chat/i,
      run: () => {
        const log = document.getElementById('chat-log');
        if (log) log.innerHTML = '';
        return '🗑 Chat cleared! Fresh start!';
      }
    },
  ];

  async function process(text) {
    for (const h of handlers) {
      const match = text.match(h.match);
      if (match) {
        const result = h.run(match);
        // Support both sync and async handlers
        if (result instanceof Promise) {
          return await result;
        }
        return result;
      }
    }
    return null;
  }

  return { process };
})();

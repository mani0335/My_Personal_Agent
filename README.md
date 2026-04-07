# 🤖 Buddy – AI Personal Desktop Agent

> A Jarvis-like floating desktop assistant powered by **Groq + Llama 3.3** with real-time voice interaction, wake word detection, avatar animation, and smart commands.

![Electron](https://img.shields.io/badge/Electron-29-47848F?style=flat&logo=electron&logoColor=white)
![Groq](https://img.shields.io/badge/Groq-Llama%203.3-orange?style=flat)
![License](https://img.shields.io/badge/License-MIT-green?style=flat)
![Platform](https://img.shields.io/badge/Platform-Windows-blue?style=flat&logo=windows)

---

## ✨ Features

| Feature | Description |
|---|---|
| 🎤 **Wake Word** | Say **"Buddy"** anytime — it always listens in the background |
| 🔊 **Voice Reply** | Buddy speaks back using Text-to-Speech (TTS) |
| 🧠 **AI Brain** | Powered by **Groq API** (Llama 3.3 70B) for smart responses |
| 🎙️ **Whisper STT** | Voice-to-text using **Groq Whisper Large v3 Turbo** |
| 💬 **Chat UI** | Type or speak — both work seamlessly |
| 🧠 **Memory** | Remembers your name, preferences, and personal info |
| ⚡ **Quick Commands** | YouTube, Google, Time, Weather, Jokes — one click |
| 🎨 **Themes** | 5 accent colors: Cyan, Violet, Gold, Rose, Emerald |
| 🌐 **Multi-language** | Supports English (US/UK/India), Hindi, Telugu, Spanish, French, German, Japanese |
| 🖥️ **Desktop Native** | Always-on-top floating window via Electron |
| 🔔 **System Tray** | Minimizes to tray, click to restore |

---

## 🚀 Getting Started

### Prerequisites

- [Node.js](https://nodejs.org/) v18 or higher
- [npm](https://www.npmjs.com/) v9 or higher
- A free [Groq API Key](https://console.groq.com/) *(free tier available)*

### Installation

```bash
# 1. Clone or download the project
cd ai-agent

# 2. Install dependencies
npm install

# 3. Run the app
npm run dev
```

The floating Buddy window will appear in the **top-right corner** of your screen.

---

## 🔑 API Key Setup

1. Go to [https://console.groq.com/](https://console.groq.com/) and sign up (free)
2. Create an API key
3. In Buddy, click the ⚙️ **Settings** tab
4. Paste your key in the **Groq API Key** field and click **Save**

> A default key is included for quick testing but may have rate limits.

---

## 🎤 How to Use Voice

### Wake Word
Just say **"Buddy"** — the app is always listening in the background.

```
You: "Buddy"
Buddy: "Yes? I'm listening..."
You: "What's the weather today?"
Buddy: [Opens weather + speaks the answer]
```

You can also combine them:
```
You: "Buddy open YouTube"
Buddy: [Opens YouTube instantly]
```

### Mic Button
Click the 🎤 **mic button** to manually start/stop recording.

### Keyboard Shortcuts
| Key | Action |
|---|---|
| `Space` | Toggle mic on/off (when not typing) |
| `Enter` | Send typed message |
| `Escape` | Stop speaking / cancel recording |

---

## 🎁 Buddy AI Kit – Complete Command Reference

### 📱 **Phone Agent Kit** (Twilio-Powered)

Make calls, send SMS/WhatsApp, manage contacts from voice commands!

#### **Add & Manage Contacts**
```
"Add contact Chandana plus-1-555-123-4567"
"Add contact Mom plus-1-555-987-6543"
"List my contacts"
"Show contacts"
"Search for Chandana"
"Delete contact John"
```

#### **Make Calls**
```
"Call Chandana"
"Call Mom"
"Call [contact-name]"
```

#### **Send Messages**
```
"Text Chandana I'm on my way"
"Text Mom see you soon"
"Send SMS to John hello"
"Send WhatsApp to John Hi from Buddy"
```

#### **View History**
```
"Show my call history"
"Display call logs"
```

---

### 📧 **Email Agent Kit** (Gmail-Powered)

Read, search, and summarize your emails with AI!

```
"Check my emails"
"Read my unread emails"
"What are my new emails?"
"Search my emails for project proposal"
"Show emails from Chandana"
"Summarize my emails"
"Did I get any important messages?"
```

---

### 📅 **Calendar Agent Kit** (Google Calendar + Outlook)

Schedule meetings and tasks across all your calendars!

```
"Schedule a meeting tomorrow at 2 PM"
"Add task: Buy groceries"
"Create event: Team standup at 10 AM Monday"
"What's my schedule for today?"
"Show my upcoming tasks"
"Schedule call with John Friday at 3 PM"
```

**AI-Powered:** Understands natural language → Auto-parses time, date, participants!

---

### 📊 **Report Agent Kit** (Daily/Weekly Summaries)

Generate productivity reports from your email and calendar!

```
"Generate my daily report"
"Create my weekly report"
"What was my productivity this week?"
"Show my work summary"
"Analyze my emails and tasks"
```

**Smart Analysis:** Summarizes top senders, meetings, tasks completed, trends!

---

### 🧠 **Memory Kit** (Personal Notes)

Save and recall information instantly!

```
"My name is Manish"
"Remember my city is Hyderabad"
"My phone is +1-555-123-4567"
"Remember my birthday is March 15"
"What is my name?"
"What's my city?"
"Recall my birthday"
```

---

### ⚙️ **System Command Kit**

Control your computer with voice!

```
"Open YouTube"
"Open Gmail"
"Search for Elon Musk"
"YouTube search lo-fi music"
```

---

### 🧮 **Utility Kit**

Quick calculations, time, jokes, motivation!

```
"What time is it?"
"What's today's date?"
"Calculate 25 * 4"
"What is 100 divided by 5?"
"Tell me a joke"
"Motivate me"
"Explain black holes"
"Write a Python function to reverse a string"
```

---

### 🎯 **Combined Command Examples**

Get creative with multi-step commands!

```
"Schedule a meeting with John on Friday at 2 PM"
  → Email Agent (find John's details)
  → Calendar Agent (create event)
  → Send confirmation

"Call Chandana and tell her about the meeting"
  → Add/find contact
  → Phone Agent (make call)
  → Provide context

"Generate my weekly report and email it"
  → Report Agent (collect data)
  → Email Agent (send summary)

"Text Mom that I'll be home by 6 PM"
  → Phone Agent (send SMS)
  → Display confirmation
```

---

### 🛑 **Stop & Control Commands**

```
"Stop"                    # Pause listening (auto-resumes)
"Stop listening"          # Stop voice input
"Quiet"                   # Stop speaking
"Clear"                   # Clear chat history
```

---

### ⌨️ **Keyboard Shortcuts**

| Shortcut | Action |
|---|---|
| `Space` | Toggle microphone on/off |
| `Enter` | Send typed message |
| `Esc` | Stop speaking / cancel recording |
| `Ctrl+Q` | Quit Buddy |
| `Ctrl+,` | Open Settings |

---

### 🎨 **Customization Kit**

| Setting | Options |
|---|---|
| **Voice Speed** | 0.5× (slow) → 2.0× (fast) |
| **Voice Pitch** | 0 (deep) → 2 (high) |
| **Language** | English / Hindi / Telugu / Spanish / French / German / Japanese |
| **Theme Color** | Cyan / Violet / Gold / Rose / Emerald |
| **Avatar Style** | Animated persona with expression changes |

---

### 🔧 **Setup Kit (One-Time)**

#### **1. Groq API (Free AI Brain)**
```bash
1. Go to https://console.groq.com/
2. Sign up (free tier: unlimited free access to Llama 3.3!)
3. Create API key
4. Open Buddy → Settings ⚙️
5. Paste key → Click Save
```

#### **2. Twilio API (Optional - Phone Features)**
```bash
1. Go to https://www.twilio.com/try-twilio
2. Sign up (get $15 free trial credit)
3. Get Account SID, Auth Token, Phone Number
4. Create credentials/twilio-config.json:
{
  "accountSid": "your-account-sid",
  "authToken": "your-auth-token",
  "phoneNumber": "+1-555-0123"
}
5. Restart Buddy → Phone features activate!
```

#### **3. Google OAuth (Optional - Email/Calendar)**
```bash
1. Create credentials/google-oauth.json with your Google service account
2. Multi-agent system auto-initializes
3. Commands: Check emails, schedule meetings!
```

---

### 📊 **Feature Matrix**

| Feature | Command | API | Status |
|---|---|---|---|
| 🎤 Voice Input | "Hey Buddy" | Deepgram | ✅ Active |
| 🔊 Voice Output | Auto (TTS) | Deepgram | ✅ Active |
| 🧠 AI Brain | Any question | Groq | ✅ Active |
| 📱 Calls | "Call [name]" | Twilio | 🟡 Requires setup |
| 💬 SMS | "Text [name]" | Twilio | 🟡 Requires setup |
| 📧 Email | "Check emails" | Gmail API | 🟡 Requires setup |
| 📅 Calendar | "Schedule meeting" | Google Calendar | 🟡 Requires setup |
| 📊 Reports | "Weekly report" | Multi-agent | 🟡 Requires setup |
| 🧠 Memory | "Remember..." | LocalStorage | ✅ Active |

---

## 💡 Example Workflows

### **Workflow 1: Morning Briefing**
```
You: "Good morning"
Buddy: "Good morning! Ready for your briefing?"
You: "Read my emails and generate a report"
Buddy: [Fetches Gmail]
       [Generates daily report]
       [Speaks summary]
```

### **Workflow 2: Quick Call & Message**
```
You: "Add contact Chandana +1-555-1234"
Buddy: "Contact saved!"
You: "Call Chandana"
Buddy: [Initiates call via Twilio]
       "Calling Chandana..."
You: "After call - text her about tomorrow"
Buddy: [Sends SMS]
```

### **Workflow 3: Meeting Scheduling**
```
You: "Schedule a meeting with project team Monday at 10"
Buddy: [AI parses: Monday 10 AM, team event]
       [Creates Google Calendar event]
       "Meeting scheduled for Monday at 10:00 AM"
```

---



### 🌐 Open Websites
```
"Open YouTube"
"Open Google"
"Open GitHub"
"Open Gmail"
"Open WhatsApp"
"Open Netflix"
"Open Spotify"
"Open Instagram"
"Open LinkedIn"
"Open Amazon"
```

### 🔍 Search
```
"Search for Elon Musk"
"YouTube search lo-fi music"
```

### 🕐 Time & Date
```
"What time is it?"
"What's today's date?"
```

### 🧮 Calculator
```
"Calculate 25 * 4"
"What is 100 divided by 5"
```

### 😄 Fun
```
"Tell me a joke"
"Motivate me"
```

### 🧠 AI Questions
```
"Explain black holes"
"Write a Python function to reverse a string"
"What is machine learning?"
"తెలుగులో మాట్లాడు"  ← (Speak in Telugu)
```

### 🧠 Memory
```
"My name is Manish"
"Remember my city is Hyderabad"
"What is my name?"
```

---

## ⚙️ Settings

| Setting | Description |
|---|---|
| **Groq API Key** | Your personal Groq API key |
| **Voice Speed** | 0.5× (slow) to 2.0× (fast) |
| **Voice Pitch** | 0 (deep) to 2 (high) |
| **Voice Language** | English, Hindi, Telugu, Spanish, French, German, Japanese |
| **Avatar Color** | Cyan / Violet / Gold / Rose / Emerald |

---

## 🌍 Telugu Voice Support

The AI can **understand and reply in Telugu text** natively.

For **Telugu voice output** (TTS), install the Telugu voice on Windows:

1. **Windows Settings** → **Time & Language** → **Speech**
2. Click **"Manage voices"** → **"Add voices"**
3. Search **Telugu** → Install
4. Restart Buddy → Select **🇮🇳 Telugu** in Settings

---

## 📁 Project Structure

```
ai-agent/
├── index.html          # Main UI layout
├── style.css           # All styles & animations
├── agent.js            # Core brain: voice, AI, state, UI logic
├── avatar.js           # Animated avatar (canvas)
├── commands.js         # Built-in voice commands
├── memory.js           # Persistent memory (localStorage)
├── package.json        # Electron config & scripts
├── electron/
│   ├── main.js         # Electron main process
│   ├── preload.js      # Electron preload bridge
│   └── preload-check.js
└── assets/
    └── tray-icon.png   # System tray icon
```

---

## 🛠️ Tech Stack

| Technology | Purpose |
|---|---|
| **Electron 29** | Desktop app wrapper |
| **HTML / CSS / JS** | Frontend UI |
| **Groq API** | LLM (Llama 3.3 70B) + Whisper STT |
| **Web Speech API** | Text-to-Speech (voice output) |
| **MediaRecorder API** | Audio recording for voice input |
| **Canvas API** | Avatar animation |
| **localStorage** | Memory & settings persistence |

---

## 📦 Scripts

```bash
npm run dev      # Run in development mode
npm start        # Run in production mode
npm run build    # Build distributable (requires electron-builder)
```

---

## 🐛 Troubleshooting

| Problem | Fix |
|---|---|
| Mic not working | Check Windows microphone permissions for Electron |
| Voice not speaking | Check system volume; try a different Voice Lang in Settings |
| AI not responding | Verify your Groq API key in ⚙ Settings |
| Wake word slow | Normal — Whisper processes 2.5s audio chunks |
| Telugu not speaking | Install Telugu TTS voice from Windows Settings |
| DevTools keeps opening | Already fixed — removed from `electron/main.js` |

---

## 📄 License

MIT © 2025 Manish

---

## 🙏 Credits

- [Groq](https://groq.com/) — Ultra-fast AI inference
- [Meta Llama 3.3](https://ai.meta.com/) — The AI brain
- [OpenAI Whisper](https://openai.com/research/whisper) — Speech recognition
- [Electron](https://www.electronjs.org/) — Desktop framework
- [Google Fonts](https://fonts.google.com/) — Outfit & Rajdhani fonts

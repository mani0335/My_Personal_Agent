# 🤖 Buddy Multi-Agent Integration - Quick Reference

## ✅ What's Ready

Your Buddy AI assistant now has **multi-agent task automation** with:

### 📧 Email Agent (`agents/task-automation/email-agent.js`)
- Read unread emails from Gmail
- Search emails by keyword, sender, date
- Summarize emails with Groq AI
- **Voice Commands:**
  - "Read my emails"
  - "Search for emails from John about project"
  - "Summarize my emails"

### 📅 Calendar Agent (`agents/task-automation/calendar-agent.js`)
- Schedule tasks on Google Calendar
- Schedule tasks on Outlook Calendar
- List upcoming tasks/events
- **Voice Commands:**
  - "Schedule a meeting about budget review"
  - "Show my upcoming tasks"
  - "What's my schedule tomorrow"

### 📊 Report Agent (`agents/task-automation/report-agent.js`)
- Generate daily reports (emails + tasks)
- Generate weekly summaries
- Analyze productivity metrics
- **Voice Commands:**
  - "Generate my daily report"
  - "Give me a weekly summary"
  - "Show my productivity stats"

### 🎯 Agent Orchestrator (`agents/task-automation/agent-orchestrator.js`)
- Routes voice commands to correct agent
- Manages multi-step workflows
- Generates natural language responses
- Tracks conversation history

---

## 🚀 Getting Started (5 Steps)

### Step 1: Install Dependencies

```bash
cd c:\Users\manish\Desktop\Agent\ai-agent
npm install
```

This adds:
- `langchain` - LLM framework
- `langgraph` - Agent orchestration
- `googleapis` - Gmail & Google Calendar APIs
- `@microsoft/microsoft-graph-client` - Outlook Calendar API

### Step 2: Set Up OAuth Credentials

See **MULTI_AGENT_SETUP.md** for detailed steps:

1. Create `credentials/` directory
2. Set up Google OAuth → `credentials/google-oauth.json`
3. Set up Microsoft OAuth → `credentials/outlook-oauth.json`

**Quick Summary:**
- 🔵 Google: Create Cloud project, enable Gmail + Calendar APIs
- 🔴 Microsoft: Create Azure app, add Mail.Read + Calendar.ReadWrite permissions

### Step 3: Verify Credential Files

```
/credentials/
  ├── google-oauth.json      (Gmail + Google Calendar)
  └── outlook-oauth.json     (Outlook Calendar)
```

### Step 4: Update agent.js Initialization

The command integrator automatically includes multi-agent support.
When Buddy starts, it will:
1. Check for `.../credentials/` files
2. Initialize Email, Calendar, Report agents
3. Enable voice commands for each

### Step 5: Test

Say these voice commands to Buddy:

```
"Read my emails"
→ Email Agent reads 5 unread emails and summarizes

"Schedule a meeting about Q1 planning"
→ Calendar Agent schedules on both Google + Outlook

"Give me my daily report"
→ Report Agent generates summary of emails + tasks
```

---

## 📁 File Structure

```
agents/
└── task-automation/
    ├── setup-oauth.js           (OAuth configuration)
    ├── email-agent.js           (Gmail operations)
    ├── calendar-agent.js        (Google + Outlook calendar)
    ├── report-agent.js          (Daily/weekly/productivity reports)
    ├── agent-orchestrator.js    (Routes commands to agents)
    └── README.md                (Detailed agent documentation)

agents/commands/
├── multi-agent-commands.js     (Voice command patterns)
├── command-integrator.js       (Updated with multi-agent support)
└── ...
```

---

## 🔌 Voice Command Integration

The system works like this:

```
User Voice Input
  ↓ Deepgram STT
  Transcript
  ↓ Command Integrator
  ✅ Multi-Agent Pattern Match? → YES
     ↓ Email/Calendar/Report Agent
  ❌ Multi-Agent Pattern? → NO
     ↓ Standard Command Parser
  ↓ Execute Action
  ↓ Groq AI Response Generation
  ↓ Deepgram TTS
  Voice Output
```

---

## 🎯 Example Workflows

### Example 1: Morning Briefing
```
User: "Buddy, give me my daily report"

Workflow:
1. Report Agent fetches today's emails (5 unread)
2. Report Agent lists today's tasks (3 scheduled)
3. Report Agent generates AI summary with Groq
4. Buddy speaks: "Good morning! You have 5 new emails, 
                  3 tasks today. Your main focus should be 
                  the client meeting at 2 PM..."
```

### Example 2: Schedule and Remind
```
User: "Schedule a meeting about the budget review for tomorrow at 3 PM"

Workflow:
1. Calendar Agent parses "budget review" + "tomorrow 3 PM"
2. Creates event on Google Calendar
3. Creates event on Outlook Calendar
4. Buddy: "✅ Meeting scheduled: Budget Review tomorrow at 3 PM"
5. (Optional) Sets reminder for 30 mins before
```

### Example 3: Email Search & Action
```
User: "Search for emails from Sarah about the project status"

Workflow:
1. Email Agent searches for emails from Sarah
2. Email Agent filters for "project" keyword
3. Email Agent summarizes matching emails with AI
4. Buddy: "I found 2 emails from Sarah about the project. 
           She mentions the timeline is shifting to next month..."
```

---

## ⚙️ Configuration

### Default Settings
- Email: Fetch 5 unread emails
- Tasks: Show next 7 days
- Reports: Use Groq's Mixtral 8x7b model
- Language: English

### Customize (in agent files)

**Email Agent:**
```javascript
// In email-agent.js, modify readUnreadEmails()
const maxResults = 10;  // Change from 5
```

**Calendar Agent:**
```javascript
// In calendar-agent.js, modify listUpcomingTasks()
const days = 14;  // Change from 7
```

**Report Agent:**
```javascript
// In report-agent.js, modify generateAISummary()
const model = 'mixtral-8x7b-32768';  // Change model if needed
```

---

## 🆘 Troubleshooting

### Issue: Multi-agent commands not recognized

**Check:**
1. Credentials files exist in `credentials/`
2. `npm install` completed successfully
3. Buddy restarted after setup

**Fix:**
```bash
# Restart Buddy
npm start
```

### Issue: "Read my emails" returns error

**Check:**
1. `credentials/google-oauth.json` exists
2. Gmail API is enabled in Google Cloud Console
3. OAuth credentials have correct `client_id` and `client_secret`

**Fix:**
- Re-download OAuth file from Google Cloud Console
- Ensure file is named exactly `google-oauth.json`

### Issue: Calendar events not syncing

**Check:**
1. For Google: `credentials/google-oauth.json` configured
2. For Outlook: `credentials/outlook-oauth.json` configured
3. Both have Calendar permissions enabled

**Fix:**
- Verify permissions in Google Cloud Console or Azure Portal
- Re-authenticate if needed

---

## 📚 Next Steps

1. ✅ **Read** MULTI_AGENT_SETUP.md for detailed OAuth setup
2. ✅ **Install** npm packages: `npm install`
3. ✅ **Configure** OAuth credentials in `credentials/` directory
4. ✅ **Restart** Buddy: `npm start`
5. ✅ **Test** with voice commands above
6. 🎉 **Enjoy** your multi-agent AI assistant!

---

## 📖 Documentation

- **MULTI_AGENT_SETUP.md** - Detailed OAuth configuration guide
- **agents/task-automation/README.md** - Agent architecture docs
- **IMPLEMENTATION_SUMMARY.md** - Technical implementation details
- **agents/commands/QUICK_REFERENCE.md** - Voice command patterns

---

## 🤝 Support

If you encounter issues:
1. Check troubleshooting section above
2. Review MULTI_AGENT_SETUP.md for OAuth issues
3. Check agent logs in browser console (F12)
4. Verify API credentials are correct

---

**Happy tasking with Buddy!** 🚀

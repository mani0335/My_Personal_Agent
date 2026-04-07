# 📧 Buddy Multi-Agent Task Automation Setup Guide

## 🎯 What is this?

Buddy now has **multi-agent task automation** capabilities that allow it to:
- 📧 Read and summarize your Gmail emails
- 📅 Schedule tasks on Google Calendar and Outlook Calendar  
- 📊 Generate daily/weekly productivity reports

This requires OAuth authentication with Google and/or Microsoft.

---

## ⚙️ Setup Steps

### Step 1: Create Credentials Directory

```bash
mkdir credentials
cd credentials
```

### Step 2: Google OAuth Setup (Gmail + Google Calendar)

#### 2a. Create Google Cloud Project

1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Create a new project named "Buddy AI Assistant"
3. Go to **APIs & Services** > **Enable APIs and Services**
4. Search for and enable:
   - ✅ Gmail API
   - ✅ Google Calendar API

#### 2b. Create OAuth 2.0 Credentials

1. Go to **APIs & Services** > **Credentials**
2. Click **Create Credentials** > **OAuth 2.0 Client ID**
3. Choose **Desktop application**
4. Download the credentials file
5. Save it as `credentials/google-oauth.json`

#### 2c. Expected File Format

```json
{
  "installed": {
    "client_id": "YOUR_CLIENT_ID.apps.googleusercontent.com",
    "client_secret": "YOUR_CLIENT_SECRET",
    "redirect_uris": ["http://localhost:3000/callback"],
    "auth_uri": "https://accounts.google.com/o/oauth2/auth",
    "token_uri": "https://oauth2.googleapis.com/token"
  }
}
```

### Step 3: Microsoft/Outlook OAuth Setup (Outlook Calendar)

#### 3a. Create Azure Application

1. Go to [Azure Portal](https://portal.azure.com/)
2. Navigate to **Azure Active Directory** > **App registrations**
3. Click **New registration**
4. Name: "Buddy AI Assistant"
5. Supported account types: **Accounts in this organizational directory only**
6. Click **Register**

#### 3b. Configure Permissions

1. In your app, go to **API permissions**
2. Click **Add a permission**
3. Select **Microsoft Graph**
4. Add these **Delegated permissions**:
   - ✅ `Calendar.ReadWrite` (read and write calendar events)
   - ✅ `Mail.Read` (read emails)
   - ✅ `User.Read` (read user profile)

#### 3c. Create Client Secret

1. Go to **Certificates & secrets**
2. Click **New client secret**
3. Set expiration to **24 months**
4. Copy the **Value** (not ID)

#### 3d. Save Credentials

Create `credentials/outlook-oauth.json`:

```json
{
  "clientId": "YOUR_CLIENT_ID",
  "clientSecret": "YOUR_CLIENT_SECRET",
  "tenantId": "YOUR_TENANT_ID",
  "redirectUri": "http://localhost:3000/callback"
}
```

You can find:
- **Client ID**: In App registrations overview
- **Tenant ID**: In Azure AD > Properties

### Step 4: Install Dependencies

```bash
npm install
```

### Step 5: Test Multi-Agent Features

Once credentials are set up, try these voice commands in Buddy:

#### Email Commands
- "Read my emails"
- "Search emails from John"
- "Summarize my emails"

#### Calendar/Task Commands
- "Schedule a meeting about Q1 planning"
- "Show my upcoming tasks"
- "List my schedule for next week"

#### Report Commands
- "Generate my daily report"
- "Give me a weekly summary"
- "Show my productivity stats"

---

## 🔐 Security Notes

- ✅ Credentials stored locally in `credentials/` directory
- ✅ Never commit `credentials/` to git (add to `.gitignore`)
- ✅ OAuth tokens are cached but can be refreshed
- ✅ All API calls use HTTPS
- ✅ No data is stored on external servers

### .gitignore Update

Add this to your `.gitignore`:

```
credentials/
credentials/*.json
tokens.json
.env.local
```

---

## 🚀 Integration with Buddy

The multi-agent system is automatically integrated into Buddy's voice command system:

1. **Voice Input** → Deepgram STT
2. **Command Routing** → Check multi-agent patterns first
3. **Agent Execution** → Email/Calendar/Report agents handle it
4. **Response** → Groq AI generates natural language response
5. **Voice Output** → Deepgram TTS reads the response

---

## 📝 Example Conversations

### Example 1: Check Emails and Schedule Task

**User:** "Buddy, read my emails and schedule a meeting about the budget review"

1. Email Agent reads 5 unread emails
2. AI summarizes them
3. Calendar Agent schedules the meeting
4. Buddy responds: "I found 3 new emails from your manager Julie. I've scheduled a meeting about the budget review for tomorrow at 2 PM."

### Example 2: Daily Report

**User:** "Buddy, give me my daily report"

1. Email Agent fetches today's emails
2. Calendar Agent lists today's tasks
3. Report Agent generates AI summary
4. Buddy reads: "You have 7 new emails and 4 scheduled tasks today. Your main focus should be on the client presentation at 3 PM..."

---

## 🆘 Troubleshooting

### Issue: "Google OAuth credentials not found"

- Ensure `credentials/google-oauth.json` exists
- Check file format matches example above
- Verify file is in the correct directory

### Issue: "Outlook OAuth credentials not found"

- Ensure `credentials/outlook-oauth.json` exists
- Check you've set up delegated permissions correctly
- Verify Client ID and Tenant ID are correct

### Issue: "Permission denied" when accessing emails

- Check Mozilla delegated permissions include `Mail.Read`
- For Google, ensure `Gmail API` is enabled in your project

### Issue: Tasks not scheduling on calendar

- For Google Calendar: Ensure `Calendar.ReadWrite` permission
- For Outlook: Ensure `Calendar.ReadWrite` permission
- Check that credentials are valid (not expired)

---

## 📚 API References

- [Gmail API Documentation](https://developers.google.com/gmail/api)
- [Google Calendar API Documentation](https://developers.google.com/calendar)
- [Microsoft Graph API Documentation](https://docs.microsoft.com/en-us/graph)
- [Groq API Documentation](https://console.groq.com/docs)

---

## Next Steps

1. ✅ Set up Google OAuth (email + calendar)
2. ✅ Set up Microsoft OAuth (outlook calendar)
3. ✅ Install dependencies: `npm install`
4. ✅ Restart Buddy: `npm start`
5. ✅ Try voice commands for emails, tasks, and reports

**Questions?** Check the `TROUBLESHOOTING.md` file or consult the API documentation.

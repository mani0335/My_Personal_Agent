# 🔴 Twilio Setup - Phone Agent Configuration

## What is Twilio?

Twilio is a cloud communications platform that lets Buddy make calls, send SMS/WhatsApp messages, and manage phone communications.

---

## 📝 Setup Steps (10-15 minutes)

### Step 1: Create Twilio Account

1. Go to: https://www.twilio.com/try-twilio
2. Sign up with email, password, and phone number
3. Complete phone verification (Twilio will call you with a code)
4. Verify your email
5. You'll get $15 free trial credit

### Step 2: Get Your Twilio Credentials

1. Go to: https://console.twilio.com/
2. On the dashboard, you'll see:
   - **ACCOUNT SID** (looks like: ACxxxxxxxxxxxxx)
   - **AUTH TOKEN** (long random string)
3. Copy and save both (you'll need them)

### Step 3: Get a Twilio Phone Number

1. In Twilio Console, go to: Phone Numbers → Manage → Active Numbers
2. Click "Buy a Number"
3. Choose country (e.g., United States)
4. Choose a number you like
5. Click "Buy" ($1/month or included with trial credit)
6. Save the phone number (looks like: +1234567890)

---

## 🔧 Configure Buddy with Twilio

### Step 4: Add Credentials to Buddy

Create a file: `credentials/twilio-config.json`

```json
{
  "accountSid": "ACxxxxxxxxxxxxx",
  "authToken": "your_auth_token_here",
  "phoneNumber": "+1234567890"
}
```

**Where to find each:**
- `accountSid`: Copy from Twilio Console
- `authToken`: Copy from Twilio Console (keep secret!)
- `phoneNumber`: Your Twilio number (with + and country code)

### Step 5: Test Setup

Say to Buddy:
```
"Add contact Chandana +1-555-123-4567"
"Call Chandana"
```

---

## 🎙️ Voice Commands

### Making Calls
```
"Call Chandana"
→ Calls the contact from phonebook

"Call +1-555-123-4567"
→ Calls the number directly

"Ring Chandana from my phone"
"Dial Chandana"
```

### SMS Text Messages
```
"Text Chandana saying hello how are you"
→ Sends SMS to Chandana

"Send SMS to John with the message meet at 3pm"
"Text Mom I'll be home soon"
```

### WhatsApp Messages
```
"WhatsApp to Chandana saying I'll call you later"
→ Sends WhatsApp to Chandana

"Send WhatsApp to Priya hello from Buddy"
```

### Contact Management
```
"Add contact Chandana +1-555-123-4567"
→ Saves contact to phonebook

"List my contacts"
→ Shows all saved contacts

"Search contact Chandana"
"Find person John"

"Delete contact Chandana"
→ Removes from phonebook
```

### Call History
```
"Show my call history"
→ Lists recent calls

"Get call history"
```

---

## 💰 Pricing (Important!)

**Trial Period:**
- $15 free credit for first 30 days
- Enough for ~100 SMS or ~30 minutes calls

**After Trial:**
- SMS: $0.0075 per message (inbound) / $0.0075 (outbound)
- Calls: $0.013 per minute (US) / $0.10-$2.00 (international)
- Phone number: $1-$2/month

**Pro Tip:** Twilio trial money renews if you keep using the free tier!

---

## 🔒 Security Notes

✅ **DO:**
- Store credentials in `credentials/twilio-config.json`
- Add `credentials/` to `.gitignore` (not in version control)
- Keep AUTH TOKEN secret (like a password)

❌ **DON'T:**
- Share your Auth Token with anyone
- Commit credentials to GitHub
- Use default credentials in production

---

## 🆘 Troubleshooting

### Problem: "Invalid credentials"
→ Check Account SID and Auth Token are correct (copy-paste again)
→ Make sure phone number has + and country code

### Problem: "Call not connecting"
→ For trial accounts, receiving number must be verified
→ Go to Phone Numbers → Verified Numbers → Add your personal number

### Problem: "WhatsApp not sending"
→ WhatsApp requires additional setup in Twilio
→ Go to Twilio Console → Messaging → WhatsApp
→ Complete WhatsApp Sandbox setup
→ Send "join [code]" from WhatsApp to Twilio number first

### Problem: Can't make calls to specific countries
→ Trial accounts have calling restrictions
→ Upgrade account to remove restrictions
→ Or add specific numbers as "verified receipients"

---

## 📚 Next Steps

1. ✅ Create Twilio account: https://www.twilio.com/try-twilio
2. ✅ Get credentials (Account SID, Auth Token, Phone Number)
3. ✅ Get a Twilio phone number
4. ✅ Create `credentials/twilio-config.json` with credentials
5. ✅ Run: `npm install` (to install Twilio SDK)
6. ✅ Restart Buddy: `npm start`
7. ✅ Test: "Add contact [name] [phone]" then "Call [name]"

---

## 🎉 What You Can Do

Once set up, Buddy can:
- 📞 Make phone calls to anyone in your contacts
- 💬 Send SMS text messages
- 💬 Send WhatsApp messages
- 👥 Manage a contact list
- 📋 Show call history
- 🤖 Do all this via voice commands!

---

**Example Conversation:**

```
You:    "Buddy!"
Buddy:  [listening beep]

You:    "Add contact Chandana +1-555-123-4567"
Buddy:  "✅ Added Chandana to contacts"

You:    "Call Chandana"
Buddy:  "📞 Calling Chandana..."
        [Your phone calls Chandana]

You:    "Text Mom I'll be there in 10 minutes"
Buddy:  "💬 SMS sent to Mom"
```

---

**Questions?** Check Twilio docs: https://www.twilio.com/docs

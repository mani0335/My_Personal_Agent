/* ==========================================
   Multi-Agent Task Automation Setup
   OAuth Configuration for Gmail + Google Calendar + Outlook
   ========================================== */

const fs = require('fs');
const path = require('path');
const { google } = require('googleapis');
const { ClientSecretCredential } = require('@azure/identity');

const CREDENTIALS_PATH = path.join(__dirname, '../../credentials');
const GOOGLE_CREDENTIALS = path.join(CREDENTIALS_PATH, 'google-oauth.json');
const OUTLOOK_CREDENTIALS = path.join(CREDENTIALS_PATH, 'outlook-oauth.json');
const TOKENS_PATH = path.join(CREDENTIALS_PATH, 'tokens.json');

// ==========================================
// GOOGLE OAUTH SETUP (Gmail + Google Calendar)
// ==========================================

async function setupGoogleOAuth() {
  try {
    // Check if credentials exist
    if (!fs.existsSync(GOOGLE_CREDENTIALS)) {
      console.log('\n⚠️  Google OAuth credentials not found!');
      console.log('📝 Steps to set up:');
      console.log('1. Go to https://console.cloud.google.com/');
      console.log('2. Create a new project named "Buddy AI Assistant"');
      console.log('3. Enable Gmail API and Google Calendar API');
      console.log('4. Create OAuth 2.0 credentials (Desktop application)');
      console.log('5. Download credentials and save to: ' + GOOGLE_CREDENTIALS);
      console.log('6. Run: npm run setup:oauth\n');
      return null;
    }

    const credentials = JSON.parse(fs.readFileSync(GOOGLE_CREDENTIALS));
    const { client_id, client_secret, redirect_uris } = credentials.installed;

    const oauth2Client = new google.auth.OAuth2(
      client_id,
      client_secret,
      redirect_uris[0]
    );

    // Try to load existing token
    let token = null;
    if (fs.existsSync(TOKENS_PATH)) {
      const data = fs.readFileSync(TOKENS_PATH);
      token = JSON.parse(data);
      oauth2Client.setCredentials(token);
    }

    return oauth2Client;
  } catch (err) {
    console.error('❌ Google OAuth setup error:', err.message);
    return null;
  }
}

// ==========================================
// OUTLOOK OAUTH SETUP (Outlook Calendar)
// ==========================================

async function setupOutlookOAuth() {
  try {
    if (!fs.existsSync(OUTLOOK_CREDENTIALS)) {
      console.log('\n⚠️  Outlook OAuth credentials not found!');
      console.log('📝 Steps to set up:');
      console.log('1. Go to https://portal.azure.com/');
      console.log('2. Register new application');
      console.log('3. Add Delegated permissions: Calendar.ReadWrite, Mail.Read');
      console.log('4. Create client secret');
      console.log('5. Save credentials to: ' + OUTLOOK_CREDENTIALS);
      console.log('6. Run: npm run setup:oauth\n');
      return null;
    }

    const creds = JSON.parse(fs.readFileSync(OUTLOOK_CREDENTIALS));
    // Initialize with stored credentials
    return creds;
  } catch (err) {
    console.error('❌ Outlook OAuth setup error:', err.message);
    return null;
  }
}

// ==========================================
// INITIALIZE ALL OAUTH CLIENTS
// ==========================================

async function initializeOAuth() {
  console.log('\n🔐 Initializing OAuth clients...');

  // Create credentials directory if needed
  if (!fs.existsSync(CREDENTIALS_PATH)) {
    fs.mkdirSync(CREDENTIALS_PATH, { recursive: true });
  }

  const googleAuth = await setupGoogleOAuth();
  const outlookAuth = await setupOutlookOAuth();

  return {
    google: googleAuth,
    outlook: outlookAuth,
    isSetup: {
      google: !!googleAuth,
      outlook: !!outlookAuth
    }
  };
}

module.exports = {
  initializeOAuth,
  setupGoogleOAuth,
  setupOutlookOAuth,
  CREDENTIALS_PATH,
  TOKENS_PATH
};

/* ==========================================
   FIREBASE CONFIGURATION
   Setup and initialization for long-term memory
   ========================================== */

const FIREBASE_CONFIG = {
  // 🔥 Replace these with your Firebase project values
  // Get from: https://console.firebase.google.com/
  
  apiKey: process.env.FIREBASE_API_KEY || 'YOUR_API_KEY',
  authDomain: process.env.FIREBASE_AUTH_DOMAIN || 'your-project.firebaseapp.com',
  projectId: process.env.FIREBASE_PROJECT_ID || 'your-project-id',
  storageBucket: process.env.FIREBASE_STORAGE_BUCKET || 'your-project.appspot.com',
  messagingSenderId: process.env.FIREBASE_MESSAGING_SENDER_ID || 'YOUR_SENDER_ID',
  appId: process.env.FIREBASE_APP_ID || 'YOUR_APP_ID',
  measurementId: process.env.FIREBASE_MEASUREMENT_ID || 'YOUR_MEASUREMENT_ID'
};

/**
 * Initialize Firebase
 * Call this once at app startup
 */
async function initializeFirebase() {
  try {
    // Check if Firebase is available
    if (typeof firebase === 'undefined') {
      console.error('❌ Firebase SDK not loaded. Add Firebase script to HTML:');
      console.error('<script src="https://www.gstatic.com/firebasejs/10.0.0/firebase-app.js"></script>');
      console.error('<script src="https://www.gstatic.com/firebasejs/10.0.0/firebase-firestore.js"></script>');
      return false;
    }

    // Initialize Firebase
    firebase.initializeApp(FIREBASE_CONFIG);
    console.log('✅ Firebase initialized successfully');

    // Get Firestore instance
    const db = firebase.firestore();

    // Enable offline persistence (optional)
    try {
      await db.enablePersistence();
      console.log('✅ Offline persistence enabled');
    } catch (err) {
      if (err.code === 'failed-precondition') {
        console.warn('Multiple tabs open, persistence can only be enabled in one tab at a time.');
      } else if (err.code === 'unimplemented') {
        console.warn('The current browser does not support persistence.');
      }
    }

    return true;
  } catch (error) {
    console.error('Firebase initialization error:', error);
    return false;
  }
}

/**
 * Get Firebase auth user
 */
async function getCurrentUser() {
  return new Promise((resolve) => {
    firebase.auth().onAuthStateChanged(user => {
      resolve(user);
    });
  });
}

/**
 * Sign in with email/password
 */
async function signInWithEmail(email, password) {
  try {
    const result = await firebase.auth().signInWithEmailAndPassword(email, password);
    console.log('✅ User signed in:', result.user.email);
    return result.user;
  } catch (error) {
    console.error('Sign-in error:', error.message);
    return null;
  }
}

/**
 * Sign up new user
 */
async function signUpWithEmail(email, password) {
  try {
    const result = await firebase.auth().createUserWithEmailAndPassword(email, password);
    console.log('✅ User created:', result.user.email);
    return result.user;
  } catch (error) {
    console.error('Sign-up error:', error.message);
    return null;
  }
}

/**
 * Sign out
 */
async function signOut() {
  try {
    await firebase.auth().signOut();
    console.log('✅ User signed out');
    return true;
  } catch (error) {
    console.error('Sign-out error:', error);
    return false;
  }
}

/**
 * Get Firestore database instance
 */
function getFirestore() {
  try {
    return firebase.firestore();
  } catch (error) {
    console.error('Error getting Firestore:', error);
    return null;
  }
}

// === Export ===
if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    FIREBASE_CONFIG,
    initializeFirebase,
    getCurrentUser,
    signInWithEmail,
    signUpWithEmail,
    signOut,
    getFirestore
  };
}

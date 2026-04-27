// ═══════════════════════════════════════════════════════════
// VolunteerOS — Firebase Auth Module
// In production: connects to Firebase Authentication
// Demo: role selection on landing page bypasses auth
// ═══════════════════════════════════════════════════════════

const Auth = (() => {
  // Firebase config — replace with your project config
  const FIREBASE_CONFIG = {
    apiKey: "AIzaSyC1bkTgnWiBFVmkBe_XjVS3Z9uUaNS_FPM",
    authDomain: "volunteeros-app.firebaseapp.com",
    projectId: "volunteeros-app",
    storageBucket: "volunteeros-app.appspot.com",
    messagingSenderId: "123456789",
    appId: "1:123456789:web:abcdef123456"
  };

  // Demo credentials mapping
  const DEMO_USERS = {
    'admin@volunteeros.in':     { role: 'admin',     password: 'demo1234' },
    'aaroha@volunteeros.in':    { role: 'ngo',       password: 'demo1234' },
    'priya@volunteeros.in':     { role: 'volunteer', password: 'demo1234' },
  };

  let _currentUser = null;

  async function login(email, password) {
    // Demo auth — replace with Firebase Auth in production
    const user = DEMO_USERS[email];
    if (!user || user.password !== password) {
      throw new Error('Invalid credentials');
    }
    _currentUser = { email, role: user.role };
    API.setToken('demo-jwt-token-' + user.role);
    return user.role;
  }

  async function logout() {
    _currentUser = null;
    API.setToken(null);
  }

  function getUser() { return _currentUser; }
  function getRole() { return _currentUser?.role; }

  /* Production Firebase Auth integration:
  async function loginWithFirebase(email, password) {
    const { initializeApp } = await import('https://www.gstatic.com/firebasejs/10.x.x/firebase-app.js');
    const { getAuth, signInWithEmailAndPassword } = await import('https://www.gstatic.com/firebasejs/10.x.x/firebase-auth.js');
    const app = initializeApp(FIREBASE_CONFIG);
    const auth = getAuth(app);
    const cred = await signInWithEmailAndPassword(auth, email, password);
    const token = await cred.user.getIdToken();
    API.setToken(token);
    // Get custom claims for role
    const idTokenResult = await cred.user.getIdTokenResult();
    return idTokenResult.claims.role;
  }
  */

  return { login, logout, getUser, getRole };
})();

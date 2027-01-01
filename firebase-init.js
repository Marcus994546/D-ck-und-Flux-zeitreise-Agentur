
  import { initializeApp } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-app.js";
  import { getFirestore, doc, setDoc, getDoc, collection, addDoc, onSnapshot, query, orderBy, limit, serverTimestamp, getDocs, deleteDoc, deleteField, where, increment, getDocFromServer, arrayUnion, runTransaction } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";
  import { getAuth, createUserWithEmailAndPassword, signInWithEmailAndPassword, signOut, onAuthStateChanged, updateProfile, reauthenticateWithCredential, EmailAuthProvider, deleteUser, updatePassword } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js";
  import { getFunctions, httpsCallable } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-functions.js";
  import { getMessaging, onMessage } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-messaging.js";

  const firebaseConfig = {
    apiKey: "AIzaSyBPnK30ra0r8pDMOhgRsiY6jSWCbJlt2t4",
    authDomain: "zeitreise-agentur.firebaseapp.com",
    projectId: "zeitreise-agentur",
    storageBucket: "zeitreise-agentur.firebasestorage.app",
    messagingSenderId: "516125325960",
    appId: "1:516125325960:web:936883a5474820b10bfd3d",
    measurementId: "G-8809YG4WHM"
  };

  const app = initializeApp(firebaseConfig);
  window.db = getFirestore(app);
  window.auth = getAuth(app);
  // Cloud Functions - für serverseitig verifizierte Aktionen (z.B. Missionsbelohnungen), bei
  // denen der Client dem Server nur noch meldet "das ist passiert", die eigentliche Berechnung
  // aber ausschließlich serverseitig läuft (siehe functions-index.js: missionAbschliessen,
  // dualMissionAbschliessen).
  const functionsInstance = getFunctions(app);
  const rufe = (name, data) => httpsCallable(functionsInstance, name)(data);
  window.callFunction = window.schreibwaechter ? window.schreibwaechter.funktion(rufe) : rufe;

  // ============================================================
  // PUSH-BENACHRICHTIGUNGEN (Firebase Cloud Messaging)
  // ============================================================
  // Das Anmelden des Geräts übernimmt push.js. Hier nur: Nachrichten bei geöffnetem Spiel.
  let messagingInstance = null;
  try { messagingInstance = getMessaging(app); } catch (e) { console.warn("Push-Benachrichtigungen auf diesem Gerät/Browser nicht verfügbar:", e); }

  // Nachrichten, die eintreffen, während das Spiel gerade GEÖFFNET ist, zeigt der Browser nicht
  // automatisch an (das übernimmt sonst der Service Worker nur im Hintergrund) - deshalb hier
  // manuell als Info-Hinweis im Spiel selbst anzeigen.
  if (messagingInstance) {
    onMessage(messagingInstance, (payload) => {
      const titel = (payload.notification && payload.notification.title) || "Zeitreise-Agentur";
      const text = (payload.notification && payload.notification.body) || "";
      if (typeof window.zeigeInfo === 'function') window.zeigeInfo(titel + (text ? ': ' + text : ''));
    });
  }
  window.fbCreateUser = createUserWithEmailAndPassword;
  window.fbSignIn = signInWithEmailAndPassword;
  window.fbSignOut = signOut;
  window.fbOnAuthStateChanged = onAuthStateChanged;
  window.doc = doc;
  window.deleteField = deleteField;
  window.fbUpdateProfile = updateProfile;
  window.fbReauthenticate = reauthenticateWithCredential;
  window.fbEmailAuthProvider = EmailAuthProvider;
  window.fbDeleteUser = deleteUser;
  window.fbUpdatePassword = updatePassword;

  // Kanonische, ASCII-sichere Kurzform eines Agentennamens (Umlaute/Sonderzeichen -> "_").
  // WICHTIG: Wird ab jetzt konsequent überall verwendet, wo der Name zu einer Firestore-
  // Dokument-ID wird - sonst passt die Dokument-ID nicht mehr zur synthetischen E-Mail-Adresse
  // des Auth-Accounts, und die Security Rules (isOwner) lehnen den Zugriff ab.
  window.agentSlug = (name) => (name || '').trim().toLowerCase().replace(/[^a-z0-9_\-]/g, '_');
  window.agentNameToEmail = (name) => window.agentSlug(name) + "@agenten.flux-terminal.local";

  // WICHTIG: Die Session-Gültigkeit wird jetzt ausschließlich von Firebase Auth entschieden,
  // NICHT mehr von einem manipulierbaren localStorage-Flag. onAuthStateChanged liefert den
  // echten, serverseitig verifizierten Login-Status.
  let _resolveAuthReady;
  window.fbAuthReady = new Promise((resolve) => { _resolveAuthReady = resolve; });
  onAuthStateChanged(window.auth, (user) => {
      window.currentFirebaseUser = user;
      if (_resolveAuthReady) { _resolveAuthReady(user); _resolveAuthReady = null; }
  });
  const wache = window.schreibwaechter; // spart unnötige Schreibvorgänge und zählt mit
  window.setDoc = wache ? wache.setDoc(setDoc) : setDoc;
  window.getDoc = getDoc;
  window.getDocFromServer = getDocFromServer; // nie nur aus dem Gerätespeicher
  window.collection = collection;
  window.addDoc = wache ? wache.addDoc(addDoc) : addDoc;
  window.onSnapshot = onSnapshot;
  window.query = query;
  window.orderBy = orderBy;
  window.limit = limit;
  window.serverTimestamp = serverTimestamp;
  window.increment = increment;
  window.arrayUnion = arrayUnion;
  window.runTransaction = runTransaction;
  window.getDocs = getDocs;
  window.deleteDoc = wache ? wache.deleteDoc(deleteDoc) : deleteDoc;
  window.where = where; 

  console.log("UPLINK & KOMM-LINK AKTIV");

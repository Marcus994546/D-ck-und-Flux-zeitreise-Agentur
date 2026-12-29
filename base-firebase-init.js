
  import { initializeApp } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-app.js";
  import { getFirestore, doc, setDoc, getDoc, getDocFromServer, collection, addDoc, getDocs, query, where, orderBy, limit, onSnapshot, serverTimestamp } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";
  import { getAuth, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js";
  import { getFunctions, httpsCallable } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-functions.js";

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
  // Cloud Functions - für serverseitig verifizierte Aktionen (z.B. Sammelsystem-Einsammeln),
  // gleiches Muster wie in firebase-init.js (Hauptterminal).
  const functionsInstance = getFunctions(app);
  const rufe = (name, data) => httpsCallable(functionsInstance, name)(data);
  window.callFunction = window.schreibwaechter ? window.schreibwaechter.funktion(rufe) : rufe;
  window.doc = doc;
  const wache = window.schreibwaechter; // spart unnötige Schreibvorgänge und zählt mit
  window.setDoc = wache ? wache.setDoc(setDoc) : setDoc;
  window.getDoc = getDoc;
  window.getDocFromServer = getDocFromServer; // nie nur aus dem Gerätespeicher
  window.collection = collection;
  window.addDoc = wache ? wache.addDoc(addDoc) : addDoc;
  window.getDocs = getDocs;
  window.query = query;
  window.where = where;
  window.orderBy = orderBy;
  window.limit = limit;
  window.onSnapshot = onSnapshot;
  window.serverTimestamp = serverTimestamp;

  // Gleiche kanonische Namensform wie in index.html: Umlaute/Sonderzeichen -> "_".
  // Muss mit dem Schema übereinstimmen, das bei Login/Registrierung verwendet wird,
  // sonst passen die Firestore-Dokument-IDs nicht mehr zur Security-Rule-Prüfung.
  window.agentSlug = (name) => (name || '').trim().toLowerCase().replace(/[^a-z0-9_\-]/g, '_');

  // Wie in index.html: Zugriff wird nur gewährt, wenn Firebase Auth eine ECHTE Session bestätigt.
  // localStorage wird nicht mehr als Vertrauensquelle genutzt.
  window.baseAuthReady = new Promise((resolve) => {
      const unsub = onAuthStateChanged(window.auth, (user) => { unsub(); resolve(user); });
  });

/**
 * Cloud Functions: adminResetPassword & adminDeleteAgent
 * ------------------------------------------------------------------
 * Serverseitige Admin-Aktionen für das Admin-Dashboard (admin.html), die aus dem
 * Browser heraus NICHT möglich sind (Passwort eines fremden Accounts setzen, einen
 * fremden Firebase-Auth-Account vollständig löschen). Der Admin-SDK-Zugriff passiert
 * ausschließlich hier, serverseitig auf Googles Infrastruktur - niemals im Browser.
 *
 * VORAUSSETZUNGEN ZUM DEPLOYEN:
 *   1. Firebase-Projekt muss auf den "Blaze"-Tarif (Pay-as-you-go) laufen
 *      (Cloud Functions sind auf dem kostenlosen "Spark"-Tarif nicht verfügbar).
 *   2. Firebase CLI installieren:      npm install -g firebase-tools
 *   3. Einloggen:                      firebase login
 *   4. Im Projektordner (der diesen "functions"-Ordner enthält):
 *        firebase init functions   (falls noch nicht initialisiert)
 *        cd functions && npm install firebase-admin firebase-functions
 *   5. Deployen:                       firebase deploy --only functions
 *
 * SICHERHEIT: Beide Funktionen prüfen server-seitig, dass der Aufrufer eingeloggt ist
 * UND laut seinem eigenen Firestore-Dokument isAdmin=true hat. Ohne diese Prüfung
 * könnte theoretisch jeder eingeloggte Nutzer fremde Accounts löschen/übernehmen -
 * das wäre fatal.
 */

const { onCall, HttpsError } = require("firebase-functions/v2/https");
const { onSchedule } = require("firebase-functions/v2/scheduler");
const { onDocumentCreated, onDocumentUpdated } = require("firebase-functions/v2/firestore");
const { FieldValue } = require("firebase-admin/firestore");
const { setGlobalOptions } = require("firebase-functions/v2");
const admin = require("firebase-admin");
admin.initializeApp();
const { loescheSpielerDaten } = require("./kontoLoeschen");
const { wiederherstellen, sicherung } = require("./sicherung");
const { altlasten } = require("./altlasten");
const sperre = require("./sperre");
const verbrauch = require("./verbrauch");
const { findeWerber, vermerkeWerbung, beiLevelAufstieg, offeneWerbung } = require("./werbung");

// Obergrenze für gleichzeitig laufende Instanzen pro Function (gilt für ALLE Functions in dieser
// Datei). Schützt vor Kostenspitzen, falls durch einen Fehler oder Missbrauch plötzlich massenhaft
// Aufrufe gleichzeitig eintreffen. Für die Spielgröße reichlich bemessen - bei deutlich mehr
// gleichzeitigen Spielern ggf. erhöhen. Begrenzt die Parallelität, NICHT die Monatskosten.
setGlobalOptions({ maxInstances: 10 });

// Muss exakt derselben Logik wie window.agentSlug() im Client-Code entsprechen.
function agentSlug(name) {
  return (name || "").trim().toLowerCase().replace(/[^a-z0-9_-]/g, "_");
}
function agentNameToEmail(name) {
  return agentSlug(name) + "@agenten.flux-terminal.local";
}

async function requireAdmin(request) {
  const auth = request.auth;
  if (!auth) throw new HttpsError("unauthenticated", "Login erforderlich.");
  const callerEmail = auth.token.email || "";
  const callerName = callerEmail.split("@")[0];
  const callerDoc = await admin.firestore().collection("agenten").doc(callerName).get();
  if (!callerDoc.exists || callerDoc.data().isAdmin !== true) {
    throw new HttpsError("permission-denied", "Kein Administrator-Konto.");
  }
}

exports.adminResetPassword = onCall(async (request) => {
  await requireAdmin(request);

  const { targetAgentName, newPassword } = request.data || {};
  if (!targetAgentName || !newPassword || newPassword.length < 6) {
    throw new HttpsError("invalid-argument", "Agenten-ID und Passwort (min. 6 Zeichen) erforderlich.");
  }

  const targetEmail = agentNameToEmail(targetAgentName);

  try {
    const targetUser = await admin.auth().getUserByEmail(targetEmail);
    await admin.auth().updateUser(targetUser.uid, { password: newPassword });
    return { success: true, agent: targetAgentName };
  } catch (e) {
    if (e.code === "auth/user-not-found") {
      throw new HttpsError("not-found", "Agent '" + targetAgentName + "' hat keinen Auth-Account.");
    }
    throw new HttpsError("internal", e.message || "Unbekannter Fehler.");
  }
});

// Spieler sperren (1-40 Tage) oder mit tage=0 entsperren.
exports.adminSperren = onCall(async (request) => {
  await requireAdmin(request);
  const { targetAgentName, tage } = request.data || {};
  if (!targetAgentName) throw new HttpsError("invalid-argument", "Agenten-ID erforderlich.");
  return sperre.sperren(admin.firestore(), admin.auth(), agentSlug(targetAgentName), agentNameToEmail(targetAgentName), tage);
});

// Ohne Anmeldung, weil Gesperrte sich nicht anmelden können. Gibt nur das Ende der Sperre zurück.
exports.sperreStatus = onCall(async (request) => {
  const name = String((request.data || {}).name || "").slice(0, 60);
  if (!name.trim()) throw new HttpsError("invalid-argument", "Agenten-ID erforderlich.");
  return sperre.status(admin.firestore(), admin.auth(), agentSlug(name), agentNameToEmail(name));
});

// Löscht einen Agenten VOLLSTÄNDIG: alle Spieldaten (siehe kontoLoeschen.js) und den
// Firebase-Auth-Account. Admin-Konten sind ausgenommen, damit sich niemand aussperrt.
exports.adminDeleteAgent = onCall({ timeoutSeconds: 300 }, async (request) => {
  await requireAdmin(request);

  const { targetAgentName } = request.data || {};
  if (!targetAgentName) {
    throw new HttpsError("invalid-argument", "Agenten-ID erforderlich.");
  }

  const slug = agentSlug(targetAgentName);
  const targetEmail = agentNameToEmail(targetAgentName);
  const db = admin.firestore();

  const profil = await db.collection("agenten").doc(slug).get();
  if (profil.exists && profil.data().isAdmin === true) {
    throw new HttpsError("failed-precondition", "Admin-Konten können hier nicht gelöscht werden.");
  }

  // Spieldaten löschen (unabhängig davon, ob der Auth-Account noch existiert).
  await loescheSpielerDaten(db, slug);

  // Firebase-Auth-Account löschen (falls vorhanden - bei sehr alten/nie eingeloggten
  // Test-Profilen kann es sein, dass es nie einen echten Auth-Account gab).
  let authDeleted = false;
  try {
    const targetUser = await admin.auth().getUserByEmail(targetEmail);
    await admin.auth().deleteUser(targetUser.uid);
    authDeleted = true;
  } catch (e) {
    if (e.code !== "auth/user-not-found") {
      throw new HttpsError("internal", "Auth-Account konnte nicht gelöscht werden: " + (e.message || e.code));
    }
  }

  return { success: true, agent: targetAgentName, authDeleted };
});

// Reste gelöschter Konten erst anzeigen, dann auf Wunsch entfernen (siehe altlasten.js).
exports.adminAltlasten = onCall({ timeoutSeconds: 540 }, async (request) => {
  await requireAdmin(request);
  return altlasten(admin.firestore(), admin.auth(), agentSlug, request.data || {});
});

// Ein Spieler löscht sein eigenes Konto samt allen Spieldaten. Verlangt eine gerade eben
// erfolgte Passworteingabe (auth_time), damit eine offen liegende Sitzung nicht reicht.
exports.kontoLoeschen = onCall({ timeoutSeconds: 300 }, async (request) => {
  const auth = request.auth;
  if (!auth) throw new HttpsError("unauthenticated", "Login erforderlich.");
  if (Date.now() / 1000 - auth.token.auth_time > 300) {
    throw new HttpsError("failed-precondition", "Bitte das Passwort erneut eingeben.");
  }
  const slug = agentSlug((auth.token.email || "").split("@")[0]);
  if (!slug) throw new HttpsError("failed-precondition", "Konto ohne Agenten-ID.");

  const db = admin.firestore();
  const profil = await db.collection("agenten").doc(slug).get();
  if (profil.exists) {
    const d = profil.data();
    if (d.ownerUid && d.ownerUid !== auth.uid) {
      throw new HttpsError("permission-denied", "Dieses Profil gehört zu einem anderen Login.");
    }
    if (d.isAdmin === true) {
      throw new HttpsError("failed-precondition", "Admin-Konten können nicht über das Spiel gelöscht werden.");
    }
  }

  await loescheSpielerDaten(db, slug);
  await admin.auth().deleteUser(auth.uid);
  return { success: true };
});

/**
 * Registrierungs-Limit, Registrierung und Statistik
 * ------------------------------------------------------------------
 * Die Registrierung läuft NICHT mehr direkt im Browser (createUserWithEmailAndPassword), sondern
 * über die Function "registrieren": nur so lässt sich eine maximale Spielerzahl wirklich
 * durchsetzen - eine reine Browser-Prüfung könnte jeder umgehen, der die Firebase-Anmeldung
 * direkt anspricht. Das Limit liegt in config/registrierung (Feld maxSpieler, Standard 100) und
 * wird im Admin-Dashboard geändert. Gezählt werden alle bestehenden Spieler-Konten ohne
 * Admins - gelöschte Konten verbrauchen also keinen Platz.
 *
 * Statistik (config/statistik): registrierungenGesamt, loginsGesamt, loginsStunden (stündliche
 * Zähler der letzten 48h). "Gelöschte Konten" wird nicht separat gezählt, sondern als
 * registrierungenGesamt minus aktuelle Konten abgeleitet - erfasst damit automatisch auch
 * Löschungen, die der Spieler selbst vornimmt. Alle config/*-Dokumente sind per Firestore-Regeln
 * für Clients gesperrt (nur diese Functions greifen per Admin-SDK zu).
 */
const SPIELER_LIMIT_STANDARD = 100;
const configRef = (db, id) => db.collection("config").doc(id);

async function zaehleSpielerKonten(db) {
  const [gesamt, admins] = await Promise.all([
    db.collection("agenten").count().get(),
    db.collection("agenten").where("isAdmin", "==", true).count().get()
  ]);
  return Math.max(0, gesamt.data().count - admins.data().count);
}

// Beim allerersten Mal startet der Registrierungs-Zähler beim aktuellen Kontostand, damit schon
// vorhandene Spieler mitgezählt sind (frühere Löschungen/Logins sind nicht rekonstruierbar).
async function stelleRegistrierungszaehlerSicher(db, aktuelleKonten) {
  const ref = configRef(db, "statistik");
  await db.runTransaction(async (tx) => {
    const s = await tx.get(ref);
    const d = s.exists ? s.data() : {};
    if (d.registrierungenGesamt === undefined) {
      tx.set(ref, {
        registrierungenGesamt: aktuelleKonten,
        erfasstSeit: d.erfasstSeit || Date.now()
      }, { merge: true });
    }
  });
}

// Startkapital jedes neu registrierten Kontos.
const START_CREDITS = 6500; // reicht für den vollen Ausbau der Zentrale (6150)
const START_MATERIEZELLEN = 5;

exports.registrieren = onCall(async (request) => {
  const { name, passwort, agbBestaetigt, kodexVersion, werber } = request.data || {};
  if (typeof name !== "string" || typeof passwort !== "string") {
    throw new HttpsError("invalid-argument", "Daten unvollständig!");
  }
  const anzeigeName = name.trim();
  if (!anzeigeName || anzeigeName.length > 40) {
    throw new HttpsError("invalid-argument", "Die Agenten-ID muss 1 bis 40 Zeichen lang sein.");
  }
  if (passwort.length < 6) {
    throw new HttpsError("invalid-argument", "Passwort zu schwach (min. 6 Zeichen)!");
  }
  if (agbBestaetigt !== true) {
    throw new HttpsError("invalid-argument", "Kodex muss akzeptiert werden!");
  }
  const slug = agentSlug(anzeigeName);
  if (!slug.replace(/_/g, "")) {
    throw new HttpsError("invalid-argument", "Die Agenten-ID enthält keine gültigen Zeichen.");
  }

  const db = admin.firestore();

  const limitSnap = await configRef(db, "registrierung").get();
  const limitWert = limitSnap.exists ? limitSnap.data().maxSpieler : undefined;
  const maxSpieler = Number.isInteger(limitWert) ? limitWert : SPIELER_LIMIT_STANDARD;
  const aktuelleKonten = await zaehleSpielerKonten(db);
  if (aktuelleKonten >= maxSpieler) {
    throw new HttpsError("resource-exhausted", "Die Registrierung ist aktuell geschlossen (maximale Spielerzahl erreicht).");
  }

  const agentRef = db.collection("agenten").doc(slug);
  if ((await agentRef.get()).exists) {
    throw new HttpsError("already-exists", "Agenten-ID bereits vergeben! Bitte einen anderen Namen wählen.");
  }

  const geworbenVon = await findeWerber(db, werber, slug, agentSlug);

  let user;
  try {
    user = await admin.auth().createUser({
      email: agentNameToEmail(anzeigeName),
      password: passwort,
      displayName: anzeigeName
    });
  } catch (e) {
    if (e.code === "auth/email-already-exists") {
      throw new HttpsError("already-exists", "Agenten-ID bereits vergeben! Bitte einen anderen Namen wählen.");
    }
    if (e.code === "auth/invalid-password") {
      throw new HttpsError("invalid-argument", "Passwort zu schwach (min. 6 Zeichen)!");
    }
    throw new HttpsError("internal", "Account konnte nicht angelegt werden.");
  }

  try {
    await agentRef.create({
      registered: true,
      agb_bestaetigt: true,
      kodexVersion: Number.isInteger(kodexVersion) ? kodexVersion : 0,
      xp: 0,
      lvl: 1,
      credits: START_CREDITS,
      materiezellen: START_MATERIEZELLEN,
      isAdmin: false,
      ownerUid: user.uid
    });
  } catch (e) {
    // Kein verwaister Zugang ohne Profil zurücklassen.
    try { await admin.auth().deleteUser(user.uid); } catch (e2) { /* nichts weiter zu tun */ }
    if (e.code === 6 /* ALREADY_EXISTS */) {
      throw new HttpsError("already-exists", "Agenten-ID bereits vergeben! Bitte einen anderen Namen wählen.");
    }
    throw new HttpsError("internal", "Profil konnte nicht angelegt werden.");
  }

  if (geworbenVon) {
    try { await vermerkeWerbung(db, geworbenVon, slug, anzeigeName); }
    catch (e) { console.error("Werbung konnte nicht vermerkt werden:", e); } // darf die Registrierung nie blockieren
  }

  try {
    await stelleRegistrierungszaehlerSicher(db, aktuelleKonten);
    await configRef(db, "statistik").set({
      registrierungenGesamt: admin.firestore.FieldValue.increment(1)
    }, { merge: true });
  } catch (e) {
    console.error("Registrierungs-Zähler konnte nicht erhöht werden:", e); // Statistik darf die Registrierung nie blockieren
  }

  return { success: true };
});

// Vom Client nach einem erfolgreichen Login gemeldet (Fehler dort sind unkritisch).
exports.loginMelden = onCall(async (request) => {
  if (!request.auth) throw new HttpsError("unauthenticated", "Login erforderlich.");
  const db = admin.firestore();
  const ref = configRef(db, "statistik");
  const jetzt = Date.now();
  const stundenKey = new Date(jetzt).toISOString().slice(0, 13);
  const grenze = new Date(jetzt - 48 * 3600000).toISOString().slice(0, 13);

  await db.runTransaction(async (tx) => {
    const s = await tx.get(ref);
    const d = s.exists ? s.data() : {};
    const stunden = Object.assign({}, d.loginsStunden || {});
    stunden[stundenKey] = (stunden[stundenKey] || 0) + 1;
    Object.keys(stunden).forEach((k) => { if (k < grenze) delete stunden[k]; });
    const neu = { loginsGesamt: (d.loginsGesamt || 0) + 1, loginsStunden: stunden };
    if (!d.erfasstSeit) neu.erfasstSeit = jetzt;
    if (s.exists) tx.update(ref, neu); else tx.set(ref, neu);
  });
  return { success: true };
});

exports.adminStatistik = onCall(async (request) => {
  await requireAdmin(request);
  const db = admin.firestore();
  const aktuelleKonten = await zaehleSpielerKonten(db);
  await stelleRegistrierungszaehlerSicher(db, aktuelleKonten);

  const [statSnap, limitSnap] = await Promise.all([
    configRef(db, "statistik").get(),
    configRef(db, "registrierung").get()
  ]);
  const d = statSnap.exists ? statSnap.data() : {};
  const limitWert = limitSnap.exists ? limitSnap.data().maxSpieler : undefined;

  const ab = new Date(Date.now() - 23 * 3600000).toISOString().slice(0, 13); // 24 Stunden-Eimer inkl. aktueller
  let logins24h = 0;
  Object.entries(d.loginsStunden || {}).forEach(([k, v]) => { if (k >= ab) logins24h += v; });

  const registrierungenGesamt = d.registrierungenGesamt || 0;
  return {
    aktuelleKonten,
    maxSpieler: Number.isInteger(limitWert) ? limitWert : SPIELER_LIMIT_STANDARD,
    registrierungenGesamt,
    geloeschteKonten: Math.max(0, registrierungenGesamt - aktuelleKonten),
    loginsGesamt: d.loginsGesamt || 0,
    logins24h,
    erfasstSeit: d.erfasstSeit || null
  };
});

// Verbrauch, Freikontingent und geschätzte Kosten (siehe verbrauch.js).
exports.adminVerbrauch = onCall(async (request) => {
  await requireAdmin(request);
  try {
    return await verbrauch.uebersicht(admin.firestore());
  } catch (e) {
    console.error("Verbrauch:", e);
    throw new HttpsError("internal", "Messwerte nicht lesbar: " + e.message);
  }
});

exports.adminSetzeRegistrierungsLimit = onCall(async (request) => {
  await requireAdmin(request);
  const max = (request.data || {}).maxSpieler;
  if (!Number.isInteger(max) || max < 0 || max > 100000) {
    throw new HttpsError("invalid-argument", "Das Limit muss eine ganze Zahl zwischen 0 und 100000 sein.");
  }
  await configRef(admin.firestore(), "registrierung").set({ maxSpieler: max }, { merge: true });
  return { success: true, maxSpieler: max };
});

/**
 * Cloud Functions: missionAbschliessen & dualMissionAbschliessen
 * ------------------------------------------------------------------
 * Serverseitige Missionsbelohnung, ersetzt die bisherige rein clientseitige Berechnung in
 * app.js (window.applyMissionRewards) bzw. dualmission.js. Der Client meldet nur noch "diese
 * Mission ist fertig" - die tatsächliche Höhe der Belohnung wird ausschließlich hier berechnet
 * und geschrieben. Ohne das könnte theoretisch jeder über die Browser-Konsole eine höhere
 * Belohnung eintragen, als die Mission eigentlich wert ist.
 *
 * WICHTIG: Die Formeln hier MÜSSEN exakt zu den gleichnamigen Formeln in app.js/dailyanomaly.js
 * passen (Spielbalance darf sich durch diese Umstellung nicht ändern). Bei künftigen
 * Balance-Änderungen im Client IMMER auch hier nachziehen, sonst laufen Client-Anzeige und
 * tatsächliche Gutschrift auseinander.
 */

// Muss exakt zu window.missionLootTables in app.js passen.
const MISSION_LOOT_TABLES = {
  normal:          { level: 1,  xp: 50, credits: 700,  materiezellen: 1 },
  fortgeschritten: { level: 3,  xp: 0,  credits: 1200,  materiezellen: 4 },
  weit:            { level: 6,  xp: 50, credits: 3000,  materiezellen: 8 },
  dual:            { level: 8,  xp: 0,  credits: 4000, materiezellen: 10 }
};

// Muss exakt zu BELOHNUNGS_TABELLE in dailyanomaly.js passen.
const TAEGLICH_BELOHNUNGS_TABELLE = {
  1: { credits: 600,  materiezellen: 3 },
  2: { credits: 750,  materiezellen: 3 },
  3: { credits: 900,  materiezellen: 4 },
  4: { credits: 1050,  materiezellen: 4 },
  5: { credits: 1200,  materiezellen: 5 },
  6: { credits: 1350,  materiezellen: 6 },
  7: { credits: 1500, materiezellen: 7 }
};

// Müssen exakt zu den gleichnamigen Formeln in app.js/base-app.js passen.
function scaledQuantenLaborBonusPct(lvl) { return 2 + (lvl - 1) * 1; }
function scaledResonanzPct(lvl) { return 5 + (lvl - 1) * 1; }
function tagImZyklus(streak) { return Math.min(streak, 7); }

// Level-Boost: je 10 Level 2 % mehr auf Missionsbelohnungen (Anzeige: levelboost.js). Bruchteile werden
// in boostRest gesammelt, damit auch bei wenigen Materiezellen nichts verloren geht.
function mitLevelBoost(daten, credits, materiezellen) {
  const pct = Math.min(100, Math.floor((daten.lvl || 1) / 10) * 2);
  const rest = daten.boostRest || {};
  const neuerRest = {};
  const ganz = (menge, art) => {
    const alt = Number(rest[art]);
    const summe = menge * (100 + pct) / 100 + (alt > 0 && alt < 1 ? alt : 0);
    const voll = Math.floor(summe + 1e-9);
    neuerRest[art] = Math.max(0, Math.round((summe - voll) * 1000) / 1000);
    return voll;
  };
  return { pct, credits: ganz(credits, "credits"), materiezellen: ganz(materiezellen, "materiezellen"), boostRest: neuerRest };
}

exports.missionAbschliessen = onCall(async (request) => {
  const auth = request.auth;
  if (!auth) throw new HttpsError("unauthenticated", "Login erforderlich.");
  const callerSlug = agentSlug((auth.token.email || "").split("@")[0]);

  const { missionHistoryId, missionType, lat, lng } = request.data || {};
  if (!missionHistoryId || !missionType) {
    throw new HttpsError("invalid-argument", "missionHistoryId und missionType erforderlich.");
  }
  if (missionType !== "taeglich" && !MISSION_LOOT_TABLES[missionType]) {
    throw new HttpsError("invalid-argument", "Unbekannter Missionstyp: " + missionType);
  }

  const db = admin.firestore();
  const historyRef = db.collection("protokolle").doc(callerSlug).collection("missionsverlauf").doc(missionHistoryId);
  const agentRef = db.collection("agenten").doc(callerSlug);

  return db.runTransaction(async (tx) => {
    // ---- PHASE 1: ALLE Lesevorgänge zuerst (Firestore-Transaktionen verlangen zwingend, dass
    // sämtliche Reads vor jedem Write passieren - sonst wirft die Transaktion einen Laufzeitfehler). ----
    const historySnap = await tx.get(historyRef);
    if (!historySnap.exists) throw new HttpsError("not-found", "Missionseintrag nicht gefunden.");
    const historyData = historySnap.data();
    if (historyData.status !== "gestartet") {
      throw new HttpsError("failed-precondition", "Diese Mission wurde bereits abgeschlossen oder abgebrochen.");
    }
    if (historyData.typ !== missionType) {
      throw new HttpsError("failed-precondition", "Missionstyp stimmt nicht mit dem Eintrag überein.");
    }

    const agentSnap = await tx.get(agentRef);
    const agentData = agentSnap.exists ? agentSnap.data() : {};

    const baseSnap = await tx.get(db.collection("Agent - Base").doc(callerSlug));
    const rooms = (baseSnap.exists && Array.isArray(baseSnap.data().baseData)) ? baseSnap.data().baseData : [];

    // Mentorschafts-Prüfung: die Suche selbst ist eine normale (nicht-transaktionale) Abfrage,
    // der anschließende Lesevorgang des Mentor-Kontos MUSS aber noch in dieser Lese-Phase
    // passieren, bevor unten die erste Schreibaktion stattfindet.
    const mentorshipQuery = await db.collection("mentorships").where("menteeSlug", "==", callerSlug).where("status", "==", "aktiv").limit(1).get();
    let mentorshipSnap = null, mentorRef = null, mentorSnap = null;
    if (!mentorshipQuery.empty) {
      mentorshipSnap = mentorshipQuery.docs[0];
      mentorRef = db.collection("agenten").doc(mentorshipSnap.data().mentorSlug);
      mentorSnap = await tx.get(mentorRef);
    }

    // ---- PHASE 2: Berechnung (kein Firestore-Zugriff mehr, nur noch Rechnen). ----
    let loot;
    if (missionType === "taeglich") {
      const streak = (agentData.taeglicheAnomalie && agentData.taeglicheAnomalie.streak) || 1;
      const tag = tagImZyklus(streak);
      const b = TAEGLICH_BELOHNUNGS_TABELLE[tag];
      loot = { level: 0, xp: 0, credits: b.credits, materiezellen: b.materiezellen };
    } else {
      loot = MISSION_LOOT_TABLES[missionType];
    }

    let xp = loot.xp, credits = loot.credits, materiezellen = loot.materiezellen;

    const levelOf = (name) => { const r = rooms.find(r => r.type === name); return r ? (r.lvl || 1) : 0; };
    const resonanzLvl = levelOf("RESONANZ-KAMMER");
    const quantenLvl = levelOf("QUANTEN-LABOR");

    let doubled = false;
    if (resonanzLvl > 0) {
      const pct = scaledResonanzPct(resonanzLvl);
      if (Math.random() * 100 < pct) { xp *= 2; credits *= 2; materiezellen *= 2; doubled = true; }
    }
    let quantenLaborAktiv = false;
    if (quantenLvl > 0 && xp > 0) {
      const pct = scaledQuantenLaborBonusPct(quantenLvl);
      xp = xp * (1 + pct / 100);
      quantenLaborAktiv = true;
    }

    let mentorBonusAktiv = false;
    if (mentorshipSnap) {
      mentorBonusAktiv = true;
      xp = Math.round(xp * 1.2);
      credits = Math.round(credits * 1.2);
      materiezellen = Math.round(materiezellen * 1.2);
    }

    // Der Level-Boost kommt zum Schluss obendrauf (gerechnet mit dem Level vor der Belohnung).
    const boost = mitLevelBoost(agentData, credits, materiezellen);
    credits = boost.credits;
    materiezellen = boost.materiezellen;
    xp = xp * (100 + boost.pct) / 100;

    // XP/Level-Verrechnung - dieselbe Logik wie window.updateXP() im Client.
    let neuesXp = (agentData.xp || 0) + xp;
    let neuesLvl = agentData.lvl || 1;
    while (neuesXp >= 100) { neuesLvl++; neuesXp -= 100; }
    if (loot.level > 0) neuesLvl += loot.level;

    // ---- PHASE 3: ALLE Schreibvorgänge (erst jetzt, nach Abschluss sämtlicher Reads oben). ----
    const neueUpdate = {
      xp: neuesXp,
      lvl: neuesLvl,
      credits: (agentData.credits || 0) + credits,
      materiezellen: (agentData.materiezellen || 0) + materiezellen,
      boostRest: boost.boostRest,
      ["missionen_" + missionType + "_erfolgreich"]: admin.firestore.FieldValue.increment(1)
    };
    if (missionType === "taeglich" && agentData.taeglicheAnomalie) {
      neueUpdate.taeglicheAnomalie = { ...agentData.taeglicheAnomalie, status: "abgeschlossen" };
    }
    tx.set(agentRef, neueUpdate, { merge: true });

    tx.set(historyRef, {
      status: "abgeschlossen",
      endTs: admin.firestore.FieldValue.serverTimestamp(),
      belohnung: { credits, materiezellen, xp: Math.round(xp), levelBonus: loot.level > 0 ? loot.level : 0 },
      lat: (typeof lat === "number") ? lat : null,
      lng: (typeof lng === "number") ? lng : null
    }, { merge: true });

    // Mentor-Trickle-Belohnung + Graduierung - nutzt mentorRef/mentorSnap, die bereits ganz oben
    // in der Lese-Phase geholt wurden (siehe PHASE 1), kein erneuter Lesevorgang hier nötig bzw.
    // zulässig (Firestore-Transaktionen erlauben nach dem ersten Write keine weiteren Reads mehr).
    if (mentorshipSnap) {
      const mentorship = mentorshipSnap.data();
      tx.set(mentorshipSnap.ref, { missionsAbgeschlossen: (mentorship.missionsAbgeschlossen || 0) + 1 }, { merge: true });
      const mentorCredits = mentorSnap.exists ? (mentorSnap.data().credits || 0) : 0;
      tx.set(mentorRef, { credits: mentorCredits + 20 }, { merge: true });

      const tageVergangen = (Date.now() - (mentorship.erstelltAm || Date.now())) / 86400000;
      if (tageVergangen >= 30 || neuesLvl >= 10) {
        tx.set(mentorshipSnap.ref, { status: "graduiert" }, { merge: true });
        tx.set(agentRef, { credits: (agentData.credits || 0) + credits + 300 }, { merge: true });
        tx.set(mentorRef, { credits: mentorCredits + 20 + 800 }, { merge: true });
      }
    }

    return {
      xp: Math.round(xp), credits, materiezellen,
      levelBonus: loot.level > 0 ? loot.level : 0,
      doubled, quantenLaborAktiv, mentorBonusAktiv, levelBoost: boost.pct
    };
  });
});

// Dual-Mission: mit demselben Partner nur einmal am Tag (Kalendertag in Deutschland). Der Merker
// liegt in einer Sammlung, die nur der Server lesen und schreiben kann.
const heuteInDeutschland = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Berlin" }).format(new Date());
const dualTageslimitRef = (db, a, b) => db.collection("dual_tageslimit").doc([a, b].sort().join("+"));

exports.dualMissionAbschliessen = onCall(async (request) => {
  const auth = request.auth;
  if (!auth) throw new HttpsError("unauthenticated", "Login erforderlich.");
  const callerSlug = agentSlug((auth.token.email || "").split("@")[0]);

  const { missionId } = request.data || {};
  if (!missionId) throw new HttpsError("invalid-argument", "missionId erforderlich.");

  const db = admin.firestore();
  const missionRef = db.collection("dual_missionen").doc(missionId);

  return db.runTransaction(async (tx) => {
    const missionSnap = await tx.get(missionRef);
    if (!missionSnap.exists) throw new HttpsError("not-found", "Dual-Mission nicht gefunden.");
    const mission = missionSnap.data();
    if (mission.status !== "angenommen") {
      throw new HttpsError("failed-precondition", "Diese Dual-Mission ist nicht in einem abschließbaren Zustand.");
    }
    if (mission.von !== callerSlug && mission.an !== callerSlug) {
      throw new HttpsError("permission-denied", "Du bist an dieser Mission nicht beteiligt.");
    }

    const limitRef = dualTageslimitRef(db, mission.von, mission.an);
    const limitSnap = await tx.get(limitRef);
    const heute = heuteInDeutschland();
    if (limitSnap.exists && limitSnap.data().tag === heute) {
      // Zwei Einladungen vor dem ersten Abschluss: die zweite Mission endet ohne Belohnung.
      tx.set(missionRef, { status: "abgeschlossen", ohneBelohnung: true, pos: admin.firestore.FieldValue.delete() }, { merge: true });
      return { success: true, schonHeute: true, credits: 0, materiezellen: 0, levelBonus: 0 };
    }

    const loot = MISSION_LOOT_TABLES.dual;
    const ref1 = db.collection("agenten").doc(mission.von);
    const ref2 = db.collection("agenten").doc(mission.an);
    const [snap1, snap2] = await Promise.all([tx.get(ref1), tx.get(ref2)]);
    const data1 = snap1.exists ? snap1.data() : {};
    const data2 = snap2.exists ? snap2.data() : {};

    const boost1 = mitLevelBoost(data1, loot.credits, loot.materiezellen);
    const boost2 = mitLevelBoost(data2, loot.credits, loot.materiezellen);
    tx.set(ref1, {
      lvl: (data1.lvl || 1) + loot.level,
      credits: (data1.credits || 0) + boost1.credits,
      materiezellen: (data1.materiezellen || 0) + boost1.materiezellen,
      boostRest: boost1.boostRest,
      missionen_dual_erfolgreich: admin.firestore.FieldValue.increment(1)
    }, { merge: true });
    tx.set(ref2, {
      lvl: (data2.lvl || 1) + loot.level,
      credits: (data2.credits || 0) + boost2.credits,
      materiezellen: (data2.materiezellen || 0) + boost2.materiezellen,
      boostRest: boost2.boostRest,
      missionen_dual_erfolgreich: admin.firestore.FieldValue.increment(1)
    }, { merge: true });
    tx.set(limitRef, { tag: heute, spieler: [mission.von, mission.an] });
    // Die Live-Positionen werden nach der Mission nicht mehr gebraucht.
    tx.set(missionRef, { status: "abgeschlossen", pos: admin.firestore.FieldValue.delete() }, { merge: true });

    const meins = mission.von === callerSlug ? boost1 : boost2;
    return { success: true, credits: meins.credits, materiezellen: meins.materiezellen, levelBonus: loot.level, levelBoost: meins.pct };
  });
});

/**
 * Cloud Function: sammelBelohnungEinsammeln
 * ------------------------------------------------------------------
 * Sichert das Sammelsystem ab - ANDERS als bei den Missionen (siehe oben), wo es ein einzelnes,
 * klar definiertes Ereignis mit fester Belohnungstabelle gab, das die Function unabhängig
 * nachrechnen konnte. "pendingRewards" ist dagegen das Ergebnis einer FORTLAUFENDEN Simulation
 * (Agenten-Ticks, Raum-Level, Offline-Nachholen) über Zeit - eine exakte serverseitige
 * Nachrechnung würde bedeuten, die komplette Agenten-Tick-Logik hier zu duplizieren.
 *
 * Deshalb bewusst eine PLAUSIBILITÄTSGRENZE statt einer exakten Nachrechnung: Der vom Client
 * gemeldete Betrag wird nur akzeptiert, wenn er realistisch zur seit der letzten Einsammlung
 * vergangenen Zeit UND zur Anzahl vorhandener Agenten passt - alles darüber wird gekappt. Das
 * verhindert groben Missbrauch (z.B. pendingRewards über die Konsole auf einen absurd hohen Wert
 * setzen), ist aber KEINE vollständige, exakte Absicherung wie bei den Missionen.
 */

// Großzügig bemessene Obergrenzen pro Agent und Stunde - basierend auf den höchsten bekannten
// Produktionsraten im Spiel, mit deutlichem Puffer nach oben, damit legitime Spieler nach langer
// Abwesenheit (mehrere Tage) nicht fälschlich gekappt werden. Bei künftigen Balance-Änderungen im
// Client (höhere Produktionsraten) ggf. hier nachziehen.
const SAMMEL_MAX_CREDITS_PRO_AGENT_STUNDE = 2000;
const SAMMEL_MAX_MATERIEZELLEN_PRO_AGENT_STUNDE = 20;
const SAMMEL_MAX_CHRONOSZELLEN_STUNDE = 10; // nicht pro Agent, da nur Subraum-Nexus Chronos liefert
const SAMMEL_MAX_NACHHOL_STUNDEN = 14 * 24; // Deckel bei max. 14 Tagen, auch bei sehr langer Abwesenheit
const SAMMEL_MAX_CREDITS_PRO_ZEITRISS = 1900; // Anomalie-Detektor Level 10 (rissWerte in base-app.js)
const SAMMEL_MAX_CREDITS_PRO_CODE = 1100; // Server-Hub Level 10 (ckWerte in codeknacker.js)
const SAMMEL_MAX_CREDITS_PRO_FUNKSIGNAL = 150; // zeitfunk.js
// Einmal je Konto für den roten Schalter (CK_FINALE in base-app.js)
const SAMMEL_FINALE = { credits: 5000, materiezellen: 10, chronoszellen: 5 };
// Einmal je Konto für den Anruf an Platz 7 (P7_LOHN in base-app.js)
const SAMMEL_PLATZ7 = { credits: 7500, materiezellen: 15, chronoszellen: 5 };
// Einmal je Konto für das Ende des Rätsels (P7_ENDLOHN in base-app.js)
const SAMMEL_PLATZ7_ENDE = { credits: 15000, materiezellen: 30, chronoszellen: 10 };
// Einmal je Konto dafür, dass der Klappenschrank freigeschaltet ist (P7_LEVEL in base-app.js)
const SAMMEL_PLATZ7_LEVEL = 3;

// Geworbener Agent erreicht Level 5 -> Belohnung bereitlegen.
exports.werbungLevel = onDocumentUpdated("agenten/{slug}", async (event) => {
  await beiLevelAufstieg(admin.firestore(), event.params.slug, event.data.before.data(), event.data.after.data());
});

// Was liegt für den Aufrufer an Werbe-Belohnung bereit? (Anzeige im Sammel-System)
exports.werbeStand = onCall(async (request) => {
  if (!request.auth) throw new HttpsError("unauthenticated", "Login erforderlich.");
  const slug = agentSlug((request.auth.token.email || "").split("@")[0]);
  return (await offeneWerbung(admin.firestore(), slug, (ref) => ref.get())).summe;
});

exports.sammelBelohnungEinsammeln = onCall(async (request) => {
  const auth = request.auth;
  if (!auth) throw new HttpsError("unauthenticated", "Login erforderlich.");
  const callerSlug = agentSlug((auth.token.email || "").split("@")[0]);

  const db = admin.firestore();
  const baseRef = db.collection("Agent - Base").doc(callerSlug);
  const agentRef = db.collection("agenten").doc(callerSlug);

  return db.runTransaction(async (tx) => {
    const baseSnap = await tx.get(baseRef);
    if (!baseSnap.exists) throw new HttpsError("not-found", "Basis-Daten nicht gefunden.");
    const baseData = baseSnap.data();
    const agentSnap = await tx.get(agentRef);
    const agentData = agentSnap.exists ? agentSnap.data() : {};

    const beansprucht = baseData.pendingRewards || { credits: 0, materiezellen: 0, chronoszellen: 0 };
    // Beute aus Zeitrissen liegt getrennt: Sie hängt nicht an Agenten und Zeit, sondern an der Zahl der Risse.
    const riss = beansprucht.riss || {};
    const code = beansprucht.code || {};
    const funk = beansprucht.funk || {};
    // Die Abschlussbelohnung gibt es erst nach allen 30 Nachrichten und nur ein einziges Mal.
    const finaleOffen = beansprucht.finale === 1 && !baseData.finaleAusgezahlt
      && ((baseData.codeknacker || {}).geloest || 0) >= 30;
    const finale = finaleOffen ? SAMMEL_FINALE : { credits: 0, materiezellen: 0, chronoszellen: 0 };
    const platz7Offen = beansprucht.platz7 === 1 && !baseData.platz7Ausgezahlt
      && (((baseData.zeitfunk || {}).platz7 || {}).schloss || 0) >= 7;
    const platz7 = platz7Offen ? SAMMEL_PLATZ7 : { credits: 0, materiezellen: 0, chronoszellen: 0 };
    const p7Stand = (baseData.zeitfunk || {}).platz7 || {};
    const endeOffen = beansprucht.platz7Ende === 1 && !baseData.platz7EndeAusgezahlt
      && (p7Stand.schloss || 0) >= 7 && p7Stand.ende === true;
    const ende = endeOffen ? SAMMEL_PLATZ7_ENDE : { credits: 0, materiezellen: 0, chronoszellen: 0 };
    const levelOffen = beansprucht.platz7Level === 1 && !baseData.platz7LevelAusgezahlt && (p7Stand.schloss || 0) >= 7;
    const level = levelOffen ? SAMMEL_PLATZ7_LEVEL : 0;
    const werbung = await offeneWerbung(db, callerSlug, (ref) => tx.get(ref));
    if (!werbung.summe.anzahl && !finaleOffen && !platz7Offen && !endeOffen && !levelOffen && [beansprucht, riss, code, funk].every(b => (b.credits || 0) <= 0 && (b.materiezellen || 0) <= 0 && (b.chronoszellen || 0) <= 0)) {
      return { credits: 0, materiezellen: 0, chronoszellen: 0, level: 0, gekappt: false };
    }

    const agentAnzahl = Math.max(1, Array.isArray(baseData.agents) ? baseData.agents.length : 1);
    const jetzt = Date.now();
    const letzteSammlung = baseData.letzteSammlung || (jetzt - 3600000); // ohne Vorwert: max. 1h annehmen
    const vergangeneStunden = Math.min(SAMMEL_MAX_NACHHOL_STUNDEN, Math.max(0.25, (jetzt - letzteSammlung) / 3600000));

    const deckelCredits = SAMMEL_MAX_CREDITS_PRO_AGENT_STUNDE * agentAnzahl * vergangeneStunden;
    const deckelMaterie = SAMMEL_MAX_MATERIEZELLEN_PRO_AGENT_STUNDE * agentAnzahl * vergangeneStunden;
    const deckelChronos = SAMMEL_MAX_CHRONOSZELLEN_STUNDE * vergangeneStunden;

    // Höchstens ein zufälliger Riss pro Stunde und ein selbst geöffneter pro Tag, plus Puffer.
    const maxRisse = Math.floor(vergangeneStunden * (1 + 1 / 24)) + 3;
    const rissCredits = Math.min(riss.credits || 0, maxRisse * SAMMEL_MAX_CREDITS_PRO_ZEITRISS);
    const rissMaterie = Math.min(riss.materiezellen || 0, maxRisse);
    const rissChronos = Math.min(riss.chronoszellen || 0, maxRisse);

    // Code-Knacker: höchstens eine Nachricht pro Tag, plus Puffer.
    const maxCodes = Math.floor(vergangeneStunden / 24) + 2;
    const codeCredits = Math.min(code.credits || 0, maxCodes * SAMMEL_MAX_CREDITS_PRO_CODE);
    const codeMaterie = Math.min(code.materiezellen || 0, maxCodes);
    const codeChronos = Math.min(code.chronoszellen || 0, maxCodes);

    // Zeitfunk: ein Signal alle 4 Stunden, dazu bis zu 5 gespeicherte, plus Puffer.
    const maxSignale = Math.floor(vergangeneStunden / 4) + 6;
    const funkCredits = Math.min(funk.credits || 0, maxSignale * SAMMEL_MAX_CREDITS_PRO_FUNKSIGNAL);
    const funkMaterie = Math.min(funk.materiezellen || 0, maxSignale);

    const gutgeschriebenCredits = Math.min(beansprucht.credits || 0, deckelCredits) + rissCredits + codeCredits + funkCredits + finale.credits + platz7.credits + ende.credits + werbung.summe.credits;
    const gutgeschriebenMaterie = Math.min(beansprucht.materiezellen || 0, deckelMaterie) + rissMaterie + codeMaterie + funkMaterie + finale.materiezellen + platz7.materiezellen + ende.materiezellen + werbung.summe.materiezellen;
    const gutgeschriebenChronos = Math.min(beansprucht.chronoszellen || 0, deckelChronos) + rissChronos + codeChronos + finale.chronoszellen + platz7.chronoszellen + ende.chronoszellen;
    const verlangt = k => (beansprucht[k] || 0) + (riss[k] || 0) + (code[k] || 0) + (funk[k] || 0) + finale[k] + platz7[k] + ende[k] + (werbung.summe[k] || 0);
    const gekappt = gutgeschriebenCredits < verlangt('credits')
      || gutgeschriebenMaterie < verlangt('materiezellen')
      || gutgeschriebenChronos < verlangt('chronoszellen');

    tx.set(agentRef, {
      credits: (agentData.credits || 0) + Math.round(gutgeschriebenCredits),
      materiezellen: (agentData.materiezellen || 0) + Math.round(gutgeschriebenMaterie),
      chronoszellen: (agentData.chronoszellen || 0) + Math.round(gutgeschriebenChronos),
      ...(level ? { lvl: (agentData.lvl || 1) + level } : {})
    }, { merge: true });
    werbung.marken.forEach((m) => tx.update(m.ref, { [m.feld]: true }));

    tx.set(baseRef, {
      pendingRewards: { credits: 0, materiezellen: 0, chronoszellen: 0, riss: { credits: 0, materiezellen: 0, chronoszellen: 0 },
        code: { credits: 0, materiezellen: 0, chronoszellen: 0 },
        funk: { credits: 0, materiezellen: 0, chronoszellen: 0 }, finale: 0, platz7: 0, platz7Ende: 0, platz7Level: 0 },
      ...(finaleOffen ? { finaleAusgezahlt: true } : {}),
      ...(platz7Offen ? { platz7Ausgezahlt: true } : {}),
      ...(endeOffen ? { platz7EndeAusgezahlt: true } : {}),
      ...(levelOffen ? { platz7LevelAusgezahlt: true } : {}),
      letzteSammlung: jetzt
    }, { merge: true });

    return {
      credits: Math.round(gutgeschriebenCredits),
      materiezellen: Math.round(gutgeschriebenMaterie),
      chronoszellen: Math.round(gutgeschriebenChronos),
      level,
      gekappt
    };
  });
});

/**
 * Cloud Function: dualMissionEinladen
 * ------------------------------------------------------------------
 * Ersetzt den bisherigen DIREKTEN Client-Schreibvorgang in dualmission.js
 * (erstelleDualMissionEinladung) - der Grund ist NICHT Sicherheit (eine Einladung anzulegen war
 * für den Ersteller selbst nie ein Missbrauchsrisiko), sondern dass NUR eine Cloud Function
 * (mit Admin-SDK-Rechten) tatsächlich eine Push-Benachrichtigung verschicken kann - ein Browser
 * kann das grundsätzlich nicht selbst. Legt also weiterhin denselben Firestore-Eintrag an wie
 * vorher, schickt zusätzlich eine Benachrichtigung an den eingeladenen Spieler, falls der einen
 * gespeicherten Push-Token hat.
 */
// Jede Art von Benachrichtigung lässt sich im Spiel einzeln abschalten (agenten/{slug}.pushAus).
function willPush(daten, art) {
  return !(daten && daten.pushAus && daten.pushAus[art] === true);
}

exports.dualMissionEinladen = onCall(async (request) => {
  const auth = request.auth;
  if (!auth) throw new HttpsError("unauthenticated", "Login erforderlich.");
  const mySlug = agentSlug((auth.token.email || "").split("@")[0]);

  const { zielSlug, typ, zielArt, zielLat, zielLng } = request.data || {};
  if (!zielSlug || !typ) throw new HttpsError("invalid-argument", "zielSlug und typ erforderlich.");
  // Nur gezielte Einladungen. Ältere App-Stände kannten noch eine Zufallssuche.
  if (typ !== "direkt") throw new HttpsError("failed-precondition", "Die Zufallssuche gibt es nicht mehr. Bitte die App neu laden.");
  // Ältere App-Stände schicken noch ihren Standort statt eines Treffpunkts.
  if (typeof zielLat !== "number" || typeof zielLng !== "number") {
    throw new HttpsError("failed-precondition", "Bitte die App neu laden und erneut einladen.");
  }

  const db = admin.firestore();
  if (String(zielSlug).includes("/")) throw new HttpsError("invalid-argument", "Ungültige Agenten-ID.");
  // Blockierungen: in beide Richtungen keine Einladung. Die Meldung verrät nicht, warum.
  const [erBlockiertMich, ichBlockiereIhn] = await Promise.all([
    db.collection("agenten").doc(zielSlug).collection("blockiert").doc(mySlug).get(),
    db.collection("agenten").doc(mySlug).collection("blockiert").doc(zielSlug).get()
  ]);
  if (erBlockiertMich.exists || ichBlockiereIhn.exists) {
    throw new HttpsError("permission-denied", "Dieser Spieler ist gerade nicht erreichbar.");
  }
  const limit = await dualTageslimitRef(db, mySlug, String(zielSlug)).get();
  if (limit.exists && limit.data().tag === heuteInDeutschland()) {
    throw new HttpsError("failed-precondition", "Mit diesem Partner hast du heute schon eine Dual-Mission abgeschlossen. Ab morgen geht es wieder.");
  }
  const docRef = await db.collection("dual_missionen").add({
    von: mySlug, an: zielSlug, typ: typ, status: "offen",
    zielArt: (zielArt === "naehe") ? "naehe" : "oeffentlich",
    zielLat: zielLat,
    zielLng: zielLng,
    gescanntVon: [], createdAt: Date.now()
  });

  try {
    const zielSnap = await db.collection("agenten").doc(zielSlug).get();
    const zielToken = zielSnap.exists && willPush(zielSnap.data(), "dual") ? zielSnap.data().fcmToken : null;
    if (zielToken) {
      await admin.messaging().send({
        token: zielToken,
        notification: {
          title: "Dual-Mission-Einladung",
          body: "Direkte Einladung von " + mySlug
        }
      });
      console.log("Einladung: an Google zur Zustellung übergeben für", zielSlug);
    } else {
      console.log("Einladung: kein Gerät angemeldet für", zielSlug);
    }
  } catch (e) {
    // Push-Fehler dürfen die Einladung selbst nicht verhindern - die Einladung existiert bereits
    // in Firestore und wird auch ohne funktionierende Push-Zustellung über das normale 15-Sekunden-
    // Polling im Spiel selbst gefunden.
    console.error("Push-Benachrichtigung für Dual-Mission-Einladung fehlgeschlagen:", e);
  }

  return { success: true, missionId: docRef.id };
});

/**
 * Cloud Function: spielerMelden
 * ------------------------------------------------------------------
 * Nimmt eine Meldung über einen anderen Spieler an. Die Belege (Chat-Auszug, Profiltext,
 * Allianzname) liest der Server selbst aus der Datenbank - so kann der Meldende nichts
 * erfinden, und sie bleiben erhalten, auch wenn der Chat danach gelöscht wird.
 * Meldungen sehen nur Admins (Admin-Seite).
 */
const MELDE_GRUENDE = ["Beleidigung", "Belästigung", "Drohung", "Hass oder Diskriminierung", "Sexuelle Inhalte", "Anstößiger Name oder Text", "Sonstiges"];
const MAX_OFFENE_MELDUNGEN = 10;

exports.spielerMelden = onCall(async (request) => {
  const auth = request.auth;
  if (!auth) throw new HttpsError("unauthenticated", "Login erforderlich.");
  const melder = agentSlug((auth.token.email || "").split("@")[0]);

  const { zielSlug, grund, wo, kommentar } = request.data || {};
  if (typeof zielSlug !== "string" || !zielSlug || zielSlug.includes("/") || zielSlug === melder) {
    throw new HttpsError("invalid-argument", "Diesen Agenten kann man nicht melden.");
  }
  if (!MELDE_GRUENDE.includes(grund)) throw new HttpsError("invalid-argument", "Bitte wähle einen Grund.");
  if (!["chat", "profil"].includes(wo)) throw new HttpsError("invalid-argument", "Ungültige Meldung.");

  const db = admin.firestore();
  const zielSnap = await db.collection("agenten").doc(zielSlug).get();
  if (!zielSnap.exists || zielSnap.data().isAdmin) throw new HttpsError("not-found", "Kein Agent mit diesem Namen gefunden.");

  const offene = await db.collection("meldungen").where("melder", "==", melder).where("status", "==", "offen").get();
  if (offene.docs.some((d) => d.data().ziel === zielSlug)) {
    throw new HttpsError("already-exists", "Du hast diesen Spieler bereits gemeldet. Die Spielleitung prüft das.");
  }
  if (offene.size >= MAX_OFFENE_MELDUNGEN) {
    throw new HttpsError("resource-exhausted", "Du hast schon viele offene Meldungen. Bitte warte, bis sie geprüft sind.");
  }

  let verlauf = [];
  if (wo === "chat") {
    const kanal = db.collection("agenten_funk").doc([melder, zielSlug].sort().join("_"));
    const teilnehmer = ((await kanal.get()).data() || {}).teilnehmer || [];
    if (teilnehmer.includes(melder) && teilnehmer.includes(zielSlug)) {
      const nachrichten = await kanal.collection("nachrichten").orderBy("zeitstempel", "desc").limit(10).get();
      verlauf = nachrichten.docs.reverse().map((d) => {
        const n = d.data();
        return {
          absender: String(n.absender || ""),
          text: String(n.text || "").slice(0, 500),
          zeit: n.zeitstempel && n.zeitstempel.toMillis ? n.zeitstempel.toMillis() : 0
        };
      });
    }
  }

  const allianz = (await db.collection("allianzen").where("mitglieder", "array-contains", zielSlug).limit(1).get()).docs[0];

  await db.collection("meldungen").add({
    melder,
    ziel: zielSlug,
    grund,
    wo,
    kommentar: typeof kommentar === "string" ? kommentar.slice(0, 200) : "",
    bioText: String(zielSnap.data().bioText || "").slice(0, 150),
    allianzId: allianz ? allianz.id : "",
    allianzName: allianz ? String(allianz.data().name || "") : "",
    verlauf,
    status: "offen",
    createdAt: Date.now()
  });

  // Push an die Spielleitung. Ohne Namen im Text, weil er auf dem Sperrbildschirm erscheint.
  try {
    const admins = await db.collection("agenten").where("isAdmin", "==", true).get();
    for (const doc of admins.docs) {
      const token = willPush(doc.data(), "meldung") ? doc.data().fcmToken : null;
      if (token) {
        await admin.messaging().send({
          token,
          notification: { title: "Neue Meldung", body: "Grund: " + grund + " - bitte auf der Admin-Seite prüfen." },
          webpush: { fcmOptions: { link: "https://marcus994546.github.io/D-ck-und-Flux-zeitreise-Agentur/admin.html" } }
        });
      }
    }
  } catch (e) {
    console.error("Push zur Meldung fehlgeschlagen:", e); // die Meldung selbst ist gespeichert
  }

  return { success: true };
});

/**
 * Cloud Function: taeglicheAnomalieErinnerung (geplant, läuft automatisch)
 * ------------------------------------------------------------------
 * Erinnert einmal täglich alle Spieler mit gespeichertem Push-Token daran, dass eine neue
 * tägliche Zeitanomalie verfügbar ist. Läuft morgens (deutsche Zeit) - die tatsächliche,
 * spielerindividuelle Anomalie wird weiterhin wie bisher rein clientseitig in dailyanomaly.js
 * erzeugt, sobald der Spieler die App öffnet; diese Erinnerung sorgt nur dafür, dass Spieler
 * überhaupt daran denken, heute nochmal reinzuschauen.
 */
exports.taeglicheAnomalieErinnerung = onSchedule(
  { schedule: "0 8 * * *", timeZone: "Europe/Berlin" },
  async () => {
    const db = admin.firestore();
    // Gesamtverbrauch mitschreiben, auch wenn die Admin-Anzeige lange nicht geöffnet wird.
    await verbrauch.fortschreiben(db).catch((e) => console.error("Verbrauch:", e));
    const snap = await db.collection("agenten").where("fcmToken", "!=", null).get();
    const nachrichten = [];
    snap.forEach((doc) => {
      const token = willPush(doc.data(), "anomalie") ? doc.data().fcmToken : null;
      if (token) {
        nachrichten.push({
          token,
          notification: {
            title: "Tägliche Zeitanomalie",
            body: "Eine neue Zeitanomalie wartet heute auf dich - jetzt Streak fortsetzen!"
          }
        });
      }
    });
    // In Blöcken zu je 500 verschicken - das ist die von Firebase Cloud Messaging pro
    // sendEach()-Aufruf erlaubte Höchstmenge.
    for (let i = 0; i < nachrichten.length; i += 500) {
      const block = nachrichten.slice(i, i + 500);
      try {
        await admin.messaging().sendEach(block);
      } catch (e) {
        console.error("Fehler beim Versand eines Erinnerungs-Blocks:", e);
      }
    }
    console.log("Tägliche Erinnerung verschickt an " + nachrichten.length + " Geräte.");
  }
);

/**
 * Cloud Function: agentFertigErinnerung (geplant, läuft automatisch)
 * ------------------------------------------------------------------
 * Der dritte, ursprünglich zurückgestellte Auslöser ("Agent hat Aufgabe abgeschlossen"). Prüft
 * NICHT die komplette Agenten-Tick-Simulation nach (die bleibt bewusst rein clientseitig, siehe
 * sammelBelohnungEinsammeln weiter oben) - schaut nur, ob die gespeicherte Aufgabendauer eines
 * Agenten im Zustand "working" bereits abgelaufen ist. Rein lesend, verändert keinerlei
 * Spieldaten, nur eine Benachrichtigung wird ggf. verschickt.
 *
 * WICHTIG: Da ein Agent im Zustand "working" nach Ablauf automatisch in denselben Zustand für
 * den nächsten Zyklus zurückspringt (client-seitige Tick-Logik), würde eine ungefilterte Prüfung
 * bei jedem Lauf erneut anschlagen - deshalb pro Spieler auf höchstens eine Benachrichtigung
 * alle 30 Minuten begrenzt (letzteAgentBenachrichtigung-Zeitstempel).
 */
exports.agentFertigErinnerung = onSchedule(
  { schedule: "every 15 minutes" },
  async () => {
    const db = admin.firestore();
    const agentenSnap = await db.collection("agenten").where("fcmToken", "!=", null).get();
    const jetzt = Date.now();

    for (const agentDoc of agentenSnap.docs) {
      const agentData = agentDoc.data();
      const token = agentData.fcmToken;
      if (!token || !willPush(agentData, "agent")) continue;

      const letzteBenachrichtigung = agentData.letzteAgentBenachrichtigung || 0;
      if (jetzt - letzteBenachrichtigung < 1800000) continue; // Rate-Limit: max. alle 30 Min.

      try {
        const baseSnap = await db.collection("Agent - Base").doc(agentDoc.id).get();
        if (!baseSnap.exists) continue;
        const agents = baseSnap.data().agents;
        if (!Array.isArray(agents)) continue;

        const fertige = agents.filter(a =>
          a.state === "working" && a.taskStartTs && a.taskDurationMs
          && (a.taskStartTs + a.taskDurationMs) <= jetzt
        );
        const fertigeAnzahl = fertige.length;
        // Nur melden, wenn seit der letzten Nachricht wieder etwas fertig geworden ist - sonst
        // käme dieselbe Erinnerung alle 30 Minuten, bis der Spieler den Agenten abholt.
        const neu = fertige.some(a => (a.taskStartTs + a.taskDurationMs) > letzteBenachrichtigung);

        if (neu) {
          await admin.messaging().send({
            token,
            notification: {
              title: "Agent bereit",
              body: fertigeAnzahl === 1
                ? "Ein Agent hat eine Aufgabe abgeschlossen - schau in deiner Basis vorbei!"
                : fertigeAnzahl + " Agenten haben eine Aufgabe abgeschlossen - schau in deiner Basis vorbei!"
            }
          });
          await db.collection("agenten").doc(agentDoc.id).set({ letzteAgentBenachrichtigung: jetzt }, { merge: true });
        }
      } catch (e) {
        console.error("Agent-Fertig-Prüfung fehlgeschlagen für " + agentDoc.id + ":", e);
      }
    }
  }
);

/**
 * Push bei neuer Nachricht. Der Nachrichtentext steht bewusst NICHT in der Benachrichtigung,
 * damit er nicht auf dem Sperrbildschirm mitgelesen werden kann. Blockierte Spieler können gar
 * keine Nachricht anlegen (firestore.rules), lösen also auch nichts aus.
 */
const SPIEL_URL = "https://marcus994546.github.io/D-ck-und-Flux-zeitreise-Agentur/";

exports.nachrichtBenachrichtigung = onDocumentCreated("agenten_funk/{channelId}/nachrichten/{msgId}", async (event) => {
  const nachricht = event.data && event.data.data();
  if (!nachricht) return;
  const db = admin.firestore();
  const kanal = await event.data.ref.parent.parent.get();
  const teilnehmer = (kanal.exists && kanal.data().teilnehmer) || [];
  const von = agentSlug(String(nachricht.absender || ""));
  if (teilnehmer.length !== 2 || !teilnehmer.includes(von)) return;
  const an = teilnehmer.find(t => t !== von);
  if (!an) return;

  const empfaenger = db.collection("agenten").doc(an);
  const snap = await empfaenger.get();
  const token = snap.exists ? snap.data().fcmToken : null;
  if (!token) { console.log("Neue Nachricht: kein Gerät angemeldet für", an); return; }
  if (!willPush(snap.data(), "nachricht")) return;
  // Antworten aus dem VIP-Raum liest der Spieler in der Basis, nicht im Komm-Link.
  const imVipRaum = !!kanal.data().viaVip && snap.data().isAdmin !== true;

  try {
    await admin.messaging().send({
      token,
      notification: { title: "Neue Nachricht", body: "von " + nachricht.absender + (imVipRaum ? " (VIP-Raum)" : "") },
      webpush: {
        headers: { Urgency: "high" }, // auch bei ruhendem Handy sofort zustellen
        // Gleiches "tag": mehrere Nachrichten desselben Absenders stapeln sich nicht.
        notification: { tag: "chat-" + von, renotify: true, icon: SPIEL_URL + "icons/icon-192.png" },
        fcmOptions: { link: SPIEL_URL + (imVipRaum ? "base.html" : "netzwerk.html#chat") }
      }
    });
    console.log("Neue Nachricht: an Google zur Zustellung übergeben für", an);
  } catch (e) {
    if (e && e.code === "messaging/registration-token-not-registered") {
      await empfaenger.update({ fcmToken: FieldValue.delete() }); // Gerät gibt es nicht mehr
    } else {
      console.error("Push für neue Nachricht fehlgeschlagen:", e);
    }
  }
});

/** Admin: Spielstand eines Spielers aus der 7-Tage-Sicherung ansehen oder zurückholen. */
exports.adminWiederherstellen = onCall(async (request) => {
  await requireAdmin(request);
  const adminSlug = agentSlug((request.auth.token.email || "").split("@")[0]);
  return wiederherstellen(admin.firestore(), adminSlug, request.data || {});
});

/** Admin: 7-Tage-Sicherung anzeigen, ein- oder ausschalten. */
exports.adminSicherung = onCall({ timeoutSeconds: 120 }, async (request) => {
  await requireAdmin(request);
  return sicherung((request.data || {}).aktion);
});

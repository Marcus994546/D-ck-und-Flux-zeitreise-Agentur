/**
 * Spieler zeitweise sperren. Die verbindliche Sperre steht in "sperren/{slug}" (für Clients nicht
 * erreichbar), der Login wird in Firebase Auth deaktiviert. Das Feld "gesperrtBis" im Profil ist nur
 * die Kopie, damit offene Spiele und das Admin-Dashboard die Sperre sehen.
 */
const { HttpsError } = require("firebase-functions/v2/https");
const { FieldValue } = require("firebase-admin/firestore");

const MAX_TAGE = 40;
const TAG_MS = 24 * 60 * 60 * 1000;

async function loginSetzen(auth, email, gesperrt) {
  try {
    const user = await auth.getUserByEmail(email);
    await auth.updateUser(user.uid, { disabled: gesperrt });
    if (gesperrt) await auth.revokeRefreshTokens(user.uid);
  } catch (e) {
    if (e.code !== "auth/user-not-found") throw e;
    if (gesperrt) throw new HttpsError("not-found", "Dieser Agent hat keinen Login.");
  }
}

async function hebeAuf(db, auth, slug, email) {
  await loginSetzen(auth, email, false);
  await db.collection("sperren").doc(slug).delete();
  const profil = db.collection("agenten").doc(slug);
  if ((await profil.get()).exists) await profil.update({ gesperrtBis: FieldValue.delete() });
}

// tage 1-40 sperrt ab jetzt, 0 hebt die Sperre auf.
async function sperren(db, auth, slug, email, tage) {
  if (!Number.isInteger(tage) || tage < 0 || tage > MAX_TAGE) {
    throw new HttpsError("invalid-argument", "Bitte 1 bis " + MAX_TAGE + " Tage wählen.");
  }
  const profil = db.collection("agenten").doc(slug);
  const snap = await profil.get();
  if (!snap.exists) throw new HttpsError("not-found", "Agent nicht gefunden.");
  if (snap.data().isAdmin === true) throw new HttpsError("failed-precondition", "Admin-Konten können nicht gesperrt werden.");

  if (tage === 0) { await hebeAuf(db, auth, slug, email); return { bis: 0 }; }
  const bis = Date.now() + tage * TAG_MS;
  await loginSetzen(auth, email, true);
  await db.collection("sperren").doc(slug).set({ bis, tage, seit: FieldValue.serverTimestamp() });
  await profil.update({ gesperrtBis: bis });
  // Steht im Protokoll des Spielers. Scheitert das, gilt die Sperre trotzdem.
  await db.collection("protokolle").doc(slug).collection("eintraege")
    .add({ text: "⛔ Du wurdest für " + tage + (tage === 1 ? " Tag" : " Tage") + " gebannt.", ts: FieldValue.serverTimestamp() })
    .catch((e) => console.error("Protokoll zur Sperre fehlgeschlagen:", e));
  return { bis };
}

// Fragt das Spiel: Wie lange noch? Eine abgelaufene Sperre wird dabei aufgehoben.
async function status(db, auth, slug, email) {
  const snap = await db.collection("sperren").doc(slug).get();
  if (!snap.exists) {
    // Keine Sperre: eine übrig gebliebene Kopie im Profil (z. B. nach Wiederherstellung) entfernen.
    const profil = db.collection("agenten").doc(slug);
    const p = await profil.get();
    if (p.exists && p.data().gesperrtBis) await profil.update({ gesperrtBis: FieldValue.delete() });
    return { bis: 0 };
  }
  if (snap.data().bis > Date.now()) return { bis: snap.data().bis };
  await hebeAuf(db, auth, slug, email);
  return { bis: 0 };
}

module.exports = { sperren, status, MAX_TAGE };

// Wiederherstellung aus der 7-Tage-Sicherung (Point-in-Time-Recovery) von Firestore.
const admin = require("firebase-admin");
const { FieldValue, Timestamp, v1 } = require("firebase-admin/firestore");
const { HttpsError } = require("firebase-functions/v2/https");

// Nur diese Profilfelder sind "Spielstand". Alles andere (Rechte, Gerät, Profiltext, Allianz ...)
// bleibt beim Wiederherstellen unangetastet.
const SPIELSTAND_FELDER = ["xp", "lvl", "credits", "materiezellen", "materialzellen", "chronoszellen",
  "hs1200", "hs3000", "hs4400", "dailyHistory", "activeDays", "taeglicheAnomalie"];
const istSpielstand = (feld) => SPIELSTAND_FELDER.includes(feld) || feld.startsWith("missionen_");
const spielstand = (daten) => Object.fromEntries(Object.entries(daten || {}).filter(([k]) => istSpielstand(k)));

const laenge = (x) => Array.isArray(x) ? x.length : 0;
function kurzfassung(profil, basis) {
  return {
    lvl: profil.lvl || 1,
    credits: profil.credits || 0,
    materiezellen: profil.materiezellen || 0,
    chronoszellen: profil.chronoszellen || 0,
    raeume: basis ? laenge(basis.baseData) : 0,
    agenten: basis ? laenge(basis.agents) : 0,
    artefakte: basis ? laenge(basis.collectedArtifacts) : 0,
    ausstattung: basis ? Object.values(basis.inventory || {}).reduce((s, n) => s + (Number(n) || 0), 0) : 0
  };
}

const SIEBEN_TAGE = 7 * 24 * 3600 * 1000;

/** Liest den Stand eines Spielers zu einem Zeitpunkt; mit ausfuehren=true wird er zurückgeschrieben. */
async function wiederherstellen(db, adminSlug, { slug, zeitpunkt, ausfuehren }) {
  if (typeof slug !== "string" || !slug || slug.includes("/")) throw new HttpsError("invalid-argument", "Spieler fehlt.");
  const minute = Math.floor(Number(zeitpunkt) / 60000) * 60000; // die Sicherung kennt nur volle Minuten
  if (!minute || minute > Date.now() || minute < Date.now() - SIEBEN_TAGE) {
    throw new HttpsError("invalid-argument", "Der Zeitpunkt muss innerhalb der letzten 7 Tage liegen.");
  }
  const profilRef = db.collection("agenten").doc(slug);
  const basisRef = db.collection("Agent - Base").doc(slug);

  let alt;
  try {
    alt = await db.runTransaction(
      async (t) => Promise.all([t.get(profilRef), t.get(basisRef)]),
      { readOnly: true, readTime: Timestamp.fromMillis(minute) }
    );
  } catch (e) {
    console.error("Lesen aus der Sicherung fehlgeschlagen:", e);
    throw new HttpsError("failed-precondition", "Für diesen Zeitpunkt gibt es keinen gesicherten Stand (zu alt, oder die Sicherung war aus).");
  }
  const [altProfil, altBasis] = alt;
  const [profil, basis] = await Promise.all([profilRef.get(), basisRef.get()]);
  if (!profil.exists) throw new HttpsError("not-found", "Dieses Konto gibt es nicht (mehr).");
  if (!altProfil.exists) throw new HttpsError("not-found", "Zu diesem Zeitpunkt gab es das Konto noch nicht.");

  const damalsBasis = altBasis.exists ? altBasis.data() : null;
  const jetztBasis = basis.exists ? basis.data() : null;
  const ergebnis = {
    zeitpunkt: minute,
    damals: kurzfassung(altProfil.data(), damalsBasis),
    jetzt: kurzfassung(profil.data(), jetztBasis)
  };
  if (!ausfuehren) return ergebnis;

  // Die Marke sorgt dafür, dass ein noch offenes Spiel sofort neu lädt, statt den alten Stand
  // wieder darüber zu speichern.
  const marke = Date.now();
  const neu = spielstand(altProfil.data());
  Object.keys(spielstand(profil.data())).forEach((k) => { if (!(k in neu)) neu[k] = FieldValue.delete(); });

  const batch = db.batch();
  batch.set(db.collection("wiederherstellungen").doc(), {
    slug, von: adminSlug, am: marke, stand: minute,
    vorher: { profil: spielstand(profil.data()), basis: jetztBasis }
  });
  batch.update(profilRef, { ...neu, wiederhergestelltAm: marke });
  if (damalsBasis) batch.set(basisRef, damalsBasis);
  await batch.commit();
  return { ...ergebnis, ausgefuehrt: true };
}

/** Zustand der 7-Tage-Sicherung lesen und ein- oder ausschalten. */
async function sicherung(aktion) {
  const client = new v1.FirestoreAdminClient();
  const name = client.databasePath(process.env.GCLOUD_PROJECT, "(default)");
  try {
    if (aktion === "an" || aktion === "aus") {
      const [vorgang] = await client.updateDatabase({
        database: { name, pointInTimeRecoveryEnablement: aktion === "an" ? "POINT_IN_TIME_RECOVERY_ENABLED" : "POINT_IN_TIME_RECOVERY_DISABLED" },
        updateMask: { paths: ["point_in_time_recovery_enablement"] }
      });
      await vorgang.promise();
    }
    const [datenbank] = await client.getDatabase({ name });
    const zustand = datenbank.pointInTimeRecoveryEnablement;
    const seit = datenbank.earliestVersionTime;
    return {
      an: zustand === "POINT_IN_TIME_RECOVERY_ENABLED" || zustand === 1,
      fruehestens: seit ? Number(seit.seconds) * 1000 : null
    };
  } catch (e) {
    console.error("Sicherungs-Einstellung fehlgeschlagen:", e);
    throw new HttpsError("internal", e.code === 7 ? "Dem Server fehlt die Berechtigung für diese Einstellung." : "Die Einstellung konnte nicht gelesen oder geändert werden.");
  }
}

module.exports = { wiederherstellen, sicherung };

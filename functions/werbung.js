/**
 * Belohnung für geworbene Agenten
 * ------------------------------------------------------------------
 * werbungen/{Slug des Neuen} legt ausschließlich der Server an und ändert nur er - Clients haben
 * laut Firestore-Regeln keinen Zugriff. Ausgezahlt wird erst, wenn der Neue Level 5 erreicht
 * (sonst ließen sich im Minutentakt Schein-Konten anlegen), und zwar über das Sammel-System.
 */
const { FieldValue } = require("firebase-admin/firestore");
const { HttpsError } = require("firebase-functions/v2/https");

const WERBUNG_LEVEL = 5;
const WERBUNG_MAX = 10; // so viele Rekruten werden je Werber belohnt
const WERBER_LOHN = { credits: 2000, materiezellen: 3 };
const NEU_LOHN = { credits: 500, materiezellen: 0 };

const werbungen = (db) => db.collection("werbungen");

function protokolliere(db, slug, text) {
  return db.collection("protokolle").doc(slug).collection("eintraege")
    .add({ text, ts: FieldValue.serverTimestamp() });
}

// Vor dem Anlegen des Kontos: Gibt es den genannten Werber? Leer = niemand.
async function findeWerber(db, eingabe, neuSlug, agentSlug) {
  if (typeof eingabe !== "string" || !eingabe.trim()) return null;
  const slug = agentSlug(eingabe.slice(0, 40));
  const snap = slug === neuSlug ? null : await db.collection("agenten").doc(slug).get();
  if (!snap || !snap.exists) {
    throw new HttpsError("not-found", "Den werbenden Agenten gibt es nicht. Namen prüfen oder das Feld leeren.");
  }
  return { slug, name: eingabe.trim().slice(0, 40) };
}

async function vermerkeWerbung(db, werber, neuSlug, neuName) {
  await werbungen(db).doc(neuSlug).set({
    werber: werber.slug, werberName: werber.name, neuName,
    erstellt: FieldValue.serverTimestamp(),
    erreicht: false, werberZaehlt: false, werberAusgezahlt: false, neuAusgezahlt: false
  });
  await protokolliere(db, werber.slug,
    "📨 Agent " + neuName + " ist deinem Signal gefolgt. Belohnung ab Level " + WERBUNG_LEVEL + ".");
}

// Wird bei jeder Änderung eines Profils gerufen - tut nur beim Sprung auf Level 5 etwas.
async function beiLevelAufstieg(db, slug, vorher, nachher) {
  if (!((vorher.lvl || 1) < WERBUNG_LEVEL && (nachher.lvl || 1) >= WERBUNG_LEVEL)) return;
  const ref = werbungen(db).doc(slug);
  const meldung = await db.runTransaction(async (tx) => {
    const snap = await tx.get(ref);
    if (!snap.exists || snap.data().erreicht) return null;
    const w = snap.data();
    let zaehlt = false;
    if (w.werber) {
      const bisher = await tx.get(werbungen(db).where("werber", "==", w.werber));
      zaehlt = bisher.docs.filter((d) => d.data().werberZaehlt).length < WERBUNG_MAX;
    }
    tx.update(ref, { erreicht: true, werberZaehlt: zaehlt });
    return { werber: w.werber, neuName: w.neuName, zaehlt };
  });
  if (!meldung) return;
  if (meldung.werber && meldung.zaehlt) {
    await protokolliere(db, meldung.werber, "📨 Rekrut " + meldung.neuName + " hat Level " + WERBUNG_LEVEL +
      " erreicht: " + WERBER_LOHN.credits + " Credits und " + WERBER_LOHN.materiezellen + " Materiezellen liegen im Sammel-System.");
  }
  await protokolliere(db, slug, "📨 Willkommensbonus: " + NEU_LOHN.credits + " Credits liegen im Sammel-System.");
}

// Noch nicht abgeholte Belohnungen eines Agenten. "hole" ist ref.get() oder tx.get(ref).
async function offeneWerbung(db, slug, hole) {
  const eigene = await hole(werbungen(db).doc(slug));
  const geworben = await hole(werbungen(db).where("werber", "==", slug));
  const summe = { credits: 0, materiezellen: 0, anzahl: 0 };
  const marken = [];
  const nimm = (lohn, ref, feld) => {
    summe.credits += lohn.credits;
    summe.materiezellen += lohn.materiezellen;
    summe.anzahl++;
    marken.push({ ref, feld });
  };
  if (eigene.exists && eigene.data().erreicht && !eigene.data().neuAusgezahlt) nimm(NEU_LOHN, eigene.ref, "neuAusgezahlt");
  geworben.docs.forEach((d) => {
    const w = d.data();
    if (w.erreicht && w.werberZaehlt && !w.werberAusgezahlt) nimm(WERBER_LOHN, d.ref, "werberAusgezahlt");
  });
  return { summe, marken };
}

// Kontolöschung: den eigenen Eintrag entfernen und den Namen aus fremden Einträgen nehmen.
async function loescheWerbung(db, slug) {
  await werbungen(db).doc(slug).delete();
  const geworben = await werbungen(db).where("werber", "==", slug).get();
  for (const doc of geworben.docs) await doc.ref.update({ werber: "", werberName: "", werberZaehlt: false });
}

module.exports = { findeWerber, vermerkeWerbung, beiLevelAufstieg, offeneWerbung, loescheWerbung };

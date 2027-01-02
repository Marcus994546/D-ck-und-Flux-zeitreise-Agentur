// Verbrauch, Freikontingent und geschätzte Kosten für die Admin-Anzeige.
// Die Zahlen kommen aus den Messwerten, die Google selbst führt (Cloud Monitoring) - es wird
// also nichts zusätzlich mitgezählt und nichts extra in die Datenbank geschrieben, bis auf einen
// Gesamtstand pro Tag (config/verbrauch), weil Google die Messwerte nur rund sechs Wochen aufhebt.
const admin = require("firebase-admin");

const PRO_TAG = 86400000;
const RUECKBLICK_TAGE = 41;
const NACHLAUF_MS = 15 * 60000; // die letzten Messwerte eines Tages kommen verzögert an

const GRENZEN = {
  lesen: 50000, schreiben: 20000, loeschen: 20000, speicher: 1024 ** 3, // je Tag bzw. Speicher
  funktionen: 2000000, // je Monat
  verbindungen: 200000, herunterTag: 360e6, datenbankSpeicher: 1e9 // Duo-Flug (Realtime Database)
};

// US-Dollar über dem Freikontingent (Firestore-Standort nam5).
const PREISE = {
  lesen: 0.06 / 1e5, schreiben: 0.18 / 1e5, loeschen: 0.02 / 1e5, speicherGiB: 0.18,
  funktionen: 0.40 / 1e6, herunterGB: 1, datenbankGB: 5
};

// Beginn des heutigen Tages (oder Monats) in Kalifornien - dann setzt Google die Kontingente zurück.
function pazifikBeginn(jetzt, monat) {
  const teile = {};
  new Intl.DateTimeFormat("en-US", {
    timeZone: "America/Los_Angeles", hourCycle: "h23",
    year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit"
  }).formatToParts(new Date(jetzt)).forEach((t) => { teile[t.type] = Number(t.value); });
  const versatz = Date.UTC(teile.year, teile.month - 1, teile.day, teile.hour, teile.minute, teile.second) - Math.floor(jetzt / 1000) * 1000;
  return Date.UTC(teile.year, teile.month - 1, monat ? 1 : teile.day) - versatz;
}

async function zugang() {
  return (await admin.credential.applicationDefault().getAccessToken()).access_token;
}

// Messwerte eines Zeitraums, auf gleich lange Abschnitte zusammengefasst und über alle Quellen addiert.
async function werte(token, metrik, von, bis, ausrichter, abschnittSek) {
  const dauer = Math.floor((bis - von) / 1000);
  if (dauer < 60) return [];
  const projekt = process.env.GCLOUD_PROJECT || process.env.GCP_PROJECT;
  const p = new URLSearchParams({
    filter: `metric.type="${metrik}"`,
    "interval.startTime": new Date(von).toISOString(),
    "interval.endTime": new Date(bis).toISOString(),
    "aggregation.alignmentPeriod": `${abschnittSek || dauer}s`,
    "aggregation.perSeriesAligner": ausrichter,
    "aggregation.crossSeriesReducer": "REDUCE_SUM"
  });
  const antwort = await fetch(`https://monitoring.googleapis.com/v3/projects/${projekt}/timeSeries?${p}`,
    { headers: { Authorization: `Bearer ${token}` } });
  if (antwort.status === 404) return []; // diesen Messwert gab es noch nie
  const daten = await antwort.json();
  if (!antwort.ok) throw new Error(`${metrik}: ${antwort.status} ${(daten.error && daten.error.message) || ""}`);
  return (daten.timeSeries || []).flatMap((r) => (r.points || []).map((x) => ({
    ende: Date.parse(x.interval.endTime),
    wert: Number(x.value.int64Value !== undefined ? x.value.int64Value : x.value.doubleValue) || 0
  })));
}

const addiere = (liste) => liste.reduce((s, x) => s + x.wert, 0);
const summe = async (t, metrik, von, bis) => addiere(await werte(t, metrik, von, bis, "ALIGN_SUM"));
const hoechst = async (t, metrik, von, bis) => Math.max(0, ...(await werte(t, metrik, von, bis, "ALIGN_MAX")).map((x) => x.wert));

// Firestore führt jede Zählung unter zwei Namen; je nach Projekt ist nur einer gefüllt.
const FIRESTORE = {
  lesen: ["read_count", "read_ops_count"],
  schreiben: ["write_count", "write_ops_count"],
  loeschen: ["delete_count", "delete_ops_count"]
};
const firestore = (name) => `firestore.googleapis.com/document/${name}`;
const AUFRUFE = "run.googleapis.com/request_count";
const HERUNTER = "firebasedatabase.googleapis.com/network/sent_bytes_count";

async function vierZahlen(t, von, bis) {
  const [lesen, schreiben, loeschen] = await Promise.all(Object.values(FIRESTORE).map(async (namen) =>
    Math.max(...await Promise.all(namen.map((n) => summe(t, firestore(n), von, bis))))));
  return { lesen, schreiben, loeschen, funktionen: await summe(t, AUFRUFE, von, bis) };
}

// Abgeschlossene Tage zum Gesamtstand addieren.
async function fortschreiben(db, token) {
  const jetzt = Date.now();
  const heute = pazifikBeginn(jetzt);
  const ref = db.collection("config").doc("verbrauch");
  const alt = (await ref.get()).data() || null;
  const von = alt ? Date.parse(alt.bis) : pazifikBeginn(heute - RUECKBLICK_TAGE * PRO_TAG + PRO_TAG / 2);
  if (alt && (heute - von < PRO_TAG / 2 || jetzt - heute < NACHLAUF_MS)) return alt;
  const dazu = await vierZahlen(token, von, heute);
  return db.runTransaction(async (tx) => {
    const stand = (await tx.get(ref)).data() || null;
    if ((stand && stand.bis) !== (alt && alt.bis)) return stand; // ein anderer Aufruf war schneller
    const neu = { seit: alt ? alt.seit : new Date(von).toISOString(), bis: new Date(heute).toISOString() };
    for (const k of Object.keys(dazu)) neu[k] = ((alt && alt[k]) || 0) + dazu[k];
    tx.set(ref, neu);
    return neu;
  });
}

// Was über dem Freikontingent liegt, in US-Dollar.
function kostenSchaetzen(tage, monat) {
  const ueber = (wert, grenze) => Math.max(0, wert - grenze);
  let dollar = 0;
  for (const k of ["lesen", "schreiben", "loeschen"]) for (const w of tage[k]) dollar += ueber(w, GRENZEN[k]) * PREISE[k];
  for (const w of tage.herunter) dollar += ueber(w, GRENZEN.herunterTag) / 1e9 * PREISE.herunterGB;
  dollar += ueber(monat.funktionen, GRENZEN.funktionen) * PREISE.funktionen;
  dollar += ueber(monat.speicher, GRENZEN.speicher) / 1024 ** 3 * PREISE.speicherGiB;
  dollar += ueber(monat.datenbankSpeicher, GRENZEN.datenbankSpeicher) / 1e9 * PREISE.datenbankGB;
  return Math.round(dollar * 100) / 100;
}

async function uebersicht(db) {
  const t = await zugang();
  const jetzt = Date.now();
  const heute = pazifikBeginn(jetzt);
  const monat = pazifikBeginn(jetzt, true);
  const gespeichert = await fortschreiben(db, t);

  const [heuteZahlen, seitStand, funktionenMonat, speicher, datenbankSpeicher, verbindungen, spitze] = await Promise.all([
    vierZahlen(t, heute, jetzt),
    vierZahlen(t, Date.parse(gespeichert.bis), jetzt),
    summe(t, AUFRUFE, monat, jetzt),
    hoechst(t, "firestore.googleapis.com/storage/data_and_index_storage_bytes", jetzt - 3 * PRO_TAG, jetzt),
    hoechst(t, "firebasedatabase.googleapis.com/storage/total_bytes", jetzt - 3 * PRO_TAG, jetzt),
    hoechst(t, "firebasedatabase.googleapis.com/network/active_connections", jetzt - 10 * 60000, jetzt),
    hoechst(t, "firebasedatabase.googleapis.com/network/active_connections", heute, jetzt)
  ]);

  // Für die Kosten zählt jeder Tag des Monats einzeln, weil das Kontingent täglich neu beginnt.
  const proTag = async (metrik) => {
    const frueher = (await werte(t, metrik, monat, heute, "ALIGN_SUM", PRO_TAG / 1000)).map((x) => x.wert);
    return frueher.concat(await summe(t, metrik, heute, jetzt));
  };
  const proTagFirestore = async (namen) => {
    const beide = await Promise.all(namen.map((n) => proTag(firestore(n))));
    return beide.sort((a, b) => b.reduce((x, y) => x + y, 0) - a.reduce((x, y) => x + y, 0))[0];
  };
  const [lesenTage, schreibenTage, loeschenTage, herunterTage] = await Promise.all([
    proTagFirestore(FIRESTORE.lesen), proTagFirestore(FIRESTORE.schreiben), proTagFirestore(FIRESTORE.loeschen), proTag(HERUNTER)
  ]);

  const gesamt = { seit: gespeichert.seit };
  for (const k of Object.keys(seitStand)) gesamt[k] = (gespeichert[k] || 0) + seitStand[k];

  const herunterHeute = herunterTage[herunterTage.length - 1] || 0;
  return {
    stand: new Date(jetzt).toISOString(),
    grenzen: GRENZEN,
    heute: { lesen: heuteZahlen.lesen, schreiben: heuteZahlen.schreiben, loeschen: heuteZahlen.loeschen },
    speicher,
    funktionenMonat,
    duo: { verbindungen, spitze, herunterHeute, herunterMonat: herunterTage.reduce((a, b) => a + b, 0), speicher: datenbankSpeicher },
    gesamt,
    kosten: kostenSchaetzen(
      { lesen: lesenTage, schreiben: schreibenTage, loeschen: loeschenTage, herunter: herunterTage },
      { funktionen: funktionenMonat, speicher, datenbankSpeicher })
  };
}

module.exports = { uebersicht, fortschreiben: async (db) => fortschreiben(db, await zugang()), pazifikBeginn, kostenSchaetzen };

/**
 * Altlasten: Reste von Konten, zu denen es kein Profil in "agenten" mehr gibt (frühere,
 * unvollständige Löschungen). Wer ein Profil hat, wird nie angefasst.
 *
 * Erst ansehen (ausfuehren=false), dann löschen - und zwar nur die Namen, die angezeigt wurden.
 * Gelöscht wird über denselben Weg wie bei einer normalen Kontolöschung (kontoLoeschen.js).
 * Neue Sammlungen mit Spielerbezug auch hier ergänzen.
 */
const { loescheSpielerDaten } = require("./kontoLoeschen");

const GELOESCHT = "(gelöschtes Konto)"; // Platzhalter in alten Meldungen, kein Spieler
const EMAIL_ENDE = "@agenten.flux-terminal.local";
const KARENZ = 60 * 60 * 1000; // ein gerade entstehendes Konto ist keine Altlast

async function suche(db, auth, agentSlug) {
  const profile = (await db.collection("agenten").get()).docs.map((d) => d.id);
  if (!profile.length) throw new Error("Keine Profile gefunden - Abbruch.");
  const lebende = new Set([...profile, ...profile.map(agentSlug)]);
  const lebt = (name) => lebende.has(name) || lebende.has(agentSlug(name));

  const funde = new Map(); // Name -> Bereiche, in denen noch etwas liegt
  const merke = (name, bereich) => {
    if (typeof name !== "string" || !name || name === GELOESCHT || name.includes("/") || lebt(name)) return;
    if (!funde.has(name)) funde.set(name, new Set());
    funde.get(name).add(bereich);
  };
  const jedes = async (sammlung, fn) => (await db.collection(sammlung).get()).docs.forEach((d) => fn(d.data() || {}, d));

  for (const [sammlung, bereich] of [["agenten", "Profilreste"], ["Agent - Base", "Basis"], ["SLAs Agent", "Vertrag"], ["protokolle", "Protokolle"]]) {
    (await db.collection(sammlung).listDocuments()).forEach((r) => merke(r.id, bereich));
  }
  for (const slug of profile) {
    (await db.collection("agenten").doc(slug).collection("blockiert").listDocuments()).forEach((r) => merke(r.id, "Blockierliste"));
  }
  await jedes("allianzen", (d) => [d.ownerSlug, ...(d.mitglieder || [])].forEach((n) => merke(n, "Allianz")));
  for (const [sammlung, a, b, bereich] of [["handelsangebote", "von", "an", "Handel"], ["mentorships", "mentorSlug", "menteeSlug", "Mentorschaft"], ["dual_missionen", "von", "an", "Dual-Missionen"]]) {
    await jedes(sammlung, (d) => { merke(d[a], bereich); merke(d[b], bereich); });
  }
  await jedes("dual_tageslimit", (d) => (d.spieler || []).forEach((n) => merke(n, "Tageslimit")));
  await jedes("wiederherstellungen", (d) => merke(d.slug, "Wiederherstellung"));
  await jedes("meldungen", (d) => { merke(d.ziel, "Meldungen"); merke(d.melder, "Meldungen"); });
  await jedes("werbungen", (d, doc) => { merke(doc.id, "Werbung"); if (d.werber) merke(d.werber, "Werbung"); });
  const rang = await db.collection("netzwerk_cache").doc("rangliste").get();
  ((rang.exists && rang.data().entries) || []).forEach((e) => merke(e.slug, "Rangliste"));

  // Chat-Kanäle: mit Teilnehmerliste zählen die Teilnehmer, ohne sie der Kanalname.
  const paare = new Set(profile.flatMap((a) => profile.map((b) => [a, b].sort().join("_"))));
  const kanaele = [];
  for (const ref of await db.collection("agenten_funk").listDocuments()) {
    const teilnehmer = ((await ref.get()).data() || {}).teilnehmer;
    if (Array.isArray(teilnehmer) && teilnehmer.length) teilnehmer.forEach((n) => merke(n, "Chats"));
    else if (!paare.has(ref.id)) kanaele.push(ref);
  }

  // Login-Zugänge ohne Profil (sie blockieren den Namen für neue Anmeldungen).
  const logins = new Map();
  let seite;
  do {
    const r = await auth.listUsers(1000, seite);
    for (const u of r.users) {
      const mail = u.email || "";
      if (!mail.endsWith(EMAIL_ENDE)) continue;
      const name = mail.slice(0, -EMAIL_ENDE.length);
      if (lebt(name) || Date.now() - Date.parse(u.metadata.creationTime) < KARENZ) continue;
      logins.set(name, u.uid);
      merke(name, "Login-Zugang");
    }
    seite = r.pageToken;
  } while (seite);

  return { profile, funde, kanaele, logins };
}

async function altlasten(db, auth, agentSlug, { ausfuehren, namen, leereKanaele } = {}) {
  const fund = await suche(db, auth, agentSlug);
  if (ausfuehren !== true) {
    return {
      profile: fund.profile.sort(),
      eintraege: [...fund.funde].map(([name, bereiche]) => ({ name, bereiche: [...bereiche] })).sort((a, b) => a.name.localeCompare(b.name)),
      kanaele: fund.kanaele.length
    };
  }
  const wahl = [...fund.funde.keys()].filter((n) => Array.isArray(namen) && namen.includes(n));
  for (const name of wahl) {
    await loescheSpielerDaten(db, name);
    if (fund.logins.has(name)) await auth.deleteUser(fund.logins.get(name));
  }
  const kanaele = leereKanaele === true ? fund.kanaele : [];
  for (const ref of kanaele) await db.recursiveDelete(ref);
  return { geloescht: wahl, kanaele: kanaele.length };
}

module.exports = { altlasten };

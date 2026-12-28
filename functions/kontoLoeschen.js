/**
 * Löscht ALLE Spieldaten eines Agenten aus Firestore (den Login löscht der Aufrufer).
 * Genutzt von "kontoLoeschen" (Spieler löscht sich selbst) und "adminDeleteAgent".
 *
 * WICHTIG: Kommt irgendwo eine neue Sammlung mit Spielerbezug dazu, muss sie hier ergänzt
 * werden - und in datenschutz.html/konto-loeschen.html geprüft werden.
 *
 * Reihenfolge: erst alles, was auf den Spieler verweist, das Profil zuletzt. Bricht der Lauf
 * ab, kann er einfach wiederholt werden.
 */

const ERSTATTBAR = ["credits", "materiezellen", "chronoszellen"];

// Alle Dokumente, in denen der Spieler in einem der beiden Felder steht (ohne Doppelte).
const { loescheWerbung } = require("./werbung");

async function beideSeiten(db, sammlung, feldA, feldB, slug) {
  const [a, b] = await Promise.all([
    db.collection(sammlung).where(feldA, "==", slug).get(),
    db.collection(sammlung).where(feldB, "==", slug).get()
  ]);
  const alle = new Map();
  [...a.docs, ...b.docs].forEach((d) => alle.set(d.id, d));
  return [...alle.values()];
}

// Offene Angebote AN den gelöschten Spieler: der Anbieter hat seinen Einsatz schon abgegeben
// (Treuhand) und bekommt ihn zurück. Transaktion, damit auch bei Wiederholung nur einmal.
async function loescheHandelsangebote(db, slug) {
  for (const doc of await beideSeiten(db, "handelsangebote", "von", "an", slug)) {
    await db.runTransaction(async (tx) => {
      const snap = await tx.get(doc.ref);
      if (!snap.exists) return;
      const a = snap.data();
      if (a.status === "offen" && a.an === slug && a.von !== slug && ERSTATTBAR.includes(a.bietetTyp) && a.bietetMenge > 0) {
        const vonRef = db.collection("agenten").doc(a.von);
        const von = await tx.get(vonRef);
        if (von.exists) {
          const d = von.data();
          // Ältere Profile führen Materiezellen noch als "materialzellen".
          const bestand = (a.bietetTyp === "materiezellen" && d.materiezellen === undefined)
            ? (d.materialzellen || 0)
            : (d[a.bietetTyp] || 0);
          tx.update(vonRef, { [a.bietetTyp]: bestand + a.bietetMenge });
        }
      }
      tx.delete(doc.ref);
    });
  }
}

// Ganze Chats samt Nachrichten, auch die Beiträge des Gegenübers.
async function loescheChats(db, slug) {
  const andere = (await db.collection("agenten").listDocuments()).map((r) => r.id).filter((id) => id !== slug);
  for (const ref of await db.collection("agenten_funk").listDocuments()) {
    const d = (await ref.get()).data() || {};
    // Leere Platzhalter-Kanäle haben noch keine Teilnehmerliste; dort zählt der Kanalname.
    const betroffen = Array.isArray(d.teilnehmer)
      ? d.teilnehmer.includes(slug)
      : (d.ungelesen_fuer === slug || andere.some((o) => ref.id === [slug, o].sort().join("_")));
    if (betroffen) await db.recursiveDelete(ref);
  }
}

// Aus Allianzen austragen. War der Spieler Gründer, übernimmt das stärkste Mitglied (gleiche
// Wertung wie im Spiel: Level * 10 + aktive Tage); ohne weitere Mitglieder wird aufgelöst.
async function verlasseAllianzen(db, slug) {
  for (const doc of (await db.collection("allianzen").get()).docs) {
    const data = doc.data();
    const mitglieder = data.mitglieder || [];
    if (!mitglieder.includes(slug) && data.ownerSlug !== slug) continue;
    const rest = mitglieder.filter((s) => s !== slug);
    if (rest.length === 0) { await doc.ref.delete(); continue; }

    let gruender = data.ownerSlug;
    if (gruender === slug) {
      let besterWert = -1;
      for (const kandidat of rest.slice(0, 10)) {
        const snap = await db.collection("agenten").doc(kandidat).get();
        const d = snap.exists ? snap.data() : {};
        const wert = (d.lvl || 1) * 10 + (Array.isArray(d.activeDays) ? d.activeDays.length : 0);
        if (wert > besterWert) { besterWert = wert; gruender = kandidat; }
      }
    }
    await doc.ref.update({ mitglieder: rest, ownerSlug: gruender });
  }
}

async function entferneAusRangliste(db, slug) {
  const ref = db.collection("netzwerk_cache").doc("rangliste");
  const snap = await ref.get();
  const eintraege = snap.exists ? snap.data().entries : null;
  if (Array.isArray(eintraege) && eintraege.some((e) => e.slug === slug)) {
    await ref.update({ entries: eintraege.filter((e) => e.slug !== slug) });
  }
}

// Blockierungen anderer gegen diesen Spieler entfernen (sonst wäre ein später neu vergebener
// Name von Anfang an blockiert) und Meldungen bereinigen.
async function loescheModeration(db, slug) {
  for (const ref of await db.collection("agenten").listDocuments()) {
    if (ref.id !== slug) await ref.collection("blockiert").doc(slug).delete();
  }
  // Meldungen ÜBER den Spieler sind mit dem Konto erledigt.
  for (const doc of (await db.collection("meldungen").where("ziel", "==", slug).get()).docs) await doc.ref.delete();
  // Meldungen VON ihm bleiben für die Spielleitung bestehen, aber ohne seinen Namen und Text.
  for (const doc of (await db.collection("meldungen").where("melder", "==", slug).get()).docs) {
    const verlauf = (doc.data().verlauf || []).filter((n) => String(n.absender).trim().toLowerCase().replace(/[^a-z0-9_\-]/g, "_") !== slug);
    await doc.ref.update({ melder: "(gelöschtes Konto)", kommentar: "", verlauf });
  }
}

async function loescheSpielerDaten(db, slug) {
  if (!slug || slug.includes("/")) throw new Error("Ungültige Agenten-ID");

  await loescheHandelsangebote(db, slug);
  await loescheChats(db, slug);
  for (const [sammlung, feldA, feldB] of [["mentorships", "mentorSlug", "menteeSlug"], ["dual_missionen", "von", "an"]]) {
    for (const doc of await beideSeiten(db, sammlung, feldA, feldB, slug)) await doc.ref.delete();
  }
  await verlasseAllianzen(db, slug);
  for (const doc of (await db.collection("dual_tageslimit").where("spieler", "array-contains", slug).get()).docs) await doc.ref.delete();
  const protokolle = await db.collection("wiederherstellungen").where("slug", "==", slug).get();
  for (const doc of protokolle.docs) await doc.ref.delete();
  await entferneAusRangliste(db, slug);
  await loescheModeration(db, slug);
  await loescheWerbung(db, slug);

  // Protokoll und Missionsverlauf (Untersammlungen).
  await db.recursiveDelete(db.collection("protokolle").doc(slug));
  await db.collection("Agent - Base").doc(slug).delete();
  await db.collection("SLAs Agent").doc(slug).delete();
  await db.collection("sperren").doc(slug).delete();
  // Profil samt Blockierliste (Untersammlung).
  await db.recursiveDelete(db.collection("agenten").doc(slug));
}

module.exports = { loescheSpielerDaten };

// Schreibwächter für die Datenbank:
// 1. Spart beim Speichern des Spielstands Schreibvorgänge, die nichts ändern würden.
// 2. Zählt unsichtbar mit, welche Stelle im Code wie oft schreibt (nur Admin-Konten melden den Stand).
(function () {
    const NUR_ZEIT = ['letztesUpdate', 'lastSeen', 'lastSeenTs', 'last_ping']; // reine Zeitstempel zählen nicht als Änderung
    const GILT_MS = 10 * 60000;   // danach wird auch Unverändertes wieder geschrieben (Sicherheitsnetz)
    const SENDEN_MS = 5 * 60000;  // höchstens so oft geht der Zählerstand in die Datenbank
    const SPEICHER = 'flux_schreibzaehler';
    const gemerkt = new Map();    // Pfad -> { zeit, lauf, felder } des letzten vollständigen Speicherns
    let echtesSetzen = null;
    let adminSlug = '', istAdmin = false;

    const pfadVon = ref => (ref && ref.path) || '';

    // Vergleichbar sind nur reine Daten. Platzhalter wie increment() oder serverTimestamp() werden immer geschrieben.
    function alsText(wert) {
        let rein = true;
        const text = JSON.stringify(wert, function (k, v) {
            const roh = this[k];
            if (roh && typeof roh === 'object' && !Array.isArray(roh)) {
                const art = Object.getPrototypeOf(roh);
                if (art !== Object.prototype && art !== null) rein = false;
            }
            return v;
        });
        return rein && text !== undefined ? text : null;
    }

    // ---------- Zähler ----------
    function stelle() {
        const orte = [];
        for (const zeile of (new Error().stack || '').split('\n')) {
            const m = /([\w.-]+\.(?:js|html))(?:\?[^:]*)?:(\d+):\d+/.exec(zeile);
            if (m && m[1] !== 'schreibwaechter.js') orte.push(m[1].replace(/\.js$/, '').replace(/\./g, '_') + ':' + m[2]);
            if (orte.length === 2) break;
        }
        return orte.join(' < ') || 'unbekannt';
    }

    function lade() {
        try { return JSON.parse(localStorage.getItem(SPEICHER)) || {}; } catch (e) { return {}; }
    }
    function sichere(z) {
        try { localStorage.setItem(SPEICHER, JSON.stringify(z)); } catch (e) { /* Speicher voll */ }
    }

    function zaehle(art, pfad) {
        const z = lade(), tag = new Date().toLocaleDateString('sv-SE');
        if (z.tag !== tag) { z.tag = tag; z.stellen = {}; }
        z.geraet = z.geraet || Math.random().toString(36).slice(2, 8);
        const name = art + ' | ' + pfad.split('/')[0] + ' | ' + stelle();
        if (z.stellen[name] || Object.keys(z.stellen).length < 80) z.stellen[name] = (z.stellen[name] || 0) + 1;
        z.neu = (z.neu || 0) + 1;
        sichere(z);
    }

    async function sende() {
        if (!echtesSetzen || !window.db || !window.doc || !window.getDoc || !window.agentName) return;
        if (!window.auth || !window.auth.currentUser) return;
        const z = lade();
        if (!z.neu || Date.now() - (z.gesendet || 0) < SENDEN_MS) return;
        try {
            const slug = window.agentSlug(window.agentName);
            const profil = window.doc(window.db, 'agenten', slug);
            if (slug !== adminSlug) {
                const s = await window.getDoc(profil);
                istAdmin = s.exists() && !!s.data().isAdmin;
                adminSlug = slug;
            }
            if (!istAdmin) return;
            z.neu = 0; z.gesendet = Date.now();
            sichere(z);
            await echtesSetzen(profil, { schreibZaehler: { [z.tag + ' ' + z.geraet]: z.stellen } }, { merge: true });
        } catch (e) { console.warn('Zählerstand nicht gespeichert:', e); }
    }
    setInterval(sende, 30000);

    // ---------- Einbau (ruft die jeweilige firebase-init-Datei auf) ----------
    let eingebaut = false;
    window.schreibwaechter = {
        setDoc(echt) {
            echtesSetzen = echt;
            eingebaut = true;
            return function (ref, daten, optionen) {
                const pfad = pfadVon(ref);
                // Ändert eine andere Stelle das Dokument, gilt das Gemerkte nicht mehr.
                if (!daten || !Object.keys(daten).every(k => NUR_ZEIT.includes(k))) gemerkt.delete(pfad);
                zaehle('set', pfad);
                return echt(ref, daten, optionen);
            };
        },
        addDoc(echt) {
            return function (ref, daten) { zaehle('add', pfadVon(ref)); return echt(ref, daten); };
        },
        deleteDoc(echt) {
            return function (ref) { gemerkt.delete(pfadVon(ref)); zaehle('delete', pfadVon(ref)); return echt(ref); };
        },
        // Server-Funktionen ändern Dokumente selbst: danach wird in jedem Fall neu geschrieben.
        funktion(echt) {
            return function (name, daten) {
                gemerkt.clear();
                return echt(name, daten).finally(() => gemerkt.clear());
            };
        }
    };

    // Für das Speichern des ganzen Spielstands: Steht dort schon genau das, wird nicht noch einmal geschrieben.
    window.setzeWennNeu = function (ref, daten) {
        const pfad = pfadVon(ref);
        if (!eingebaut || !pfad) return window.setDoc(ref, daten, { merge: true });
        const felder = Object.keys(daten).filter(k => !NUR_ZEIT.includes(k)).map(k => [k, alsText(daten[k])]);
        const alt = gemerkt.get(pfad), jetzt = Date.now();
        if (alt && felder.length && jetzt - alt.zeit < GILT_MS && felder.every(([k, t]) => t !== null && alt.felder.get(k) === t)) {
            zaehle('gespart', pfad);
            return alt.lauf; // wer wartet, wartet auch hier auf das laufende Speichern
        }
        const lauf = window.setDoc(ref, daten, { merge: true });
        const neu = { zeit: jetzt, lauf: lauf, felder: new Map(felder) };
        gemerkt.set(pfad, neu);
        lauf.catch(() => { if (gemerkt.get(pfad) === neu) gemerkt.delete(pfad); });
        return lauf;
    };
})();

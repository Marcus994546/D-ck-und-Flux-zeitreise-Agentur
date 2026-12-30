// DIE KEHRSEITE: die eigene Basis als Ruine, hinter dem Tor (tor.js); ganz unten führt es zurück. Alle Räume sind da, mit den
// eigenen Möbeln, nur vermodert, in derselben Anordnung wie dort. Sie öffnen sich strikt von oben nach unten. Handeln
// kann nur der Starter-Agent: Er fährt mit dem Aufzug von Raum zu Raum, ohne ihn kann man sich nur umsehen.
// Texte: kehrseite-texte.js (window.KEHRSEITE). Stand: gameState.kehrseite. Läuft nach base-app.js und tor.js.
(function () {
    const STROM_MAX = 20, TAKT_STROM = 30 * 60000, ENDE_STROM = 10;
    const HOCH = 128; // Höhe eines Stockwerks
    const MS_PRO_PIXEL = 35; // Gehtempo wie in der Basis (base-app.js)
    const istNacht = () => { const h = new Date().getHours(); return h >= 22 || h < 5; };
    const daten = () => window.KEHRSEITE;

    // ---------- Spielstand ----------
    function stand() {
        if (!gameState.kehrseite || typeof gameState.kehrseite !== 'object') gameState.kehrseite = {};
        const s = gameState.kehrseite;
        ['funde', 'aufgaben', 'erkenntnisse', 'licht', 'besucht'].forEach(k => { if (!Array.isArray(s[k])) s[k] = []; });
        if (typeof s.platz !== 'string') s.platz = 'tor'; // wo der Starter-Agent steht
        if (typeof s.strom !== 'number') { s.strom = STROM_MAX; s.stromTs = Date.now(); }
        // Die größere Geschichte: ein früher gezogener Schluss gilt neu, die Belohnung gibt es nicht zweimal.
        if (s.fassung !== 2) { s.fassung = 2; if (s.ende) { s.belohnt = true; delete s.ende; } }
        return s;
    }
    const sichern = () => { saveGameState(); };

    // Strom lädt mit der echten Zeit nach: jede halbe Stunde einer.
    function strom() {
        const s = stand(), jetzt = Date.now();
        const takt = TAKT_STROM * (window.zeitFaktor ? window.zeitFaktor() : 1); // Admin-Testzeiten
        if (s.strom >= STROM_MAX) { s.stromTs = jetzt; return s.strom; }
        const n = Math.floor((jetzt - (s.stromTs || jetzt)) / takt);
        if (n > 0) { s.strom = Math.min(STROM_MAX, s.strom + n); s.stromTs += n * takt; }
        return s.strom;
    }
    function verbrauche(menge) {
        if (strom() < menge) { melde('Zu wenig Strom. Er lädt mit der Zeit nach.'); return false; }
        const s = stand();
        if (s.strom >= STROM_MAX) s.stromTs = Date.now();
        s.strom -= menge;
        kopfStrom();
        return true;
    }

    // ---------- Namen ----------
    const starter = () => (gameState.agents || []).find(a => a.isStarter);
    const agentName = () => { const a = starter(); return (a && a.name) || 'Nummer Eins'; };
    const text = t => t.replace(/\{AGENT\}/g, agentName()).replace(/\{NAME\}/g, currentAgentName);
    const mitBegleiter = () => { const a = starter(); return !!a && a.state === 'drueben'; };
    const anzeigeName = typ => typ === 'OSZILLATIONS-KAMMER' ? 'OFFIZIERS-SUITE' : typ;

    // ---------- Hilfen ----------
    const el = (tag, klasse, inhalt) => {
        const n = document.createElement(tag);
        if (klasse) n.className = klasse;
        if (inhalt !== undefined) n.textContent = inhalt;
        return n;
    };
    const knopf = (beschriftung, klasse, tat) => {
        const k = el('button', 'ks-knopf ' + (klasse || ''), beschriftung);
        k.type = 'button';
        k.onclick = tat;
        return k;
    };
    const ton = (freq, dauer) => playBeepBase(freq, dauer);
    const surren = m => { if (window.vibriere) window.vibriere(m); };

    const gefunden = f => stand().funde.includes(f.id);
    const offeneFunde = raum => raum.funde.filter(f => !gefunden(f));
    // Fertig ist ein Raum, wenn alles gefunden ist, was nicht an die Nacht gebunden ist, und seine Aufgabe gelöst ist.
    const fertig = raum => !offeneFunde(raum).some(f => f.art !== 'nacht') && (!raum.aufgabe || stand().aufgaben.includes(raum.kapitel));
    // Bis hierhin ist die Basis zugänglich: der erste Raum, der noch nicht fertig ist.
    const grenze = () => {
        const liste = raeume(), i = stand().ende ? -1 : liste.findIndex(r => !fertig(r));
        return i < 0 ? liste.length - 1 : i;
    };
    const raumOffen = raum => raeume().indexOf(raum) <= grenze() || fertig(raum);
    let reise = null; // die laufende Aufzugfahrt; bis zur Ankunft ist der Agent in keinem Raum
    const agentHier = ort => !reise && mitBegleiter() && stand().platz === ort;
    // Die Aufgabe wartet, bis alles gefunden ist, was nicht an die Nacht gebunden ist.
    const aufgabeBereit = raum => raum.aufgabe && !offeneFunde(raum).some(f => f.art !== 'nacht');
    const erhellt = () => !!stand().ende;

    // Die Stockwerke wie in der eigenen Basis: Zentrale oben, darunter in der Reihenfolge, in der gebaut wurde. Die Abschnitte
    // der Geschichte (Funde, Aufgabe) liegen dagegen fest von oben nach unten, egal welcher Raum dort steht.
    function raeume() {
        const gebaut = (gameState.baseData || []).map(r => r.type === 'VAKUUM-SCHMIEDE' ? 'TEMPORAL TIME FORGE' : r.type);
        const platz = r => { const i = gebaut.indexOf(r.typ); return r.typ === 'ZENTRALE' ? -1 : i < 0 ? 999 : i; };
        const abschnitte = daten().raeume;
        return abschnitte.slice().sort((a, b) => platz(a) - platz(b)).map((zimmer, i) => {
            const a = abschnitte[i];
            return { id: zimmer.id, typ: zimmer.typ, satz: zimmer.satz + (a.zusatz ? ' ' + a.zusatz : ''), kapitel: a.id, funde: a.funde, aufgabe: a.aufgabe };
        });
    }

    // ---------- Gegenstände ---------- (gezeichnet auf 40 x 40)
    const papier = (strich) => '<path d="M9 6l20-2 4 27-21 4z" fill="#cbbd92" stroke="#6b5c38"/><path d="' + strich + '" stroke="#5a4a2a" stroke-width="1.4" fill="none"/>';
    const DINGE = {
        uhr: '<circle cx="20" cy="20" r="15" fill="#d8d0b4" stroke="#6a5a34" stroke-width="3"/><path d="M20 20l8 1M20 20l1 11" stroke="#222" stroke-width="2"/><path d="M11 9l6 12-3 9" stroke="#555" fill="none"/>',
        zettel: papier('M13 13l14-1M14 18l12-1M14 23l13-1M15 28l8-1'),
        karte: '<path d="M5 13l29-4 3 19-29 4z" fill="#b9a878" stroke="#5f5030"/><path d="M10 17l20-3M11 22l17-2M12 27l12-2" stroke="#4a3c20" stroke-width="1.3"/><circle cx="31" cy="14" r="2" fill="#7a2a20"/>',
        striche: '<g stroke="#e8f4e8" stroke-width="1.2" stroke-linecap="round" fill="none"><path d="M2.5 3l0.5 9M4.8 3.4l0.5 9M7.1 3l0.5 9M9.4 3.4l0.5 9M1.5 10.3L10.7 4.6M15.8 3l0 9M18.1 3.4l0 9M20.4 3l0 9M22.7 3.4l0 9M14.8 10.3L24 4.6M29.1 3l-0.4 9M31.4 3.4l-0.4 9M33.7 3l-0.4 9M36 3.4l-0.4 9M28.1 10.3L37.3 4.6M2.5 15.3l0.5 9M4.8 15.7l0.5 9M7.1 15.3l0.5 9M9.4 15.7l0.5 9M1.5 22.6L10.7 16.9M15.8 15.3l0 9M18.1 15.7l0 9M20.4 15.3l0 9M22.7 15.7l0 9M14.8 22.6L24 16.9M29.1 15.3l-0.4 9M31.4 15.7l-0.4 9M33.7 15.3l-0.4 9M36 15.7l-0.4 9M28.1 22.6L37.3 16.9M2.5 27.6l0.5 9M4.8 28l0.5 9M7.1 27.6l0.5 9M9.4 28l0.5 9M1.5 34.9L10.7 29.2M15.8 27.6l0 9M18.1 28l0 9M20.4 27.6l0 9M22.7 28l0 9M14.8 34.9L24 29.2M29.1 27.6l-0.4 9"/></g>',
        decke: '<path d="M2 30q8-12 20-8t16 6v7H2z" fill="#5c3a34" stroke="#2c1a18"/><path d="M5 25q6-9 13-3-4 7-13 3z" fill="#b9b2a0" stroke="#6a6458"/><path d="M12 33l22-3" stroke="#8a5a50"/>',
        schirm: '<rect x="4" y="7" width="32" height="24" rx="2" fill="#0a140c" stroke="#5a6a5a" stroke-width="2"/><path d="M8 13h18M8 18h24M8 23h12" stroke="#5be07a" stroke-width="1.8"/><path d="M14 31h12l2 5H12z" fill="#333a33"/>',
        spule: '<path d="M10 34h20M14 34V8M26 34V8" stroke="#555" stroke-width="3" fill="none"/><path d="M11 11h18M11 16h18M11 21h18M11 26h18M11 31h18" stroke="#c87a30" stroke-width="3"/><circle cx="20" cy="6" r="4" fill="#8a9aa0"/>',
        hebel: '<rect x="6" y="14" width="28" height="22" rx="2" fill="#3a3f36" stroke="#181a16"/><path d="M20 26L30 7" stroke="#9aa" stroke-width="4"/><circle cx="31" cy="6" r="4" fill="#a23a2a"/><path d="M8 20l20 6" stroke="#c9ced0" stroke-width="3"/><circle cx="29" cy="26" r="3.5" fill="none" stroke="#c9ced0" stroke-width="2"/>',
        vitrine: '<path d="M7 28V10q13-8 26 0v18z" fill="rgba(160,210,220,0.18)" stroke="#8ab" stroke-width="1.5"/><path d="M14 28q6-14 12 0z" fill="#b59a4a"/><rect x="4" y="28" width="32" height="8" fill="#4a3a28" stroke="#22180e"/><path d="M12 9l7 11-4 7" stroke="#cde" fill="none"/>',
        spuren: '<g fill="#d8cfa8" opacity="0.9"><ellipse cx="11" cy="28" rx="4" ry="7" transform="rotate(20 11 28)"/><circle cx="14" cy="18" r="2.5"/><ellipse cx="28" cy="18" rx="4" ry="7" transform="rotate(25 28 18)"/><circle cx="32" cy="8" r="2.5"/></g>',
        liste: '<rect x="8" y="5" width="24" height="31" rx="2" fill="#6a5230" stroke="#2c2010"/><rect x="11" y="9" width="18" height="24" fill="#d8cfae"/><path d="M13 13l2 2 3-4M13 19l2 2 3-4M13 25l2 2 3-4M20 14h7M20 20h7M20 26h7" stroke="#3a4a2a" stroke-width="1.3" fill="none"/><rect x="15" y="3" width="10" height="5" fill="#999"/>',
        kreide: '<rect x="2" y="7" width="36" height="26" fill="#142018" stroke="#6a5230" stroke-width="3"/><path d="M7 14h10M20 14h5M7 20h7M17 19l4 4M21 19l-4 4M26 20h7" stroke="#e6ecdc" stroke-width="1.4" fill="none"/><ellipse cx="20" cy="27" rx="12" ry="4" fill="none" stroke="#e6ecdc"/>',
        schild: '<path d="M14 8l6-5 6 5" stroke="#888" fill="none"/><rect x="4" y="9" width="32" height="15" rx="2" fill="#8a7a4a" stroke="#3a3018"/><path d="M9 15h22M12 20h16" stroke="#241c08" stroke-width="2"/>',
        kissen: '<path d="M5 24q2-13 15-10t15 10q-3 10-15 8T5 24z" fill="#d6cfbc" stroke="#7a7260"/><ellipse cx="20" cy="23" rx="8" ry="4" fill="#b4ab94"/><path d="M8 34h26" stroke="#e8b860" stroke-width="2" opacity="0.6"/>',
        kalender: '<rect x="7" y="8" width="26" height="28" fill="#ded6ba" stroke="#5a4a30"/><rect x="7" y="8" width="26" height="7" fill="#7a3428"/><path d="M11 19l4 4M15 19l-4 4M18 19l4 4M22 19l-4 4M25 19l4 4M29 19l-4 4M11 27l4 4M15 27l-4 4M18 27l4 4M22 27l-4 4" stroke="#2a2a2a" stroke-width="1.3"/>',
        stiefel: '<g fill="#4a3a26" stroke="#1c1408"><path d="M7 8h9v19h5q3 1 3 7H7z"/><path d="M22 10h9v19h5q2 1 2 5H22z"/></g><path d="M7 31h17M22 31h16" stroke="#7fe8d8" stroke-width="1.2" opacity="0.7"/>',
        kuchen: '<path d="M7 22h26v12H7z" fill="#8a5a40" stroke="#3a2014"/><path d="M7 22q3 5 6.5 0t6.5 0 6.5 0 6.5 0v-3H7z" fill="#e8dcc4"/><rect x="18" y="9" width="4" height="11" fill="#c8d8e8"/><path d="M20 9V5" stroke="#444"/><path d="M5 36h30" stroke="#9cc" stroke-width="2"/>',
        glas: '<path d="M11 13h18v22q-9 4-18 0z" fill="rgba(170,210,200,0.22)" stroke="#9ab"/><rect x="12" y="7" width="16" height="6" fill="#8a6a30"/><g fill="#c8a850"><circle cx="16" cy="30" r="2.5"/><circle cx="23" cy="32" r="2.5"/><circle cx="21" cy="26" r="2.5"/><circle cx="26" cy="27" r="2"/></g><rect x="14" y="17" width="12" height="7" fill="#d8cfae"/>',
        band: '<rect x="3" y="10" width="34" height="23" rx="2" fill="#3a332a" stroke="#14100a"/><g fill="#1a1712" stroke="#a89a78" stroke-width="1.5"><circle cx="13" cy="21" r="7"/><circle cx="28" cy="21" r="7"/></g><g fill="#a89a78"><circle cx="13" cy="21" r="2"/><circle cx="28" cy="21" r="2"/></g><circle cx="33" cy="30" r="1.6" fill="#f55"/>',
        protokoll: '<path d="M8 4h20v26q-4 6-12 4t-8 4z" fill="#d8d2bc" stroke="#6a6450"/><path d="M11 10h14M11 15h11M11 20h14M11 25h8" stroke="#2a3a2a" stroke-width="1.3"/><circle cx="31" cy="30" r="5" fill="#555"/>',
        plan: '<path d="M4 9l31-3 2 26-31 3z" fill="#1c3350" stroke="#8ab"/><path d="M9 14h12v9H9zM21 18h9v11M13 23v6h12" stroke="#bfe0ff" stroke-width="1.2" fill="none"/>',
        led: '<rect x="8" y="12" width="24" height="24" rx="2" fill="#20251f" stroke="#4a554a"/><path d="M12 28h16M12 32h16" stroke="#333d33" stroke-width="2"/><circle cx="20" cy="20" r="7" fill="#39ff88" opacity="0.3"/><circle cx="20" cy="20" r="3.5" fill="#aaffc8"/>',
        funk: '<rect x="6" y="17" width="28" height="19" rx="2" fill="#3a4236" stroke="#14180f"/><path d="M28 17L34 3" stroke="#999" stroke-width="2"/><circle cx="14" cy="26" r="5" fill="#14180f" stroke="#778"/><path d="M22 23h9M22 27h9M22 31h9" stroke="#8a9a80"/>',
        riss: '<path d="M21 2l-5 11 6 7-7 9 4 9" stroke="#cfa0ff" stroke-width="5" fill="none" opacity="0.35"/><path d="M21 2l-5 11 6 7-7 9 4 9" stroke="#f4eaff" stroke-width="1.5" fill="none"/>',
        streifen: '<path d="M2 16h30q6 0 6 6t-6 6H2z" fill="#d8d2bc" stroke="#6a6450"/><path d="M5 22h7l2-6 3 12 2-6h12" stroke="#a02a20" stroke-width="1.4" fill="none"/>',
        buch: '<path d="M6 8q8-4 14 1 6-5 14-1v25q-8-4-14 1-6-5-14-1z" fill="#d8cfae" stroke="#4a3a20" stroke-width="1.5"/><path d="M20 9v25M9 14l8 1M9 19l8 1M23 15l8-1M23 20l8-1M23 25l5-1" stroke="#5a4a2a"/>',
        hand: '<path d="M13 34q-6-8-6-14 3-2 5 4V9q3-2 4 1v10V6q3-2 4 0v14V8q3-2 4 1v12l1-7q3-1 4 1l-2 12q-2 8-7 7z" fill="#0a0706" stroke="#c86a30" stroke-width="1.5"/>',
        arm: '<path d="M8 36h14M15 36V24l12-12 7 5" stroke="#8a8f94" stroke-width="4" fill="none"/><circle cx="15" cy="24" r="3" fill="#c8a040"/><circle cx="27" cy="12" r="3" fill="#c8a040"/><path d="M33 16l4 1M33 18l1 5" stroke="#ccc" stroke-width="2"/>',
        kurbel: '<path d="M4 9l31-3 2 26-31 3z" fill="#cbbd92" stroke="#6b5c38"/><g stroke="#4a3a20" fill="none"><circle cx="16" cy="20" r="7"/><circle cx="16" cy="20" r="2"/><circle cx="28" cy="24" r="4"/><path d="M16 20l10-10h5M16 13v14M9 20h14"/></g>',
        orden: '<path d="M10 6l8 14M24 6l-8 14" stroke="#7a3428" stroke-width="5"/><circle cx="17" cy="26" r="8" fill="#a8883a" stroke="#4a3810" stroke-width="2"/><circle cx="17" cy="26" r="3" fill="none" stroke="#4a3810"/><rect x="23" y="29" width="15" height="7" fill="#8a7a4a" stroke="#3a3018"/><path d="M26 33h9" stroke="#241c08"/>',
        generator: '<rect x="5" y="18" width="30" height="18" rx="2" fill="#5a4a36" stroke="#22180c"/><circle cx="13" cy="27" r="6" fill="#20242a" stroke="#99a"/><path d="M13 22v10M8 27h10" stroke="#99a"/><path d="M22 18q2-12 6 0t6-8" stroke="#aaa" stroke-width="2" fill="none"/><circle cx="29" cy="27" r="3.5" fill="#ffb347"/>',
        asche: '<path d="M5 24h30l-4 9H9z" fill="#6a6e72" stroke="#2a2c2e"/><ellipse cx="20" cy="24" rx="15" ry="5" fill="#3a3632"/><path d="M13 24l12-3M16 21l11 4" stroke="#1a1410" stroke-width="3"/><circle cx="19" cy="23" r="2" fill="#ff7a30"/><g fill="#8a8a7a"><circle cx="4" cy="35" r="3"/><circle cx="36" cy="35" r="3"/><circle cx="20" cy="37" r="3"/></g>',
        tafel: '<rect x="7" y="4" width="26" height="32" rx="2" fill="#3a2f12" stroke="#8a6a20" stroke-width="2"/><path d="M12 11h16M12 17h16M12 23h16M12 29h11" stroke="#b8963a" stroke-width="1.6"/><path d="M7 4l12 16-12 8z" fill="#000" opacity="0.45"/>',
        logbuch: '<path d="M7 7h26v28H7z" fill="#4a2a22" stroke="#1c0c08"/><path d="M11 7v28" stroke="#1c0c08" stroke-width="2"/><rect x="15" y="12" width="14" height="8" fill="#cbbd92"/><path d="M17 16h10" stroke="#3a2a10"/><path d="M26 7l7 0v9z" fill="#111"/>',
        schatten: '<g fill="#000" opacity="0.92"><circle cx="20" cy="9" r="6"/><path d="M11 17h18l4 14-5 1-2-8v14h-12V24l-2 8-5-1z"/></g><path d="M4 6l8 8-3 2 7 7M36 8l-8 7 3 3-6 6" stroke="#9fd6ff" stroke-width="1.2" fill="none" opacity="0.8"/>',
        projektor: '<path d="M11 36h18l-3-9H14z" fill="#2a3038" stroke="#667"/><path d="M14 27L5 6h30l-9 21z" fill="rgba(160,120,255,0.22)"/><path d="M12 14h5M19 14h5M26 14h5" stroke="#cfb0ff" stroke-width="2.5"/><rect x="24" y="24" width="12" height="10" fill="#e8d860" transform="rotate(8 30 29)"/>',
        prothese: '<g stroke="#2a2e32" fill="#a8b0b6"><path d="M4 26h12v9H4z"/><path d="M16 25l9-3 3 4-7 5h-5z"/><path d="M25 21l8-5 2 3-7 6zM27 27l10-2v4l-9 2zM23 32l8 4-3 3-8-6z"/></g><g fill="#444"><circle cx="17" cy="29" r="2"/><circle cx="26" cy="24" r="1.6"/></g>',
        maschine: '<circle cx="20" cy="20" r="15" fill="#0d0f18" stroke="#6a70a8" stroke-width="3"/><circle cx="20" cy="20" r="9" fill="none" stroke="#4a5080" stroke-width="2" stroke-dasharray="6 4"/><g fill="#b09050"><circle cx="18" cy="21" r="2"/><circle cx="22" cy="18" r="1.6"/><circle cx="22" cy="23" r="1.4"/></g>',
        holo: '<ellipse cx="20" cy="35" rx="13" ry="3" fill="#2a3038"/><path d="M9 33L4 5h32l-5 28z" fill="rgba(110,230,255,0.14)"/><g stroke="#9feaff" fill="none" stroke-width="1.5"><circle cx="20" cy="14" r="7"/><path d="M10 30q10-14 20 0M8 10h24M8 18h24M8 26h24" opacity="0.6"/></g>',
        ritz: '<g stroke="#d8d0b0" stroke-width="1.3" fill="none"><path d="M5 12h30M7 19h28M4 26h31M8 33h26" stroke-dasharray="5 2 9 2 3 2"/></g><path d="M30 4l8 8-4 4-8-8z" fill="#888"/>',
        lampe: '<circle cx="20" cy="17" r="15" fill="#ffb347" opacity="0.28"/><path d="M13 10h14l4 14H9z" fill="#ffd27a" stroke="#8a6a30"/><path d="M20 24v10M12 35h16" stroke="#8a6a30" stroke-width="3"/><path d="M27 34l8-4v-5" stroke="#aaa" stroke-width="2" fill="none"/>',
        person: '<g fill="#4a3a20"><path d="M7 20h4v18H7zM7 29h24v4H7zM27 33h4v5h-4z"/></g><circle cx="21" cy="8" r="6" fill="#c9b36a"/><path d="M14 15h13l2 14H16l-3-8z" fill="#8a7430"/><path d="M19 29h13v8h-5v-4h-8z" fill="#6a5a26"/><path d="M17 5q4-5 9 0" stroke="#eee" stroke-width="2" fill="none"/>',
        tagebuch: '<path d="M8 9h22v27H8z" fill="#5a4426" stroke="#241808"/><path d="M30 11l3 2v25l-3-2z" fill="#cbbd92"/><path d="M13 17h12M13 22h9" stroke="#e8c860" stroke-width="1.6"/><path d="M22 9v15l3-3 3 3V9z" fill="#8a2a20"/>'
    };
    Object.assign(DINGE, {
        maske: '<ellipse cx="20" cy="34" rx="16" ry="4" fill="#b8963a"/><path d="M11 12q9-9 18 0l-2 14q-7 9-14 0z" fill="#c9a84a" stroke="#6a5418"/><path d="M15 18h4M22 18h4M17 27h7" stroke="#3a2a08" stroke-width="2"/>',
        zaehler: '<rect x="5" y="10" width="30" height="21" rx="2" fill="#454a42" stroke="#1c1f19"/><rect x="9" y="14" width="22" height="9" fill="#d8d2bc"/><path d="M14 14v9M20 14v9M25 14v9" stroke="#555"/><circle cx="12" cy="27" r="1.6" fill="#a23a2a"/><path d="M20 31v7" stroke="#222" stroke-width="2"/>'
    });
    const dingBild = name => '<svg viewBox="0 0 40 40">' + (DINGE[name] || DINGE.zettel) + '</svg>';

    // Gerümpel zur Tarnung: sieht nach Fund aus, ist aber keiner.
    const KRAM = {
        tasse: '<path d="M11 16h16v18H11z" fill="#c9c2a8" stroke="#5a5238"/><path d="M27 19q8 2 0 11" fill="none" stroke="#c9c2a8" stroke-width="3"/><path d="M13 16l3 7-2 5" stroke="#444" fill="none"/>',
        flasche: '<path d="M16 6h8v8l4 6v16H12V20l4-6z" fill="#4a6a52" stroke="#22361f"/><rect x="14" y="24" width="12" height="7" fill="#c9c2a8"/>',
        zahnrad: '<circle cx="20" cy="24" r="10" fill="#7a7466" stroke="#2c2a22" stroke-width="5" stroke-dasharray="4 3"/><circle cx="20" cy="24" r="3" fill="#1a1812"/>',
        rolle: '<g fill="none" stroke="#2a2a2a" stroke-width="3"><ellipse cx="19" cy="27" rx="13" ry="8"/><ellipse cx="20" cy="26" rx="9" ry="5"/><path d="M31 29q8 6-3 8"/></g>',
        buecher: '<path d="M7 29h26v7H7z" fill="#6a3a2a"/><path d="M10 22h23v7H10z" fill="#3a5060"/><path d="M8 16l22-2 1 7-22 2z" fill="#6a6238"/><path d="M11 29v7M14 22v7" stroke="#d8cfae"/>',
        dose: '<path d="M12 16h17v18H12z" fill="#8a8f92" stroke="#43474a"/><ellipse cx="20.5" cy="16" rx="8.5" ry="3" fill="#a8adb0"/><path d="M12 22h17v7H12z" fill="#8a5a3a"/>',
        handschuh: '<path d="M10 34V19q3-3 5 1V11q3-3 4 0v8V9q3-3 4 0v10-7q3-3 4 0v12l3-4q4-1 3 3l-6 13z" fill="#7a6a50" stroke="#3a3020"/>',
        brett: '<path d="M3 30l32-8 3 6-32 9z" fill="#6a4a2a" stroke="#2c1c0c"/><circle cx="10" cy="31" r="1.4" fill="#999"/><circle cx="31" cy="26" r="1.4" fill="#999"/>',
        blatt: '<path d="M9 7l21-1 2 24-6 5-16-1z" fill="#c4bb98" stroke="#6b5c38"/><path d="M26 35l1-6 5 1" fill="#9a9170"/>'
    };
    const kramBild = name => '<svg viewBox="0 0 40 40">' + KRAM[name] + '</svg>';

    const WAND_PLAETZE = [[22, 22], [36, 14], [50, 29], [64, 16], [78, 27], [30, 42], [71, 45], [12, 33], [88, 40], [43, 47], [57, 46], [86, 16]];
    const BODEN_PLAETZE = [[25, 86], [37, 92], [49, 82], [61, 93], [73, 84], [89, 89], [43, 70], [68, 70], [91, 70], [31, 73], [55, 62]];
    const mischen = (liste, saat) => liste.map((x, i) => [zahl(saat, i + 1), x]).sort((a, b) => a[0] - b[0]).map(e => e[1]);
    const PAPIER = ['karte', 'zettel', 'plan', 'liste', 'protokoll', 'kalender', 'tafel', 'kurbel', 'striche', 'kreide', 'riss', 'schatten'];

    // Wo ein Möbelstück auf dem Bildschirm liegt (mit allem, was dazugehört), bezogen auf die Szene.
    function umriss(ding, rahmen) {
        const flaeche = k => k.width * k.height, grenze = rahmen.width * rahmen.height * 0.3;
        const teile = [ding, ...ding.querySelectorAll('*')].map(n => n.getBoundingClientRect()).filter(k => k.width && k.height && flaeche(k) <= grenze);
        if (!teile.length) return null;
        const l = Math.max(rahmen.left, Math.min(...teile.map(k => k.left))), o = Math.max(rahmen.top, Math.min(...teile.map(k => k.top)));
        const r = Math.min(rahmen.right, Math.max(...teile.map(k => k.right))), u = Math.min(rahmen.bottom, Math.max(...teile.map(k => k.bottom)));
        if (r - l < 6 || u - o < 6) return null;
        const breite = Math.max(30, r - l), hoehe = Math.max(30, u - o); // Schmales braucht Platz für den Finger
        return { x: (l + r - breite) / 2 - rahmen.left, y: (o + u - hoehe) / 2 - rahmen.top, w: breite, h: hoehe };
    }
    // Verteilt die Funde eines Abschnitts in einem Raum: in Möbeln, an die Wand, auf den Boden. Immer gleich, solange
    // sich die Einrichtung nicht ändert. Fehlen Möbel, liegt der Fund offen (aber unauffällig) im Raum.
    function verteile(raum, szene, innen) {
        const rahmen = szene.getBoundingClientRect(), B = rahmen.width, H = rahmen.height;
        const moebel = [...innen.querySelectorAll(':scope > .fixed-item')].map(d => umriss(d, rahmen)).filter(Boolean);
        const mitte = r => [r.x + r.w / 2, r.y + r.h / 2];
        const drin = (x, y, r, rand) => x >= r.x - rand && x <= r.x + r.w + rand && y >= r.y - rand && y <= r.y + r.h + rand;
        // Nichts, was den halben Raum füllt, und nichts ganz links unten.
        const frei = moebel.filter(r => r.w * r.h <= B * H * 0.3 && !(r.x + r.w / 2 < 75 && r.y + r.h / 2 > H - 105));
        const versteckt = [], offen = [], belegt = [];
        raum.funde.forEach(f => {
            if (f.versteck !== 'm') return offen.push(f);
            const platz = mischen(frei, f.id + raum.typ).find(r => !belegt.some(x => drin(...mitte(r), x, 0) || drin(...mitte(x), r, 0)));
            if (!platz) return offen.push(f);
            belegt.push(platz);
            versteckt.push({ f, r: platz });
        });
        const punkte = [];
        const suche = wand => {
            const liste = mischen(wand ? WAND_PLAETZE : BODEN_PLAETZE, raum.typ + (wand ? 'w' : 'b'));
            const passt = (p, streng) => {
                const x = p[0] * B / 100, y = p[1] * H / 100;
                return !punkte.some(q => Math.hypot(q[0] - x, q[1] - y) < (streng ? 40 : 24)) && !(streng && belegt.some(r => drin(x, y, r, 12)));
            };
            const p = liste.find(p => passt(p, true)) || liste.find(p => passt(p, false)) || liste[0];
            punkte.push([p[0] * B / 100, p[1] * H / 100]);
            return p;
        };
        const liegt = offen.map(f => ({ f, wand: f.versteck === 'w' || (f.versteck === 'm' && PAPIER.includes(f.ding)) })).map(e => Object.assign(e, { p: suche(e.wand) }));
        const kram = mischen(Object.keys(KRAM).filter(k => k !== 'blatt'), raum.typ).slice(0, 3).map(name => ({ name, p: suche(false) }));
        kram.push({ name: 'blatt', p: suche(true) });
        return { moebel, versteckt, liegt, kram, drin };
    }

    // ---------- Räume mit den eigenen Möbeln, vermodert ----------
    const WAENDE = '<div class="r-ceiling"></div><div class="r-left"></div><div class="r-right"></div><div class="r-back"></div><div class="r-floor"><div class="r-floor-grid"></div></div>';
    const zahl = (name, i) => { let h = i * 31; for (let n = 0; n < name.length; n++) h = (h * 33 + name.charCodeAt(n)) % 100003; return h; };
    function verfallBild(typ) {
        const risse = '<path d="M64 28l14 34-9 20 17 30-6 22M268 24l-10 30 18 26-8 40M180 178l8-30-14-22M44 120l26 12 6 20" stroke="#04050a" stroke-width="1.6" fill="none"/>';
        const moos = '<g fill="#3c5a2c" opacity="0.55"><path d="M0 250v-48q16 4 14 22q24-2 20 26zM340 250v-62q-18 4-14 24q-22 4-12 38zM286 30v30q-14 0-10-14q-18-4-8-16zM96 30q8 22 22 4v-4zM120 250q14-18 34 0z"/></g>';
        const netze = '<g stroke="#c8ccc0" stroke-width="0.7" fill="none" opacity="0.35"><path d="M0 0l52 52M0 0l18 66M0 0l68 16M10 37q12 2 27-9M16 57q20 0 41-30M340 0l-48 44M340 0l-14 62M340 0l-66 12M328 33q-12 4-28-9M322 54q-22-4-42-28"/></g>';
        const schutt = '<g fill="#1d1a12" stroke="#0a0906"><path d="M14 246l20-18 16 8 12-6 8 16zM256 248l12-20 22 6 10-10 24 24z"/><path d="M150 244l52-10 4 7-52 11z" fill="#2a2114"/></g>';
        const kabel = '<path d="M150 0q6 40 28 46t26 34" stroke="#0d0d0d" stroke-width="3" fill="none"/>';
        const gespiegelt = zahl(typ, 1) % 2 ? ' transform="translate(340 0) scale(-1 1)"' : '';
        return '<svg viewBox="0 0 340 250" preserveAspectRatio="none"><g' + gespiegelt + '>' + risse + moos + netze + schutt + (zahl(typ, 2) % 3 ? kabel : '') + '</g></svg>';
    }
    // box muss schon im Dokument hängen und eine eigene id haben.
    function moebliere(box, typ) {
        const alt = window._roomAreaTargetId;
        window._roomAreaTargetId = box.id;
        try {
            window.reloadFurniture(typ);
            if (typ === 'ARTEFAKT-ARCHIV' && typeof placeArtifactsInShelves === 'function') placeArtifactsInShelves();
        } catch (e) { console.error('Kehrseite: Möbel für ' + typ, e); }
        window._roomAreaTargetId = alt || 'room-area';
        // Die Basis hält jeden Kasten außer 'room-area' für die Vorschau und würde den großen Impuls-Raum auf
        // Vorschaugröße schrumpfen. Deshalb die passende Klasse selbst setzen; in der Ruine blitzt nichts.
        const gross = !box.classList.contains('bunker-room-preview');
        if (gross && box.classList.contains('emp-active-scaled')) box.classList.replace('emp-active-scaled', 'emp-active');
        if (!erhellt()) box.classList.remove('emp-active', 'emp-active-scaled');
        if (erhellt()) return;
        // Alles steht ein wenig schief.
        box.querySelectorAll(':scope > .fixed-item').forEach((ding, i) => {
            const z = zahl(typ, i) % 11 - 5;
            ding.style.rotate = (ding.offsetWidth > 150 ? z / 4 : z) + 'deg';
            ding.style.translate = '0 ' + Math.abs(z) % 4 + 'px';
        });
        const deko = el('div', 'ks-deko');
        deko.innerHTML = verfallBild(typ);
        box.appendChild(deko);
    }

    // Der eigene Starter-Agent: Figur mit Level-Schild wie in der Basis. Zu sehen in der Übersicht und groß vor dem Tor, nicht in den Räumen.
    const figurTeile = () => '<div class="bunker-agent-level">★ Lvl ' + ((starter() || {}).level || 1) + '</div><div class="bunker-figure"></div>';
    const begleiterFigur = () => mitBegleiter() ? '<div class="ks-begleiter bunker-agent-starter">' + figurTeile() + '</div>' : '';
    // In den verkleinerten Stockwerken liegt er in einer eigenen Ebene mit demselben Maßstab wie in der Basis.
    const vorschauFigur = () => '<div class="bunker-room-preview ks-figuren"><div class="bunker-agent-figure bunker-agent-starter ks-agent">' + figurTeile() + '</div></div>';

    // Dasselbe Menü wie in der Basis; "Agent zuweisen" wählt ihn hier für den Aufzug aus.
    function agentMenue(zuweisen) {
        const a = starter();
        if (!a || typeof window.showAgentInfoPopup !== 'function') return;
        ton(1200, 0.05);
        window.showAgentInfoPopup(a.id);
        const menue = document.getElementById('agent-info-popup'), knopfZu = document.getElementById('agent-info-assign-btn');
        if (!menue || !knopfZu) return;
        menue.style.zIndex = '61000';
        knopfZu.onclick = () => { window.closeAgentInfoPopup(); zuweisen(); };
    }

    function torBild(heil) {
        return '<svg viewBox="0 0 340 250" preserveAspectRatio="xMidYMid slice"><rect width="340" height="250" fill="' + (heil ? '#2a2618' : '#101109') + '"/>'
            + '<path d="M0 214h340v36H0z" fill="#1a1812"/>'
            + '<path d="M98 214V92q72-96 144 0v122z" fill="#07090a" stroke="#454b44" stroke-width="7"/>'
            + '<path d="M108 214V97q62-80 124 0v117z" fill="#17130e"/>'
            + '<g stroke="#08070a" stroke-width="3" fill="none"><path d="M128 74v140M150 52v162M190 52v162M212 74v140"/></g>'
            + '<path d="M170 42l-4 62 8 48-6 62" stroke="#000" stroke-width="5" fill="none"/><path d="M170 84l-2 44 4 40" stroke="#39ff88" stroke-width="1.6" fill="none" opacity="0.8"/>'
            + '<g fill="#2a2e2a"><path d="M108 108l54 3v10l-54-3zM181 118l51-10v10l-51 11zM108 170h124v10H108z"/></g>'
            + '<g fill="none" stroke="#6a6050" stroke-width="3"><circle cx="156" cy="142" r="7"/><circle cx="186" cy="147" r="7"/></g>'
            + (heil ? '' : verfallBild('tor').replace(/^<svg[^>]*>|<\/svg>$/g, ''))
            + '</svg>';
    }

    const stil = el('style');
    stil.textContent = `
        #kehrseite { position:fixed; inset:0; z-index:60000; display:none; flex-direction:column; background:#060705; color:#b9c2a8; font-family:monospace; overflow:hidden; }
        #kehrseite .ks-menue-knopf { width:28px; height:34px; flex-shrink:0; margin:0; padding:4px; border:0; background:none; box-shadow:none; color:#c7d6ae; cursor:pointer; }
        #kehrseite .ks-menue-knopf svg { display:block; width:20px; height:20px; }
        #kehrseite .ks-menue { position:absolute; inset:0; z-index:50; display:flex; align-items:center; justify-content:center; background:rgba(2,3,1,0.85); }
        #kehrseite .ks-menue .ks-karte { width:min(86%, 320px); display:flex; flex-direction:column; gap:10px; }
        #kehrseite .ks-kopf { display:flex; align-items:center; gap:8px; padding:10px 12px calc(8px); border-bottom:1px solid #2a3022; }
        #kehrseite .ks-titel { flex:1; font-family:Orbitron, monospace; font-size:14px; letter-spacing:4px; color:#c7d6ae; text-shadow:0 0 10px rgba(160,200,120,0.5); }
        #kehrseite .ks-strom { display:flex; gap:2px; align-items:center; }
        #kehrseite .ks-strom i { width:4px; height:14px; background:#23271c; }
        #kehrseite .ks-strom i.an { background:#e8c860; box-shadow:0 0 5px #e8c860; }
        #kehrseite .ks-strom b { margin-left:5px; font-size:11px; color:#e8c860; }
        #kehrseite .ks-zu { width:34px; height:34px; margin:0; padding:0; border:0; background:none; box-shadow:none; color:#7a8468; font-size:17px; cursor:pointer; }
        #kehrseite .ks-mitte { flex:1; overflow-y:auto; padding:10px 10px 24px; }
        #kehrseite .ks-spalte { max-width:480px; margin:0 auto; display:flex; flex-direction:column; gap:8px; }
        #kehrseite .ks-knopf { display:block; box-sizing:border-box; width:100%; margin:0; padding:12px; border:1px solid #56613f; border-radius:4px; background:#10130c; box-shadow:none; color:#c7d6ae; font-family:monospace; font-size:13px; text-transform:none; text-align:center; cursor:pointer; }
        #kehrseite .ks-knopf.leise { border-color:#2a3022; color:#707a5e; }
        #kehrseite .ks-knopf.warm { border-color:#e8c860; color:#ffe9a8; box-shadow:0 0 12px rgba(232,200,96,0.35); }
        #kehrseite .ks-knopf:disabled { opacity:0.4; cursor:default; }
        #kehrseite .ks-etage { display:flex; gap:10px; align-items:stretch; height:128px; padding:4px; box-sizing:border-box; border:0; border-bottom:2px solid #262c1d; background:#0b0d08; cursor:pointer; content-visibility:auto; contain-intrinsic-size:auto 128px; flex-shrink:0; }
        #kehrseite .ks-etage.zu { cursor:default; opacity:0.55; }
        #kehrseite .ks-etage.neu { box-shadow:inset 0 0 0 1px #e8c860, inset 0 0 14px rgba(232,200,96,0.35); }
        #kehrseite .ks-bunker { position:relative; display:flex; flex-shrink:0; }
        #kehrseite .ks-stockwerke { flex:1; min-width:0; display:flex; flex-direction:column; }
        #kehrseite .ks-schacht { position:relative; width:54px; flex-shrink:0; background:linear-gradient(90deg, #030302, #0f0f0a 50%, #030302); border-right:2px solid #3a422c; box-shadow:inset 0 0 20px rgba(0,0,0,0.9); }
        #kehrseite .ks-gleis { position:absolute; top:0; bottom:0; left:22px; width:10px; background:repeating-linear-gradient(180deg, #3a2f1f 0, #3a2f1f 3px, transparent 3px, transparent 14px); border-left:1px solid #2a2418; border-right:1px solid #2a2418; }
        #kehrseite .ks-aufzug { position:absolute; left:2px; top:8px; width:50px; height:104px; box-sizing:border-box; overflow:hidden; cursor:pointer; z-index:5; border:2px solid #56613f; border-radius:4px; background:radial-gradient(circle at 20% 80%, rgba(120,60,20,0.55), transparent 45%), radial-gradient(circle at 85% 30%, rgba(70,100,40,0.5), transparent 40%), linear-gradient(180deg, #23261a, #14140d 55%, #0a0906); box-shadow:0 0 8px rgba(120,150,80,0.25), inset 0 0 12px #000; }
        #kehrseite .ks-aufzug::before { content:''; position:absolute; top:18px; left:7px; right:7px; height:46px; border:1px solid #3a422c; background:linear-gradient(115deg, rgba(150,170,110,0.14) 48%, #000 49%, #000 51%, rgba(150,170,110,0.06) 52%); }
        #kehrseite .ks-aufzug::after { content:''; position:absolute; top:0; right:0; width:26px; height:26px; background:linear-gradient(45deg, transparent 49%, rgba(200,204,192,0.35) 50%, transparent 52%), linear-gradient(20deg, transparent 49%, rgba(200,204,192,0.25) 50%, transparent 52%), linear-gradient(68deg, transparent 49%, rgba(200,204,192,0.25) 50%, transparent 52%); }
        #kehrseite .ks-lampe { position:absolute; top:5px; left:19px; width:8px; height:8px; border-radius:50%; background:#2c2c22; }
        #kehrseite .ks-aufzug.an .ks-lampe { background:#e8c860; box-shadow:0 0 9px #e8c860; animation:ks-flackern 5s infinite; }
        @keyframes ks-flackern { 0%, 71%, 77%, 100% { opacity:1; } 73% { opacity:0.2; } 75% { opacity:0.8; } 76% { opacity:0.1; } }
        #kehrseite .ks-aufzug.tot { filter:brightness(0.5); cursor:default; }
        #kehrseite .ks-etage.raetsel .ks-info em { color:#e8c860; }
        #kehrseite .ks-klein { position:relative; width:160px; flex-shrink:0; border-radius:4px; overflow:hidden; background:#090a07; pointer-events:none; }
        #kehrseite .ks-etage.zu .ks-klein { filter:brightness(0.2); }
        #kehrseite .ks-etage .ks-info { flex:1; }
        #kehrseite .ks-tor .ks-klein > svg { display:block; width:100%; height:100%; }
        #kehrseite .ks-info { display:flex; flex-direction:column; justify-content:center; gap:4px; min-width:0; font-size:11px; color:#7a8468; }
        #kehrseite .ks-info b { font-family:Orbitron, monospace; font-size:11px; letter-spacing:1px; color:#c7d6ae; overflow-wrap:anywhere; }
        #kehrseite .ks-info em { font-style:normal; }
        #kehrseite .ks-satz { margin:0; text-align:center; font-size:12px; line-height:1.6; color:#8c9678; }
        #kehrseite .ks-szene { position:relative; width:100%; max-width:420px; height:250px; flex-shrink:0; margin:0 auto; border:1px solid #2a3022; border-radius:6px; overflow:hidden; background:#090a07; }
        #kehrseite .ks-raum { border:0; border-radius:0; }
        #kehrseite .ks-szene > .ks-raum { position:absolute; inset:0; height:100%; margin:0; }
        #kehrseite .ks-raum > * { pointer-events:none; }
        #kehrseite .ks-raum:not(.heil) .r-back { background:#10120c; border-color:#242a1c; }
        #kehrseite .ks-raum:not(.heil) .r-floor { background:#19170f; }
        #kehrseite .ks-raum:not(.heil) .r-left, #kehrseite .ks-raum:not(.heil) .r-right { background:#0c0d08; }
        #kehrseite .ks-raum:not(.heil) .r-floor-grid { opacity:0.18; filter:sepia(1); }
        #kehrseite .ks-szene .ks-raum:not(.heil) > .fixed-item { filter:sepia(0.75) saturate(0.55) brightness(0.68) contrast(1.05) !important; }
        #kehrseite .ks-klein .ks-raum:not(.heil) { filter:sepia(0.7) saturate(0.6) brightness(0.85); }
        #kehrseite .ks-klein .ks-raum:not(.heil) > .fixed-item { filter:none !important; box-shadow:none !important; }
        #kehrseite .ks-raum:not(.heil) .fixed-item, #kehrseite .ks-raum:not(.heil) .fixed-item *, #kehrseite .ks-raum:not(.heil) .fixed-item::before, #kehrseite .ks-raum:not(.heil) .fixed-item::after, #kehrseite .ks-raum:not(.heil) .fixed-item *::before, #kehrseite .ks-raum:not(.heil) .fixed-item *::after { animation:none !important; }
        #kehrseite .ks-deko { position:absolute; inset:0; z-index:15; pointer-events:none; }
        #kehrseite .ks-deko svg { display:block; width:100%; height:100%; }
        #kehrseite .ks-dunkel { position:absolute; inset:0; z-index:20; background:radial-gradient(circle at 50% 30%, rgba(0,4,10,0.6), rgba(0,0,4,0.88)); transition:opacity 0.6s; pointer-events:none; }
        #kehrseite .ks-szene.hell .ks-dunkel { opacity:0; }
        #kehrseite .ks-szene.nacht:not(.hell) .ks-dunkel { background:radial-gradient(circle at 50% 30%, rgba(30,10,60,0.55), rgba(8,0,24,0.88)); }
        #kehrseite .ks-begleiter { position:absolute; left:3%; bottom:10px; z-index:25; width:30px; height:66px; pointer-events:auto; cursor:pointer; }
        #kehrseite .ks-begleiter::after { content:''; position:absolute; inset:-30px -30px -14px; }
        #kehrseite .ks-begleiter .bunker-agent-level { position:absolute; left:50%; bottom:70px; transform:translateX(-50%); margin:0; font-size:10px; font-family:Orbitron, monospace; }
        #kehrseite .ks-begleiter .bunker-figure { position:absolute; left:8px; bottom:0; transform:scale(2); transform-origin:bottom center; }
        #kehrseite .ks-figuren { background:transparent; pointer-events:none; font-family:Orbitron, monospace; }
        #kehrseite .ks-agent { pointer-events:auto; }
        #kehrseite .ks-agent::after { content:''; position:absolute; inset:-30px -55px -10px; }
        #kehrseite .ks-bunker > .bunker-laeufer { font-family:Orbitron, monospace; }
        #kehrseite .ks-aufzug .bunker-laeufer { font-family:Orbitron, monospace; }
        #kehrseite .ks-wahl { position:sticky; bottom:-14px; z-index:40; margin:0; padding:10px; border:1px solid #ff8800; border-radius:5px; background:#1a1206; text-align:center; font-size:12px; line-height:1.5; color:#ffb866; }
        #kehrseite .ks-ding, #kehrseite .ks-kram { position:absolute; z-index:30; width:36px; height:36px; margin:-18px 0 0 -18px; padding:0; border:0; background:none; box-shadow:none; cursor:pointer; -webkit-tap-highlight-color:transparent; }
        #kehrseite .ks-kram { z-index:29; }
        #kehrseite .ks-ding svg, #kehrseite .ks-kram svg { display:block; width:25px; height:25px; margin:auto; filter:sepia(0.5) saturate(0.4) brightness(0.3); }
        #kehrseite .ks-szene.hell .ks-ding svg, #kehrseite .ks-szene.hell .ks-kram svg { filter:sepia(0.6) saturate(0.55) brightness(0.62); }
        #kehrseite .ks-ding.gross { width:70px; height:70px; margin:-35px 0 0 -35px; }
        #kehrseite .ks-ding.gross svg { width:60px; height:60px; }
        #kehrseite .ks-ding.alt { opacity:0.6; }
        #kehrseite .ks-szene { -webkit-tap-highlight-color:transparent; }
        #kehrseite .ks-karte p.ks-fundort { font-size:11px; color:#7a8468; }
        #kehrseite .ks-torszene { cursor:pointer; }
        #kehrseite .ks-torszene > svg { display:block; width:100%; height:100%; }
        #kehrseite .ks-torszene span { position:absolute; left:0; right:0; bottom:6px; text-align:center; font-size:11px; letter-spacing:2px; color:#c7d6ae; text-shadow:0 0 4px #000, 0 0 4px #000; }
        #kehrseite .ks-fundbild { width:96px; height:96px; margin:0 auto 10px; }
        #kehrseite .ks-fundbild svg { display:block; width:100%; height:100%; }
        #kehrseite .ks-karte p.ks-begleitsatz { border-left:2px solid #ffd700; padding-left:8px; color:#ffe9a8; }
        #kehrseite .ks-karte { border:1px solid #56613f; border-radius:6px; background:#0e100a; padding:14px; }
        #kehrseite .ks-karte h4 { margin:0 0 8px; font-family:Orbitron, monospace; font-size:12px; letter-spacing:1px; color:#e8c860; }
        #kehrseite .ks-karte p { margin:0 0 8px; font-size:13px; line-height:1.7; color:#d5dcc4; white-space:pre-line; }
        #kehrseite .ks-notiz { margin:0 0 10px; padding:8px; border-left:2px solid #2a3022; color:#5d6650; font-size:12px; line-height:1.6; white-space:pre-wrap; overflow-wrap:anywhere; max-height:9em; overflow:hidden; }
        #kehrseite .ks-gitter { display:grid; grid-template-columns:1fr 1fr; gap:6px; }
        #kehrseite .ks-gitter .ks-knopf { padding:9px 6px; font-size:11px; }
        #kehrseite .ks-gitter small { display:block; margin-top:3px; font-size:8px; letter-spacing:1px; color:#5d6650; }
        #kehrseite .ks-gitter .ks-knopf.gewaehlt { border-color:#e8c860; background:#2a2410; }
        #kehrseite .ks-gitter .ks-knopf.tipp { border-color:#9cf; box-shadow:0 0 10px rgba(150,200,255,0.6); }
        #kehrseite .ks-paar { margin-top:10px; }
        #kehrseite .ks-paar .ks-gitter { margin-bottom:10px; }
        #kehrseite .ks-paar .ks-knopf { position:relative; padding-top:26px; border-color:#8a7a3c; }
        #kehrseite .ks-nr { position:absolute; top:4px; left:50%; transform:translateX(-50%); min-width:18px; height:18px; border-radius:9px; background:#e8c860; color:#14120a; font-size:11px; font-weight:bold; line-height:18px; }
        #kehrseite .ks-gehoert { color:#e8c860; font-size:11px; }
        #kehrseite .ks-vorschau { position:sticky; bottom:-24px; }
        #kehrseite .ks-vorschau .ks-karte { max-height:52vh; overflow-y:auto; box-shadow:0 -10px 24px #000; }
        #kehrseite .ks-reihe { display:flex; gap:8px; justify-content:center; align-items:center; }
        #kehrseite .ks-rad { display:flex; flex-direction:column; gap:4px; align-items:center; }
        #kehrseite .ks-rad span { font-size:34px; color:#e8c860; }
        #kehrseite .ks-rad .ks-knopf { width:70px; padding:8px; }
        #kehrseite .ks-sicherung { width:44px; height:64px; margin:0; padding:0; border:1px solid #56613f; border-radius:4px; background:#10130c; box-shadow:none; cursor:pointer; }
        #kehrseite .ks-sicherung.an { background:linear-gradient(#e8c860, #6a5416); box-shadow:0 0 10px #e8c860; }
        #kehrseite .ks-anzeige { min-height:30px; text-align:center; font-size:24px; letter-spacing:8px; color:#e8c860; }
        #kehrseite .ks-leiste { position:relative; height:26px; border:1px solid #56613f; border-radius:4px; background:#10130c; overflow:hidden; }
        #kehrseite .ks-leiste .ziel { position:absolute; top:0; bottom:0; left:40%; width:20%; background:rgba(120,220,120,0.35); }
        #kehrseite .ks-leiste .zeiger { position:absolute; top:0; bottom:0; width:3px; background:#ffe9a8; }
        #kehrseite .ks-klopf-licht { width:60px; height:60px; margin:0 auto; border-radius:50%; background:#15180f; border:1px solid #56613f; }
        #kehrseite .ks-klopf-licht.an { background:#e8c860; box-shadow:0 0 30px #e8c860; }
        #kehrseite.hell { background:#14130c; }
        #kehrseite .ks-raum:not(.heil) .kern-ring-accel { visibility:hidden; }
        #kehrseite.hell .ks-szene .ks-raum > .fixed-item { filter:sepia(0.2) brightness(1.15) !important; }
        #kehrseite .ks-klein .fixed-item, #kehrseite .ks-klein .fixed-item *, #kehrseite .ks-klein .fixed-item::before, #kehrseite .ks-klein .fixed-item::after, #kehrseite .ks-klein .fixed-item *::before, #kehrseite .ks-klein .fixed-item *::after { animation:none !important; } /* Vorschauen stehen still, das schont das Handy */
        #kehrseite .ks-meldung { position:absolute; left:50%; top:60px; transform:translateX(-50%); width:min(90%, 420px); box-sizing:border-box; padding:12px 14px; border:1px solid #56613f; border-radius:6px; background:#10130c; text-align:center; font-size:13px; line-height:1.6; color:#ffe9a8; z-index:5; }`;
    document.head.appendChild(stil);

    // ---------- Fenster ----------
    let fenster = null, mitte = null, stromAnzeige = null, meldung = null, meldungUhr = 0, inUebersicht = true, neuZeichnen = null, reiseUhr = 0;
    let uhren = [];
    const stoppeUhren = () => { uhren.forEach(u => { clearInterval(u); clearTimeout(u); }); uhren = []; };

    function melde(satz) {
        meldung.textContent = satz;
        meldung.style.display = 'block';
        clearTimeout(meldungUhr);
        meldungUhr = setTimeout(() => { meldung.style.display = 'none'; }, 3200);
    }
    function kopfStrom() {
        if (!fenster) return;
        const n = strom();
        stromAnzeige.textContent = '';
        for (let i = 0; i < STROM_MAX; i++) stromAnzeige.appendChild(el('i', i < n ? 'an' : ''));
        stromAnzeige.appendChild(el('b', '', String(n)));
    }
    function zeige(neu) {
        stoppeUhren();
        meldung.style.display = 'none';
        mitte.textContent = '';
        const spalte = el('div', 'ks-spalte');
        mitte.appendChild(spalte);
        fenster.classList.toggle('hell', erhellt());
        inUebersicht = false;
        neuZeichnen = null;
        if (reise) reise.unberuehrt = false;
        neu(spalte);
        kopfStrom();
        mitte.scrollTop = 0;
    }

    function baue() {
        fenster = el('div');
        fenster.id = 'kehrseite';
        const kopf = el('div', 'ks-kopf');
        const zu = el('button', 'ks-zu', '✕');
        zu.type = 'button';
        zu.setAttribute('aria-label', 'Schließen');
        // Aus der Übersicht führt das Kreuz direkt ins Haupt-Terminal, aus einem Raum erst zur Übersicht.
        zu.onclick = () => inUebersicht ? zumTerminal(zu) : hoch();
        stromAnzeige = el('div', 'ks-strom');
        menueKnopf = el('button', 'ks-menue-knopf');
        menueKnopf.type = 'button';
        menueKnopf.setAttribute('aria-label', 'Test-Menü');
        menueKnopf.innerHTML = '<svg viewBox="0 0 20 20"><path d="M3 5h14M3 10h14M3 15h14" stroke="currentColor" stroke-width="2"/></svg>';
        menueKnopf.onclick = adminMenue;
        kopf.append(el('div', 'ks-titel', 'KEHRSEITE'), menueKnopf, stromAnzeige, zu);
        mitte = el('div', 'ks-mitte');
        meldung = el('div', 'ks-meldung');
        meldung.style.display = 'none';
        fenster.append(kopf, mitte, meldung);
        document.body.appendChild(fenster);
    }

    // ---------- Test-Menü, nur für das Admin-Konto ----------
    const istAdmin = () => typeof window.istAdminKonto === 'function' && window.istAdminKonto();
    let menueKnopf = null, menue = null;
    const menueZu = () => { if (menue) menue.remove(); menue = null; };
    function adminMenue() {
        if (!istAdmin()) return;
        menueZu();
        ton(800, 0.04);
        menue = el('div', 'ks-menue');
        const karte = el('div', 'ks-karte');
        let sicher = false;
        const neustart = knopf('Rätsel neu starten', '', () => {
            if (!sicher) { sicher = true; neustart.textContent = 'Wirklich? Alle Funde sind dann weg'; neustart.classList.add('warm'); return; }
            menueZu();
            neuStarten();
        });
        karte.append(el('h4', '', 'ADMIN · TESTEN'), knopf('Energiezeile voll machen', '', () => {
            const s = stand();
            s.strom = STROM_MAX;
            s.stromTs = Date.now();
            sichern();
            menueZu();
            kopfStrom();
            melde('Energie ist voll.');
        }), neustart, knopf('Schließen', 'leise', menueZu));
        menue.appendChild(karte);
        menue.onclick = e => { if (e.target === menue) menueZu(); };
        fenster.appendChild(menue);
    }
    // Nur die Ermittlung beginnt von vorn: Tor, Chef und eine schon erhaltene Belohnung bleiben.
    // "ende" wird auf null gesetzt, weil ein gelöschtes Feld beim Speichern (merge) in der Cloud stehen bliebe.
    function neuStarten() {
        if (!istAdmin()) return;
        clearTimeout(reiseUhr);
        reise = null;
        Object.assign(stand(), { funde: [], aufgaben: [], erkenntnisse: [], licht: [], besucht: [], ort: '', platz: 'tor', ende: null });
        sichern();
        hoch();
        melde('Das Rätsel beginnt von vorn.');
    }

    function zumTerminal(taste) {
        taste.disabled = true;
        const warten = new Promise(weiter => setTimeout(weiter, 1500)); // ohne Netz nicht hängen bleiben
        Promise.race([Promise.resolve(saveGameState()).catch(() => {}), warten]).then(() => { window.location.href = 'index.html'; });
    }

    // ---------- Übersicht: die eigene Basis, Etage für Etage, links der Aufzug ----------
    const stockwerk = ort => ort === 'tor' ? raeume().length : Math.max(0, raeume().findIndex(r => r.id === ort));
    let vorgewaehlt = false; // vor dem Tor angetippt: in der Übersicht gleich ausgewählt
    function uebersicht(box) {
        inUebersicht = true;
        let gewaehlt = false;
        const hinweis = el('p', 'ks-wahl', agentName() + ' ausgewählt (Lvl ' + ((starter() || {}).level || 1) + '). Ziel-Stockwerk antippen · 1 Strom');
        const s = stand(), liste = raeume(), alle = liste.flatMap(r => r.funde), bis = grenze(), dabei = mitBegleiter();
        box.appendChild(el('p', 'ks-satz', erhellt() ? 'Das Licht brennt. Es ist still, aber nicht mehr leer.'
            : !dabei ? 'Der Aufzug hängt fest. Ohne deinen Starter-Agent kannst du dich hier nur umsehen.'
            : istNacht() ? 'Es ist Nacht. Irgendwo weiter unten knarrt es.' : 'Der Aufzug läuft wieder. Hier war sehr lange niemand.'));
        if (!erhellt() && alle.every(gefunden) && s.erkenntnisse.length === daten().erkenntnisse.length)
            box.appendChild(el('p', 'ks-satz', 'Alles ist gefunden. Der Schluss wartet ganz unten.'));
        box.appendChild(knopf('ERMITTLUNGSTAFEL · ' + s.erkenntnisse.length + ' / ' + daten().erkenntnisse.length, '', () => zeige(tafel)));
        box.appendChild(el('p', 'ks-satz', 'Funde: ' + alle.filter(gefunden).length + ' / ' + alle.length));

        if (dabei) box.appendChild(el('p', 'ks-satz', 'Losschicken: Starter-Agent antippen, „Agent zuweisen“, dann das Stockwerk. Jede Fahrt kostet 1 Strom.'));

        const bunker = el('div', 'ks-bunker'), schacht = el('div', 'ks-schacht'), stockwerke = el('div', 'ks-stockwerke');
        const kabine = el('div', 'ks-aufzug' + (!dabei ? ' tot' : s.lampeAus ? '' : ' an'));
        kabine.appendChild(el('div', 'ks-lampe'));
        // Wie in der echten Basis: Bei brennender Lampe folgt die Ansicht dem Aufzug.
        kabine.onclick = () => {
            if (!mitBegleiter()) return;
            s.lampeAus = !s.lampeAus;
            kabine.classList.toggle('an', !s.lampeAus);
            ton(s.lampeAus ? 300 : 800, 0.05);
        };
        kabine.style.top = (stockwerk(reise ? reise.von : s.platz) * HOCH + 8) + 'px';
        schacht.append(el('div', 'ks-gleis'), kabine);
        bunker.append(schacht, stockwerke);

        const vorschauen = [];
        let ziel = null;
        liste.forEach((raum, i) => {
            const offen = i <= bis, weiter = offen && !erhellt() && i === bis, neu = weiter && i > 0 && !s.besucht.includes(raum.id);
            const raetsel = weiter && raum.aufgabe && !s.aufgaben.includes(raum.kapitel);
            const etage = el('div', 'ks-etage' + (offen ? '' : ' zu') + (weiter ? ' neu' : '') + (raetsel ? ' raetsel' : ''));
            etage.dataset.raum = raum.id;
            const bild = el('div', 'ks-klein bunker-room-preview-wrap');
            const vor = el('div', 'bunker-room-preview ks-raum' + (erhellt() ? ' heil' : ''));
            vor.id = 'ks-vor-' + raum.id;
            vor.innerHTML = WAENDE;
            bild.appendChild(vor);
            if (agentHier(raum.id)) bild.insertAdjacentHTML('beforeend', vorschauFigur());
            const info = el('div', 'ks-info'), rest = offeneFunde(raum).length;
            info.append(el('b', '', offen ? anzeigeName(raum.typ) : '▒▒▒▒▒▒'), el('span', '', !offen ? 'Verschüttet' : erhellt() ? 'Erhellt'
                : rest ? (raum.funde.length - rest) + ' / ' + raum.funde.length + ' Funde' : 'Durchsucht'));
            if (raetsel) info.appendChild(el('em', '', 'Etwas versperrt den Weg'));
            else if (neu) info.appendChild(el('em', '', 'Neu zugänglich'));
            etage.append(bild, info);
            etage.onclick = () => {
                if (gewaehlt && !offen) return melde('Dort ist noch alles verschüttet.');
                if (!offen) return;
                if (gewaehlt && s.platz !== raum.id) return fahre(raum.id, true);
                ton(700, 0.05);
                betrete(raum);
            };
            stockwerke.appendChild(etage);
            vorschauen.push([vor, raum.typ]);
            if ((dabei ? s.platz : s.ort) === raum.id) ziel = etage;
        });
        const tor = el('div', 'ks-etage ks-tor'), bild = el('div', 'ks-klein'), info = el('div', 'ks-info');
        bild.innerHTML = torBild(erhellt()) + (agentHier('tor') ? vorschauFigur() : '');
        info.append(el('b', '', 'DAS TOR'), el('span', '', 'Zurück'));
        tor.append(bild, info);
        tor.onclick = () => {
            if (gewaehlt && s.platz !== 'tor') return fahre('tor', true);
            ton(400, 0.08);
            zeige(torAnsicht);
        };
        stockwerke.appendChild(tor);
        if (dabei && s.platz === 'tor') ziel = tor;
        box.appendChild(bunker);
        vorschauen.forEach(([vor, typ]) => moebliere(vor, typ));
        const figur = bunker.querySelector('.ks-agent');
        const waehle = () => {
            gewaehlt = true;
            figur.classList.add('bunker-agent-figure-selected');
            box.appendChild(hinweis);
            // Steht er noch nicht beim offenen Raum, rückt der gleich ins Bild.
            const offen = raeume()[grenze()];
            if (!erhellt() && s.platz !== offen.id) bunker.querySelector('.ks-etage[data-raum="' + offen.id + '"]').scrollIntoView({ block: 'center', behavior: 'smooth' });
        };
        if (figur) figur.onclick = e => { e.stopPropagation(); agentMenue(waehle); };
        const gleichWaehlen = vorgewaehlt && !!figur;
        vorgewaehlt = false;
        if (gleichWaehlen) setTimeout(() => { if (figur.isConnected) waehle(); }, 60);
        if (reise) spieleFahrt(bunker, kabine, zurueckZurEtage || !reise.bleiben);
        else if (ziel && zurueckZurEtage) setTimeout(() => ziel.scrollIntoView({ block: 'center' }), 0);
        zurueckZurEtage = false;
    }
    let zurueckZurEtage = false;
    const hoch = () => { zurueckZurEtage = true; zeige(uebersicht); };

    // ---------- Der Aufzug ----------
    const spaeter = (ms, tat) => uhren.push(setTimeout(tat, ms));
    function mitteAuf(kabine) {
        const k = kabine.getBoundingClientRect(), m = mitte.getBoundingClientRect();
        mitte.scrollTop += (k.top + k.height / 2) - (m.top + m.height / 2);
    }
    // Wegstrecken in Pixeln: Raummitte - Tür - Aufzug.
    const RAUM_X = 138, TUER_X = 66, KORB_X = 17, FUSS_Y = 116, KORB_Y = 104;
    const GANG_MS = Math.round((RAUM_X - TUER_X + Math.hypot(TUER_X - KORB_X, FUSS_Y - KORB_Y)) * MS_PRO_PIXEL);
    function spieleFahrt(bunker, kabine, mittig) {
        const r = reise, lief = Date.now() - r.start, von = stockwerk(r.von), nach = stockwerk(r.nach);
        const figur = el('div', 'bunker-laeufer');
        figur.innerHTML = '<div class="bunker-agent-figure bunker-agent-starter">' + figurTeile() + '</div>';
        bunker.appendChild(figur);
        const punkt = (x, i, y, ms, easing) => ({ left: x + 'px', top: (i * HOCH + y) + 'px', offset: Math.min(1, ms / r.ende), easing: easing || 'linear' });
        const anteil = (RAUM_X - TUER_X) / (RAUM_X - TUER_X + Math.hypot(TUER_X - KORB_X, FUSS_Y - KORB_Y));
        const sanft = 'cubic-bezier(0.4, 0, 0.2, 1)'; // wie der Aufzug der Basis
        const lauf = figur.animate([
            punkt(RAUM_X, von, FUSS_Y, 0), punkt(TUER_X, von, FUSS_Y, GANG_MS * anteil), punkt(KORB_X, von, KORB_Y, GANG_MS),
            punkt(KORB_X, von, KORB_Y, r.ab, sanft), punkt(KORB_X, nach, KORB_Y, r.an), punkt(KORB_X, nach, KORB_Y, r.an + 200),
            punkt(TUER_X, nach, FUSS_Y, r.an + 200 + GANG_MS * (1 - anteil)), punkt(RAUM_X, nach, FUSS_Y, r.ende)
        ], { duration: r.ende, fill: 'both' });
        const oben = i => (i * HOCH + 8) + 'px';
        const korb = kabine.animate([
            { top: oben(von), offset: 0 }, { top: oben(von), offset: r.ab / r.ende, easing: sanft },
            { top: oben(nach), offset: r.an / r.ende }, { top: oben(nach), offset: 1 }
        ], { duration: r.ende, fill: 'both' });
        lauf.currentTime = korb.currentTime = lief;
        if (mittig) spaeter(0, () => mitteAuf(kabine));
        if (lief < r.ab) spaeter(r.ab - lief, () => { ton(90, 0.35); surren(60); });
        if (lief < r.an) spaeter(r.an - lief, () => ton(880, 0.12));
        const folge = () => { // wie in der Basis: bei brennender Lampe wandert die Ansicht mit
            const t = Date.now() - r.start;
            if (!kabine.isConnected || reise !== r || t > r.an + 200) return;
            if (t >= r.ab && !stand().lampeAus) mitteAuf(kabine);
            requestAnimationFrame(folge);
        };
        requestAnimationFrame(folge);
    }
    function ankommen() {
        const r = reise;
        reise = null;
        if (!r || !fenster || fenster.style.display === 'none') return;
        if (!inUebersicht) { if (neuZeichnen) neuZeichnen(); return; }
        if (!r.bleiben && r.unberuehrt) return ankunft(r.nach);
        const hoehe = mitte.scrollTop;
        zeige(uebersicht);
        mitte.scrollTop = hoehe;
    }
    function ankunft(ort) {
        const raum = raeume().find(r => r.id === ort);
        if (raum) betrete(raum); else zeige(torAnsicht);
    }
    // Schickt den Starter-Agent ins Stockwerk "ziel" (Raum-Kürzel oder 'tor').
    function fahre(ziel, bleiben) {
        const s = stand(), von = s.platz;
        if (!mitBegleiter()) return;
        if (reise) return melde(agentName() + ' ist noch unterwegs.');
        if (von === ziel) return ankunft(ziel);
        if (!verbrauche(1)) return;
        s.platz = ziel; // gespeichert wird gleich das Ziel, da ist er aber erst nach der Fahrt
        if (ziel !== 'tor') s.ort = ziel;
        sichern();
        const ab = GANG_MS + 330, an = ab + 900 + 600 * Math.abs(stockwerk(ziel) - stockwerk(von));
        reise = { von, nach: ziel, bleiben, start: Date.now(), ab, an, ende: an + 200 + GANG_MS };
        clearTimeout(reiseUhr);
        reiseUhr = setTimeout(ankommen, reise.ende);
        zurueckZurEtage = false;
        const hoehe = mitte.scrollTop;
        zeige(uebersicht);
        if (bleiben) mitte.scrollTop = hoehe;
        reise.unberuehrt = true;
    }
    const unterwegs = () => el('p', 'ks-satz', agentName() + ' ist noch unterwegs …');
    const fahrKnopf = (ziel, beschriftung) => knopf((beschriftung || '▼ ' + agentName() + ' hierher schicken') + ' (1 Strom)', 'warm', () => fahre(ziel));
    // Auch vor dem Tor in der großen Ansicht: den Agenten antippen, dann in der Übersicht den Raum.
    const antippbar = szene => {
        const figur = szene.querySelector('.ks-begleiter');
        if (figur) figur.onclick = e => { e.stopPropagation(); agentMenue(() => { vorgewaehlt = true; hoch(); }); };
    };


    function betrete(raum) {
        const s = stand();
        s.ort = raum.id;
        if (!s.besucht.includes(raum.id)) { s.besucht.push(raum.id); sichern(); }
        zeige(b => raumAnsicht(b, raum));
    }
    // Eine gelöste Aufgabe räumt den Schutt vor dem nächsten Raum weg.
    function wegFrei(geloest) {
        const naechster = raeume()[grenze()];
        zurueckZurEtage = false;
        zeige(box => {
            const karte = el('div', 'ks-karte');
            karte.append(el('h4', '', 'DER WEG IST FREI'), el('p', '', naechster !== geloest
                ? 'Weiter unten gibt Schutt nach. Zugänglich ist jetzt:\n· ' + anzeigeName(naechster.typ)
                : 'Etwas rastet ein. Hier gibt es noch mehr zu sehen.'));
            box.appendChild(karte);
            if (naechster !== geloest && mitBegleiter()) box.appendChild(fahrKnopf(naechster.id, '▼ DORTHIN FAHREN'));
            box.appendChild(knopf('WEITER', naechster === geloest ? 'warm' : 'leise', () => zeige(b => raumAnsicht(b, geloest))));
        });
    }

    // Die große Ansicht des Tores: ein Antippen führt zurück in die eigene Basis.
    function torAnsicht(box) {
        neuZeichnen = () => zeige(torAnsicht);
        box.appendChild(el('p', 'ks-satz', 'Dasselbe Tor, von der anderen Seite. Dahinter brennt deine Basis.'));
        const szene = el('div', 'ks-szene ks-torszene');
        szene.innerHTML = torBild(erhellt()) + (agentHier('tor') ? begleiterFigur() : '') + '<span>ANTIPPEN: HINÜBERSEHEN</span>';
        szene.setAttribute('role', 'button');
        szene.onclick = () => window.torDurchgang({ zurueck: true }, () => window.closeKehrseite());
        box.appendChild(szene);
        antippbar(szene);
        if (agentHier('tor')) box.appendChild(knopf(agentName() + ' zurückschicken', 'warm', () => window.schickeStarterZurueck()));
        else if (mitBegleiter()) box.appendChild(reise ? unterwegs() : fahrKnopf('tor'));
        else box.appendChild(el('p', 'ks-satz', 'Dein Starter-Agent ist in der Basis. Steht er dort vor dem Tor, nimmst du ihn mit.'));
        box.appendChild(knopf('◂ ÜBERSICHT', 'leise', hoch));
    }

    // ---------- Raum ----------
    function raumAnsicht(box, raum) {
        neuZeichnen = () => zeige(b => raumAnsicht(b, raum));
        const s = stand(), hell = erhellt() || s.licht.includes(raum.id), nacht = istNacht(), da = agentHier(raum.id);
        box.appendChild(el('p', 'ks-satz', anzeigeName(raum.typ) + ' — ' + raum.satz));
        const szene = el('div', 'ks-szene' + (hell ? ' hell' : '') + (nacht && !erhellt() ? ' nacht' : ''));
        const innen = el('div', 'room-box ks-raum' + (erhellt() ? ' heil' : ''));
        innen.id = 'ks-gross';
        innen.innerHTML = WAENDE;
        szene.appendChild(innen);
        szene.insertAdjacentHTML('beforeend', '<div class="ks-dunkel"></div>');
        box.appendChild(szene);
        moebliere(innen, raum.typ);

        // Nichts leuchtet: Funde liegen zwischen Gerümpel, hängen als Zettel an der Wand oder stecken in den Möbeln.
        const sichtbar = f => erhellt() || (f.art === 'licht' ? hell : !hell && (f.art === 'dunkel' || nacht || gefunden(f)));
        const nichtDa = () => melde('Dafür muss dein Starter-Agent in diesem Raum sein.');
        const tippe = (f, ort) => agentHier(raum.id) ? untersuche(f, raum, ort) : nichtDa();
        const lege = (klasse, bild, p, saat, tat) => {
            const k = el('button', klasse);
            k.type = 'button';
            k.style.left = p[0] + '%';
            k.style.top = p[1] + '%';
            k.style.rotate = (zahl(saat, 3) % 19 - 9) + 'deg';
            k.innerHTML = bild;
            k.setAttribute('aria-label', 'Etwas');
            k.onclick = tat;
            szene.appendChild(k);
            return k;
        };
        const versteckt = verteile(raum, szene, innen);
        versteckt.kram.forEach(g => lege('ks-kram', kramBild(g.name), g.p, raum.typ + g.name, () => {
            if (!agentHier(raum.id)) return nichtDa();
            ton(220, 0.03);
            melde('Nur Gerümpel.');
        }));
        versteckt.liegt.forEach(({ f, p }) => {
            if (!sichtbar(f)) return;
            const k = lege('ks-ding' + (f.ding === 'person' ? ' gross' : '') + (gefunden(f) ? ' alt' : ''), dingBild(f.ding), p, f.id, () => tippe(f));
            k.dataset.fund = f.id;
            if (f.ding === 'person') k.style.rotate = '0deg';
            if (gefunden(f)) k.setAttribute('aria-label', text(f.titel));
        });
        szene.onclick = e => {
            if (e.target.closest('.ks-ding, .ks-kram')) return;
            const rahmen = szene.getBoundingClientRect(), x = e.clientX - rahmen.left, y = e.clientY - rahmen.top;
            const aufMoebel = versteckt.moebel.some(r => versteckt.drin(x, y, r, 4));
            const treffer = versteckt.versteckt.find(v => sichtbar(v.f) && versteckt.drin(x, y, v.r, 4));
            if (!aufMoebel && !treffer) return;
            if (!agentHier(raum.id)) return nichtDa();
            if (treffer) return tippe(treffer.f, 'moebel');
            ton(220, 0.03);
            melde('Nichts Auffälliges.');
        };

        if (!da) {
            box.appendChild(mitBegleiter() ? (reise ? unterwegs() : fahrKnopf(raum.id))
                : el('p', 'ks-satz', 'Ohne deinen Starter-Agent kannst du hier nur zusehen. Schick ihn in der Basis ans Tor und tippe es an.'));
        }
        if (!erhellt()) {
            if (da) box.appendChild(knopf(hell ? 'LICHT AUS' : 'LICHT AN (1 Strom)', hell ? 'leise' : 'warm', () => {
                if (!hell && !verbrauche(1)) return;
                if (hell) s.licht = s.licht.filter(x => x !== raum.id); else s.licht.push(raum.id);
                ton(hell ? 200 : 900, 0.06);
                sichern();
                zeige(b => raumAnsicht(b, raum));
            }));
            const rest = offeneFunde(raum);
            if (rest.length) {
                const n = a => rest.filter(f => f.art === a).length;
                const teile = [n('licht') && n('licht') + ' bei Licht', n('dunkel') && n('dunkel') + ' im Dunkeln', n('nacht') && 'eines zeigt sich nur nachts'].filter(Boolean);
                box.appendChild(el('p', 'ks-satz', 'Noch offen: ' + teile.join(' · ') + '.' + (da ? ' Ein Fund kostet 1 Strom.' : '')));
                if (da && s.funde.length < 6) box.appendChild(el('p', 'ks-satz', 'Nichts leuchtet. Manches liegt herum, manches steckt in Dingen, die immer schon hier standen. Sieh genau hin und taste den Raum ab.'));
            }
        }
        if (raum.aufgabe && !s.aufgaben.includes(raum.kapitel)) {
            if (!aufgabeBereit(raum)) box.appendChild(el('p', 'ks-satz', 'Etwas versperrt den Weg weiter. Erst alles ansehen.'));
            else if (da) box.appendChild(knopf('▼ ' + raum.aufgabe.titel.toUpperCase(), 'warm', () => zeige(b => aufgabe(b, raum))));
        }
        if (raum.kapitel === 'o' && da && !erhellt()) schlussKnopf(box);
        const naechster = raeume()[grenze()];
        if (da && !erhellt() && fertig(raum) && raeume().indexOf(naechster) > raeume().indexOf(raum)) {
            box.appendChild(el('p', 'ks-satz', 'Hier geht es nicht weiter. Der Weg darunter ist frei.'));
            box.appendChild(fahrKnopf(naechster.id, '▼ WEITER NACH UNTEN: ' + anzeigeName(naechster.typ)));
        }
        box.appendChild(knopf('◂ ÜBERSICHT', 'leise', hoch));
    }

    function untersuche(f, raum, ort) {
        const neu = !gefunden(f);
        if (neu) {
            if (!verbrauche(1)) return;
            stand().funde.push(f.id);
            sichern();
            ton(f.art === 'licht' ? 520 : 140, 0.18);
            surren([30, 60, 30]);
        }
        zeige(box => {
            box.appendChild(fundKarte(f, ort));
            box.appendChild(knopf('WEITER', '', () => zeige(b => raumAnsicht(b, raum))));
        });
    }
    // Verbindungen sind in der Reihenfolge durchgezählt, in der sie erkannt wurden (0 = noch keine).
    const paarMit = id => daten().erkenntnisse.find(e => e.paar.includes(id) && stand().erkenntnisse.includes(e.id));
    const verbindung = id => { const e = paarMit(id); return e ? stand().erkenntnisse.indexOf(e.id) + 1 : 0; };
    const partner = id => { const anderer = paarMit(id).paar.find(p => p !== id); return daten().raeume.flatMap(r => r.funde).find(f => f.id === anderer); };
    function fundKarte(f, ort) {
        const karte = el('div', 'ks-karte');
        const bild = el('div', 'ks-fundbild');
        bild.innerHTML = dingBild(f.ding);
        karte.append(bild, el('h4', '', text(f.titel)));
        if (f.notiz) { // die eigenen Notizen, verblasst (liegen nur auf diesem Gerät)
            const eigene = localStorage.getItem('flux_notizbuch_' + window.agentSlug(currentAgentName));
            karte.appendChild(el('div', 'ks-notiz', eigene && eigene.trim() ? eigene.slice(0, 400) : 'Leere Seiten. Bis auf die letzte.'));
        }
        karte.appendChild(el('p', '', text(f.text)));
        const nr = verbindung(f.id);
        if (nr) karte.appendChild(el('p', 'ks-gehoert', 'Verbindung ' + nr + ' · gehört zu: ' + text(partner(f.id).titel)));
        if (ort === 'moebel') karte.appendChild(el('p', 'ks-fundort', 'Das steckte in etwas, das immer schon hier stand.'));
        if (f.namen) karte.appendChild(el('div', 'ks-notiz', (gameState.agents || []).map(a => a.name || (a.isStarter ? 'Starter-Agent' : 'Agent · Stufe ' + a.level)).join('\n')));
        if (f.begleiter && mitBegleiter()) karte.appendChild(el('p', 'ks-begleitsatz', text(f.begleiter)));
        return karte;
    }

    // ---------- Ermittlungstafel ----------
    function tafel(box) {
        const s = stand(), paare = daten().erkenntnisse;
        const passend = new Set(paare.flatMap(e => e.paar)); // nur was irgendwo dazugehört, landet auf der Tafel
        const alle = raeume().flatMap(r => r.funde.map(f => Object.assign({ raum: anzeigeName(r.typ) }, f))).filter(f => gefunden(f) && passend.has(f.id));
        box.appendChild(el('p', 'ks-satz', alle.length < 2 ? 'Noch zu wenig, um etwas zu verbinden.' : 'Tippe zwei Funde an, die zusammengehören.'));
        const offen = paare.filter(e => !s.erkenntnisse.includes(e.id) && e.paar.every(p => s.funde.includes(p)));
        const verbraucht = new Set(paare.filter(e => s.erkenntnisse.includes(e.id)).flatMap(e => e.paar));
        const gitter = el('div', 'ks-gitter'), vorschau = el('div', 'ks-vorschau');
        let erste = null;
        alle.filter(f => !verbraucht.has(f.id)).forEach(f => {
            const k = knopf(text(f.titel), '', () => {
                ton(600, 0.04);
                vorschau.textContent = '';
                vorschau.appendChild(fundKarte(f));
                if (erste && erste.f.id === f.id) { k.classList.remove('gewaehlt'); erste = null; return; }
                if (!erste) { erste = { f, k }; k.classList.add('gewaehlt'); return; }
                const treffer = paare.find(e => e.paar.includes(f.id) && e.paar.includes(erste.f.id));
                erste.k.classList.remove('gewaehlt');
                erste = null;
                if (!treffer) { melde('Das passt nicht zusammen.'); ton(120, 0.2); return; }
                s.erkenntnisse.push(treffer.id);
                sichern();
                ton(880, 0.15);
                surren([40, 40, 80]);
                zeige(tafel);
                melde('Zusammenhang erkannt: Verbindung ' + s.erkenntnisse.length + '.');
            });
            k.dataset.fund = f.id;
            k.appendChild(el('small', '', f.raum));
            gitter.appendChild(k);
        });
        box.appendChild(gitter);
        if (offen.length) box.appendChild(knopf('Tipp', 'leise', () => {
            const k = gitter.querySelector('[data-fund="' + offen[0].paar[0] + '"]');
            if (k) { k.classList.add('tipp'); k.scrollIntoView({ block: 'center' }); melde('Zu diesem Fund gibt es ein Gegenstück.'); }
        }));
        const erkannt = paare.filter(e => s.erkenntnisse.includes(e.id));
        if (erkannt.length) box.appendChild(el('p', 'ks-satz', '— Erkannt —'));
        erkannt.slice().sort((a, b) => s.erkenntnisse.indexOf(b.id) - s.erkenntnisse.indexOf(a.id)).forEach(e => {
            const nr = s.erkenntnisse.indexOf(e.id) + 1;
            const k = el('div', 'ks-karte ks-paar'), zwei = el('div', 'ks-gitter');
            // Beide Funde bleiben sichtbar, tragen dieselbe Zahl und lassen sich nachlesen.
            e.paar.map(p => alle.find(f => f.id === p)).filter(Boolean).forEach(f => {
                const t = knopf(text(f.titel), '', () => {
                    ton(600, 0.04);
                    vorschau.textContent = '';
                    vorschau.appendChild(fundKarte(f));
                });
                t.prepend(el('span', 'ks-nr', String(nr)));
                t.appendChild(el('small', '', f.raum));
                zwei.appendChild(t);
            });
            k.append(el('h4', '', 'VERBINDUNG ' + nr), zwei, el('p', '', text(e.text)));
            box.appendChild(k);
        });
        box.appendChild(knopf('◂ ZURÜCK', 'leise', hoch));
        box.appendChild(vorschau);
    }

    // ---------- Aufgaben ----------
    function aufgabe(box, raum) {
        const a = raum.aufgabe, s = stand();
        const karte = el('div', 'ks-karte');
        karte.append(el('h4', '', a.titel), el('p', '', a.text));
        box.appendChild(karte);
        const geschafft = () => {
            stoppeUhren();
            if (!s.aufgaben.includes(raum.kapitel)) s.aufgaben.push(raum.kapitel);
            sichern();
            [300, 450, 650].forEach((f, n) => setTimeout(() => ton(f, 0.15), n * 180));
            surren([60, 80, 160]);
            wegFrei(raum);
        };
        AUFGABEN[a.art](box, a, geschafft);
        box.appendChild(knopf('◂ ZURÜCK', 'leise', () => zeige(b => raumAnsicht(b, raum))));
    }

    const AUFGABEN = {
        uhr(box, a, fertig) {
            const zeit = [12, 0], reihe = el('div', 'ks-reihe');
            [24, 60].forEach((grenze, n) => {
                const rad = el('div', 'ks-rad'), zahl = el('span');
                const male = () => { zahl.textContent = String(zeit[n]).padStart(2, '0'); };
                const dreh = d => { zeit[n] = (zeit[n] + d + grenze) % grenze; male(); ton(1000, 0.02); };
                male();
                const halten = d => { // gedrückt halten dreht weiter
                    const k = knopf(d > 0 ? '▲' : '▼', '', null);
                    let uhr = 0;
                    const los = () => clearTimeout(uhr);
                    k.onpointerdown = e => { e.preventDefault(); dreh(d); const weiter = () => { dreh(d); uhr = setTimeout(weiter, 90); }; uhr = setTimeout(weiter, 450); uhren.push(uhr); };
                    ['pointerup', 'pointerleave', 'pointercancel'].forEach(name => k.addEventListener(name, los));
                    return k;
                };
                rad.append(halten(1), zahl, halten(-1));
                reihe.appendChild(rad);
            });
            box.appendChild(reihe);
            box.appendChild(knopf('STELLEN', 'warm', () => {
                if (zeit[0] === a.ziel[0] && zeit[1] === a.ziel[1]) return fertig();
                melde('Nichts rührt sich.');
                ton(120, 0.2);
            }));
        },
        reihenfolge(box, a, fertig) {
            let naechste = 1;
            const gitter = el('div', 'ks-gitter');
            a.karten.forEach(([satz, nr]) => {
                const k = knopf(satz, '', () => {
                    if (nr !== naechste) { melde('Es klemmt. Noch einmal von vorn.'); ton(120, 0.2); naechste = 1; gitter.querySelectorAll('button').forEach(b => { b.disabled = false; }); return; }
                    ton(500 + nr * 80, 0.06);
                    k.disabled = true;
                    if (++naechste > a.karten.length) fertig();
                });
                gitter.appendChild(k);
            });
            box.appendChild(gitter);
        },
        sicherung(box, a, fertig) {
            const an = [false, false, false, false, false], reihe = el('div', 'ks-reihe');
            const knoepfe = an.map((_, n) => {
                const k = el('button', 'ks-sicherung');
                k.type = 'button';
                k.setAttribute('aria-label', 'Sicherung ' + (n + 1));
                k.onclick = () => {
                    [n - 1, n, n + 1].forEach(m => { if (m >= 0 && m < an.length) an[m] = !an[m]; });
                    knoepfe.forEach((b, m) => b.classList.toggle('an', an[m]));
                    ton(400 + n * 60, 0.04);
                    if (an.every(Boolean)) fertig();
                };
                reihe.appendChild(k);
                return k;
            });
            box.appendChild(reihe);
        },
        code(box, a, fertig) {
            let eingabe = '';
            const anzeige = el('div', 'ks-anzeige', '_'), gitter = el('div', 'ks-gitter');
            gitter.style.gridTemplateColumns = 'repeat(3, 1fr)';
            ['1', '2', '3', '4', '5', '6', '7', '8', '9', '⌫', '0', '⏎'].forEach(z => gitter.appendChild(knopf(z, '', () => {
                ton(900, 0.03);
                if (z === '⌫') eingabe = eingabe.slice(0, -1);
                else if (z === '⏎') {
                    if (eingabe === a.ziel) return fertig();
                    eingabe = '';
                    melde('Falsch.');
                    ton(120, 0.2);
                } else if (eingabe.length < 6) eingabe += z;
                anzeige.textContent = eingabe || '_';
            })));
            box.append(anzeige, gitter);
        },
        takt(box, a, fertig) {
            let treffer = 0;
            const stelle = () => { const t = (Date.now() % 2400) / 2400; return t < 0.5 ? t * 200 : (1 - t) * 200; }; // hin und her
            const leiste = el('div', 'ks-leiste'), zeiger = el('div', 'zeiger'), zaehler = el('div', 'ks-anzeige', '○○○');
            leiste.append(el('div', 'ziel'), zeiger);
            uhren.push(setInterval(() => { zeiger.style.left = 'calc(' + stelle() + '% - 1px)'; }, 30));
            box.append(leiste, zaehler, knopf('ENTLADEN', 'warm', () => {
                const p = stelle();
                if (p >= 38 && p <= 62) { treffer++; ton(300 + treffer * 200, 0.12); surren(40); } else { treffer = 0; ton(100, 0.25); }
                zaehler.textContent = '●●●'.slice(0, treffer) + '○○○'.slice(treffer);
                if (treffer >= 3) fertig();
            }));
        },
        erkenntnisse(box, a, fertig) {
            const n = stand().erkenntnisse.length;
            box.appendChild(el('div', 'ks-anzeige', Math.min(n, a.ziel) + ' / ' + a.ziel));
            if (n >= a.ziel) box.appendChild(knopf('HINABSTEIGEN', 'warm', fertig));
            else box.appendChild(knopf('ZUR ERMITTLUNGSTAFEL', '', () => zeige(tafel)));
        },
        klopfen(box, a, fertig) {
            const licht = el('div', 'ks-klopf-licht');
            let gruppen = [], letzter = 0, pruefen = 0, spielt = false;
            const punkte = el('div', 'ks-anzeige', '');
            const schlag = () => {
                licht.classList.add('an');
                uhren.push(setTimeout(() => licht.classList.remove('an'), 160));
                ton(70, 0.14);
                surren(50);
            };
            const vorspielen = () => {
                if (spielt) return;
                spielt = true;
                let t = 300;
                a.ziel.forEach(n => {
                    for (let k = 0; k < n; k++) { uhren.push(setTimeout(schlag, t)); t += 380; }
                    t += 800;
                });
                uhren.push(setTimeout(() => { spielt = false; }, t));
            };
            const klopf = () => {
                if (spielt) return;
                const jetzt = Date.now();
                if (!gruppen.length || jetzt - letzter > 750) gruppen.push(1); else gruppen[gruppen.length - 1]++;
                letzter = jetzt;
                schlag();
                punkte.textContent = gruppen.map(n => '•'.repeat(Math.min(n, 9))).join(' ');
                clearTimeout(pruefen);
                pruefen = setTimeout(() => {
                    if (gruppen.join() === a.ziel.join()) return fertig();
                    gruppen = [];
                    punkte.textContent = '';
                    melde('Keine Antwort. Hör noch einmal hin.');
                }, 2200);
                uhren.push(pruefen);
            };
            box.append(licht, punkte, knopf('KLOPFEN', 'warm', klopf), knopf('Noch einmal hören', 'leise', vorspielen));
            box.appendChild(el('p', 'ks-satz', 'Kurze Pause zwischen den Gruppen.'));
            vorspielen();
        }
    };

    // ---------- Schluss ----------
    function schlussKnopf(box) {
        const s = stand(), funde = daten().raeume.flatMap(r => r.funde);
        const rest = funde.filter(f => !gefunden(f)), paare = daten().erkenntnisse.length - s.erkenntnisse.length;
        if (rest.length || paare) {
            const nacht = rest.filter(f => f.art === 'nacht').length;
            const tags = rest.length - nacht;
            const teile = [tags && tags + (tags === 1 ? ' Fund fehlt' : ' Funde fehlen'),
                nacht && nacht + (nacht === 1 ? ' Fund zeigt' : ' Funde zeigen') + ' sich nur nachts',
                paare && paare + (paare === 1 ? ' Zusammenhang ist offen' : ' Zusammenhänge sind offen')].filter(Boolean);
            box.appendChild(el('p', 'ks-satz', 'Noch ist nicht alles klar: ' + teile.join(', ') + '.'));
            return;
        }
        box.appendChild(knopf('ERMITTLUNG ABSCHLIESSEN', 'warm', () => zeige(b => frage(b, 0))));
    }
    function frage(box, nr) {
        const f = daten().fragen[nr];
        if (!f) return zeige(lichtAn);
        const karte = el('div', 'ks-karte');
        karte.append(el('h4', '', 'FRAGE ' + (nr + 1) + ' VON ' + daten().fragen.length), el('p', '', text(f.frage)));
        box.appendChild(karte);
        f.antworten.forEach((antwort, n) => box.appendChild(knopf(text(antwort), '', () => {
            if (n !== f.richtig) { melde('Die Funde sagen etwas anderes.'); ton(120, 0.25); return; }
            ton(660, 0.12);
            zeige(b => frage(b, nr + 1));
        })));
        box.appendChild(knopf('◂ ZURÜCK', 'leise', () => zeige(uebersicht)));
    }
    function lichtAn(box) {
        const karte = el('div', 'ks-karte');
        karte.append(el('h4', '', 'EINE LAMPE REICHT NICHT'), el('p', '', 'Die Maschine kann die Jahre zurückgeben. Dafür braucht sie einen letzten Stoß: ' + ENDE_STROM + ' Strom.'));
        box.appendChild(karte);
        box.appendChild(knopf('ALLE LICHTER AN (' + ENDE_STROM + ' Strom)', 'warm', () => {
            if (!verbrauche(ENDE_STROM)) return;
            abschluss();
        }));
        box.appendChild(knopf('◂ ZURÜCK', 'leise', hoch));
    }
    function abschluss() {
        const s = stand(), belohnung = !s.ende && !s.belohnt;
        if (!s.ende) {
            s.ende = Date.now();
            if (belohnung) {
                s.belohnt = true;
                ensureAgentsInitialized();
                gameState.pendingRewards.credits += 5000;
                gameState.pendingRewards.materiezellen += 20;
                gameState.pendingRewards.chronoszellen += 10;
            }
            sichern();
            if (typeof window.logEreignis === 'function') window.logEreignis('Die Kehrseite: Das Licht brennt wieder.');
        }
        const zeilen = daten().ende.slice();
        if (mitBegleiter() && daten().endeBegleiter) zeilen.push(daten().endeBegleiter);
        zeige(box => {
            const karte = el('div', 'ks-karte');
            box.appendChild(karte);
            let n = 0;
            const weiter = knopf('WEITER', 'warm', () => zeile());
            const zeile = () => {
                if (n >= zeilen.length) return zeige(uebersicht);
                karte.appendChild(el('p', '', text(zeilen[n++])));
                ton(200 + n * 100, 0.2);
                if (n >= zeilen.length) {
                    if (belohnung) karte.appendChild(el('p', '', '+ 5.000 Credits, 20 Materiezellen und 10 Chronos-Zellen liegen im Sammel-System.'));
                    weiter.textContent = 'ZUR ERHELLTEN BASIS';
                }
                weiter.scrollIntoView({ block: 'nearest' });
            };
            box.appendChild(weiter);
            zeile();
        });
    }

    // ---------- Öffnen und Schließen ----------
    let stromUhr = 0;
    window.openKehrseite = function () {
        if (!basisGeladen) return;
        if (!fenster) baue();
        fenster.style.display = 'flex';
        menueZu();
        menueKnopf.style.display = istAdmin() ? '' : 'none';
        zurueckZurEtage = true;
        zeige(uebersicht);
        clearInterval(stromUhr);
        stromUhr = setInterval(kopfStrom, 5000);
    };
    window.closeKehrseite = function () {
        // Zurück-Taste (backnav.js hat den Eintrag dann schon entnommen): erst aus dem Raum zur Übersicht.
        const stapel = window._backStack || [];
        if (fenster && fenster.style.display !== 'none' && (menue || !inUebersicht) && stapel[stapel.length - 1] !== 'closeKehrseite') {
            if (menue) menueZu(); else hoch();
            setTimeout(() => { stapel.push('closeKehrseite'); history.pushState({ zurueckTiefe: stapel.length }, '', location.href); }, 0);
            return;
        }
        clearInterval(stromUhr);
        stoppeUhren();
        if (fenster) fenster.style.display = 'none';
        if (bunkerActive && document.getElementById('view-aktive-basis').style.display !== 'none') renderBunkerView();
    };
})();

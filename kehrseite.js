// DIE KEHRSEITE: die eigene Basis als Ruine, hinter dem Tor (tor.js). Ganz unten, direkt über dem Tor, liegt Raum 0: Den gab es
// in der Basis nie. Er wird zuerst eingerichtet (mit normalen Währungen), danach wird oben wieder aufgebaut. Darüber alle Räume
// in derselben Anordnung wie in der eigenen Basis. Handeln kann nur der Starter-Agent dort, wo er gerade steht.
// Die Geschichte: kehrseite-texte.js (window.KEHRSEITE). Stand: gameState.kehrseite. Läuft nach base-app.js und tor.js.
(function () {
    const STROM_MAX = 20, TAKT_STROM = 30 * 60000;
    const HOCH = 128; // Höhe eines Stockwerks
    const MS_PRO_PIXEL = 35; // Gehtempo wie in der Basis (base-app.js)

    // Was in Raum 0 aufgestellt werden kann. Preise in Credits (c), Materiezellen (m), Chronos-Zellen (z).
    const MOEBEL = [
        { id: 'lampe', name: 'Werklampe', c: 1000, m: 5, z: 0, max: 1, zweck: 'Licht in Raum 0. Ohne sie lässt sich nichts aufstellen.' },
        { id: 'notstrom', name: 'Notstromgerät', c: 2000, m: 30, z: 5, max: 1, zweck: 'Dein Strom lädt wieder: jede halbe Stunde einer.' },
        { id: 'werkbank', name: 'Werkbank', c: 3000, m: 25, z: 5, max: 1, zweck: 'Macht aus Schutt Baumaterial. Wird für den Wiederaufbau gebraucht.' },
        { id: 'pult', name: 'Chronik-Pult', c: 1500, m: 10, z: 10, max: 1, zweck: 'Hier sammelt sich, was du über diesen Ort erfährst.' },
        { id: 'feldbett', name: 'Feldbett', c: 1000, m: 10, z: 3, max: 3, zweck: 'Jedes Bett ist Platz für einen weiteren Agenten hier drüben.' }
    ];

    // Die Räume (Kürzel, Art, Beschreibung). Die Anordnung kommt aus der eigenen Basis.
    const RAEUME = [
        ['z', 'ZENTRALE', 'Deine Zentrale. Alles steht noch, wo du es kennst. Nur hundert Jahre älter.'],
        ['f', 'FLUX-REAKTOR', 'Der Reaktor ist kalt. Grünspan auf allem, was einmal geglüht hat.'],
        ['tr', 'TRANSFORMATOREN-STATION', 'Die Spulen sind mit Spinnweben umwickelt.'],
        ['h', 'HOCHSPANNUNGS-VERTEILER', 'Die Isolatoren sind gesprungen. Nichts knistert mehr.'],
        ['a', 'ARTEFAKT-ARCHIV', 'Die Regale stehen schief. Es riecht nach altem Papier.'],
        ['p', 'PARADOXON-FILTER', 'Die Filtergläser sind trüb. Wer hindurchsieht, sieht doppelt.'],
        ['u', 'QUANTEN-LABOR', 'Zerbrochene Kolben. An der Wand eine Tafel voller Kreide.'],
        ['q', 'AGENTEN-QUARTIERE', 'Lange Reihen von Betten. Die meisten sind zusammengebrochen.'],
        ['d', 'DEKONTAMINATIONS-SCHLEUSE', 'Die Düsen sind verrostet. Die Schleuse steht halb offen.'],
        ['k', 'KRYO-DEPOT', 'Reif auf den Klappen. Irgendetwas kühlt hier noch.'],
        ['r', 'RESONANZ-KAMMER', 'Jeder Schritt klingt doppelt. Die Wände haben Risse wie Schallwellen.'],
        ['s', 'SERVER-HUB', 'Umgestürzte Schränke. Kabel wie Wurzeln.'],
        ['w', 'FUNK-RELAIS "HORIZONT"', 'Die Antenne hängt geknickt von der Decke.'],
        ['sc', 'SCANNER-PHALANX', 'Die Schüsseln starren blind an die Decke.'],
        ['an', 'ANOMALIE-DETEKTOR', 'Die Zeiger zittern, obwohl nichts angeschlossen ist.'],
        ['t', 'TECHNIK-DECK', 'Die Werkbank ist übersät mit halben Dingen.'],
        ['ki', 'KINETIK-LABOR', 'Stillstehende Pendel, grau vom Staub.'],
        ['m', 'MATERIE-DEKOMPRESSOR', 'Der Trichter ist voller Rost und Schraubenreste.'],
        ['g', 'RENAISSANCE-GENERATOR', 'Schrott stapelt sich bis unter die Decke.'],
        ['th', 'THERMO-KOPPLER', 'Aus der Tiefe kommt noch ein Rest Wärme.'],
        ['i', 'IMPULS-KONDENSATOR', 'Die Kammer ist von innen geschwärzt.'],
        ['fg', 'TEMPORAL TIME FORGE', 'Die Bögen sind erloschen. Es riecht noch nach Ozon.'],
        ['ky', 'KYBERNETIK-STATION', 'Greifarme hängen schlaff. Auf dem Tisch liegt Werkzeug.'],
        ['km', 'KI-KERNMATRIX', 'Der Kern glimmt nicht mehr. Fast nicht mehr.'],
        ['n', 'SUBRAUM-NEXUS', 'Hier liefen alle Leitungen zusammen.'],
        ['o', 'OSZILLATIONS-KAMMER', 'Ein kleines Zimmer. Die Bilder hängen schief.']
    ];

    // ---------- Spielstand ----------
    function stand() {
        if (!gameState.kehrseite || typeof gameState.kehrseite !== 'object') gameState.kehrseite = {};
        const s = gameState.kehrseite;
        // Wiederaufbau statt Rätsel: der alte Rätselstand wird geleert. Leeren statt löschen, weil gelöschte Felder
        // beim Speichern (merge) in der Cloud stehen blieben.
        if (s.fassung !== 3) Object.assign(s, { fassung: 3, funde: [], aufgaben: [], erkenntnisse: [], licht: [], besucht: [], moebel: [], ort: '', platz: 'tor', ende: null, strom: STROM_MAX, stromTs: Date.now() });
        if (!Array.isArray(s.moebel)) s.moebel = [];
        if (typeof s.platz !== 'string') s.platz = 'tor'; // wo der Starter-Agent steht
        if (typeof s.strom !== 'number') { s.strom = STROM_MAX; s.stromTs = Date.now(); }
        return s;
    }
    const sichern = () => { saveGameState(); };
    const anzahl = id => stand().moebel.filter(x => x === id).length;
    const eingerichtet = () => MOEBEL.every(m => anzahl(m.id) > 0);

    // Ohne Notstromgerät lädt nichts nach, mit ihm jede halbe Stunde einer.
    function strom() {
        const s = stand(), jetzt = Date.now();
        const takt = TAKT_STROM * (window.zeitFaktor ? window.zeitFaktor() : 1); // Admin-Testzeiten
        if (!anzahl('notstrom') || s.strom >= STROM_MAX) { s.stromTs = jetzt; return s.strom; }
        const n = Math.floor((jetzt - (s.stromTs || jetzt)) / takt);
        if (n > 0) { s.strom = Math.min(STROM_MAX, s.strom + n); s.stromTs += n * takt; }
        return s.strom;
    }
    function verbrauche(menge) {
        if (strom() < menge) { melde(anzahl('notstrom') ? 'Zu wenig Strom. Er lädt mit der Zeit nach.' : 'Zu wenig Strom. In Raum 0 fehlt das Notstromgerät.'); return false; }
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
    const zahlText = n => (Number(n) || 0).toLocaleString('de-DE');

    let reise = null; // die laufende Aufzugfahrt; bis zur Ankunft ist der Agent in keinem Raum
    const agentHier = ort => !reise && mitBegleiter() && stand().platz === ort;

    // Die Stockwerke wie in der eigenen Basis: Zentrale oben, darunter in der Reihenfolge, in der gebaut wurde.
    function raeume() {
        const gebaut = (gameState.baseData || []).map(r => r.type === 'VAKUUM-SCHMIEDE' ? 'TEMPORAL TIME FORGE' : r.type);
        const platz = typ => { const i = gebaut.indexOf(typ); return typ === 'ZENTRALE' ? -1 : i < 0 ? 999 : i; };
        return RAEUME.map(([id, typ, satz]) => ({ id, typ, satz })).sort((a, b) => platz(a.typ) - platz(b.typ));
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
        // In der Ruine blitzt nichts (und die Vorschau-Klasse der Basis würde den großen Impuls-Raum schrumpfen).
        box.classList.remove('emp-active', 'emp-active-scaled');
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

    // ---------- Raum 0 ---------- (gezeichnet auf 340 x 250; gedämpfte Farben, aber nicht alles in einem Ton)
    let bildNr = 0; // Verläufe brauchen je Bild eigene Namen, sonst greifen zwei Bilder ineinander
    function nullBild() {
        const p = 'ks0-' + (++bildNr) + '-';
        const f = id => 'url(#' + p + id + ')';
        const verlauf = (id, a, b) => '<linearGradient id="' + p + id + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + a + '"/><stop offset="1" stop-color="' + b + '"/></linearGradient>';
        const defs = '<defs>' + verlauf('wand', '#2e2f1e', '#1d1e13') + verlauf('boden', '#2a2416', '#15110a') + verlauf('holz', '#ad7f4e', '#704a2a') + verlauf('nuss', '#74502f', '#3a2615')
            + verlauf('petrol', '#64949a', '#2a4a50') + verlauf('stahl', '#a9b2b4', '#525a5d') + verlauf('messing', '#f0d183', '#8d6c2c') + verlauf('rot', '#b25742', '#6e2c20')
            + '<radialGradient id="' + p + 'schein"><stop offset="0" stop-color="#ffe9a8" stop-opacity="0.5"/><stop offset="1" stop-color="#ffe9a8" stop-opacity="0"/></radialGradient></defs>';
        const schatten = (x, y, r) => '<ellipse cx="' + x + '" cy="' + y + '" rx="' + r + '" ry="4.5" fill="#000" opacity="0.45"/>';

        // Raum: Wände, Dielen, Risse, Spinnweben, die Tür mit der 0
        const raum = '<path d="M0 0h340v250H0z" fill="#0d0e09"/><path d="M0 0l40 30h260l40-30z" fill="#15160e"/>'
            + '<path d="M40 30h260v150H40z" fill="' + f('wand') + '" stroke="#383a23"/><path d="M40 168h260" stroke="#35361f" stroke-width="3"/>'
            + '<path d="M0 250l40-70h260l40 70z" fill="' + f('boden') + '"/><path d="M40 180L0 250M92 180L68 250M144 180l-8 70M196 180l8 70M248 180l24 70M300 180l40 70M24 208h292M10 232h320" stroke="#100d07" stroke-width="1.2" fill="none"/>'
            + '<path d="M56 30l6 13-4 11 9 15M290 46l-9 12 6 17-5 9M232 30l-4 10 7 8" stroke="#0e0f08" fill="none"/>'
            + '<path d="M40 30l26 22M40 30l10 30M40 30l34 8M46 44q8 0 14-8M300 30l-24 20M300 30l-8 30M300 30l-32 7M294 46q-8 0-14-9" stroke="#c8ccc0" stroke-width="0.6" opacity="0.3" fill="none"/>'
            + '<path d="M141 79h58v101h-58z" fill="#3b3c27" stroke="#5a5b3d" stroke-width="2"/><path d="M146 84h48v96h-48z" fill="' + f('nuss') + '" stroke="#20140a"/>'
            + '<path d="M158 84v96M170 84v96M182 84v96" stroke="#2a1b0e" fill="none"/><path d="M146 100h40M146 158h40" stroke="#565f62" stroke-width="4"/>'
            + '<g fill="#a9b2b4"><circle cx="150" cy="100" r="1.2"/><circle cx="164" cy="100" r="1.2"/><circle cx="178" cy="100" r="1.2"/><circle cx="150" cy="158" r="1.2"/><circle cx="164" cy="158" r="1.2"/><circle cx="178" cy="158" r="1.2"/></g>'
            + '<circle cx="187" cy="131" r="3.2" fill="' + f('messing') + '" stroke="#4a3810"/><path d="M162 65h16v12h-16z" fill="' + f('messing') + '" stroke="#4a3810"/><text x="170" y="74.5" font-size="10" font-family="monospace" font-weight="bold" text-anchor="middle" fill="#2a1b0e">0</text>';
        const schlitz = '<path d="M150 176h40v5h-40z" fill="#ffe9a8" opacity="0.35"/><path d="M150 177h40v3h-40z" fill="#fff1bd"/><path d="M146 181h48l16 21h-80z" fill="#ffe9a8" opacity="0.16"/>';

        // Werkbank mit Werkzeugwand, links
        const werkbank = schatten(92, 193, 54)
            + '<path d="M50 90h84v48H50z" fill="' + f('nuss') + '" stroke="#241608" stroke-width="2"/>'
            + '<path d="M56 95h72M56 133h72" stroke="#1e1208" stroke-width="1.6" stroke-dasharray="1.6 6" fill="none"/>'
            + '<path d="M63 103v28" stroke="#c29058" stroke-width="4" stroke-linecap="round"/><path d="M55 98h16v7H55z" fill="' + f('stahl') + '" stroke="#2c3032"/>'
            + '<path d="M76 99l22 5-1 10-21-9z" fill="' + f('stahl') + '" stroke="#2c3032"/><path d="M76 105l3 3 1-1.6 3 3 1-1.6 3 3 1-1.6 3 3 1-1.6 3 3 1-1.6" stroke="#2c3032" fill="none"/><path d="M98 102q11 1 9 10l-11 4z" fill="' + f('rot') + '" stroke="#3f1a12"/>'
            + '<path d="M117 101v27" stroke="#b8c0c2" stroke-width="4" stroke-linecap="round"/><path d="M113 96a6 6 0 1 0 8 0v5h-8z" fill="#b8c0c2" stroke="#525a5d"/>'
            + '<g fill="none" stroke="#d08234" stroke-width="2"><ellipse cx="126" cy="120" rx="5" ry="9"/><ellipse cx="126" cy="121" rx="3" ry="7"/></g>'
            + '<path d="M87 118v8" stroke="#b8c0c2" stroke-width="2"/><rect x="84" y="125" width="6" height="11" rx="2.5" fill="#d3ab33" stroke="#5a4510"/>'
            + '<path d="M51 164v28M133 164v28" stroke="#6d7679" stroke-width="5"/><path d="M51 187h82M51 167l24 19M133 167l-24 19" stroke="#454d50" stroke-width="2" fill="none"/>'
            + '<path d="M92 172h28v15H92z" fill="' + f('holz') + '" stroke="#2a1b0e"/><path d="M92 179h28M101 172v15M111 172v15" stroke="#4a3018" fill="none"/>'
            + '<path d="M42 154h100v7H42z" fill="' + f('holz') + '" stroke="#2a1b0e"/><path d="M42 161h100v3H42z" fill="#4a3018"/><path d="M50 157h26M96 156h34M72 159h16" stroke="#5f3d1e" stroke-width="0.8" fill="none"/>'
            + '<g fill="#4f6b82" stroke="#1e2c38"><path d="M47 143h7v11h-7zM60 143h7v11h-7z"/><path d="M54 148h6v3h-6z"/></g><path d="M67 149h9M76 145v9" stroke="#b8c0c2" stroke-width="2"/>'
            + '<path d="M88 141h23v13H88z" fill="' + f('rot') + '" stroke="#3f1a12"/><path d="M93 141v-3q0-3 3-3h7q3 0 3 3v3" fill="none" stroke="#3f1a12" stroke-width="2.5"/><path d="M88 146h23" stroke="#3f1a12"/><path d="M96 144h7v4h-7z" fill="' + f('messing') + '"/>'
            + '<circle cx="121" cy="149" r="4.5" fill="' + f('messing') + '" stroke="#8d6c2c" stroke-dasharray="2 1.5" stroke-width="2.5"/><circle cx="121" cy="149" r="1.5" fill="#3c2816"/>'
            + '<path d="M129 143h10v11h-10z" fill="#8fbab4" opacity="0.5" stroke="#c4ddd8"/><path d="M130 140h8v3h-8z" fill="#8d6c2c"/><path d="M131 150l5-3M132 152l5-2" stroke="#d8dee0" stroke-width="0.8" fill="none"/>';

        // Chronik-Pult mit aufgeschlagenem Buch und grüner Leselampe, rechts neben der Tür
        const pult = schatten(224, 193, 29)
            + '<circle cx="232" cy="136" r="30" fill="' + f('schein') + '"/>'
            + '<path d="M207 186h34l5 7h-44z" fill="' + f('nuss') + '" stroke="#20140a"/><path d="M214 152h20l-2 34h-16z" fill="' + f('holz') + '" stroke="#2a1b0e"/>'
            + '<path d="M219 159h10v20h-10z" fill="none" stroke="#4a3018" stroke-width="1.4"/><circle cx="224" cy="169" r="2.6" fill="' + f('messing') + '"/>'
            + '<path d="M200 150l7-15h35l8 15z" fill="' + f('nuss') + '" stroke="#20140a"/><path d="M200 150h50v4h-50z" fill="#4a3018" stroke="#20140a"/>'
            + '<path d="M207 148l3-11q7-3 14 0v11q-8-3-17 0z" fill="#e6dcbc" stroke="#7a6a44"/><path d="M224 137q7-3 14 0l4 11q-10-3-18 0z" fill="#f2ead0" stroke="#7a6a44"/>'
            + '<path d="M212 140h9M211 142.5h10M210 145h11M227 140h9M227 142.5h10M227 145h11" stroke="#7a6a44" stroke-width="0.7" fill="none"/><path d="M224 147q1 7 5 12" stroke="#b25742" stroke-width="2" fill="none"/>'
            + '<path d="M247 148v-17q0-7-8-8" stroke="#d9b45e" stroke-width="2" fill="none"/><path d="M228 125q1-9 11-9t11 9z" fill="#3f7a52" stroke="#1f3f2a"/><path d="M231 126h16" stroke="#fff1bd" stroke-width="2"/>'
            + '<path d="M201 144h6v5h-6z" fill="#27323c" stroke="#10161c"/><path d="M204 144q-4-10 5-18q0 10-4 18z" fill="#e8e2cc" stroke="#8a8468" stroke-width="0.6"/>';

        // Notstromgerät mit Tank, Manometer und Warnstreifen, rechts außen
        const notstrom = schatten(280, 193, 30)
            + '<path d="M259 181q-18 3-13 14t-20 12" stroke="#15110b" stroke-width="3.5" fill="none"/>'
            + '<path d="M300 157h7q4 0 4-6v-18" stroke="#7d878a" stroke-width="5" fill="none"/><path d="M307 132h8" stroke="#525a5d" stroke-width="3"/>'
            + '<path d="M262 188v5M296 188v5" stroke="#142426" stroke-width="6"/>'
            + '<rect x="256" y="146" width="46" height="43" rx="5" fill="' + f('petrol') + '" stroke="#132224" stroke-width="2"/><path d="M259 150h40" stroke="#9cc4c6" stroke-width="1" opacity="0.6"/>'
            + '<rect x="262" y="132" width="32" height="15" rx="7" fill="' + f('rot') + '" stroke="#3f1a12"/><path d="M274 128h8v5h-8z" fill="' + f('stahl') + '"/><path d="M270 133v13M288 133v13" stroke="#5a2318" fill="none"/>'
            + '<circle cx="269" cy="161" r="8.5" fill="#efe6c8" stroke="#d9b45e" stroke-width="2.6"/><path d="M263 161h2M269 155v2M275 161h-2" stroke="#3a3420" fill="none"/><path d="M269 161l4-5" stroke="#b23a28" stroke-width="1.6"/>'
            + '<path d="M283 155h14M283 159.5h14M283 164h14" stroke="#132224" stroke-width="2.2" fill="none"/>'
            + '<circle cx="286" cy="170" r="2" fill="#74f09a"/><circle cx="293" cy="170" r="2" fill="#ffd458"/>'
            + '<path d="M258 175h42v9h-42z" fill="#d3ab33"/><path d="M261 184l7-9M271 184l7-9M281 184l7-9M291 184l7-9" stroke="#1a1a12" stroke-width="3.4" fill="none"/>';

        // Feldbetten aus Eisen, jedes mit eigener Decke
        const DECKEN = [['#b08c3e', '#5a4318', '#dcc078'], ['#4a6a85', '#1f3040', '#86a6be'], ['#93493c', '#3f1a12', '#c88470']];
        const bett = (x, [farbe, rand, streifen]) => '<g transform="translate(' + x + ' 204)">' + schatten(44, 37, 43)
            + '<path d="M4 37V7q0-4 4-4t4 4v30M76 37V17q0-4 4-4t4 4v20" stroke="#7d878a" stroke-width="3" fill="none"/><path d="M4 9h8M4 15h8" stroke="#7d878a" stroke-width="2"/>'
            + '<path d="M5 23h78v6H5z" fill="' + f('stahl') + '" stroke="#23282a"/>'
            + '<rect x="8" y="14" width="72" height="10" rx="3" fill="#d4cbab" stroke="#6a6448"/><path d="M16 15v8M25 15v8" stroke="#a89f80" fill="none"/>'
            + '<path d="M11 15q0-9 10-9t11 4q1 5-1 6z" fill="#f0e9d2" stroke="#7a7458"/>'
            + '<path d="M32 12q22-4 48 1l2 12q-3 4-9 4H37q-6-7-5-17z" fill="' + farbe + '" stroke="' + rand + '"/><path d="M41 11q-3 9 0 18M45 11q-3 9 0 18" stroke="' + streifen + '" stroke-width="1.6" fill="none"/><path d="M34 17q24 3 46 0" stroke="' + rand + '" fill="none" opacity="0.6"/></g>';

        // Emaillierte Hängelampe an der Kette
        const lampe = '<path d="M170 0v28" stroke="#6a6448" stroke-width="2.4" stroke-dasharray="4 2"/>'
            + '<path d="M152 48L72 238h196L188 48z" fill="#ffe9a8" opacity="0.06"/><circle cx="170" cy="50" r="46" fill="' + f('schein') + '"/>'
            + '<path d="M166 25h8v7h-8z" fill="' + f('messing') + '" stroke="#4a3810"/><path d="M150 47q3-17 20-17t20 17z" fill="#356656" stroke="#16281f" stroke-width="1.5"/>'
            + '<path d="M157 41q4-7 13-8" stroke="#8fc4ae" stroke-width="1.5" fill="none" opacity="0.8"/><ellipse cx="170" cy="52" rx="6" ry="6.5" fill="#fff3c4"/><path d="M167 51l3 4 3-4" stroke="#c08a2a" fill="none"/><path d="M149 47h42" stroke="#d9b45e" stroke-width="3"/>';

        const hat = id => anzahl(id) > 0;
        return '<svg viewBox="0 0 340 250" preserveAspectRatio="none">' + defs + raum + schlitz
            + (hat('werkbank') ? werkbank : '') + (hat('pult') ? pult : '') + (hat('notstrom') ? notstrom : '')
            + [20, 126, 232].slice(0, anzahl('feldbett')).map((x, i) => bett(x, DECKEN[i])).join('')
            + (hat('lampe') ? lampe : '<path d="M0 0h340v250H0z" fill="#000" opacity="0.7"/>' + schlitz)
            + '</svg>';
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

    // Solange Raum 0 nicht steht, hat jemand mit Kreide an das Tor gezeichnet, wo es zuerst hingeht.
    function torBild() {
        const kreide = eingerichtet() ? '' : '<g stroke="#e8f4e8" stroke-width="4" fill="none" stroke-linecap="round" stroke-linejoin="round" opacity="0.85"><path d="M292 166q-4-40 1-84M278 100l15-20 14 21"/></g>'
            + '<g fill="#e8f4e8" opacity="0.9" font-family="monospace" font-size="15" text-anchor="middle"><text x="291" y="184" transform="rotate(-4 291 184)">ZUERST</text><text x="291" y="201" transform="rotate(-4 291 201)">HIER</text></g>';
        return '<svg viewBox="0 0 340 250" preserveAspectRatio="xMidYMid slice"><rect width="340" height="250" fill="#101109"/>'
            + '<path d="M0 214h340v36H0z" fill="#1a1812"/>'
            + '<path d="M98 214V92q72-96 144 0v122z" fill="#07090a" stroke="#454b44" stroke-width="7"/>'
            + '<path d="M108 214V97q62-80 124 0v117z" fill="#17130e"/>'
            + '<g stroke="#08070a" stroke-width="3" fill="none"><path d="M128 74v140M150 52v162M190 52v162M212 74v140"/></g>'
            + '<path d="M170 42l-4 62 8 48-6 62" stroke="#000" stroke-width="5" fill="none"/><path d="M170 84l-2 44 4 40" stroke="#39ff88" stroke-width="1.6" fill="none" opacity="0.8"/>'
            + '<g fill="#2a2e2a"><path d="M108 108l54 3v10l-54-3zM181 118l51-10v10l-51 11zM108 170h124v10H108z"/></g>'
            + '<g fill="none" stroke="#6a6050" stroke-width="3"><circle cx="156" cy="142" r="7"/><circle cx="186" cy="147" r="7"/></g>'
            + verfallBild('tor').replace(/^<svg[^>]*>|<\/svg>$/g, '')
            + kreide + '</svg>';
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
        #kehrseite .ks-knopf:disabled { opacity:0.4; cursor:default; box-shadow:none; }
        #kehrseite .ks-etage { display:flex; gap:10px; align-items:stretch; height:128px; padding:4px; box-sizing:border-box; border:0; border-bottom:2px solid #262c1d; background:#0b0d08; cursor:pointer; content-visibility:auto; contain-intrinsic-size:auto 128px; flex-shrink:0; }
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
        #kehrseite .ks-klein { position:relative; width:160px; flex-shrink:0; border-radius:4px; overflow:hidden; background:#090a07; pointer-events:none; }
        #kehrseite .ks-etage .ks-info { flex:1; }
        #kehrseite .ks-klein > svg { display:block; width:100%; height:100%; }
        #kehrseite .ks-info { display:flex; flex-direction:column; justify-content:center; gap:4px; min-width:0; font-size:11px; color:#7a8468; }
        #kehrseite .ks-info b { font-family:Orbitron, monospace; font-size:11px; letter-spacing:1px; color:#c7d6ae; overflow-wrap:anywhere; }
        #kehrseite .ks-info em { font-style:normal; color:#e8c860; }
        #kehrseite .ks-satz { margin:0; text-align:center; font-size:12px; line-height:1.6; color:#8c9678; }
        #kehrseite .ks-szene { position:relative; width:100%; max-width:420px; height:250px; flex-shrink:0; margin:0 auto; border:1px solid #2a3022; border-radius:6px; overflow:hidden; background:#090a07; -webkit-tap-highlight-color:transparent; }
        #kehrseite .ks-szene > svg { display:block; width:100%; height:100%; }
        #kehrseite .ks-raum { border:0; border-radius:0; }
        #kehrseite .ks-szene > .ks-raum { position:absolute; inset:0; height:100%; margin:0; }
        #kehrseite .ks-raum > * { pointer-events:none; }
        #kehrseite .ks-raum .r-back { background:#10120c; border-color:#242a1c; }
        #kehrseite .ks-raum .r-floor { background:#19170f; }
        #kehrseite .ks-raum .r-left, #kehrseite .ks-raum .r-right { background:#0c0d08; }
        #kehrseite .ks-raum .r-floor-grid { opacity:0.18; filter:sepia(1); }
        #kehrseite .ks-szene .ks-raum > .fixed-item { filter:sepia(0.75) saturate(0.55) brightness(0.68) contrast(1.05) !important; }
        #kehrseite .ks-klein .ks-raum { filter:sepia(0.7) saturate(0.6) brightness(0.85); }
        #kehrseite .ks-klein .ks-raum > .fixed-item { filter:none !important; box-shadow:none !important; }
        #kehrseite .ks-raum .fixed-item, #kehrseite .ks-raum .fixed-item *, #kehrseite .ks-raum .fixed-item::before, #kehrseite .ks-raum .fixed-item::after, #kehrseite .ks-raum .fixed-item *::before, #kehrseite .ks-raum .fixed-item *::after { animation:none !important; } /* Ruine: nichts bewegt sich, das schont auch das Handy */
        #kehrseite .ks-raum .kern-ring-accel { visibility:hidden; }
        #kehrseite .ks-deko { position:absolute; inset:0; z-index:15; pointer-events:none; }
        #kehrseite .ks-deko svg { display:block; width:100%; height:100%; }
        #kehrseite .ks-dunkel { position:absolute; inset:0; z-index:20; background:radial-gradient(circle at 50% 30%, rgba(0,4,10,0.25), rgba(0,0,4,0.65)); pointer-events:none; }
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
        #kehrseite .ks-torszene { cursor:pointer; }
        #kehrseite .ks-torszene span { position:absolute; left:0; right:0; bottom:6px; text-align:center; font-size:11px; letter-spacing:2px; color:#c7d6ae; text-shadow:0 0 4px #000, 0 0 4px #000; }
        #kehrseite .ks-karte { border:1px solid #56613f; border-radius:6px; background:#0e100a; padding:14px; }
        #kehrseite .ks-karte h4 { margin:0 0 8px; font-family:Orbitron, monospace; font-size:12px; letter-spacing:1px; color:#e8c860; }
        #kehrseite .ks-karte p { margin:0 0 8px; font-size:13px; line-height:1.7; color:#d5dcc4; white-space:pre-line; }
        #kehrseite .ks-konto { display:flex; flex-wrap:wrap; justify-content:center; gap:4px 14px; font-size:11px; color:#8c9678; }
        #kehrseite .ks-konto b { color:#e8c860; }
        #kehrseite .ks-angebot p { margin:0 0 6px; font-size:12px; line-height:1.5; }
        #kehrseite .ks-angebot p.ks-preis { color:#c9bd92; font-size:11px; }
        #kehrseite .ks-angebot .ks-knopf { padding:9px; }
        #kehrseite .ks-angebot.steht { opacity:0.6; }
        #kehrseite .ks-meldung { position:absolute; left:50%; top:60px; transform:translateX(-50%); width:min(90%, 420px); box-sizing:border-box; padding:12px 14px; border:1px solid #56613f; border-radius:6px; background:#10130c; text-align:center; font-size:13px; line-height:1.6; color:#ffe9a8; z-index:45; }`;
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
        const leeren = knopf('Raum 0 leeren (neu testen)', '', () => {
            if (!sicher) { sicher = true; leeren.textContent = 'Wirklich? Die Möbel sind dann weg'; leeren.classList.add('warm'); return; }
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
        }), leeren, knopf('Schließen', 'leise', menueZu));
        menue.appendChild(karte);
        menue.onclick = e => { if (e.target === menue) menueZu(); };
        fenster.appendChild(menue);
    }
    // Tor und Chef bleiben; das Geld für die Möbel gibt es nicht zurück.
    function neuStarten() {
        if (!istAdmin()) return;
        clearTimeout(reiseUhr);
        reise = null;
        Object.assign(stand(), { moebel: [], ort: '', platz: 'tor', strom: STROM_MAX, stromTs: Date.now() });
        sichern();
        hoch();
        melde('Raum 0 ist wieder leer.');
    }

    function zumTerminal(taste) {
        taste.disabled = true;
        const warten = new Promise(weiter => setTimeout(weiter, 1500)); // ohne Netz nicht hängen bleiben
        Promise.race([Promise.resolve(saveGameState()).catch(() => {}), warten]).then(() => { window.location.href = 'index.html'; });
    }

    // ---------- Übersicht: die eigene Basis, Etage für Etage, links der Aufzug ----------
    // Von oben nach unten: alle Räume, dann Raum 0, dann das Tor.
    const stockwerk = ort => ort === 'tor' ? raeume().length + 1 : ort === 'r0' ? raeume().length : Math.max(0, raeume().findIndex(r => r.id === ort));
    const stromfrei = ort => ort === 'r0' || ort === 'tor'; // der unterste Teil ist zu Fuß erreichbar, so bleibt niemand stecken
    let vorgewaehlt = false; // vor dem Tor angetippt: in der Übersicht gleich ausgewählt
    function uebersicht(box) {
        inUebersicht = true;
        let gewaehlt = false;
        const hinweis = el('p', 'ks-wahl', agentName() + ' ausgewählt (Lvl ' + ((starter() || {}).level || 1) + '). Ziel-Stockwerk antippen');
        const s = stand(), liste = raeume(), dabei = mitBegleiter(), fertig = eingerichtet();
        box.appendChild(el('p', 'ks-satz', !dabei ? 'Der Aufzug hängt fest. Ohne deinen Starter-Agent kannst du dich hier nur umsehen.'
            : fertig ? 'Raum 0 steht. Oben wartet die Agentur auf den Wiederaufbau.'
            : 'Am Tor zeigt ein Kreidepfeil nach oben: „Zuerst hier.“'));
        if (dabei) box.appendChild(el('p', 'ks-satz', 'Losschicken: Starter-Agent antippen, „Agent zuweisen“, dann das Stockwerk. Nach oben kostet 1 Strom, zu Raum 0 und zum Tor nichts.'));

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
        const etage = (ort, klasse, bild, titel, stand2, merke, tat) => {
            const e = el('div', 'ks-etage' + klasse), info = el('div', 'ks-info');
            e.dataset.raum = ort;
            info.append(el('b', '', titel), el('span', '', stand2));
            if (merke) info.appendChild(el('em', '', merke));
            e.append(bild, info);
            e.onclick = () => {
                if (gewaehlt && s.platz !== ort) return fahre(ort, true);
                tat();
            };
            stockwerke.appendChild(e);
            if ((dabei ? s.platz : s.ort) === ort) ziel = e;
            return e;
        };
        liste.forEach(raum => {
            const bild = el('div', 'ks-klein bunker-room-preview-wrap'), vor = el('div', 'bunker-room-preview ks-raum');
            vor.id = 'ks-vor-' + raum.id;
            vor.innerHTML = WAENDE;
            bild.appendChild(vor);
            if (agentHier(raum.id)) bild.insertAdjacentHTML('beforeend', vorschauFigur());
            etage(raum.id, '', bild, anzeigeName(raum.typ), 'In Trümmern', '', () => { ton(700, 0.05); betrete(raum.id); });
            vorschauen.push([vor, raum.typ]);
        });
        const bildNull = el('div', 'ks-klein'), teile = MOEBEL.filter(m => anzahl(m.id)).length;
        bildNull.innerHTML = nullBild() + (agentHier('r0') ? vorschauFigur() : '');
        etage('r0', fertig ? '' : ' neu', bildNull, 'RAUM 0', fertig ? 'Eingerichtet' : teile + ' / ' + MOEBEL.length + ' aufgestellt', fertig ? '' : 'Zuerst hier', () => { ton(700, 0.05); betrete('r0'); });
        const bildTor = el('div', 'ks-klein');
        bildTor.innerHTML = torBild() + (agentHier('tor') ? vorschauFigur() : '');
        etage('tor', ' ks-tor', bildTor, 'DAS TOR', 'Zurück', '', () => { ton(400, 0.08); zeige(torAnsicht); });

        box.appendChild(bunker);
        vorschauen.forEach(([vor, typ]) => moebliere(vor, typ));
        const figur = bunker.querySelector('.ks-agent');
        const waehle = () => {
            gewaehlt = true;
            figur.classList.add('bunker-agent-figure-selected');
            box.appendChild(hinweis);
            // Solange Raum 0 nicht steht, rückt er gleich ins Bild.
            if (!fertig && s.platz !== 'r0') bunker.querySelector('.ks-etage[data-raum="r0"]').scrollIntoView({ block: 'center', behavior: 'smooth' });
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
        if (!r.bleiben && r.unberuehrt) return betrete(r.nach);
        const hoehe = mitte.scrollTop;
        zeige(uebersicht);
        mitte.scrollTop = hoehe;
    }
    // Schickt den Starter-Agent ins Stockwerk "ziel" (Raum-Kürzel, 'r0' oder 'tor').
    function fahre(ziel, bleiben) {
        const s = stand(), von = s.platz;
        if (!mitBegleiter()) return;
        if (reise) return melde(agentName() + ' ist noch unterwegs.');
        if (von === ziel) return betrete(ziel);
        if (!stromfrei(ziel) && !verbrauche(1)) return;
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
    const fahrKnopf = (ziel, beschriftung) => knopf((beschriftung || '▼ ' + agentName() + ' hierher schicken') + (stromfrei(ziel) ? '' : ' (1 Strom)'), 'warm', () => fahre(ziel));
    // Auch vor dem Tor in der großen Ansicht: den Agenten antippen, dann in der Übersicht den Raum.
    const antippbar = szene => {
        const figur = szene.querySelector('.ks-begleiter');
        if (figur) figur.onclick = e => { e.stopPropagation(); agentMenue(() => { vorgewaehlt = true; hoch(); }); };
    };

    function betrete(ort) {
        if (ort === 'tor') return zeige(torAnsicht);
        stand().ort = ort;
        if (ort === 'r0') { ausbauOffen = false; return zeige(raumNull); }
        const raum = raeume().find(r => r.id === ort);
        if (raum) zeige(b => raumAnsicht(b, raum)); else zeige(uebersicht);
    }

    // Die große Ansicht des Tores: ein Antippen führt zurück in die eigene Basis.
    function torAnsicht(box) {
        neuZeichnen = () => zeige(torAnsicht);
        box.appendChild(el('p', 'ks-satz', 'Dasselbe Tor, von der anderen Seite. Dahinter brennt deine Basis.'));
        const szene = el('div', 'ks-szene ks-torszene');
        szene.innerHTML = torBild() + (agentHier('tor') ? begleiterFigur() : '') + '<span>ANTIPPEN: HINÜBERSEHEN</span>';
        szene.setAttribute('role', 'button');
        szene.onclick = () => window.torDurchgang({ zurueck: true }, () => window.closeKehrseite());
        box.appendChild(szene);
        antippbar(szene);
        if (agentHier('tor')) {
            if (!eingerichtet()) box.appendChild(fahrKnopf('r0', '▲ NACH OBEN ZU RAUM 0'));
            box.appendChild(knopf(agentName() + ' zurückschicken', 'leise', () => window.schickeStarterZurueck()));
        } else if (mitBegleiter()) box.appendChild(reise ? unterwegs() : fahrKnopf('tor'));
        else box.appendChild(el('p', 'ks-satz', 'Dein Starter-Agent ist in der Basis. Steht er dort vor dem Tor, nimmst du ihn mit.'));
        box.appendChild(knopf('◂ ÜBERSICHT', 'leise', hoch));
    }

    // ---------- Raum 0: einrichten und nachlesen ----------
    const bezahlbar = m => (gameState.credits || 0) >= m.c && (gameState.materieZellen || 0) >= m.m && (gameState.chronosZellen || 0) >= m.z;
    const preisText = m => [zahlText(m.c) + ' Credits', m.m && m.m + ' Materiezellen', m.z && m.z + ' Chronos-Zellen'].filter(Boolean).join(' · ');
    function kaufen(m) {
        if (!agentHier('r0') || anzahl(m.id) >= m.max || (m.id !== 'lampe' && !anzahl('lampe')) || !bezahlbar(m)) return;
        const s = stand();
        gameState.credits -= m.c;
        gameState.materieZellen -= m.m;
        gameState.chronosZellen -= m.z;
        if (m.id === 'notstrom') s.stromTs = Date.now();
        s.moebel = s.moebel.concat(m.id);
        sichern();
        if (typeof updateUI === 'function') updateUI();
        if (typeof window.logEreignis === 'function' && eingerichtet() && anzahl(m.id) === 1) window.logEreignis('Kehrseite: Raum 0 ist eingerichtet.');
        [440, 660].forEach((f, n) => setTimeout(() => ton(f, 0.14), n * 140));
        surren([40, 40, 80]);
        const hoehe = mitte.scrollTop;
        zeige(raumNull);
        mitte.scrollTop = hoehe;
        melde(m.name + ' steht.');
    }
    let ausbauOffen = false; // wie in der Basis: offenes Ausbaumenü ersetzt das Raumbild
    function raumNull(box) {
        neuZeichnen = () => zeige(raumNull);
        const da = agentHier('r0'), licht = anzahl('lampe') > 0;
        box.appendChild(el('p', 'ks-satz', 'RAUM 0 — ' + (licht ? 'Diesen Raum hat es in deiner Basis nie gegeben. Jemand hat ihn für dich freigehalten.'
            : 'Diesen Raum hat es in deiner Basis nie gegeben. Er ist leer und dunkel. Unter der Tür schimmert Licht.')));
        const szene = el('div', 'ks-szene');
        szene.innerHTML = nullBild();
        if (!ausbauOffen) box.appendChild(szene);
        if (!da) box.appendChild(mitBegleiter() ? (reise ? unterwegs() : fahrKnopf('r0'))
            : el('p', 'ks-satz', 'Ohne deinen Starter-Agent kannst du hier nur zusehen. Schick ihn in der Basis ans Tor und tippe es an.'));
        if (anzahl('pult')) box.appendChild(knopf('CHRONIK LESEN', 'warm', () => zeige(chronik)));
        if (eingerichtet()) box.appendChild(el('p', 'ks-satz', 'Raum 0 steht. Der Wiederaufbau oben kommt mit dem nächsten Update.'));
        box.appendChild(knopf(ausbauOffen ? 'AUSBAU-MENÜ SCHLIESSEN' : 'AGENTUR-AUSBAU ÖFFNEN', '', () => { ausbauOffen = !ausbauOffen; zeige(raumNull); }));
        if (ausbauOffen) {
            const konto = el('div', 'ks-konto');
            [['Credits', gameState.credits], ['Materiezellen', gameState.materieZellen], ['Chronos-Zellen', gameState.chronosZellen]].forEach(([name, wert]) => {
                const s = el('span', '', name + ' ');
                s.appendChild(el('b', '', zahlText(wert)));
                konto.appendChild(s);
            });
            box.appendChild(konto);
            MOEBEL.forEach(m => {
                const n = anzahl(m.id), voll = n >= m.max, karte = el('div', 'ks-karte ks-angebot' + (voll ? ' steht' : ''));
                karte.append(el('h4', '', m.name.toUpperCase() + (m.max > 1 ? ' · ' + n + ' / ' + m.max : '')), el('p', '', m.zweck));
                if (!voll) {
                    const sperre = !da ? 'Dein Starter-Agent muss hier sein' : m.id !== 'lampe' && !licht ? 'Erst die Werklampe' : !bezahlbar(m) ? 'Dafür reicht es noch nicht' : '';
                    const k = knopf(sperre || 'AUFSTELLEN', sperre ? '' : 'warm', () => kaufen(m));
                    k.disabled = !!sperre;
                    karte.append(el('p', 'ks-preis', preisText(m)), k);
                } else karte.appendChild(el('p', 'ks-preis', '✓ aufgestellt'));
                box.appendChild(karte);
            });
        }
        box.appendChild(knopf('◂ ÜBERSICHT', 'leise', hoch));
    }
    // Ein Eintrag von Anfang an, je ein weiterer mit jedem wiederaufgebauten Raum.
    function chronik(box) {
        neuZeichnen = () => zeige(chronik);
        const eintraege = (window.KEHRSEITE && window.KEHRSEITE.chronik) || [];
        eintraege.slice(0, 1 + (stand().aufgebaut || []).length).forEach(e => {
            const karte = el('div', 'ks-karte');
            karte.append(el('h4', '', text(e.titel)), el('p', '', text(e.text)));
            box.appendChild(karte);
        });
        box.appendChild(el('p', 'ks-satz', 'Mehr erfährst du, wenn oben wieder Räume stehen.'));
        box.appendChild(knopf('◂ ZURÜCK', 'leise', () => zeige(raumNull)));
    }

    // ---------- Räume oben: noch Ruine ----------
    function raumAnsicht(box, raum) {
        neuZeichnen = () => zeige(b => raumAnsicht(b, raum));
        box.appendChild(el('p', 'ks-satz', anzeigeName(raum.typ) + ' — ' + raum.satz));
        const szene = el('div', 'ks-szene'), innen = el('div', 'room-box ks-raum');
        innen.id = 'ks-gross';
        innen.innerHTML = WAENDE;
        szene.appendChild(innen);
        szene.insertAdjacentHTML('beforeend', '<div class="ks-dunkel"></div>');
        box.appendChild(szene);
        moebliere(innen, raum.typ);
        box.appendChild(el('p', 'ks-satz', eingerichtet() ? 'Hier liegt alles in Trümmern. Der Wiederaufbau kommt mit dem nächsten Update.'
            : 'Hier liegt alles in Trümmern. Ohne Raum 0 lässt sich nichts aufbauen.'));
        box.appendChild(knopf('◂ ÜBERSICHT', 'leise', hoch));
    }

    // ---------- Öffnen und Schließen ----------
    let stromUhr = 0;
    window.openKehrseite = function () {
        if (!basisGeladen) return;
        if (!fenster) baue();
        fenster.style.display = 'flex';
        menueZu();
        menueKnopf.style.display = istAdmin() ? '' : 'none';
        const neu = !gameState.kehrseite || gameState.kehrseite.fassung !== 3;
        stand();
        if (neu) sichern();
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

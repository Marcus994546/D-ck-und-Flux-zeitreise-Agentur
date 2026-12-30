// DIE KEHRSEITE: die eigene Basis als Ruine, hinter dem Tor (tor.js). Ganz unten, direkt über dem Tor, liegt Raum 0: Den gab es
// in der Basis nie. Er wird zuerst eingerichtet (mit normalen Währungen), danach wird oben wieder aufgebaut. Darüber alle Räume
// in derselben Anordnung wie in der eigenen Basis. Handeln kann nur der Starter-Agent dort, wo er gerade steht.
// Die Geschichte: kehrseite-texte.js (window.KEHRSEITE). Stand: gameState.kehrseite. Läuft nach base-app.js und tor.js.
(function () {
    const STROM_MAX = 20, TAKT_STROM = 30 * 60000;
    const FAHRT_STROM = 2; // eine Aufzugfahrt in einen Raum (zu Raum 0 und zum Tor nichts)
    const HOCH = 128; // Höhe eines Stockwerks
    const MS_PRO_PIXEL = 35; // Gehtempo wie in der Basis (base-app.js)

    // Was in Raum 0 aufgestellt werden kann. Preise in Credits (c), Materiezellen (m), Chronos-Zellen (z).
    const MOEBEL = [
        { id: 'lampe', name: 'Werklampe', c: 1000, m: 5, z: 0, max: 1, zweck: 'Licht in Raum 0. Ohne sie lässt sich nichts aufstellen.' },
        { id: 'notstrom', name: 'Notstromgerät', c: 2000, m: 30, z: 5, max: 1, zweck: 'Dein Strom lädt wieder: jede halbe Stunde einer.' },
        { id: 'werkbank', name: 'Werkbank', c: 3000, m: 25, z: 5, max: 1, zweck: 'Macht aus Schutt Baumaterial. Antippen, um Material suchen zu lassen.' },
        { id: 'pult', name: 'Holo-Projektor', c: 1500, m: 10, z: 10, max: 1, zweck: 'Antippen, um die Forschungsakte zu lesen: Berichte und Theorien deines Agenten.' },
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
    let ungesichert = false; // beim Drehen der Leitungen wird nicht jeder Tipp gespeichert (schont das Schreib-Kontingent)
    const sichern = () => { ungesichert = false; saveGameState(); };
    const spaeterSichern = () => { ungesichert = true; };
    const nachholen = () => { if (ungesichert) sichern(); };
    document.addEventListener('visibilitychange', () => { if (document.hidden) nachholen(); });
    const anzahl = id => stand().moebel.filter(x => x === id).length;
    const eingerichtet = () => MOEBEL.every(m => anzahl(m.id) > 0);

    // Ohne Notstromgerät lädt nichts nach, mit ihm jede halbe Stunde einer.
    function strom() {
        const s = stand(), jetzt = Date.now();
        const takt = bau.taktMinuten() * 60000 * (window.zeitFaktor ? window.zeitFaktor() : 1), max = bau.maxStrom(); // zeitFaktor: Admin-Testzeiten
        if (!anzahl('notstrom') || s.strom >= max) { s.stromTs = jetzt; return s.strom; }
        const n = Math.floor((jetzt - (s.stromTs || jetzt)) / takt);
        if (n > 0) { s.strom = Math.min(max, s.strom + n); s.stromTs += n * takt; }
        return s.strom;
    }
    function verbrauche(menge) {
        if (strom() < menge) { melde(anzahl('notstrom') ? 'Zu wenig Strom. Er lädt mit der Zeit nach.' : 'Zu wenig Strom. In Raum 0 fehlt das Notstromgerät.'); return false; }
        const s = stand();
        if (s.strom >= bau.maxStrom()) s.stromTs = Date.now();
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

    let fahrten = []; // alle laufenden Aufzugfahrten, in der Reihenfolge, in der der Aufzug sie erledigt
    const reise = () => fahrten.find(f => f.reise); // die des Starter-Agents; bis zur Ankunft ist er in keinem Raum
    const agentHier = ort => !reise() && mitBegleiter() && !wandert() && stand().platz === ort;

    // Die Stockwerke wie in der eigenen Basis: Zentrale oben, darunter in der Reihenfolge, in der gebaut wurde.
    function raeume() {
        const gebaut = (gameState.baseData || []).map(r => r.type === 'VAKUUM-SCHMIEDE' ? 'TEMPORAL TIME FORGE' : r.type);
        const platz = typ => { const i = gebaut.indexOf(typ); return typ === 'ZENTRALE' ? -1 : i < 0 ? 999 : i; };
        return RAEUME.map(([id, typ, satz]) => ({ id, typ, satz })).sort((a, b) => platz(a.typ) - platz(b.typ));
    }

    // ---------- Räume mit den eigenen Möbeln, vermodert ----------
    const WAENDE = '<div class="r-ceiling"></div><div class="r-left"></div><div class="r-right"></div><div class="r-back"></div><div class="r-floor"><div class="r-floor-grid"></div></div>';
    const zahl = (name, i) => { let h = i * 31; for (let n = 0; n < name.length; n++) h = (h * 33 + name.charCodeAt(n)) % 100003; return h; };
    // z: was beim Wiederaufbau schon erledigt ist (ohne z liegt alles da).
    function verfallBild(typ, z) {
        const risse = '<path d="M64 28l14 34-9 20 17 30-6 22M268 24l-10 30 18 26-8 40M180 178l8-30-14-22M44 120l26 12 6 20" stroke="#04050a" stroke-width="1.6" fill="none"/>';
        const moos = '<g fill="#3c5a2c" opacity="0.55"><path d="M0 250v-48q16 4 14 22q24-2 20 26zM340 250v-62q-18 4-14 24q-22 4-12 38zM286 30v30q-14 0-10-14q-18-4-8-16zM96 30q8 22 22 4v-4zM120 250q14-18 34 0z"/></g>';
        const netze = '<g stroke="#c8ccc0" stroke-width="0.7" fill="none" opacity="0.35"><path d="M0 0l52 52M0 0l18 66M0 0l68 16M10 37q12 2 27-9M16 57q20 0 41-30M340 0l-48 44M340 0l-14 62M340 0l-66 12M328 33q-12 4-28-9M322 54q-22-4-42-28"/></g>';
        const schutt = '<g fill="#1d1a12" stroke="#0a0906"><path d="M14 246l20-18 16 8 12-6 8 16zM256 248l12-20 22 6 10-10 24 24z"/><path d="M150 244l52-10 4 7-52 11z" fill="#2a2114"/></g>';
        const kabel = '<path d="M150 0q6 40 28 46t26 34" stroke="#0d0d0d" stroke-width="3" fill="none"/>';
        const gespiegelt = zahl(typ, 1) % 2 ? ' transform="translate(340 0) scale(-1 1)"' : '';
        const geraeumt = z && z.schutt, strom = z && z.strom;
        return '<svg viewBox="0 0 340 250" preserveAspectRatio="none"><g' + gespiegelt + '>' + risse + (strom ? '' : moos) + (geraeumt ? '' : netze + schutt) + (!strom && zahl(typ, 2) % 3 ? kabel : '') + '</g></svg>';
    }
    // Was als Möbelstück zählt: keine unsichtbaren Platzhalter, keine Lebewesen.
    const moebelStuecke = box => [...box.querySelectorAll(':scope > .fixed-item')].filter(d => d.classList.length > 1 && !/s-katze|i-chef/.test(d.className));
    // box muss schon im Dokument hängen und eine eigene id haben.
    // ---------- Was der Paradoxon-Filter drüben zeigt ----------
    // Keine fremden Welten wie in der Basis, sondern düstere: es brennt, und etwas geht um. Alles selbst gezeichnet.
    const flamme = (x, y, g, t) => '<g transform="translate(' + x + ' ' + y + ') scale(' + g + ')"><g class="ks-flamme" style="animation-delay:-' + t + 's">'
        + '<path d="M0 0C-16-2-18-18-9-30C-8-20-3-20-4-26C-7-40 2-46 5-58C8-44 17-40 15-26C19-28 20-33 19-37C27-24 24-3 0 0Z" fill="#ff6a12"/>'
        + '<path d="M1-2C-9-4-10-14-4-22C-3-15 1-16 1-22C2-28 7-30 7-37C11-28 17-20 12-10C10-5 6-2 1-2Z" fill="#ffd35a"/></g></g>';
    const geist = (x, y, g, t) => '<g transform="translate(' + x + ' ' + y + ') scale(' + g + ')"><g class="ks-geist" style="animation-delay:-' + t + 's">'
        + '<path d="M-17 34V-2C-17-28 17-28 17-2V34L11 27L6 35L0 27L-6 35L-11 27Z" fill="#cfeee6" opacity="0.62"/>'
        + '<ellipse cx="-6" cy="-6" rx="3.4" ry="5" fill="#04100e"/><ellipse cx="6" cy="-6" rx="3.4" ry="5" fill="#04100e"/><ellipse cx="0" cy="7" rx="3" ry="6" fill="#04100e"/></g></g>';
    const funken = [30, 76, 118, 171, 214, 262, 305].map((x, i) => '<circle class="ks-funke" cx="' + x + '" cy="' + (232 - i % 3 * 18) + '" r="' + (1.4 + i % 2) + '" fill="#ffb347" style="animation-delay:-' + (i * 0.7) + 's"/>').join('');
    const baum = x => '<path d="M' + x + ' 250l4-92-26-34 29 20 1-52 9 50 24-30-19 44 6 94z" fill="#070303"/>';
    const RISSE = [
        // Die Stadt brennt
        ['linear-gradient(180deg, #14060a, #5a1408 62%, #c2400c)',
            '<circle cx="80" cy="62" r="34" fill="#2a0d0d" opacity="0.8"/><circle cx="112" cy="48" r="26" fill="#1c0809" opacity="0.8"/>'
            + flamme(62, 132, 1.1, 0.2) + flamme(166, 100, 1.5, 0.9) + flamme(268, 138, 1.2, 0.5)
            + '<path d="M0 250V150h28v-22h40v34h30v-60h24l10-10 14 22h28v-18h34v74h24v-40h52v26h26v-20h30v114z" fill="#0b0405"/>'
            + '<path d="M40 150h8v12h-8zM112 126h8v12h-8zM136 144h8v12h-8zM182 130h8v12h-8zM252 158h8v12h-8zM300 176h8v12h-8zM72 188h8v12h-8z" fill="#ff8a1e"/>'
            + flamme(22, 250, 1, 1.3) + flamme(214, 250, 1.3, 0.4) + funken],
        // Im Gang gehen Geister um
        ['radial-gradient(circle at 50% 46%, #17403a, #04100f 70%)',
            '<g stroke="#2c5a50" stroke-width="1.6" fill="none"><path d="M0 0L124 82H216L340 0M0 250L124 168H216L340 250M124 82V168M216 82V168M46 30V220M294 30V220"/></g>'
            + geist(170, 132, 0.8, 1.6) + geist(92, 150, 1.5, 0) + geist(262, 120, 1.15, 2.8)],
        // Der Wald steht in Flammen
        ['linear-gradient(180deg, #0e0503, #3d0f05 55%, #9c3405)',
            flamme(66, 236, 1.9, 0.3) + flamme(152, 244, 1.4, 1.1) + flamme(236, 232, 2.1, 0.7) + flamme(312, 244, 1.5, 0.1)
            + baum(30) + baum(108) + baum(198) + baum(282) + flamme(112, 250, 1.1, 0.8) + flamme(204, 252, 0.9, 0.5) + funken],
        // Ein Friedhof unter rotem Mond
        ['linear-gradient(180deg, #100616, #24101c 60%, #0a0608)',
            '<circle cx="262" cy="54" r="30" fill="#b3261c"/><circle cx="252" cy="46" r="8" fill="#8c1a14"/>'
            + geist(190, 136, 1.3, 1) + '<path d="M0 196q90-22 170-4t170-6v64H0z" fill="#0b0709"/>'
            + '<g fill="#3c3440"><path d="M40 206v-38q0-18 18-18t18 18v38zM128 196v-30q0-14 14-14t14 14v30zM246 204v-44q0-20 20-20t20 20v44z"/></g>'
            + '<g stroke="#1b161e" stroke-width="3" fill="none"><path d="M58 162v22M50 170h16M266 154v24M258 163h16"/></g>' + geist(70, 184, 0.62, 2.2)],
        // Ein Zimmer brennt aus, niemand löscht
        ['linear-gradient(180deg, #060202, #2b0903 70%, #5e1c04)',
            '<g stroke="#3a1208" stroke-width="2" fill="none"><path d="M0 196H340M52 0V196M288 0V196"/></g>'
            + '<circle cx="170" cy="62" r="24" fill="#120806" stroke="#8a4a2a" stroke-width="3"/><path d="M170 62V46M170 62l13 8M158 44l9 14-6 9 8 16" stroke="#c98a5a" stroke-width="2" fill="none"/>'
            + flamme(58, 204, 1.7, 0.6) + flamme(286, 204, 1.9, 0.2)
            + '<g fill="#090302"><path d="M108 156h124v10H108zM116 166h8v46h-8zM216 166h8v46h-8zM146 128h44v28h-44zM70 150h12v62H70zM70 182h34v8H70zM96 190h7v22h-7z"/></g>'
            + flamme(136, 158, 0.8, 1.2) + flamme(206, 158, 1, 0.4) + geist(312, 104, 0.7, 3.4) + funken]
    ].map(([grund, inhalt], i) => '<div class="ks-riss" style="background:' + grund + '; animation-delay:' + (i * 6 - 30) + 's">'
        + '<svg viewBox="0 0 340 250" preserveAspectRatio="xMidYMid slice">' + inhalt + '</svg></div>').join('');
    function moebliere(box, typ, z) {
        const alt = window._roomAreaTargetId;
        window._roomAreaTargetId = box.id;
        try {
            window.reloadFurniture(typ);
        } catch (e) { console.error('Kehrseite: Möbel für ' + typ, e); }
        window._roomAreaTargetId = alt || 'room-area';
        if (typ === 'PARADOXON-FILTER') { // die Bilder der Basis gehören nicht hierher
            box.querySelectorAll('#dimension-glitch-layer').forEach(n => n.remove());
            if (window.stopParadoxAmbientEffects) window.stopParadoxAmbientEffects();
            if (z && z.fertig) box.insertAdjacentHTML('beforeend', '<div class="ks-risse">' + RISSE + '</div>');
        }
        // Der Herzmonitor zeigt erst im reparierten Raum etwas: einen Puls, obwohl die Kammer leer ist (siehe impuls.js).
        box.querySelectorAll('.i-monitor').forEach(m => { // was beim Aufbau aus der Basis drinsteht, gilt hier nicht
            const heil = !!(z && z.fertig);
            m.classList.toggle('geist', heil);
            m.classList.toggle('flach', !heil);
            m.classList.remove('rot');
            m.querySelector('.im-puls').textContent = '♥ --';
            m.querySelector('.im-zeit').textContent = '';
        });
        // Drüben ist das Archiv leer: Die Artefakte liegen in der Basis. Ist es wieder aufgebaut, zeigt es die Fundstücke.
        box.querySelectorAll('.regal-artifact-icon, #artifact-fallback-display').forEach(n => n.remove());
        if (typ === 'ARTEFAKT-ARCHIV' && z && z.fertig) bau.stelleFundeAus(box, box.id === 'ks-gross');
        // In der Ruine blitzt nichts (und die Vorschau-Klasse der Basis würde den großen Impuls-Raum schrumpfen).
        box.classList.remove('emp-active', 'emp-active-scaled');
        // Alles steht ein wenig schief.
        if (z && z.fertig) return box.querySelectorAll(':scope > .fixed-item').forEach(ding => ding.classList.add('ks-heil'));
        moebelStuecke(box).forEach((ding, i) => {
            if (z && z.heil && z.heil.has(i)) return ding.classList.add('ks-heil'); // repariert: steht wieder gerade
            if (z && z.kaputt && z.kaputt.has(i)) ding.classList.add('ks-kaputt');
            const schief = zahl(typ, i) % 11 - 5;
            ding.style.rotate = (ding.offsetWidth > 150 ? schief / 4 : schief) + 'deg';
            ding.style.translate = '0 ' + Math.abs(schief) % 4 + 'px';
        });
        const deko = el('div', 'ks-deko');
        deko.innerHTML = verfallBild(typ, z);
        box.appendChild(deko);
    }

    // ---------- Raum 0 ---------- (gezeichnet auf 340 x 250. Alles stammt aus der Basis, ist also Zukunft:
    // so schlicht wie dort, mit dunklem Metall, Leuchtkanten und Holos)
    let bildNr = 0; // Verläufe brauchen je Bild eigene Namen, sonst greifen zwei Bilder ineinander
    function nullBild() {
        const p = 'ks0-' + (++bildNr) + '-';
        const f = id => 'url(#' + p + id + ')';
        const verlauf = (id, a, b) => '<linearGradient id="' + p + id + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + a + '"/><stop offset="1" stop-color="' + b + '"/></linearGradient>';
        const defs = '<defs>' + verlauf('metall', '#2c3128', '#141711') + verlauf('tuer', '#272c23', '#161a13')
            + verlauf('kegel', 'rgba(255,233,168,0.20)', 'rgba(255,233,168,0)') + verlauf('holo', 'rgba(95,208,192,0)', 'rgba(95,208,192,0.38)')
            + '<radialGradient id="' + p + 'schein"><stop offset="0" stop-color="#ffe9a8" stop-opacity="0.38"/><stop offset="1" stop-color="#ffe9a8" stop-opacity="0"/></radialGradient></defs>';
        const schatten = (x, y, r) => '<ellipse cx="' + x + '" cy="' + y + '" rx="' + r + '" ry="4" fill="#000" opacity="0.55"/>';
        const puls = (werte, dauer) => '<animate attributeName="opacity" values="' + werte + '" dur="' + dauer + 's" repeatCount="indefinite"/>';
        const lauf = (bis, dauer) => '<animate attributeName="stroke-dashoffset" from="0" to="' + bis + '" dur="' + dauer + 's" repeatCount="indefinite"/>';

        // Raum wie in der Basis, mit Leuchtleisten; dazu die Schiebetür mit der 0
        const raster = [60, 87.5, 115, 142.5, 170, 197.5, 225, 252.5, 280].map(x => 'M' + x + ' 180L' + (170 + (x - 170) * 1.31) + ' 250').join('') + 'M31 196h278M17 221h306';
        const raum = '<path d="M0 0h340v250H0z" fill="#0b0c08"/><path d="M0 0h340l-40 30H40z" fill="#1a1c12"/><path d="M0 0l40 30v150L0 250zM340 0l-40 30v150l40 70z" fill="#12130d"/>'
            + '<path d="M40 30h260v150H40z" fill="#0e0f0a"/><path d="M0 250l40-70h260l40 70z" fill="#14160f"/><path d="' + raster + '" stroke="#8a9660" stroke-opacity="0.17" fill="none"/>'
            + '<path d="M40 30v150M300 30v150M80 30v150M260 30v150" stroke="#8a9660" stroke-opacity="0.12" fill="none"/>'
            + '<path d="M0 250l40-70h260l40 70" stroke="#5fd0c0" stroke-opacity="0.35" stroke-width="1.5" fill="none"/>'
            + '<path d="M144 180v-88l6-6h40l6 6v88z" fill="#1d2119" stroke="#5a6048" stroke-width="1.5"/><path d="M149 93h42v87h-42z" fill="' + f('tuer') + '"/>'
            + '<path d="M170 93v87" stroke="#070805" stroke-width="2"/><path d="M155 103v68M185 103v68" stroke="#8a9660" stroke-opacity="0.22"/>'
            + '<path d="M159 89h22" stroke="#5fd0c0" stroke-width="2">' + puls('1;0.45;1', 3) + '</path>'
            + '<circle cx="170" cy="121" r="9" fill="#0d100b" stroke="#5fd0c0" stroke-opacity="0.6"/><text x="170" y="124.5" font-size="10" font-family="Orbitron, sans-serif" text-anchor="middle" fill="#8fe8dc">0</text>';
        const schlitz = '<path d="M150 177h40v3h-40z" fill="#ffe9a8"/><path d="M148 181h44l14 18h-72z" fill="#ffe9a8" opacity="0.13"/>';

        // Werkbank wie im Technik-Deck: Platte mit Leuchtkante, darüber ein Holo, darauf ein schwebendes Bauteil
        const werkbank = '<g class="ks-werkbank">' + schatten(92, 190, 38)
            + '<rect x="74" y="112" width="36" height="28" fill="#5fd0c0" fill-opacity="0.08" stroke="#5fd0c0" stroke-opacity="0.6"/>'
            + '<g stroke="#8fe0b0" stroke-width="1.2">' + puls('0.9;0.45;0.9', 2.4) + '<path d="M80 119h24M83 126h18M80 133h21"/></g>'
            + '<path d="M63 160h7v30h-7zM114 160h7v30h-7z" fill="' + f('metall') + '"/><path d="M70 176h44" stroke="#22261c" stroke-width="3"/>'
            + '<rect x="58" y="153" width="68" height="8" rx="1" fill="#24281e"/><path d="M58 153h68" stroke="#ffb03a" stroke-width="2"/>'
            + '<rect x="65" y="148" width="14" height="4" rx="1" fill="#3a4034"/><circle cx="68" cy="150" r="1" fill="#0f8"/>'
            + '<path d="M100 152h20" stroke="#5fd0c0" stroke-width="2"/><path d="M110 137l7 5v6l-7 5-7-5v-6zM103 142l7 4 7-4M110 146v7" fill="#5fd0c0" fill-opacity="0.07" stroke="#5fd0c0" stroke-width="0.9">' + puls('1;0.55;1', 2) + '</path>'
            + (bau.werkStand().fertig ? '<g>' + puls('1;0.5;1', 1.4) + '<circle cx="66" cy="101" r="9" fill="#2a2008" stroke="#ffb03a" stroke-width="1.5"/><path d="M62 101l3 3 5-6" fill="none" stroke="#ffc85a" stroke-width="2"/></g>' : '')
            + '<rect x="54" y="106" width="76" height="88" fill="transparent"/></g>';

        // Holo-Projektor für die Chronik: Sockel, Lichtkegel, schwebende Seite. Antippbar.
        const pult = '<g class="ks-pult">' + schatten(227, 191, 25)
            + '<path d="M218 176l-14-52h46l-14 52z" fill="' + f('holo') + '">' + puls('0.7;1;0.7', 2.6) + '</path>'
            + '<g><animateTransform attributeName="transform" type="translate" values="0 0;0 -4;0 0" dur="3.2s" repeatCount="indefinite"/>'
            + '<rect x="213" y="129" width="28" height="32" rx="2" fill="#5fd0c0" fill-opacity="0.14" stroke="#8fe8dc"/>'
            + '<path d="M218 136h18M218 141h14M218 146h18M218 151h11" stroke="#c4fff4" stroke-width="1.1"/></g>'
            + '<ellipse cx="227" cy="164" rx="21" ry="5" fill="none" stroke="#5fd0c0" stroke-opacity="0.8" stroke-dasharray="7 5">' + lauf(24, 1.6) + '</ellipse>'
            + '<path d="M208 190l5-11h28l5 11z" fill="' + f('metall') + '" stroke="#444c36"/><ellipse cx="227" cy="178" rx="13" ry="3.5" fill="#8fe8dc">' + puls('0.6;1;0.6', 2.6) + '</ellipse>'
            + '<path d="M213 186h28" stroke="#5fd0c0" stroke-opacity="0.7"/>'
            + '<rect x="200" y="122" width="54" height="72" fill="transparent"/></g>';

        // Notstromgerät wie der Teststand: Kapsel mit laufender Spule
        const notstrom = schatten(278, 191, 24)
            + '<path d="M259 190v-44q0-14 19-14t19 14v44z" fill="' + f('metall') + '" stroke="#444c36" stroke-width="1.5"/>'
            + '<path d="M266 137h24" stroke="#ffb03a" stroke-width="2"/>'
            + '<rect x="267" y="142" width="22" height="32" rx="11" fill="#0d100b" stroke="#5fd0c0" stroke-opacity="0.45"/>'
            + '<ellipse cx="278" cy="158" rx="6" ry="12" fill="none" stroke="#ffc85a" stroke-width="1.6" stroke-dasharray="5 3">' + lauf(16, 0.8) + '</ellipse>'
            + '<ellipse cx="278" cy="158" rx="2.5" ry="6" fill="#ffc85a">' + puls('0.35;0.95;0.35', 1.8) + '</ellipse>'
            + '<circle cx="270" cy="183" r="1.6" fill="#0f8"/><circle cx="278" cy="183" r="1.6" fill="#0f8">' + puls('1;0.2;1', 1) + '</circle><circle cx="286" cy="183" r="1.6" fill="#d9a441"/>';

        // Feldbetten wie die Kojen der Quartiere: Metallgestell mit Leuchtleiste und kleinem Holo überm Kissen
        const KOJEN = [['#2c4a78', '#6fb0ff'], ['#24564a', '#5fd0c0'], ['#6a5424', '#ffb03a']];
        const bett = (x, [decke, licht]) => '<g transform="translate(' + x + ' 207)">' + schatten(39, 33, 41)
            + '<ellipse cx="39" cy="32" rx="33" ry="3" fill="' + licht + '" opacity="0.2"/>'
            + '<rect x="2" y="2" width="7" height="29" rx="2" fill="' + f('metall') + '" stroke="#444c36"/><rect x="70" y="16" width="6" height="15" rx="2" fill="' + f('metall') + '" stroke="#444c36"/>'
            + '<rect x="9" y="23" width="61" height="6" fill="' + f('metall') + '"/><path d="M11 28.5h57" stroke="' + licht + '" stroke-width="1.5"/>'
            + '<rect x="9" y="17" width="61" height="6" rx="2" fill="#2f342c"/><rect x="11" y="12" width="15" height="7" rx="3" fill="#d8ddd6"/>'
            + '<path d="M29 15h41v10H32q-4-4-3-10z" fill="' + decke + '"/><path d="M29 15.5h41" stroke="' + licht + '" stroke-opacity="0.8"/>'
            + '<g stroke="#0f8"><rect x="12" y="-3" width="13" height="10" fill="#0f8" fill-opacity="0.1" stroke-opacity="0.6"/><path d="M14 0h9M14 3h6" stroke-width="0.8">' + puls('1;0.4;1', 2.2) + '</path></g></g>';

        // Deckenlicht wie in der Basis: flacher Leuchtbalken mit Lichtkegel
        const lampe = '<path d="M142 36h56l28 142H114z" fill="' + f('kegel') + '"/><ellipse cx="170" cy="35" rx="52" ry="16" fill="' + f('schein') + '"/>'
            + '<rect x="138" y="29" width="64" height="8" rx="2" fill="#ffe9a8" fill-opacity="0.35" stroke="#e8d48a"/>';

        const hat = id => anzahl(id) > 0;
        const lift = (bau.aufzugStufe() >= 3 ? '<path d="M144 180v-88l6-6h40l6 6v88" fill="none" stroke="#e8c860" stroke-opacity="0.75" stroke-width="1.5"/>' : '')
            + (bau.aufzugFertig() ? '<g>' + puls('1;0.5;1', 1.4) + '<circle cx="170" cy="72" r="9" fill="#2a2008" stroke="#ffb03a" stroke-width="1.5"/><path d="M166 72l3 3 5-6" fill="none" stroke="#ffc85a" stroke-width="2"/></g>' : '')
            + '<rect class="ks-lifttuer" x="144" y="86" width="52" height="94" fill="transparent"/>'; // zuoberst, damit kein Lichtkegel den Tipp abfängt
        return '<svg viewBox="0 0 340 250" preserveAspectRatio="none">' + defs + raum + schlitz
            + (hat('werkbank') ? werkbank : '') + (hat('pult') ? pult : '') + (hat('notstrom') ? notstrom : '')
            + [20, 128, 236].slice(0, anzahl('feldbett')).map((x, i) => bett(x, KOJEN[i])).join('')
            + (hat('lampe') ? lampe : '<path d="M0 0h340v250H0z" fill="#000" opacity="0.65"/>' + schlitz)
            + lift + '</svg>';
    }

    // Der eigene Starter-Agent: Figur mit Level-Schild wie in der Basis. Zu sehen in der Übersicht und groß vor dem Tor, nicht in den Räumen.
    const figurTeile = () => '<div class="bunker-agent-level">★ Lvl ' + ((starter() || {}).level || 1) + '</div><div class="bunker-figure"></div>';
    const begleiterFigur = () => mitBegleiter() ? '<div class="ks-begleiter bunker-agent-starter">' + figurTeile() + '</div>' : '';
    // In den verkleinerten Stockwerken liegt er in einer eigenen Ebene mit demselben Maßstab wie in der Basis.
    // Stehplätze wie in der Basis: mitten im Raum, bei mehreren nebeneinander. Wer steht, behält seinen Platz.
    const stehplatz = {};
    function versatz(ort, id) {
        let p = stehplatz[id];
        if (!p || p.ort !== ort) {
            const belegt = new Set(Object.values(stehplatz).filter(x => x.ort === ort).map(x => x.platz));
            let n = 0;
            while (belegt.has(n)) n++;
            p = stehplatz[id] = { ort, platz: n };
        }
        return (p.platz % 2 ? -1 : 1) * Math.ceil(p.platz / 2) * 17;
    }
    const vorschauFigur = ort => { // die Raumvorschau ist auf 0.46 verkleinert, der Versatz muss das ausgleichen
        const id = (starter() || {}).id || '';
        return '<div class="bunker-room-preview ks-figuren" data-wer="' + id + '"><div class="bunker-agent-figure bunker-agent-starter ks-agent" style="margin-left:' + Math.round(versatz(ort, id) / 0.46) + 'px">' + figurTeile() + '</div></div>';
    };

    // Dasselbe Menü wie in der Basis; "Agent zuweisen" wählt ihn hier für den Aufzug aus.
    function agentMenue(zuweisen) {
        const a = starter();
        if (!a || typeof window.showAgentInfoPopup !== 'function') return;
        ton(1200, 0.05);
        window.showAgentInfoPopup(a.id);
        const menue = document.getElementById('agent-info-popup'), knopfZu = document.getElementById('agent-info-assign-btn');
        if (!menue || !knopfZu) return;
        menue.style.zIndex = '61000';
        window.zeigeAgentTat(knopfZu, bau.tat(a.id));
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
        #kehrseite .ks-zettel { position:absolute; left:50%; bottom:10px; transform:translateX(-50%); width:min(92%, 420px); display:flex; align-items:stretch; border:1px solid #56613f; border-radius:6px; background:#10130c; box-shadow:0 2px 12px rgba(0,0,0,0.7); z-index:45; }
        #kehrseite .ks-zettel button { margin:0; padding:10px 12px; border:0; background:none; box-shadow:none; color:#ffe9a8; font:inherit; font-size:12px; line-height:1.5; cursor:pointer; }
        #kehrseite .ks-zettel button:first-child { flex:1; min-width:0; text-align:left; }
        #kehrseite .ks-zettel button:last-child { flex-shrink:0; color:#8a9472; border-left:1px solid #2c331f; }
        #kehrseite .ks-menue { position:absolute; inset:0; z-index:50; display:flex; align-items:center; justify-content:center; background:rgba(2,3,1,0.85); }
        #kehrseite .ks-menue .ks-karte { width:min(86%, 340px); max-height:84%; overflow-y:auto; display:flex; flex-direction:column; gap:10px; }
        #kehrseite .ks-menue .ks-karte > * { flex-shrink:0; }
        #kehrseite .ks-hilfe { position:relative; flex-shrink:0; }
        #kehrseite .ks-hilfe button { width:26px; height:26px; margin:0; padding:0; border:1px solid #e8c860; border-radius:50%; background:#10130c; box-shadow:0 0 8px rgba(232,200,96,0.35); color:#ffe9a8; font:700 13px Orbitron, monospace; cursor:pointer; }
        #kehrseite .ks-hilfe-pfeil { position:absolute; top:31px; left:50%; width:22px; height:26px; margin-left:-11px; pointer-events:none; z-index:40; filter:drop-shadow(0 0 5px rgba(255,210,63,0.9)); animation:ks-blink 0.9s steps(1) infinite; }
        #kehrseite .ks-hilfe-pfeil svg { display:block; width:100%; height:100%; }
        @keyframes ks-blink { 50% { opacity:0; } }
        #kehrseite .ks-anleitung h5 { margin:6px 0 -4px; font-family:Orbitron, monospace; font-size:11px; letter-spacing:2px; color:#e8c860; }
        #kehrseite .ks-anleitung p { margin:0; font-size:12px; line-height:1.55; color:#c7d6ae; }
        #kehrseite .ks-strom.lang i { width:3px; }
        #kehrseite .ks-strom.lang { gap:1px; }
        #kehrseite .ks-kopf { display:flex; align-items:center; gap:8px; padding:10px 12px calc(8px); border-bottom:1px solid #2a3022; }
        #kehrseite .ks-titel { flex:1; font-family:Orbitron, monospace; font-size:14px; letter-spacing:4px; color:#c7d6ae; text-shadow:0 0 10px rgba(160,200,120,0.5); }
        #kehrseite .ks-strom { display:flex; gap:2px; align-items:center; }
        #kehrseite .ks-strom i { width:4px; height:14px; background:#23271c; }
        #kehrseite .ks-strom i.an { background:#e8c860; box-shadow:0 0 5px #e8c860; }
        #kehrseite .ks-strom b { margin-left:5px; font-size:11px; color:#e8c860; }
        #kehrseite .ks-zu { width:34px; height:34px; margin:0; padding:0; border:0; background:none; box-shadow:none; color:#7a8468; font-size:17px; cursor:pointer; }
        #kehrseite .ks-mitte { flex:1; overflow-y:auto; padding:10px 10px 24px; }
        @media (max-width:430px) { #kehrseite .ks-kopf { gap:5px; padding-left:9px; padding-right:5px; } #kehrseite .ks-titel { min-width:0; overflow:hidden; font-size:12px; letter-spacing:2px; } #kehrseite .ks-strom.lang i { width:2px; } #kehrseite .ks-zu { width:30px; flex-shrink:0; } }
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
        /* 03:17 Uhr: eine Minute lang geht in jedem Raum für sich das Licht an und aus. Je Raum unter zwei Wechsel
           je Sekunde, das ist für die Augen harmlos. */
        #kehrseite.ks-317 .ks-klein::after, #kehrseite.ks-317 .ks-szene::after { content:''; position:absolute; inset:0; z-index:40; pointer-events:none; animation:ks-317 4.6s steps(1, end) infinite; }
        #kehrseite.ks-317 .ks-etage:nth-child(2n) .ks-klein::after { animation-duration:5.8s; animation-delay:-2.3s; }
        #kehrseite.ks-317 .ks-etage:nth-child(3n) .ks-klein::after { animation-duration:3.9s; animation-delay:-1.1s; }
        #kehrseite.ks-317 .ks-etage:nth-child(5n) .ks-klein::after { animation-duration:6.7s; animation-delay:-4.6s; }
        #kehrseite.ks-317 .ks-etage:nth-child(7n) .ks-klein::after { animation-duration:4.2s; animation-delay:-3.4s; }
        @keyframes ks-317 {
            0%, 31%, 58% { background-color:rgba(0,0,0,0.78); box-shadow:none; }
            17%, 49%, 71% { background-color:rgba(255,225,150,0.12); box-shadow:inset 0 16px 34px rgba(255,233,168,0.42); }
            86%, 100% { background-color:rgba(0,0,0,0.78); box-shadow:none; }
        }
        @media (prefers-reduced-motion: reduce) { #kehrseite.ks-317 .ks-klein::after, #kehrseite.ks-317 .ks-szene::after { animation:none; background-color:rgba(0,0,0,0.45); } }
        /* Paradoxon-Filter: ein Riss nach dem anderen, dazwischen kurz Ruhe */
        #kehrseite .ks-risse { position:absolute; inset:0; z-index:10; overflow:hidden; pointer-events:none; }
        #kehrseite .ks-riss { position:absolute; inset:0; opacity:0; animation:ks-riss 30s linear infinite; }
        #kehrseite .ks-riss > svg { display:block; width:100%; height:100%; }
        @keyframes ks-riss { 0% { opacity:0; } 2% { opacity:0.84; } 3% { opacity:0.35; } 4%, 13% { opacity:0.84; } 16%, 100% { opacity:0; } }
        #kehrseite .ks-flamme { transform-box:fill-box; transform-origin:50% 100%; animation:ks-lodern 1.1s ease-in-out infinite alternate; }
        @keyframes ks-lodern { 0% { transform:scale(1, 0.86) skewX(-4deg); } 50% { transform:scale(0.93, 1.12) skewX(3deg); } 100% { transform:scale(1.06, 0.95) skewX(-2deg); } }
        #kehrseite .ks-geist { animation:ks-schweben 4.4s ease-in-out infinite alternate; }
        @keyframes ks-schweben { from { transform:translate(-13px, 7px); opacity:0.35; } to { transform:translate(13px, -9px); opacity:1; } }
        #kehrseite .ks-funke { animation:ks-funke 3.4s linear infinite; }
        @keyframes ks-funke { from { transform:translate(0, 0); opacity:1; } to { transform:translate(14px, -150px); opacity:0; } }
        @media (prefers-reduced-motion: reduce) { #kehrseite .ks-flamme, #kehrseite .ks-geist, #kehrseite .ks-funke { animation:none; } }
        #kehrseite .ks-aufzug.tot { filter:brightness(0.5); cursor:default; }
        #kehrseite .ks-antrieb .ks-schacht { border-right-color:#8a9660; }
        #kehrseite .ks-antrieb .ks-gleis { border-color:rgba(232,200,96,0.45); box-shadow:0 0 8px rgba(232,200,96,0.3); }
        #kehrseite .ks-antrieb .ks-aufzug { border-color:#8a9660; box-shadow:0 0 10px rgba(232,200,96,0.25), inset 0 0 10px rgba(232,200,96,0.14); }
        /* Die erneuerte Kabine: wie in der Basis, in Beige und Dunkelgrün */
        #kehrseite .ks-aufzug.ks-neu { border-color:#b7c78a; background:linear-gradient(180deg, #343b24 0%, #1a1e12 55%, #0c0e08 100%); box-shadow:0 0 15px rgba(190,210,130,0.45), inset 0 0 10px rgba(190,210,130,0.25); }
        #kehrseite .ks-aufzug.ks-neu::before { top:0; left:0; right:0; height:16px; border:0; border-bottom:1px solid rgba(190,210,130,0.55); background:linear-gradient(180deg, #454e2e, #242a18); }
        #kehrseite .ks-aufzug.ks-neu::after { display:none; }
        #kehrseite .ks-aufzug i { display:block; position:absolute; font-style:normal; }
        #kehrseite .ks-aufzug .ks-anzeige { top:2px; left:0; right:0; z-index:1; font:bold 10px/12px Orbitron, monospace; text-align:center; color:#ffd36a; text-shadow:0 0 6px #e8a030; }
        #kehrseite .ks-aufzug .ks-innen { top:21px; left:6px; right:6px; height:52px; overflow:hidden; border:1px solid rgba(232,200,96,0.5); border-radius:2px; background:linear-gradient(180deg, rgba(255,233,168,0.34), rgba(70,56,22,0.4)); }
        #kehrseite .ks-aufzug .ks-tuer { top:0; bottom:0; left:0; width:50%; box-sizing:border-box; background:linear-gradient(90deg, #262c1b, #3d452a); border-right:1px solid #8a9660; }
        #kehrseite .ks-aufzug .ks-tuer.rechts { left:50%; border-right:0; border-left:1px solid #8a9660; background:linear-gradient(90deg, #3d452a, #262c1b); }
        #kehrseite .ks-aufzug .ks-strebe { top:32px; left:2px; width:2px; height:30px; background:rgba(190,210,130,0.45); }
        #kehrseite .ks-aufzug .ks-strebe.rechts { left:auto; right:2px; }
        #kehrseite .ks-aufzug .ks-leiste { left:6px; right:6px; bottom:3px; height:15px; border-top:1px solid rgba(190,210,130,0.35); background:repeating-linear-gradient(90deg, rgba(190,210,130,0.24) 0 2px, transparent 2px 6px); }
        #kehrseite .ks-aufzug.ks-neu .ks-lampe { top:auto; bottom:6px; z-index:2; }
        #kehrseite .ks-klein { position:relative; width:160px; flex-shrink:0; border-radius:4px; overflow:hidden; background:#090a07; pointer-events:none; }
        #kehrseite .ks-etage .ks-info { flex:1; }
        #kehrseite .ks-klein > svg { display:block; width:100%; height:100%; }
        #kehrseite .ks-info { display:flex; flex-direction:column; justify-content:center; gap:4px; min-width:0; font-size:11px; color:#7a8468; }
        #kehrseite .ks-info b { font-family:Orbitron, monospace; font-size:11px; letter-spacing:1px; color:#c7d6ae; overflow-wrap:anywhere; }
        #kehrseite .ks-info em { font-style:normal; color:#e8c860; }
        #kehrseite .ks-etage .ks-info { gap:2px; }
        #kehrseite .ks-info .ks-vorteil { margin-top:2px; font-size:10px; line-height:1.3; color:#c9bd92; overflow-wrap:break-word; hyphens:auto; }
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
        #kehrseite .ks-raum:not(.ks-ganz) .fixed-item, #kehrseite .ks-raum:not(.ks-ganz) .fixed-item *, #kehrseite .ks-raum:not(.ks-ganz) .fixed-item::before, #kehrseite .ks-raum:not(.ks-ganz) .fixed-item::after, #kehrseite .ks-raum:not(.ks-ganz) .fixed-item *::before, #kehrseite .ks-raum:not(.ks-ganz) .fixed-item *::after { animation:none !important; } /* Ruine: nichts bewegt sich, das schont auch das Handy */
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
        #kehrseite .ks-agent::after { content:''; position:absolute; inset:-30px -30px -10px; }
        #kehrseite .bunker-laeufer .bunker-agent-figure { pointer-events:auto; cursor:pointer; }
        #kehrseite .bunker-laeufer .bunker-agent-figure::after { content:''; position:absolute; inset:-30px -20px -10px; }
        #kehrseite .ks-gehilfe .bunker-agent-figure-selected .bunker-figure { filter:hue-rotate(140deg) brightness(1.5) drop-shadow(0 0 6px #fff); }
        #kehrseite .ks-bunker > .bunker-laeufer { font-family:Orbitron, monospace; }
        #kehrseite .ks-gehilfe .bunker-figure { filter:hue-rotate(140deg); }
        body.vip-post #kehrseite .item-sn-holoprojektor { animation:none !important; }
        #kehrseite .ks-helfer { pointer-events:auto; cursor:pointer; }
        #kehrseite .ks-helfer::after { content:''; position:absolute; inset:-22px -2px -8px; }
        #kehrseite .ks-helfer.bunker-agent-figure-selected .bunker-figure { filter:hue-rotate(140deg) brightness(1.5) drop-shadow(0 0 6px #fff); }
        #kehrseite .ks-aufzug .bunker-laeufer { font-family:Orbitron, monospace; }
        #kehrseite .ks-wahl { position:sticky; bottom:-14px; z-index:40; margin:0; padding:10px; border:1px solid #ff8800; border-radius:5px; background:#1a1206; text-align:center; font-size:12px; line-height:1.5; color:#ffb866; }
        #kehrseite .ks-torszene { cursor:pointer; }
        #kehrseite .ks-torszene span { position:absolute; left:0; right:0; bottom:6px; text-align:center; font-size:11px; letter-spacing:2px; color:#c7d6ae; text-shadow:0 0 4px #000, 0 0 4px #000; }
        #kehrseite .ks-karte { border:1px solid #56613f; border-radius:6px; background:#0e100a; padding:14px; }
        #kehrseite .ks-karte h4 { margin:0 0 8px; font-family:Orbitron, monospace; font-size:12px; letter-spacing:1px; color:#e8c860; }
        #kehrseite .ks-karte p { margin:0 0 8px; font-size:13px; line-height:1.7; color:#d5dcc4; white-space:pre-line; }
        #kehrseite .ks-karte.ks-holo { border-color:rgba(95,208,192,0.55); background:repeating-linear-gradient(0deg, rgba(95,208,192,0.06) 0 1px, transparent 1px 4px), #0a100d; box-shadow:0 0 14px rgba(95,208,192,0.18); }
        #kehrseite .ks-karte.ks-holo h4 { color:#8fe8dc; }
        #kehrseite .ks-konto { display:flex; flex-wrap:wrap; justify-content:center; gap:4px 14px; font-size:11px; color:#8c9678; }
        #kehrseite .ks-konto b { color:#e8c860; }
        #kehrseite .ks-angebot p { margin:0 0 6px; font-size:12px; line-height:1.5; }
        #kehrseite .ks-angebot p.ks-preis { color:#c9bd92; font-size:11px; }
        #kehrseite .ks-angebot .ks-knopf { padding:9px; }
        #kehrseite .ks-angebot.steht { opacity:0.6; }
        #kehrseite .ks-meldung { z-index:55; position:absolute; left:50%; top:60px; transform:translateX(-50%); width:min(90%, 420px); box-sizing:border-box; padding:12px 14px; border:1px solid #56613f; border-radius:6px; background:#10130c; text-align:center; font-size:13px; line-height:1.6; color:#ffe9a8; z-index:45; }`;
    document.head.appendChild(stil);

    // ---------- Fenster ----------
    let fenster = null, mitte = null, stromAnzeige = null, meldung = null, meldungUhr = 0, inUebersicht = true, neuZeichnen = null;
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
        const n = strom(), max = bau.maxStrom();
        stromAnzeige.textContent = '';
        stromAnzeige.classList.toggle('lang', max > STROM_MAX);
        for (let i = 0; i < max; i++) stromAnzeige.appendChild(el('i', i < n ? 'an' : ''));
        stromAnzeige.appendChild(el('b', '', String(n)));
    }
    let uebersichtHoehe = null; // wo in der Übersicht du zuletzt warst
    function zeige(neu) {
        if (inUebersicht) uebersichtHoehe = mitte.scrollTop;
        stoppeUhren();
        nachholen();
        meldung.style.display = 'none';
        mitte.textContent = '';
        const spalte = el('div', 'ks-spalte');
        mitte.appendChild(spalte);
        inUebersicht = false;
        neuZeichnen = null;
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
        const hilfeKnopf = el('button', '', '?');
        hilfeKnopf.type = 'button';
        hilfeKnopf.setAttribute('aria-label', 'Anleitung');
        hilfeKnopf.onclick = () => { hilfePfeilWeg(); ton(700, 0.06); anleitung(); };
        hilfe = el('span', 'ks-hilfe');
        hilfe.appendChild(hilfeKnopf);
        kopf.append(el('div', 'ks-titel', 'KEHRSEITE'), menueKnopf, stromAnzeige, hilfe, zu);
        mitte = el('div', 'ks-mitte');
        ['pointerdown', 'touchstart', 'touchmove', 'touchend', 'wheel'].forEach(art => mitte.addEventListener(art, () => { beruehrt = Date.now(); }, { passive: true }));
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
        let sicherBau = false;
        const wiederaufbauWeg = knopf('Wiederaufbau zurücksetzen', '', () => {
            if (!istAdmin()) return;
            if (!sicherBau) { sicherBau = true; wiederaufbauWeg.textContent = 'Wirklich? Alle Räume sind dann wieder Ruinen'; wiederaufbauWeg.classList.add('warm'); return; }
            bau.test.zuruecksetzen();
            helferStopp();
            menueZu();
            hoch();
            melde('Alles liegt wieder in Trümmern.');
        });
        karte.append(el('h4', '', 'ADMIN · TESTEN'), knopf('Energiezeile voll machen', '', () => {
            const s = stand();
            s.strom = bau.maxStrom();
            s.stromTs = Date.now();
            sichern();
            menueZu();
            kopfStrom();
            melde('Energie ist voll.');
        }), knopf(Date.now() < testBis ? 'Lichtspiel stoppen' : '03:17 testen (1 Minute)', '', () => {
            if (!istAdmin()) return;
            testBis = Date.now() < testBis ? 0 : Date.now() + 60000;
            menueZu();
            prueft317();
        }), knopf('Aufträge sofort fertig', '', () => {
            if (!istAdmin()) return;
            bau.test.jobsFertig();
            menueZu();
            auffrischen();
        }), knopf('Material dazu (+500 / +50 / +20)', '', () => {
            if (!istAdmin()) return;
            bau.test.material();
            menueZu();
            auffrischen();
        }), wiederaufbauWeg, leeren, knopf('Schließen', 'leise', menueZu));
        menue.appendChild(karte);
        menue.onclick = e => { if (e.target === menue) menueZu(); };
        fenster.appendChild(menue);
    }
    // Tor und Chef bleiben; das Geld für die Möbel gibt es nicht zurück.
    function neuStarten() {
        if (!istAdmin()) return;
        helferStopp();
        Object.assign(stand(), { moebel: [], ort: '', platz: 'tor', strom: STROM_MAX, stromTs: Date.now() });
        sichern();
        hoch();
        melde('Raum 0 ist wieder leer.');
    }

    function zumTerminal(taste) {
        taste.disabled = true;
        // Zurück ins Terminal geht es durch denselben Zeitstrom wie am Tor.
        if (window.wurmloch) window.wurmloch();
        ton(300, 0.12);
        setTimeout(() => ton(620, 0.14), 200);
        surren([40, 120, 80]);
        addEventListener('pageshow', () => { taste.disabled = false; }, { once: true });
        const flug = new Promise(weiter => setTimeout(weiter, 700));
        const warten = new Promise(weiter => setTimeout(weiter, 1500)); // ohne Netz nicht hängen bleiben
        Promise.all([flug, Promise.race([Promise.resolve(saveGameState()).catch(() => {}), warten])]).then(() => { window.location.href = 'index.html'; });
    }

    // ---------- Übersicht: die eigene Basis, Etage für Etage, links der Aufzug ----------
    // Von oben nach unten: alle Räume, dann Raum 0, dann das Tor.
    const stockwerk = ort => ort === 'tor' ? raeume().length + 1 : ort === 'r0' ? raeume().length : Math.max(0, raeume().findIndex(r => r.id === ort));
    const stromfrei = ort => ort === 'r0' || ort === 'tor'; // der unterste Teil ist zu Fuß erreichbar, so bleibt niemand stecken
    let vorgewaehlt = false; // vor dem Tor angetippt: in der Übersicht gleich ausgewählt
    let roboVorgemerkt = false, roboTakt = 0; // ebenso für den Roboter
    function uebersicht(box) {
        inUebersicht = true;
        const weg = fahrten.filter(f => !(gameState.agents || []).some(a => a.id === f.id && a.state === 'drueben'));
        if (weg.length) { fahrten = fahrten.filter(f => !weg.includes(f)); plan.alle = plan.alle.filter(f => !weg.includes(f)); planen(); }
        Object.keys(stehplatz).forEach(id => { if (!(gameState.agents || []).some(a => a.id === id && a.state === 'drueben')) delete stehplatz[id]; });
        if (korbEtage === null) korbEtage = stockwerk(stand().aufzug || stand().platz);
        let gewaehlt = false, helferWahl = null;
        const hinweis = el('p', 'ks-wahl', agentName() + ' ausgewählt (Lvl ' + ((starter() || {}).level || 1) + '). Ziel-Stockwerk antippen');
        const s = stand(), liste = raeume(), dabei = mitBegleiter(), fertig = eingerichtet();
        box.appendChild(el('p', 'ks-satz', !dabei ? 'Der Aufzug hängt fest. Ohne deinen Starter-Agent kannst du dich hier nur umsehen.'
            : fertig ? (bau.aufgebautZahl() ? 'Stockwerk für Stockwerk wird die Agentur wieder heil.' : 'Raum 0 steht. Oben wartet die Agentur auf den Wiederaufbau.')
            : 'Am Tor zeigt ein Kreidepfeil nach oben: „Zuerst hier.“'));
        if (dabei) box.appendChild(el('p', 'ks-satz', 'Losschicken: Agent antippen, „Agent zuweisen“, dann das Stockwerk. Nach oben kostet ' + FAHRT_STROM + ' Strom, zu Raum 0 und zum Tor nichts.'));

        bau.uebersichtKopf(box);

        const stufe = bau.aufzugStufe(); // 2: Antrieb läuft wieder, 3: ganz erneuert
        const bunker = el('div', 'ks-bunker' + (stufe >= 2 ? ' ks-antrieb' : '')), schacht = el('div', 'ks-schacht'), stockwerke = el('div', 'ks-stockwerke');
        const kabine = el('div', 'ks-aufzug' + (stufe >= 3 ? ' ks-neu' : '') + (!dabei ? ' tot' : s.lampeAus ? '' : ' an'));
        if (stufe >= 3) kabine.innerHTML = '<i class="ks-anzeige"></i><i class="ks-innen"><i class="ks-tuer"></i><i class="ks-tuer rechts"></i></i><i class="ks-strebe"></i><i class="ks-strebe rechts"></i><i class="ks-leiste"></i>';
        kabine.appendChild(el('div', 'ks-lampe'));
        // Wie in der echten Basis: Bei brennender Lampe folgt die Ansicht dem Aufzug.
        kabine.onclick = () => {
            if (!mitBegleiter()) return;
            s.lampeAus = !s.lampeAus;
            kabine.classList.toggle('an', !s.lampeAus);
            ton(s.lampeAus ? 300 : 800, 0.05);
            if (s.lampeAus) return;
            beruehrt = 0;
            bleiben = false; // Aufzug angetippt: ab jetzt mitfahren
            abwaehlen();
            if (fahrten.length) { mitteAuf(kabine); folgeStarten(kabine); }
        };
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
                if (helferWahl === 'robot') { helferWahl = null; abwaehlen(); hinweis.remove(); return bau.roboterSchicken(ort); }
                if (helferWahl) { ton(1200, 0.05); return schickeHelfer(helferWahl, ort); }
                if (gewaehlt && (wandert() || s.platz !== ort)) { ton(1200, 0.05); return fahre(ort); }
                tat();
            };
            stockwerke.appendChild(e);
            if ((dabei ? s.platz : s.ort) === ort) ziel = e;
            return e;
        };
        liste.forEach(raum => {
            const k = bau.kachel(raum), z = fertig ? bau.zustand(raum) : null;
            const bild = el('div', 'ks-klein bunker-room-preview-wrap'), vor = el('div', 'bunker-room-preview ks-raum' + (z && z.strom ? ' ks-hell' : '') + (z && z.fertig ? ' ks-ganz' : '')); // heile Räume bewegen sich auch hier
            vor.id = 'ks-vor-' + raum.id;
            vor.innerHTML = WAENDE;
            bild.appendChild(vor);
            if (starterZeigen(raum.id)) bild.insertAdjacentHTML('beforeend', vorschauFigur(raum.id));
            bild.insertAdjacentHTML('beforeend', bau.helferBild(raum.id));
            etage(raum.id, '', bild, anzeigeName(raum.typ), k.stand, k.merke, () => { ton(700, 0.05); betrete(raum.id); })
                .lastChild.appendChild(el('span', 'ks-vorteil', bau.NUTZEN[raum.id]));
            vorschauen.push([vor, raum.typ, z]);
        });
        const bildNull = el('div', 'ks-klein'), teile = MOEBEL.filter(m => anzahl(m.id)).length;
        bildNull.innerHTML = nullBild() + (starterZeigen('r0') ? vorschauFigur('r0') : '') + bau.helferBild('r0');
        etage('r0', fertig ? '' : ' neu', bildNull, 'RAUM 0', fertig ? 'Eingerichtet' : teile + ' / ' + MOEBEL.length + ' aufgestellt', fertig ? '' : 'Zuerst hier', () => { ton(700, 0.05); betrete('r0'); })
            .lastChild.appendChild(el('span', 'ks-vorteil', 'Mannschaft, Baumaterial und Akte.'));
        const bildTor = el('div', 'ks-klein');
        bildTor.innerHTML = torBild() + (agentHier('tor') ? vorschauFigur('tor') : '');
        etage('tor', ' ks-tor', bildTor, 'DAS TOR', 'Zurück', '', () => { ton(400, 0.08); zeige(torAnsicht); });

        box.appendChild(bunker);
        vorschauen.forEach(([vor, typ, z]) => moebliere(vor, typ, z));
        const figur = bunker.querySelector('.ks-agent');
        const waehle = () => {
            const sid = (starter() || {}).id; // er kann inzwischen weitergezogen oder gerade unterwegs sein
            const figur = bunker.querySelector('.ks-agent, .bunker-laeufer[data-fahrt="' + sid + '"] .bunker-agent-figure');
            if (!figur) return;
            gewaehlt = true;
            helferWahl = null;
            bunker.querySelectorAll('.ks-helfer').forEach(n => n.classList.remove('bunker-agent-figure-selected'));
            hinweis.textContent = agentName() + ' ausgewählt (Lvl ' + ((starter() || {}).level || 1) + '). Ziel-Stockwerk antippen' + (wandert() && bau.suchtNoch(sid) ? ' (die Suche wird abgebrochen)' : bau.brichtAb('') ? ' (der laufende Auftrag wird abgebrochen)' : '');
            figur.classList.add('bunker-agent-figure-selected');
            box.appendChild(hinweis);
            // Solange Raum 0 nicht steht, rückt er gleich ins Bild.
            if (!fertig && s.platz !== 'r0') bunker.querySelector('.ks-etage[data-raum="r0"]').scrollIntoView({ block: 'center', behavior: 'smooth' });
        };
        ruesteFigur = f => { if (f) f.onclick = e => { if (helferWahl) return; e.stopPropagation(); agentMenue(waehle); }; };
        ruesteFigur(figur);
        const waehleHelfer = id => {
            const ding = bunker.querySelector('.ks-helfer[data-wer="' + id + '"], .bunker-laeufer[data-fahrt="' + id + '"] .bunker-agent-figure'), a = (gameState.agents || []).find(x => x.id === id);
            if (!a) return;
            gewaehlt = false;
            helferWahl = id;
            bunker.querySelectorAll('.bunker-agent-figure-selected').forEach(n => n.classList.remove('bunker-agent-figure-selected'));
            if (ding) ding.classList.add('bunker-agent-figure-selected');
            hinweis.textContent = (a.name || 'Helfer') + ' ausgewählt (Lvl ' + (a.level || 1) + '). Ziel-Stockwerk antippen' + (bau.suchtNoch(id) ? ' (die Suche wird abgebrochen)' : '');
            box.appendChild(hinweis);
        };
        const waehleRobo = () => {
            gewaehlt = false;
            helferWahl = 'robot';
            abwaehlen();
            const ding = bunker.querySelector('.ks-robo');
            if (ding) ding.classList.add('bunker-agent-figure-selected');
            hinweis.textContent = 'Reparaturroboter ausgewählt. Ziel-Stockwerk antippen';
            box.appendChild(hinweis);
        };
        bunker.addEventListener('click', e => { // gilt auch für Figuren, die erst später dazukommen
            if (e.target.closest('.ks-robo')) { e.stopPropagation(); return bau.roboterMenue(waehleRobo); }
            const ding = e.target.closest('.ks-helfer, .bunker-laeufer[data-fahrt]');
            if (!ding) return;
            e.stopPropagation();
            const id = ding.dataset.wer || ding.dataset.fahrt;
            if (id === (starter() || {}).id) agentMenue(waehle);
            else helferMenue(id, waehleHelfer);
        }, true);
        spaeter(2500, wanderSchritt);
        if (roboVorgemerkt) { roboVorgemerkt = false; setTimeout(() => { if (bunker.isConnected) waehleRobo(); }, 60); }
        const gleichWaehlen = vorgewaehlt && !!figur;
        vorgewaehlt = false;
        if (gleichWaehlen) setTimeout(() => { if (figur.isConnected) waehle(); }, 60);
        if (zurueckZurEtage) {
            beruehrt = 0; // eben zur Übersicht gewechselt
            bleiben = uebersichtHoehe !== null;
            // Zurück aus einem Raum geht es an dieselbe Stelle; nur beim Öffnen steht dein Starter-Agent in der Mitte.
            const merke = uebersichtHoehe;
            if (merke !== null) setTimeout(() => { mitte.scrollTop = merke; }, 0);
            else if (ziel) setTimeout(() => ziel.scrollIntoView({ block: 'center' }), 0);
        }
        zeigeFahrten(bunker, kabine);
        folgeStarten(kabine);
        zurueckZurEtage = false;
    }
    let zurueckZurEtage = false;
    const hoch = () => { zurueckZurEtage = true; zeige(uebersicht); };

    // ---------- Ein Aufzug für alle ----------
    const spaeter = (ms, tat) => uhren.push(setTimeout(tat, ms));
    function mitteAuf(kabine) {
        const k = kabine.getBoundingClientRect(), m = mitte.getBoundingClientRect();
        const weg = (k.top + k.height / 2) - (m.top + m.height / 2);
        mitte.scrollTop += Math.abs(weg) > 80 ? weg * 0.2 : weg; // nach einer Pause weich aufholen
    }
    // Wegstrecken in Pixeln: Raummitte - Tür - Aufzug.
    const RAUM_X = 140, TUER_X = 66, KORB_X = 17, FUSS_Y = 116, KORB_Y = 104;
    const GANG_MS = Math.round((RAUM_X - TUER_X + Math.hypot(TUER_X - KORB_X, FUSS_Y - KORB_Y)) * MS_PRO_PIXEL);
    const TUER_MS = Math.round((RAUM_X - TUER_X) * MS_PRO_PIXEL); // davon der Weg bis zur Aufzugtür
    const SANFT = 'cubic-bezier(0.4, 0, 0.2, 1)'; // wie der Aufzug der Basis
    const AUSSTEIGEN_MS = 200 + GANG_MS - TUER_MS + 150; // so lange steht er nach der Ankunft, bis der Schacht frei ist
    // Jede Fahrt hat feste Zeitpunkte und läuft weiter, auch wenn gerade ein Raum offen ist. Neue Fahrten
    // reihen sich hinten ein: Der Aufzug fährt erst zu Ende und springt nie.
    let fahrtUhr = 0, korbEtage = null, beruehrt = 0;
    let bleiben = false; // nach der Rückkehr aus einem Raum zieht der fahrende Aufzug das Bild nicht mit
    const helferFahrt = id => fahrten.find(f => f.id === id);
    function helferStopp() {
        clearTimeout(fahrtUhr);
        fahrten = [];
        korbEtage = null;
    }
    // Der Fahrplan wird aus allen Fahrtwünschen seit dem letzten Stillstand ausgerechnet. Jede Entscheidung kennt
    // nur die Wünsche, die bis dahin da waren: Kommt einer dazu, bleibt alles Bisherige, wie es war.
    // Repariert passen zwei hinein, und er fährt wie der in der Basis: in eine Richtung weiter, solange dort noch
    // jemand aussteigen will oder wartet. Vorher holt er einen nach dem anderen ab.
    const NACHEINANDER_MS = 700; // Abstand, wenn zwei durch dieselbe Tür gehen
    let plan = { t: 0, etage: 0, richtung: 1, plaetze: 1, alle: [], punkte: [], halte: [] };
    function planen() {
        const alle = plan.alle, punkte = [[plan.t, plan.etage, false]], halte = [];
        let t = plan.t, etage = plan.etage, richtung = plan.richtung, drin = [];
        alle.forEach(f => Object.assign(f, { los: null, ab: null, an: null, ende: null, beginn: null, platz: 0 }));
        const davor = alle.map((f, i) => alle.slice(0, i).filter(x => x.id === f.id).pop()); // wer schon fährt, muss erst ankommen
        const ab = (f, i) => !davor[i] ? f.start : davor[i].ende === null ? Infinity : Math.max(f.start, davor[i].ende);
        // wen du selbst schickst, der darf vor denen einsteigen, die nur umherstreifen
        const wartende = () => alle.filter((f, i) => f.los === null && ab(f, i) <= t).sort((a, b) => !!a.leise - !!b.leise);
        for (let runde = 0; runde < 6 * alle.length + 6; runde++) {
            const warten = wartende();
            // Zu zweit zählt zuerst, wen du selbst geschickt hast; die Stöbernden kommen danach dran.
            const meine = plan.plaetze > 1 ? drin.filter(f => !f.leise).map(f => f.etNach).concat(drin.length < plan.plaetze ? warten.filter(f => !f.leise).map(f => f.etVon) : []) : [];
            const ziele = meine.length ? meine : plan.plaetze > 1 ? drin.map(f => f.etNach).concat(drin.length < plan.plaetze ? warten.map(f => f.etVon) : [])
                : drin.length ? [drin[0].etNach] : warten.slice(0, 1).map(f => f.etVon);
            if (!ziele.length) { // nichts zu tun: bis zum nächsten Wunsch stehen bleiben
                const naechster = Math.min(...alle.map((f, i) => f.los === null ? ab(f, i) : Infinity));
                if (!isFinite(naechster)) break;
                t = naechster;
                punkte.push([t, etage, false]);
                continue;
            }
            if (!ziele.some(z => (z - etage) * richtung >= 0)) richtung = -richtung;
            const ziel = ziele.filter(z => (z - etage) * richtung >= 0).reduce((a, b) => Math.abs(b - etage) < Math.abs(a - etage) ? b : a);
            if (ziel !== etage) {
                drin.forEach(f => { if (f.ab === null) f.ab = t; });
                punkte.push([t, etage, true]);
                t += (900 + 600 * Math.abs(ziel - etage)) * (plan.plaetze > 1 ? 0.9 : 1); // leer so schnell wie besetzt, repariert 10 % flotter
                etage = ziel;
                punkte.push([t, etage, false]);
            }
            const halt = t;
            let bis = t;
            drin.filter(f => f.etNach === etage).forEach((f, i) => {
                if (f.ab === null) f.ab = t;
                f.an = t + i * NACHEINANDER_MS;
                f.ende = f.an + 200 + GANG_MS;
                bis = Math.max(bis, f.an + AUSSTEIGEN_MS);
            });
            drin = drin.filter(f => f.etNach !== etage);
            t = bis;
            const einsteiger = plan.plaetze > 1 ? wartende().filter(f => f.etVon === etage).slice(0, plan.plaetze - drin.length)
                : drin.length ? [] : wartende().slice(0, 1).filter(f => f.etVon === etage);
            einsteiger.forEach((f, i) => {
                f.los = t + i * NACHEINANDER_MS;
                f.beginn = Math.max(f.start, (davor[alle.indexOf(f)] || {}).ende || 0);
                f.platz = drin.some(x => x.platz === 0) ? 1 : 0;
                drin.push(f);
                bis = Math.max(bis, f.los + GANG_MS + 330);
            });
            t = bis;
            if (bis > halt) halte.push([halt, bis]); // solange stehen die Türen offen
        }
        // Auch am letzten Halt braucht die Zeitleiste Platz für die Türen, sonst bleiben sie beim Aussteigen zu.
        const offen = halte[halte.length - 1];
        if (offen && offen[1] > punkte[punkte.length - 1][0]) punkte.push([offen[1], etage, false]);
        plan.punkte = punkte;
        plan.halte = halte;
    }
    const korbWeg = () => fahrten.length ? plan.punkte : [];
    function korbBei(t) {
        const p = korbWeg();
        if (!p.length) return korbEtage;
        for (let i = 1; i < p.length; i++) {
            if (t < p[i][0]) return t <= p[i - 1][0] ? p[i - 1][1] : p[i - 1][1] + (p[i][1] - p[i - 1][1]) * (t - p[i - 1][0]) / (p[i][0] - p[i - 1][0]);
        }
        return p[p.length - 1][1];
    }
    // Die Anzeige in der reparierten Kabine: Räume von unten gezählt, Raum 0 und das Tor.
    // Wie in der Basis gezählt: die Zentrale ist 0, alles darunter -1, -2, ..., am Tor steht 3:17.
    const etagenName = etage => { const n = Math.round(etage); return n <= 0 ? '0' : n > raeume().length ? '3:17' : '-' + n; };
    // Wer nur umherstreift und noch nicht eingestiegen ist, lässt dem Vortritt, den du gerade schickst.
    function weicheAus() {
        const f = fahrten[0];
        if (!f || !f.leise || plan.plaetze > 1 || fahrten.length > 1 || Date.now() >= f.los) return;
        korbEtage = korbBei(Date.now());
        fahrten = [];
        clearTimeout(fahrtUhr);
        if (f.id in wanderOrt) wanderOrt[f.id] = f.von;
        return f;
    }
    function neueFahrt(id, von, nach, art) {
        const jetzt = Date.now(), eigene = fahrten.filter(f => f.id === id).pop();
        if (eigene) von = eigene.nach; // er ist noch unterwegs: erst ankommen, dann weiter
        if (!fahrten.length) plan = { t: jetzt, etage: korbEtage, richtung: plan.richtung, plaetze: bau.aufzugPlaetze(), alle: [], punkte: [], halte: [] };
        const vonX = RAUM_X + versatz(von, id), nachX = RAUM_X + versatz(nach, id);
        const f = Object.assign({ id, von, nach, etVon: stockwerk(von), etNach: stockwerk(nach), vonX, nachX, start: jetzt }, art);
        stand().aufzug = nach; // hier bleibt er stehen; gespeichert wird mit dem nächsten Auftrag
        plan.alle.push(f);
        fahrten.push(f);
        planen();
        if (!f.leise) { beruehrt = 0; bleiben = false; } // gerade losgeschickt: sofort mitfahren
        if (id in wanderOrt) wanderOrt[id] = nach;
        uhrStellen();
        return f;
    }
    function uhrStellen() {
        clearTimeout(fahrtUhr);
        if (fahrten.length) fahrtUhr = setTimeout(angekommen, Math.max(0, Math.min(...fahrten.map(f => f.ende)) - Date.now()));
    }
    function angekommen() {
        const da = fahrten.filter(f => f.ende <= Date.now());
        if (!da.length) return uhrStellen();
        fahrten = fahrten.filter(f => !da.includes(f));
        if (!fahrten.length) korbEtage = plan.punkte[plan.punkte.length - 1][1];
        uhrStellen();
        if (!fenster || fenster.style.display === 'none') return;
        if (!inUebersicht) { if (da.some(f => !f.leise)) auffrischen(); return; } // der offene Raum bleibt offen
        const bunker = mitte.querySelector('.ks-bunker');
        if (bunker && (da.every(f => f.leise) || mitte.querySelector('.bunker-agent-figure-selected'))) {
            // Nur die Figur wird umgesetzt, nichts neu gezeichnet.
            return da.forEach(f => {
                const gewaehlt = !!bunker.querySelector('[data-fahrt="' + f.id + '"] .bunker-agent-figure-selected');
                bunker.querySelectorAll('[data-fahrt="' + f.id + '"]').forEach(n => n.remove());
                const weiter = helferFahrt(f.id);
                if (weiter) return spieleFigur(bunker, weiter);
                stelleHin(bunker, f.id, f.nach);
                const neu = gewaehlt && bunker.querySelector('.ks-etage[data-raum="' + f.nach + '"] ' + (f.id === (starter() || {}).id ? '.ks-agent' : '.ks-helfer[data-wer="' + f.id + '"]'));
                if (neu) neu.classList.add('bunker-agent-figure-selected');
            });
        }
        auffrischen();
    }
    function spieleKorb(kabine) {
        kabine.getAnimations().forEach(x => x.cancel());
        const p = korbWeg(), oben = i => (i * HOCH + 8) + 'px', anzeige = kabine.querySelector('.ks-anzeige'), tueren = kabine.querySelectorAll('.ks-tuer');
        tueren.forEach(t => t.getAnimations().forEach(x => x.cancel()));
        kabine.style.top = oben(p.length ? p[p.length - 1][1] : korbEtage);
        if (anzeige) anzeige.textContent = etagenName(korbBei(Date.now()));
        const t0 = p.length ? p[0][0] : 0, dauer = p.length ? p[p.length - 1][0] - t0 : 0;
        if (dauer <= 0) return;
        const spiele = (ding, bilder) => { ding.animate(bilder, { duration: dauer, fill: 'both' }).currentTime = Date.now() - t0; };
        spiele(kabine, p.map(([t, etage, faehrt]) => ({ top: oben(etage), offset: (t - t0) / dauer, easing: faehrt ? SANFT : 'linear' })));
        // Die Schiebetüren gehen an jedem Halt auf und wieder zu.
        tueren.forEach(tuer => {
            const weit = tuer.classList.contains('rechts') ? 100 : -100;
            const bild = (t, offen) => ({ transform: 'translateX(' + (offen ? weit : 0) + '%)', offset: Math.min(1, Math.max(0, (t - t0) / dauer)) });
            spiele(tuer, [bild(t0, false)].concat(plan.halte.flatMap(([a, b]) => [bild(a, false), bild(a + 250, true), bild(Math.max(a + 250, b - 250), true), bild(b, false)]), [bild(t0 + dauer, false)]));
        });
    }
    function spieleFigur(bunker, f) {
        const jetzt = Date.now();
        if (jetzt >= f.ende) return;
        const chef = f.id === (starter() || {}).id;
        const figur = el('div', 'bunker-laeufer ks-unterwegs' + (chef ? '' : ' ks-gehilfe'));
        figur.dataset.fahrt = f.id;
        figur.innerHTML = chef ? '<div class="bunker-agent-figure bunker-agent-starter">' + figurTeile() + '</div>'
            : '<div class="bunker-agent-figure"><div class="bunker-figure"></div></div>';
        bunker.appendChild(figur);
        const korbX = KORB_X + (plan.plaetze > 1 ? (f.platz ? 10 : -10) : 0); // zu zweit stehen sie nebeneinander
        const punkt = (x, i, y, t, easing) => ({ left: x + 'px', top: (i * HOCH + y) + 'px', offset: Math.min(1, Math.max(0, (t - f.beginn) / (f.ende - f.beginn))), easing: easing || 'linear' });
        figur.animate([
            punkt(f.vonX, f.etVon, FUSS_Y, f.beginn), punkt(f.vonX, f.etVon, FUSS_Y, f.los), punkt(TUER_X, f.etVon, FUSS_Y, f.los + TUER_MS),
            punkt(korbX, f.etVon, KORB_Y, f.los + GANG_MS),
            // in der Kabine geht es alle Stationen mit, auch den Halt für den anderen
            ...plan.punkte.filter(p => p[0] >= f.ab && p[0] <= f.an).map(([t, etage, faehrt]) => punkt(korbX, etage, KORB_Y, t, faehrt ? SANFT : 'linear')),
            punkt(korbX, f.etNach, KORB_Y, f.an), punkt(korbX, f.etNach, KORB_Y, f.an + 200),
            punkt(TUER_X, f.etNach, FUSS_Y, f.an + 200 + GANG_MS - TUER_MS), punkt(f.nachX, f.etNach, FUSS_Y, f.ende)
        ], { duration: f.ende - f.beginn, fill: 'both' }).currentTime = jetzt - f.beginn;
    }
    // Alle Figuren neu aufsetzen, je Agent nur seine laufende Fahrt.
    function zeigeFahrten(bunker, kabine) {
        spieleKorb(kabine);
        bunker.querySelectorAll('.bunker-laeufer').forEach(n => n.remove());
        const gesehen = new Set();
        fahrten.forEach(f => { if (!gesehen.has(f.id)) { gesehen.add(f.id); spieleFigur(bunker, f); } });
    }
    // Wie in der Basis: Bei brennender Lampe wandert die Ansicht mit jeder Fahrt mit. Sie wartet nur, solange
    // du gerade selbst blätterst oder für einen ausgewählten Agenten das Ziel suchst.
    function folge(kabine) {
        if (!kabine.isConnected || !fahrten.length) { delete kabine.dataset.folgt; return; }
        const t = Date.now(), faehrt = fahrten.some(x => t >= x.beginn && t <= x.an + 200), anzeige = kabine.querySelector('.ks-anzeige');
        if (anzeige) anzeige.textContent = etagenName(korbBei(t));
        if (faehrt && !bleiben && !stand().lampeAus && t - beruehrt > 2500 && !mitte.querySelector('.bunker-agent-figure-selected')) mitteAuf(kabine);
        requestAnimationFrame(() => folge(kabine));
    }
    function folgeStarten(kabine) {
        if (kabine.dataset.folgt) return;
        kabine.dataset.folgt = '1';
        requestAnimationFrame(() => folge(kabine));
    }
    const abwaehlen = () => mitte.querySelectorAll('.bunker-agent-figure-selected').forEach(n => n.classList.remove('bunker-agent-figure-selected'));
    // Schickt den Starter-Agent ins Stockwerk "ziel" (Raum-Kürzel, 'r0' oder 'tor'). Die Ansicht bleibt, wie sie ist.
    function fahre(ziel) {
        if (!mitBegleiter()) return;
        if (reise()) return melde(agentName() + ' ist noch unterwegs.');
        weicheAus();
        const s = stand(), sucht = wandert(), sid = starter().id, eigene = helferFahrt(sid);
        const von = eigene ? eigene.nach : sucht ? ortVon(sid) : s.platz;
        const abbruch = sucht && bau.suchtNoch(sid); // wer schon fertig ist, behält seine Ausbeute
        const gerufen = () => {
            if (!sucht) return;
            if (abbruch) bau.sucheAbbrechen(sid); else s.gerufen = true;
            s.platz = ziel;
            delete wanderOrt[sid];
            sichern();
        };
        if (von === ziel) {
            gerufen();
            if (eigene) Object.assign(eigene, { reise: true, leise: false }); // er ist schon auf dem Weg dorthin
            abwaehlen();
            auffrischen();
            if (abbruch) melde('Suche abgebrochen.');
            return;
        }
        if (!stromfrei(ziel) && !verbrauche(FAHRT_STROM)) return;
        gerufen();
        s.platz = ziel; // gespeichert wird gleich das Ziel, da ist er aber erst nach der Fahrt
        if (ziel !== 'tor') s.ort = ziel;
        neueFahrt(sid, von, ziel, { reise: true });
        sichern();
        abwaehlen();
        bau.verlassen(); // ein Auftrag im alten Raum endet damit
        auffrischen();
        if (abbruch) melde('Suche abgebrochen.');
    }
    const unterwegs = () => el('p', 'ks-satz', agentName() + ' ist noch unterwegs …');
    const fahrKnopf = (ziel, beschriftung) => knopf(beschriftung + (wandert() && bau.suchtNoch(starter().id) ? ' · Suche abbrechen' : bau.brichtAb(ziel) ? ' · Auftrag abbrechen' : '') + (stromfrei(ziel) ? '' : ' (' + FAHRT_STROM + ' Strom)'), 'warm', () => fahre(ziel));
    // Ein Helfer wechselt das Stockwerk. Er läuft sofort los; welche Ansicht offen ist, ändert sich nicht.
    function helferFahren(id, von, nach) {
        if (von === nach) return;
        const weg = weicheAus();
        if (weg && weg.id === id) von = weg.von; // er war noch gar nicht losgefahren
        neueFahrt(id, von, nach, {});
        if (inUebersicht) auffrischen();
    }
    // ---------- Material suchen: von Raum zu Raum ----------
    // Wo jemand gerade stöbert, ist nur Anzeige und wird nicht gespeichert.
    const wanderOrt = {};
    let wanderNr = 0, ruesteFigur = () => {};
    // Räume, in denen gerade ein Agent ist oder zu denen einer unterwegs ist. Dort wird nicht gestöbert.
    function belegteRaeume(ohne) {
        const s = stand();
        return new Set(bau.mannschaft().filter(a => a.id !== ohne).map(a => {
            const f = fahrten.filter(x => x.id === a.id).pop();
            if (f) return f.nach;
            const j = bau.auftragVon(a.id);
            if (j && j.t === 'truemmer' && !(a.isStarter && s.gerufen)) return wanderOrt[a.id];
            if (a.isStarter) return s.platz;
            return j ? j.r : bau.platzVon(a.id);
        }));
    }
    // Irgendein Raum aus der ganzen Station, in dem sonst niemand ist, und nicht der, in dem er schon steht.
    function freierRaum(id, jetzt) {
        const belegt = belegteRaeume(id), r = raeume().filter(x => x.id !== jetzt && !belegt.has(x.id));
        return r.length ? r[Math.floor(Math.random() * r.length)].id : jetzt || 'r0';
    }
    const ortVon = id => wanderOrt[id] || (wanderOrt[id] = freierRaum(id));
    // Sucht der Starter-Agent gerade (oder ist er noch auf dem Heimweg)? Wer ihn ruft, beendet das Herumlaufen.
    function wandert() {
        const a = starter();
        if (!a || a.state !== 'drueben' || stand().gerufen) return false;
        const j = bau.suche(a.id);
        return !!j && (Date.now() < j.e || !!helferFahrt(a.id) || (!!wanderOrt[a.id] && wanderOrt[a.id] !== 'r0'));
    }
    function starterZeigen(ort) {
        if (!wandert()) return agentHier(ort);
        const id = starter().id, f = helferFahrt(id);
        return !reise() && !f && ortVon(id) === ort;
    }
    function schickeSuchen(a) {
        const s = stand();
        let von = bau.platzVon(a.id);
        if (a.isStarter) {
            von = s.platz === 'tor' ? 'r0' : s.platz;
            Object.assign(s, { platz: 'r0', ort: 'r0', gerufen: false }); // danach steht er wieder in Raum 0
            sichern();
        }
        wanderOrt[a.id] = von;
        helferFahren(a.id, von, freierRaum(a.id, von));
    }
    // Abgeholt: Wer noch oben ist, kommt herunter.
    function sucheVorbei(a) {
        const ort = wanderOrt[a.id];
        delete wanderOrt[a.id];
        if (ort && ort !== 'r0' && !(a.isStarter && stand().gerufen)) helferFahren(a.id, ort, 'r0');
    }
    function stelleHin(bunker, id, ort) {
        const klein = bunker.querySelector('.ks-etage[data-raum="' + ort + '"] .ks-klein');
        if (!klein) return;
        if (id === (starter() || {}).id) {
            klein.insertAdjacentHTML('beforeend', vorschauFigur(ort));
            ruesteFigur(klein.querySelector('.ks-agent'));
        } else klein.insertAdjacentHTML('beforeend', bau.helferFigur(id, ort));
    }
    // Solange die Übersicht offen ist, zieht nacheinander jeder Suchende ein Stück weiter.
    function wanderSchritt() {
        if (!inUebersicht || !fenster || fenster.style.display === 'none') return;
        spaeter(3000, wanderSchritt);
        const bunker = mitte.querySelector('.ks-bunker');
        if (!bunker || mitte.querySelector('.bunker-agent-figure-selected')) return;
        if (++roboTakt % 4 === 0 && bau.roboterStreift()) return; // er braucht keinen Aufzug, auch wenn der gerade fährt
        if (fahrten.length) return;
        if (bau.heimkehr()) return; // fertige Helfer: Auftrag verbuchen, sie fahren zurück zu Raum 0
        const fertigDamit = a => Date.now() >= bau.auftragVon(a.id).e;
        const unterwegsHeim = a => wanderOrt[a.id] && wanderOrt[a.id] !== 'r0';
        const leute = bau.mannschaft().filter(a => {
            const j = bau.auftragVon(a.id);
            if (!j || (a.isStarter && (j.t !== 'truemmer' || stand().gerufen))) return false;
            return fertigDamit(a) ? unterwegsHeim(a) : j.t === 'truemmer'; // suchen: umherstreifen, fertig: heimgehen
        });
        if (!leute.length) return;
        // Im reparierten Aufzug ziehen zwei gleichzeitig los. Wer fertig ist, geht zuerst.
        const plaetze = bau.aufzugPlaetze(), dran = leute.filter(fertigDamit).slice(0, plaetze);
        for (let i = 0; i < leute.length && dran.length < plaetze; i++) {
            const a = leute[wanderNr++ % leute.length];
            if (!dran.includes(a)) dran.push(a);
        }
        dran.forEach(a => {
            const von = ortVon(a.id), nach = fertigDamit(a) ? 'r0' : freierRaum(a.id, von);
            if (nach === von) return;
            neueFahrt(a.id, von, nach, { leise: true });
            bunker.querySelectorAll('[data-wer="' + a.id + '"]').forEach(n => n.remove());
        });
        if (!fahrten.length) return;
        const kabine = bunker.querySelector('.ks-aufzug');
        zeigeFahrten(bunker, kabine);
        folgeStarten(kabine);
    }
    // Das Agentenprofil eines Helfers, wie in der Basis. Wer zu tun hat, lässt sich nicht umleiten.
    function helferMenue(id, waehle) {
        if (typeof window.showAgentInfoPopup !== 'function') return;
        ton(1200, 0.05);
        window.showAgentInfoPopup(id);
        const menue = document.getElementById('agent-info-popup'), knopfZu = document.getElementById('agent-info-assign-btn');
        if (!menue || !knopfZu) return;
        menue.style.zIndex = '61000';
        const chef = document.getElementById('agent-info-chef-btn');
        if (chef) chef.style.display = 'none'; // befördert wird nur in der Basis
        const tut = bau.taetigkeit(id);
        if (tut && !bau.suchtNoch(id)) { knopfZu.disabled = true; knopfZu.innerText = 'Beschäftigt'; knopfZu.onclick = null; }
        else knopfZu.onclick = () => { window.closeAgentInfoPopup(); waehle(id); };
        window.zeigeAgentTat(knopfZu, bau.tat(id));
    }
    function schickeHelfer(id, ort) {
        abwaehlen();
        bau.zuweisen(id, ort);
        auffrischen();
    }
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
        if (raum) zeige(b => bau.raumAnsicht(b, raum)); else zeige(uebersicht);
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
            box.appendChild(fahrKnopf('r0', '▲ NACH OBEN ZU RAUM 0'));
            box.appendChild(knopf(agentName() + ' zurückschicken', 'leise', () => window.schickeStarterZurueck()));
        } else if (!mitBegleiter()) box.appendChild(el('p', 'ks-satz', 'Dein Starter-Agent ist in der Basis. Steht er dort vor dem Tor, nimmst du ihn mit.'));
        else if (reise()) box.appendChild(unterwegs());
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
        const antippen = (klasse, name, tun) => { // das Möbelstück selbst ist der Knopf, wie die Möbel in der Basis
            const ding = szene.querySelector(klasse);
            if (!ding) return;
            ding.setAttribute('role', 'button');
            ding.setAttribute('aria-label', name);
            ding.setAttribute('tabindex', '0');
            ding.style.cursor = 'pointer';
            ding.onclick = () => { ton(520, 0.1); tun(); };
        };
        antippen('.ks-lifttuer', 'Aufzug ansehen', bau.aufzugFenster);
        antippen('.ks-pult', 'Akte lesen', () => zeige(bau.akteAnsicht));
        antippen('.ks-werkbank', 'Werkbank öffnen', () => eingerichtet() ? zeige(werkbankBlick) : melde('Erst muss Raum 0 stehen.'));
        if (!ausbauOffen) box.appendChild(szene);
        bau.roboterIn(szene, 'r0');
        if (!da && (!mitBegleiter() || reise())) box.appendChild(mitBegleiter() ? unterwegs()
            : el('p', 'ks-satz', 'Ohne deinen Starter-Agent kannst du hier nur zusehen. Schick ihn in der Basis ans Tor und tippe es an.'));
        if (!ausbauOffen) box.appendChild(el('p', 'ks-satz ks-nutzen', 'Tür antippen: ' + bau.aufzugHinweis()));
        if (eingerichtet()) {
            box.appendChild(el('p', 'ks-satz', 'Raum 0 steht. Oben kann der Wiederaufbau beginnen.'));
            const w = bau.werkStand();
            box.appendChild(el('p', 'ks-satz ks-nutzen', 'Werkbank antippen: Material suchen'
                + (w.fertig ? ' · ' + w.fertig + ' fertig' : '') + (w.laeuft ? ' · ' + w.laeuft + ' unterwegs' : '')));
        }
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
        if (!ausbauOffen) bau.nullZusatz(box);
        box.appendChild(knopf('◂ ÜBERSICHT', 'leise', hoch));
    }
    function werkbankBlick(box) {
        neuZeichnen = () => zeige(werkbankBlick);
        bau.werkbankAnsicht(box);
        box.appendChild(knopf('◂ ZURÜCK', 'leise', () => zeige(raumNull)));
    }
    // ---------- Wiederaufbau (kehrseite-bau.js) ----------
    // Neu zeichnen, ohne die Stelle zu verlieren. Während einer Fahrt und bei ausgewähltem Agenten bleibt die Übersicht stehen.
    function auffrischen() {
        if (!fenster || fenster.style.display === 'none') return;
        const hoehe = mitte.scrollTop;
        if (inUebersicht) {
            if (mitte.querySelector('.bunker-agent-figure-selected')) return;
            zeige(uebersicht);
        } else if (neuZeichnen) neuZeichnen();
        else return;
        mitte.scrollTop = hoehe;
        holoFuellen(); // ein offenes Holo-Fenster zeigt denselben Stand wie der Raum
    }
    // Ein Holo-Fenster wie das Terminal in der Basis: mit Knöpfen, und es zeichnet sich mit dem Raum neu.
    let holoStand = null;
    function holo(titel, fuellen) {
        menueZu();
        const hinten = el('div', 'ks-menue'), karte = el('div', 'ks-karte ks-holo');
        hinten.appendChild(karte);
        hinten.onclick = e => { if (e.target === hinten) menueZu(); };
        fenster.appendChild(menue = hinten);
        holoStand = { hinten, karte, titel, fuellen };
        holoFuellen();
    }
    function holoFuellen() {
        if (!holoStand || holoStand.hinten !== menue) return;
        const { karte, titel, fuellen } = holoStand;
        karte.textContent = '';
        karte.appendChild(el('h4', '', titel));
        fuellen(karte);
        karte.appendChild(knopf('SCHLIESSEN', 'leise', menueZu));
    }
    // Ein Blatt über allem: Fundstücke, Nachrichten, ein fertiger Raum.
    function blatt(titel, inhalt, bild) {
        menueZu();
        menue = el('div', 'ks-menue');
        const karte = el('div', 'ks-karte ks-holo');
        karte.append(el('h4', '', titel), ...(bild ? [bild] : []), el('p', '', inhalt), knopf('WEITER', 'warm', menueZu));
        menue.appendChild(karte);
        fenster.appendChild(menue);
    }
    // Das Fragezeichen: was hier drüben zu tun ist und wie. Nur Spielweise, nichts aus der Geschichte.
    const ANLEITUNG = [
        ['', 'Hinter dem Tor liegt deine eigene Basis, hundert Jahre später. Alles ist verfallen. Ganz unten ist ein Raum, den es bei dir nie gab: Raum 0.'],
        ['DEINE AUFGABE', 'Richte Raum 0 ein, baue die Räume darüber wieder auf und finde mit deinem Starter-Agent heraus, was hier passiert ist.'],
        ['SO BEGINNST DU', '1. In Raum 0 den Agentur-Ausbau öffnen und alles aufstellen, zuerst die Werklampe. Das kostet Credits, Materie- und Chronos-Zellen aus deiner Basis.',
            '2. Die Werkbank antippen und Material suchen lassen.',
            '3. Helfer herüberholen. Jedes Feldbett ist ein Platz.'],
        ['BEWEGEN', 'Agent antippen, dann das Stockwerk. Jede Fahrt in einen Raum kostet 2 Strom, zurück zu Raum 0 ist frei. Einen Agent Material suchen zu lassen kostet 3 Strom. Sobald das Notstromgerät steht, lädt der Strom von selbst nach.',
            'Die Tür in Raum 0 führt zum Aufzug. Auch er lässt sich reparieren.'],
        ['EINEN RAUM AUFBAUEN', '1. Schutt räumen: Agent hinschicken und im Raum den Auftrag starten.',
            '2. Strom legen: Am Sicherungskasten die Leitungen drehen. Das macht nur dein Starter-Agent.',
            '3. Reparieren: Kaputtes flicken oder neu kaufen.',
            'Jeder fertige Raum bringt dir einen Vorteil.'],
        ['VORRÄTE', 'Baumaterial: Werkbank und Schutt.', 'Energiezellen: Schutt und Flux-Reaktor.',
            'Flux-Zellen: selten im Schutt, sicher aus der Temporal Time Forge und dem Renaissance-Generator.'],
        ['FORSCHEN', 'Die Akte liest du am Holo-Projektor in Raum 0. Sie nennt die nächste Spur. Steht der Raum wieder, kann dein Starter-Agent ihn untersuchen.',
            'Beweisstücke tauchen beim Räumen und Suchen auf.'],
        ['ABHOLEN', 'Helfer bringen ihre Arbeit selbst mit. Was dein Starter-Agent gemacht hat, holst du mit ABHOLEN dort ab, wo der Auftrag lief.']
    ];
    function anleitung() {
        menueZu();
        menue = el('div', 'ks-menue');
        const karte = el('div', 'ks-karte ks-holo ks-anleitung');
        karte.appendChild(el('h4', '', 'EINSATZ-ANLEITUNG'));
        ANLEITUNG.forEach(([titel, ...absaetze]) => {
            if (titel) karte.appendChild(el('h5', '', titel));
            absaetze.forEach(a => karte.appendChild(el('p', '', a)));
        });
        karte.appendChild(knopf('VERSTANDEN', 'warm', menueZu));
        menue.appendChild(karte);
        menue.onclick = e => { if (e.target === menue) menueZu(); };
        fenster.appendChild(menue);
    }
    // Beim allerersten Öffnen blinkt ein Pfeil auf das Fragezeichen.
    let hilfe = null;
    const hilfePfeilWeg = () => { const p = hilfe && hilfe.querySelector('.ks-hilfe-pfeil'); if (p) p.remove(); };
    function hilfePfeil() {
        try {
            if (localStorage.getItem('kehrseite_hilfe_gesehen')) return;
            localStorage.setItem('kehrseite_hilfe_gesehen', '1');
        } catch (e) { return; }
        const p = el('span', 'ks-hilfe-pfeil');
        p.setAttribute('aria-hidden', 'true');
        p.innerHTML = '<svg viewBox="0 0 22 26"><path d="M7 24h8V13h5L11 2 2 13h5z" fill="#ffd23f" stroke="#3a2c00" stroke-width="1.5" stroke-linejoin="round"/></svg>';
        hilfe.appendChild(p);
    }
    // Was Helfer von selbst mitbringen, unterbricht nichts: Unten liegt nur ein Zettel, gelesen wird auf Wunsch.
    const zettel = [];
    let zettelFeld = null;
    function notiz(kurz, titel, inhalt, bild) {
        zettel.push({ kurz, titel, inhalt, bild });
        zeigeZettel();
    }
    function zeigeZettel() {
        if (!zettelFeld) {
            zettelFeld = el('div', 'ks-zettel');
            fenster.appendChild(zettelFeld);
        }
        zettelFeld.textContent = '';
        zettelFeld.style.display = zettel.length ? 'flex' : 'none';
        const z = zettel[0];
        if (!z) return;
        const lesen = el('button', '', z.kurz + ' · antippen' + (zettel.length > 1 ? ' (+' + (zettel.length - 1) + ')' : ''));
        const weg = el('button', '', '✕');
        lesen.type = weg.type = 'button';
        weg.setAttribute('aria-label', 'Meldung schließen');
        lesen.onclick = () => { zettel.shift(); zeigeZettel(); blatt(z.titel, z.inhalt, z.bild); };
        weg.onclick = () => { zettel.shift(); zeigeZettel(); };
        zettelFeld.append(lesen, weg);
    }
    const bau = window.kehrseiteBau({
        el, knopf, stand, sichern, spaeterSichern, melde, zeige, hoch, anzahl, eingerichtet, raeume, anzeigeName, moebliere, moebelStuecke, WAENDE, zahl, zahlText, ton, surren,
        starter, agentHier, mitBegleiter, raumNull, verbrauche, fahrtStrom: FAHRT_STROM, auffrischen, blatt, holo, holoZu: menueZu, notiz, text, spaeter, unterwegs, fahre, helferFahren, helferFahrt, schickeSuchen, sucheVorbei,
        wanderOrt: (id, zurueck) => zurueck ? wanderOrt[id] || 'r0' : ortVon(id),
        vergissOrt: id => { delete wanderOrt[id]; }, versatz, weicheAus,
        merkeOrt: (id, ort) => { wanderOrt[id] = ort; },
        belegt: belegteRaeume,
        reist: () => !!reise(),
        neuZeichnenIst: f => { neuZeichnen = f; },
        roboterVormerken: () => { roboVorgemerkt = true; },
        stromVoll: () => { const s = stand(); s.strom = bau.maxStrom(); s.stromTs = Date.now(); }
    });

    // ---------- Öffnen und Schließen ----------
    let stromUhr = 0, nachtUhr = 0, testBis = 0; // testBis: Admin-Vorschau ohne auf die Nacht zu warten
    function prueft317() {
        const jetzt = new Date(), an = (jetzt.getHours() === 3 && jetzt.getMinutes() === 17) || jetzt.getTime() < testBis;
        fenster.classList.toggle('ks-317', an);
    }
    window.kehrseiteAuffrischen = () => auffrischen(); // wenn sich der Stand von außen ändert
    window.openKehrseite = function () {
        if (!basisGeladen) return;
        if (!fenster) baue();
        fenster.style.display = 'flex';
        menueZu();
        menueKnopf.style.display = istAdmin() ? '' : 'none';
        const neu = !gameState.kehrseite || gameState.kehrseite.fassung !== 3;
        stand();
        bau.neuBeginnen();
        if (neu) sichern();
        zurueckZurEtage = true;
        inUebersicht = false;
        uebersichtHoehe = null;
        zeige(uebersicht);
        clearInterval(stromUhr);
        stromUhr = setInterval(kopfStrom, 5000);
        prueft317();
        hilfePfeil();
        clearInterval(nachtUhr);
        nachtUhr = setInterval(prueft317, 1000);
    };
    window.closeKehrseite = function () {
        // Zurück-Taste (backnav.js hat den Eintrag dann schon entnommen): erst aus dem Raum zur Übersicht.
        const stapel = window._backStack || [];
        if (fenster && fenster.style.display !== 'none' && (menue || !inUebersicht) && stapel[stapel.length - 1] !== 'closeKehrseite') {
            if (menue) menueZu(); else hoch();
            setTimeout(() => { stapel.push('closeKehrseite'); history.pushState({ zurueckTiefe: stapel.length }, '', location.href); }, 0);
            return;
        }
        nachholen();
        clearInterval(stromUhr);
        clearInterval(nachtUhr);
        testBis = 0;
        stoppeUhren();
        hilfePfeilWeg();
        if (fenster) fenster.style.display = 'none';
        if (bunkerActive && document.getElementById('view-aktive-basis').style.display !== 'none') renderBunkerView();
    };
})();

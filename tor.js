// DAS TOR: ganz unten in der Basis. Ist jeder Raum voll ausgebaut (window.torOffen), fährt der Starter-Agent
// im Aufzug hin. In der großen Raumansicht wird es einmal gegen Rohstoffe entriegelt; danach führt ein
// Antippen auf die Kehrseite (kehrseite.js); steht der Starter-Agent davor, geht er mit. renderBunkerView (base-app.js) hängt die Etage an.
(function () {
    const PREIS = [['credits', 'Credits', 10000], ['materieZellen', 'Materiezellen', 100], ['chronosZellen', 'Chronos-Zellen', 30]];

    const stil = document.createElement('style');
    stil.textContent = `
        .tor-etage .tor-bild { border-color:rgba(90,110,80,0.35); background:#050604; }
        .tor-bild > svg, .tor-raum > svg { display:block; width:100%; height:100%; }
        .tor-bild .bunker-room-preview { background:transparent; }
        .tor-licht { opacity:0; animation:tor-glimmen 11s infinite; }
        @keyframes tor-glimmen { 0%, 62%, 100% { opacity:0; } 66% { opacity:0.55; } 67% { opacity:0.1; } 70% { opacity:0.45; } 76% { opacity:0; } }
        .tor-nacht .tor-licht { animation:tor-wach 5s ease-in-out infinite; }
        @keyframes tor-wach { 0%, 100% { opacity:0.45; } 50% { opacity:0.9; } }
        .tor-schild { color:#8a9a80; letter-spacing:3px; }
        .tor-text { color:#66745f; }
        .tor-offen .tor-bild { border-color:rgba(170,230,120,0.7); box-shadow:0 0 14px rgba(150,220,110,0.35); }
        .tor-offen .tor-licht { opacity:1; animation:tor-wach 3s ease-in-out infinite; }
        .tor-offen .tor-licht path { stroke-width:5; }
        .tor-offen .tor-schild { color:#c7f0a8; letter-spacing:2px; }

        .room-box .tor-raum { inset:0; cursor:pointer; background:#050604; }
        .tor-raum .tor-hinweis { position:absolute; left:0; right:0; bottom:5px; text-align:center; font-family:monospace; font-size:11px; letter-spacing:2px; color:#8a9a80; text-shadow:0 0 4px #000, 0 0 4px #000; }
        .tor-raum.tor-offen .tor-hinweis { color:#c7f0a8; }
        .tor-figur { position:absolute; display:block; width:14px; height:32px; }
        .tor-figur .bunker-figure { display:block; bottom:0; left:0; }
        .tor-raum .tor-figur { left:17%; bottom:4px; transform:scale(2.2); transform-origin:bottom center; }

        #tor-preis { position:fixed; inset:0; z-index:9000; display:flex; align-items:center; justify-content:center; background:rgba(2,3,1,0.85); }
        #tor-preis .tp-feld { width:min(88%, 340px); box-sizing:border-box; padding:20px; border:1px solid #56613f; border-radius:8px; background:#0c0e09; box-shadow:0 0 30px rgba(150,220,110,0.25); font-family:monospace; color:#c7d6ae; text-align:center; }
        #tor-preis h4 { margin:0 0 10px; font-family:Orbitron, monospace; font-size:14px; letter-spacing:4px; color:#c7f0a8; }
        #tor-preis p { margin:0 0 14px; font-size:12px; line-height:1.6; color:#8c9678; }
        #tor-preis .tp-zeile { display:flex; justify-content:space-between; gap:8px; padding:7px 0; border-bottom:1px solid #23281b; font-size:13px; }
        #tor-preis .tp-zeile b { color:#e8c860; }
        #tor-preis .tp-zeile.fehlt b { color:#e0655a; }
        #tor-preis button { display:block; box-sizing:border-box; width:100%; margin:12px 0 0; padding:12px; border:1px solid #c7f0a8; border-radius:4px; background:#141a0e; box-shadow:none; color:#e4ffd0; font-family:monospace; font-size:13px; cursor:pointer; }
        #tor-preis button.leise { border-color:#2a3022; background:#0c0e09; color:#707a5e; }
        #tor-preis button:disabled { opacity:0.4; cursor:default; }

        /* Der Durchgang: das Tor geht auf, dahinter der grüne Zeitstrom wie im Fenster der Offiziers-Suite */
        #tor-film { position:fixed; inset:0; z-index:70000; background:#050604; overflow:hidden; transition:opacity 0.6s; }
        #tor-film > svg, #tor-film .tf-strom svg { position:absolute; inset:0; width:100%; height:100%; }
        #tor-film .tf-strich { stroke-width:1.1; fill:none; stroke-linecap:round; transform-origin:0 0; animation:tf-tiefe 1.5s cubic-bezier(0.2,0.6,0.5,1) infinite; }
        #tor-film.zurueck .tf-strich { animation-direction:reverse; }
        @keyframes tf-tiefe { 0% { transform:scale(1.6); opacity:0; } 15% { opacity:1; } 75% { opacity:0.85; } 100% { transform:scale(0.04); opacity:0; } }
        #tor-film .tf-kern { transform-origin:0 0; animation:tf-kern 1.1s ease-in-out infinite; }
        @keyframes tf-kern { 50% { transform:scale(1.4); } }
        #tor-film .tf-szene { transform-origin:50% 56%; animation:tf-hinein 1.1s 2.9s cubic-bezier(.6,0,.9,.4) forwards; }
        @keyframes tf-hinein { to { transform:scale(6); opacity:0; } }
        #tor-film .tf-blatt { animation:tf-auf 1.5s 0.5s cubic-bezier(.5,0,.5,1) forwards; }
        #tor-film .tf-links { transform-origin:40px 150px; }
        #tor-film .tf-rechts { transform-origin:160px 150px; }
        @keyframes tf-auf { to { transform:scaleX(0.08); } }
        #tor-film .tf-gaenger { animation:tf-geht 1.3s 1.8s ease-in both; }
        @keyframes tf-geht { from { transform:translate(100px, 262px) scale(2); } 75% { opacity:1; } to { transform:translate(100px, 190px) scale(0.7); opacity:0; } }
        #tor-film .tf-strom { position:absolute; inset:0; opacity:0; background:radial-gradient(circle, #1f9a55 0, #07532b 14%, #022313 40%, #010a05 82%); animation:tf-da 0.8s 3.1s ease-in forwards; }
        #tor-film.kurz .tf-strom { animation:tf-da 0.35s ease-in forwards; }
        @keyframes tf-da { to { opacity:1; } }
        #tor-film .tf-faellt { animation:tf-faellt 2.4s 3.5s cubic-bezier(.45,0,.85,.55) both; }
        @keyframes tf-faellt { from { transform:scale(0.55) rotate(0deg) translate(0px, 12px); } 80% { opacity:1; } to { transform:scale(0.05) rotate(620deg) translate(0px, 12px); opacity:0; } }
        #tor-film .tf-blitz { position:absolute; left:50%; top:50%; width:20vmax; height:20vmax; margin:-10vmax 0 0 -10vmax; border-radius:50%; background:radial-gradient(circle, #fff 0, #c8ffdd 40%, rgba(57,255,136,0) 70%); opacity:0; transform:scale(0); animation:tf-blitz 0.7s 5.7s ease-in forwards; }
        #tor-film.kurz .tf-blitz { animation:tf-blitz 0.45s 0.4s ease-in forwards; }
        @keyframes tf-blitz { to { opacity:1; transform:scale(12); } }`;
    document.head.appendChild(stil);

    const BILD = '<svg viewBox="0 0 160 122" preserveAspectRatio="xMidYMid slice">'
        // Mauer
        + '<rect width="160" height="122" fill="#0d0f0b"/>'
        + '<g stroke="#1b1f17" stroke-width="1" fill="none"><path d="M0 20H160M0 42H160M0 64H160M0 86H160M0 108H160"/><path d="M22 0V20M68 0V20M118 0V20M8 20V42M140 20V42M26 42V64M144 42V64M10 64V86M136 64V86M24 86V108M148 86V108"/></g>'
        // Torbogen und Bohlen
        + '<path d="M38 122V48Q80 0 122 48V122Z" fill="#070806" stroke="#343a2a" stroke-width="3"/>'
        + '<path d="M43 122V51Q80 9 117 51V122Z" fill="#1d150e"/>'
        + '<g stroke="#0b0705" stroke-width="1.6"><path d="M55 40V122M68 31V122M93 31V122M106 40V122"/></g>'
        + '<g stroke="#2b1f14" stroke-width="0.8" fill="none"><path d="M49 60q2 14-1 26M61 84q-2 16 1 30M87 44q3 10 0 24M100 72q-3 12 1 22M112 58q2 8-1 16"/></g>'
        // Licht im Spalt
        + '<path d="M80 30V122" stroke="#000" stroke-width="3"/>'
        + '<g class="tor-licht"><path d="M80 52L79.4 76L80.6 96L80 121" stroke="#d8ffb0" stroke-width="1.6" fill="none"/><path d="M80 52V121" stroke="#9fdc7a" stroke-width="7" opacity="0.18"/></g>'
        // Eisenbänder, Nieten, Rost, Ringe
        + '<g fill="#2a2521"><rect x="43" y="58" width="74" height="7"/><rect x="43" y="98" width="74" height="7"/></g>'
        + '<g fill="#5a4a3a"><circle cx="48" cy="61.5" r="1.4"/><circle cx="62" cy="61.5" r="1.4"/><circle cx="98" cy="61.5" r="1.4"/><circle cx="112" cy="61.5" r="1.4"/><circle cx="48" cy="101.5" r="1.4"/><circle cx="62" cy="101.5" r="1.4"/><circle cx="98" cy="101.5" r="1.4"/><circle cx="112" cy="101.5" r="1.4"/></g>'
        + '<g fill="#7a3a14" opacity="0.6"><path d="M50 58h9l-2 6h-5zM100 98h12l-3 7q-2 9-4 1zM71 58h6v5q-2 8-3 0z"/></g>'
        + '<g fill="none" stroke="#6b5540" stroke-width="2"><circle cx="73" cy="80" r="4.5"/><circle cx="87" cy="80" r="4.5"/></g>'
        // Moder, Schimmel, ein morsches Loch, Spinnweben
        + '<g fill="#33502a" opacity="0.7"><path d="M43 122V104q6-3 9 3q7-2 6 6q9 0 8 9zM117 51v17q-7 1-6-7q-8-1-5-8q-4-6 3-8zM96 122q1-9 9-6q3-9 12-4v10z"/></g>'
        + '<g fill="#8fa382" opacity="0.35"><circle cx="50" cy="110" r="2.2"/><circle cx="55" cy="116" r="1.4"/><circle cx="111" cy="55" r="1.8"/><circle cx="107" cy="62" r="1"/><circle cx="103" cy="117" r="2"/><circle cx="66" cy="46" r="1.2"/></g>'
        + '<path d="M106 122l3-13l3 5l3-9l2 17z" fill="#030302"/>'
        + '<g stroke="#7d8578" stroke-width="0.5" fill="none" opacity="0.45"><path d="M38 48L58 30M38 48L66 38M38 48L52 56M38 48L40 26M48 39q3 5 4 8q-3 2-5 6M54 34q5 4 6 7"/></g>'
        + '</svg>';

    const starter = () => (gameState.agents || []).find(a => a.isStarter);
    const kehr = () => gameState.kehrseite || {};
    const wartetAmTor = () => { const a = starter(); return !!a && a.location === 'TOR' && a.state === 'idle'; };
    const FIGUR = '<span class="tor-figur bunker-agent-starter"><span class="bunker-figure"></span></span>';

    let klopfer = 0, naechster = 0;
    const TAG = [
        'Das Tor rührt sich nicht. Das Holz ist feucht und eiskalt.',
        'Kein Bauplan der Agentur verzeichnet diesen Raum.',
        'Es riecht nach Moder. Und nach etwas, das du kennst.',
        'Du klopfst. Nach einer Weile klopft es zurück.'
    ];
    const NACHT = 'Durch den Spalt fällt Licht. Jemand hat es angemacht.';
    const istNacht = () => new Date().getHours() < 4; // 0 bis 4 Uhr: dahinter ist jemand wach

    // Solange noch nicht alles ausgebaut ist: nur Gerüchte.
    function antippen() {
        playBeepBase(90, 0.12);
        clearTimeout(klopfer);
        if (istNacht()) return showInfoToast(NACHT);
        const satz = TAG[naechster++ % TAG.length];
        showInfoToast(satz);
        if (satz.startsWith('Du klopfst')) klopfer = setTimeout(() => {
            playBeepBase(60, 0.18);
            setTimeout(() => playBeepBase(60, 0.18), 320);
            if (window.vibriere) window.vibriere([60, 250, 60]);
        }, 2600);
    }

    // Wie bei jedem Raum: mit gewähltem Agenten hinschicken, sonst hineinsehen.
    function antippenEtage() {
        playBeepBase(140, 0.12);
        if (window.selectedAgentId) {
            window.moveAgentTo(window.selectedAgentId, 'TOR');
            renderBunkerView();
            return;
        }
        window.closeAktiveBasis();
        window.openRoom('TOR');
    }

    window.baueTor = function (stockwerke, etage) {
        const offen = window.torOffen(), auf = !!kehr().entriegelt;
        const tor = document.createElement('div');
        tor.className = 'bunker-floor tor-etage' + (auf ? ' tor-offen' : istNacht() ? ' tor-nacht' : '');
        tor.innerHTML = '<div class="bunker-floor-inner">'
            + '<div class="bunker-room-preview-wrap tor-bild">' + BILD
            + (offen ? '<div class="bunker-room-preview" id="bunker-room-' + etage + '"></div>' : '') + '</div>'
            + '<div class="bunker-floor-sidebar">'
            + '<div class="bunker-floor-label"><b class="tor-schild">' + (auf ? 'KEHRSEITE' : offen ? 'DAS TOR' : '???') + '</b></div>'
            + '<div class="bunker-floor-info tor-text">' + (!offen ? 'Versiegelt' : !auf ? 'Verriegelt' : starter() && starter().state === 'drueben' ? 'Dein Starter-Agent ist drüben' : kehr().ende ? 'Das Licht brennt' : 'Entriegelt') + '</div>'
            + '</div></div>';
        tor.onclick = offen ? antippenEtage : antippen;
        stockwerke.appendChild(tor);
    };

    // ---------- Große Raumansicht ----------
    const raumOffen = () => window._offenerRaum === 'TOR' && document.getElementById('interior-screen').style.display !== 'none';
    function zeichneRaum() {
        const raum = document.getElementById('room-area');
        if (!raum || (window._roomAreaTargetId || 'room-area') !== 'room-area') return;
        raum.querySelectorAll('.tor-raum').forEach(el => el.remove());
        const auf = !!kehr().entriegelt;
        const tor = document.createElement('div');
        tor.className = 'fixed-item tor-raum' + (auf ? ' tor-offen' : istNacht() ? ' tor-nacht' : '');
        tor.setAttribute('role', 'button');
        tor.setAttribute('aria-label', 'Das Tor');
        const a = starter(), drueben = !!a && a.state === 'drueben';
        tor.innerHTML = BILD + (wartetAmTor() ? FIGUR : '') + '<span class="tor-hinweis">' + (!auf ? 'ANTIPPEN' : wartetAmTor() ? 'ANTIPPEN: GEMEINSAM HINÜBER' : drueben ? 'ANTIPPEN: HINTERHER' : 'ANTIPPEN: HINÜBERSEHEN') + '</span>';
        tor.onclick = antippenGross;
        raum.appendChild(tor);
    }
    function antippenGross() {
        playBeepBase(140, 0.12);
        if (kehr().entriegelt) return wartetAmTor() ? hinueber() : window.torDurchgang({}, () => window.openKehrseite());
        if (!wartetAmTor()) return showInfoToast('Dein Starter-Agent muss davorstehen. Schick ihn mit dem Aufzug hierher.');
        window.zeigeTorPreis();
    }

    const oeffneRaum = window.openRoom;
    window.openRoom = (type) => {
        oeffneRaum(type);
        const istTor = type === 'TOR';
        document.getElementById('toggle-ausbau-btn').style.display = istTor ? 'none' : '';
        if (istTor) {
            document.getElementById('menu-platzhalter').style.display = 'none';
            zeichneRaum();
        } else document.querySelectorAll('#room-area .tor-raum').forEach(el => el.remove());
    };
    // Die Möbel werden manchmal neu aufgestellt (z. B. nach dem Laden) - das Tor gehört dazu.
    const moebliere = window.reloadFurniture;
    window.reloadFurniture = (type) => {
        moebliere(type);
        if (type === 'TOR' || type === 'DAS TOR') zeichneRaum();
    };
    // Kommt der Agent an oder geht er wieder, während man hinsieht, wird neu gezeichnet.
    setInterval(() => {
        if (raumOffen() && !!document.querySelector('#room-area .tor-raum .tor-figur') !== wartetAmTor()) zeichneRaum();
    }, 1000);

    // ---------- Entriegeln ----------
    window.zeigeTorPreis = function () {
        window.closeTorPreis();
        const huelle = document.createElement('div');
        huelle.id = 'tor-preis';
        const reicht = PREIS.every(([feld, , menge]) => gameState[feld] >= menge);
        const zahl = n => Number(n).toLocaleString('de-DE');
        huelle.innerHTML = '<div class="tp-feld"><h4>DAS TOR</h4><p>Die Riegel sitzen fest. Mit genug Energie lassen sie sich lösen, ein einziges Mal und für immer.</p>'
            + PREIS.map(([feld, name, menge]) => '<div class="tp-zeile' + (gameState[feld] >= menge ? '' : ' fehlt') + '"><span>' + name + '</span><b>' + zahl(menge) + '</b></div>').join('')
            + '<button type="button" class="tp-ja"' + (reicht ? '' : ' disabled') + '>' + (reicht ? 'TOR ENTRIEGELN' : 'Noch nicht genug') + '</button>'
            + '<button type="button" class="leise">ABBRECHEN</button></div>';
        huelle.querySelector('.leise').onclick = () => window.closeTorPreis();
        huelle.querySelector('.tp-ja').onclick = entriegeln;
        document.body.appendChild(huelle);
    };
    window.closeTorPreis = function () {
        const huelle = document.getElementById('tor-preis');
        if (huelle) huelle.remove();
    };
    function entriegeln() {
        if (kehr().entriegelt || !wartetAmTor() || !PREIS.every(([feld, , menge]) => gameState[feld] >= menge)) return;
        PREIS.forEach(([feld, , menge]) => { gameState[feld] -= menge; });
        gameState.kehrseite = Object.assign(gameState.kehrseite || {}, { offen: true, entriegelt: Date.now() });
        updateUI();
        saveGameState();
        window.closeTorPreis();
        if (typeof window.logEreignis === 'function') window.logEreignis('Das Tor ganz unten wurde entriegelt.');
        hinueber();
    }

    // ---------- Der Durchgang ----------
    const mensch = () => '<circle cx="0" cy="-22" r="7" fill="#ffd700"/><path d="M-6 -13h12l2 17h-5l-1 14h-4l-1-14h-5z" fill="#c9a600"/>';
    // Lichtstriche, die in die Tiefe fliegen (Mittelpunkt 0/0).
    function striche(anzahl) {
        let s = '';
        for (let i = 0; i < anzahl; i++) s += '<g transform="rotate(' + Math.round((i * 137.5) % 360) + ')"><path class="tf-strich" d="M' + (26 + (i * 7) % 40) + ' 0h' + (10 + (i * 5) % 22)
            + '" stroke="' + ['#eafff0', '#39ff88', '#12c96a'][i % 3] + '" style="animation-delay:-' + ((i * 0.113) % 1.5).toFixed(2) + 's"/></g>';
        return s;
    }
    const kern = '<defs><radialGradient id="tf-kernlicht"><stop offset="0" stop-color="#eafff0"/><stop offset="0.3" stop-color="#39ff88"/><stop offset="1" stop-color="#1edc6e" stop-opacity="0"/></radialGradient></defs>'
        + '<circle class="tf-kern" r="11" fill="url(#tf-kernlicht)"/>';
    function torSzene(zurueck) {
        const bretter = (x) => '<g stroke="#0b0705" stroke-width="1.6"><path d="M' + x + ' 70V232M' + (x + 20) + ' 66V232"/></g>';
        const band = (x) => '<g fill="#2a2521"><rect x="' + x + '" y="112" width="60" height="9"/><rect x="' + x + '" y="196" width="60" height="9"/></g>';
        const holz = zurueck ? '#17130e' : '#1d150e';
        return '<svg class="tf-szene" viewBox="0 0 200 270" preserveAspectRatio="xMidYMid meet" overflow="visible">'
            + '<defs><radialGradient id="tf-gruen"><stop offset="0" stop-color="#1f9a55"/><stop offset="0.45" stop-color="#07532b"/><stop offset="1" stop-color="#010a05"/></radialGradient>'
            + '<clipPath id="tf-oeffnung"><path d="M40 232V110Q100 22 160 110V232Z"/></clipPath></defs>'
            + '<rect x="-200" y="-200" width="600" height="670" fill="#0d0f0b"/>'
            + '<g stroke="#1b1f17" fill="none"><path d="M-200 30H400M-200 70H400M-200 110H400M-200 150H400M-200 190H400M-200 232H400"/></g>'
            + '<g clip-path="url(#tf-oeffnung)"><rect x="40" y="40" width="120" height="192" fill="url(#tf-gruen)"/><g transform="translate(100 150) scale(1.5)">' + striche(46) + kern + '</g></g>'
            + '<g class="tf-blatt tf-links"><path d="M40 232V110Q68 68 100 66V232Z" fill="' + holz + '"/>' + bretter(58) + band(40) + '</g>'
            + '<g class="tf-blatt tf-rechts"><path d="M160 232V110Q132 68 100 66V232Z" fill="' + holz + '"/>' + bretter(122) + band(100) + '</g>'
            + '<path d="M32 232V108Q100 8 168 108V232" fill="none" stroke="' + (zurueck ? '#454b44' : '#4a5238') + '" stroke-width="7"/>'
            + '<rect x="-200" y="232" width="600" height="240" fill="#15130d"/>'
            + '<g class="tf-gaenger">' + mensch() + '</g>'
            + '</svg>';
    }
    const stromBild = (mitFigur) => '<div class="tf-strom"><svg viewBox="-50 -50 100 100" preserveAspectRatio="xMidYMid slice">' + striche(96) + kern
        + (mitFigur ? '<g class="tf-faellt">' + mensch() + '</g>' : '') + '</svg></div>';

    // art.mitAgent: der Starter-Agent geht hindurch (mit Tor). Sonst nur ein kurzer Blick durch den Strom.
    window.torDurchgang = function (art, fertig) {
        if (document.getElementById('tor-film')) return;
        const ganz = !!art.mitAgent;
        const buehne = document.createElement('div');
        buehne.id = 'tor-film';
        buehne.className = (art.zurueck ? 'zurueck' : '') + (ganz ? '' : ' kurz');
        buehne.innerHTML = (ganz ? torSzene(art.zurueck) : '') + stromBild(ganz) + '<div class="tf-blitz"></div>';
        document.body.appendChild(buehne);
        const ton = (ms, freq, dauer) => setTimeout(() => playBeepBase(freq, dauer), ms);
        if (ganz) {
            ton(500, 70, 0.5); ton(1200, 58, 0.6);
            for (let i = 0; i < 12; i++) ton(3100 + i * 210, 160 + (art.zurueck ? 11 - i : i) * 55, 0.14);
            ton(5850, 1100, 0.5);
        } else { ton(0, 300, 0.12); ton(200, 620, 0.14); }
        if (window.vibriere) window.vibriere(ganz ? [80, 600, 80, 1800, 40, 60, 40, 60, 40, 60, 200] : [40, 120, 80]);
        setTimeout(() => {
            fertig();
            buehne.style.opacity = '0';
            setTimeout(() => buehne.remove(), 650);
        }, ganz ? 6350 : 800);
    };

    // Der Starter-Agent geht hinüber bzw. kommt zurück.
    function schicke(zustand) {
        const a = starter();
        Object.assign(a, { state: zustand, location: 'TOR', targetRoom: null, taskStartTs: null, taskDurationMs: null });
        if (zustand === 'drueben') gameState.kehrseite = Object.assign(gameState.kehrseite || {}, { warDrueben: true, platz: 'tor' });
        saveGameState();
    }
    function hinueber() {
        if (document.getElementById('tor-film') || !wartetAmTor()) return;
        schicke('drueben');
        window.torDurchgang({ mitAgent: true }, () => { zeichneRaum(); window.openKehrseite(); });
    }
    window.schickeStarterZurueck = function () {
        const a = starter();
        if (document.getElementById('tor-film') || !a || a.state !== 'drueben') return;
        schicke('idle');
        window.torDurchgang({ mitAgent: true, zurueck: true }, () => {
            window.closeKehrseite();
            if (raumOffen()) zeichneRaum();
            else setTimeout(() => { window.closeAktiveBasis(); window.openRoom('TOR'); }, 150); // erst muss der Zurück-Schritt durch sein
            showInfoToast((a.name || 'Dein Starter-Agent') + ' ist zurück in der Basis.');
        });
    };

    window.torBild = BILD;
})();

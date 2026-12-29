// DIE KEHRSEITE: die eigene Basis als Ruine, hinter dem Tor (tor.js); ganz unten führt es zurück. Raum für Raum erforschen (Licht an oder aus,
// manches nur nachts), Funde auf der Ermittlungstafel verbinden, Aufgaben lösen, am Ende den Schluss ziehen.
// Texte: kehrseite-texte.js (window.KEHRSEITE). Stand: gameState.kehrseite. Läuft nach base-app.js und tor.js.
(function () {
    const STROM_MAX = 15, TAKT_TAG = 5 * 60000, TAKT_NACHT = 10 * 60000, ENDE_STROM = 10;
    const istNacht = () => { const h = new Date().getHours(); return h >= 22 || h < 5; };
    const daten = () => window.KEHRSEITE;

    // ---------- Spielstand ----------
    function stand() {
        if (!gameState.kehrseite || typeof gameState.kehrseite !== 'object') gameState.kehrseite = {};
        const s = gameState.kehrseite;
        ['funde', 'aufgaben', 'erkenntnisse', 'licht'].forEach(k => { if (!Array.isArray(s[k])) s[k] = []; });
        if (typeof s.strom !== 'number') { s.strom = STROM_MAX; s.stromTs = Date.now(); }
        return s;
    }
    const sichern = () => { saveGameState(); };

    // Strom lädt mit der echten Zeit nach, tagsüber doppelt so schnell.
    function strom() {
        const s = stand(), jetzt = Date.now();
        const takt = (istNacht() ? TAKT_NACHT : TAKT_TAG) * (window.zeitFaktor ? window.zeitFaktor() : 1); // Admin-Testzeiten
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

    const raumOffen = i => i === 0 || !!stand().ende || stand().aufgaben.includes(daten().raeume[i - 1].id);
    const gefunden = f => stand().funde.includes(f.id);
    const offeneFunde = raum => raum.funde.filter(f => !gefunden(f));
    // Die Aufgabe wartet, bis alles gefunden ist, was nicht an die Nacht gebunden ist.
    const aufgabeBereit = raum => raum.aufgabe && !offeneFunde(raum).some(f => f.art !== 'nacht');
    const erhellt = () => !!stand().ende;

    // ---------- Bilder ----------
    const bett = (x, y, heil) => '<g transform="translate(' + x + ' ' + y + ')' + (heil ? '' : ' rotate(4)') + '" fill="#2a241d" stroke="#4a4033"><rect width="44" height="7"/><rect y="-6" width="10" height="6" fill="#57534a"/><path d="M2 7v12M42 7v' + (heil ? 12 : 5) + '" stroke-width="3"/></g>';
    const schrank = (x, winkel) => '<g transform="translate(' + x + ' 92) rotate(' + winkel + ')"><rect x="-13" y="-62" width="26" height="62" fill="#161a1a" stroke="#3a4444"/><path d="M-9-52H9M-9-40H9M-9-28H9M-9-16H9" stroke="#2c3636" stroke-width="3"/></g>';
    const MOEBEL = {
        z: '<g stroke="#4a4033" fill="#2a241d"><path d="M70 92l52-8v7l-52 8z"/><path d="M74 98v18M118 91v14" stroke-width="4"/></g><g fill="#0b0d0d" stroke="#3a4444" transform="rotate(-14 100 74)"><rect x="86" y="62" width="28" height="19"/></g><circle cx="100" cy="28" r="12" fill="#1c1d18" stroke="#7a7460" stroke-width="2"/><path d="M100 28h8M100 28l1 10" stroke="#b9b29a" stroke-width="1.5"/>' + schrank(168, -9),
        a: '<g stroke="#4a4033" stroke-width="3" fill="none"><path d="M18 24l6 86M62 20l4 88M20 46l43-5M22 74l43-2M128 30l-8 80M170 34l-6 78M126 54l43 4M122 84l43 2"/></g><g fill="#3b3527"><rect x="30" y="34" width="10" height="9"/><rect x="48" y="66" width="8" height="7" transform="rotate(20 52 70)"/><rect x="138" y="44" width="11" height="10"/><path d="M78 106l14-3 3 6-15 2zM96 112l12-2 1 5-13 1z"/></g>',
        q: bett(16, 56) + bett(16, 92) + bett(100, 50) + bett(100, 94) + bett(152, 78, true),
        s: schrank(44, -16) + schrank(92, 4) + schrank(146, 24) + '<g fill="none" stroke="#31402f" stroke-width="2"><path d="M0 100q40-20 70 6t80-2t50 10M20 0q10 40 44 50t30 44M180 0q-20 30-6 56t-24 46"/></g><circle cx="94" cy="62" r="2" fill="#3f6"/>',
        t: '<g fill="#2a241d" stroke="#4a4033"><rect x="44" y="80" width="112" height="9"/><path d="M52 89v26M148 89v26" stroke-width="5"/></g><g fill="#463c2c"><rect x="86" y="68" width="22" height="12" transform="rotate(-8 97 74)"/><circle cx="66" cy="75" r="5"/><path d="M122 80l18-12 3 4-16 11z"/></g><g stroke="#6b5a34" stroke-width="4" fill="none"><path d="M140 0v22l-20 14"/></g><circle cx="140" cy="22" r="5" fill="#2a241d" stroke="#8a6a20"/>',
        i: '<path d="M70 108V34q30-22 60 0v74z" fill="#0c0e10" stroke="#3a4348" stroke-width="3"/><path d="M84 30l8 22-9 12 12 22-6 14M116 34l-9 18 8 16-10 24" stroke="#2b3338" fill="none" stroke-width="1.5"/><rect x="142" y="20" width="30" height="24" fill="#2b2410" stroke="#8a6f25" stroke-width="2"/><path d="M147 28h20M147 33h20M147 38h14" stroke="#6b5720"/>',
        n: '<circle cx="100" cy="62" r="34" fill="#0d0f18" stroke="#3a3f66" stroke-width="3"/><circle cx="100" cy="62" r="21" fill="none" stroke="#2c3052" stroke-width="2" stroke-dasharray="9 6"/><circle cx="100" cy="62" r="7" fill="#1b1e33"/><path d="M0 20q50 8 66 34M200 18q-50 12-66 38M24 120q20-30 50-40M180 120q-24-26-52-38" stroke="#2c3052" fill="none" stroke-width="3"/>',
        // Dasselbe Tor von hinten: schief, gesprungen, kalt.
        tor: '<path d="M58 108V46q42-48 84 0v62z" fill="#07090a" stroke="#3a4040" stroke-width="4"/><path d="M63 108V49q37-40 74 0v59z" fill="#151310"/>'
            + '<g stroke="#07070a" stroke-width="2" fill="none"><path d="M76 35v73M89 27v81M112 27v81M125 36v72"/></g><path d="M100 22L98 54l4 24-3 30" stroke="#000" stroke-width="3" fill="none"/><path d="M100 46L99 68l2 20" stroke="#9fd6ff" stroke-width="1.2" fill="none" opacity="0.7"/>'
            + '<g fill="#23262a"><path d="M63 56l33 2v6l-33-2z"/><path d="M106 62l31-6v6l-31 7z"/><path d="M63 90h74v6H63z"/></g><g fill="none" stroke="#585048" stroke-width="2"><circle cx="92" cy="76" r="4"/><circle cx="109" cy="79" r="4" transform="rotate(20 109 79)"/></g>'
            + '<path d="M128 108l3-15 4 6 2-12v21z" fill="#030302"/>',
        o: '<circle cx="48" cy="54" r="34" fill="#ffb347" opacity="0.13"/><circle cx="48" cy="54" r="17" fill="#ffb347" opacity="0.2"/><g stroke="#8a6a30" fill="#ffd27a"><path d="M48 0v44" fill="none"/><path d="M42 44h12l3 14h-18z"/></g><g fill="#2a241d" stroke="#4a4033"><path d="M112 66h4v32h-4zM112 92h26v5h-26zM116 97v18M134 97v18"/></g><g fill="#1a1c22" stroke="#6a6f80"><circle cx="126" cy="72" r="7"/><path d="M118 80q8-3 16 0l2 20h-20z"/></g>' + bett(146, 96, true)
    };
    function raumBild(raum, heil) {
        const verfall = '<g stroke="#07080a" stroke-width="1.2" fill="none"><path d="M40 16l8 20-6 12 10 18M150 16l-4 14 10 16-6 22M110 96l4-14-8-10"/></g>'
            + '<g fill="#33502a" opacity="0.45"><path d="M24 96V78q8 2 8 9q10 0 9 9zM176 16v20q-9 0-7-8q-10-2-6-12zM96 96q6-8 14 0z"/></g>'
            + '<path d="M0 0l70 26 4-6L16 0zM200 4l-58 30-3-5 48-29h13z" fill="#221c12"/>';
        return '<svg viewBox="0 0 200 120" preserveAspectRatio="none">'
            + '<rect width="200" height="120" fill="#14150f"/><path d="M0 0L24 16V96L0 120Z" fill="#0d0e0a"/><path d="M200 0L176 16V96L200 120Z" fill="#0d0e0a"/><path d="M0 120L24 96H176L200 120Z" fill="#1a1812"/>'
            + '<path d="M24 16H176V96H24Z" fill="#191b13"/>'
            + (heil ? '<circle cx="100" cy="0" r="46" fill="#ffd27a" opacity="0.14"/><path d="M92 0h16l-3 8h-10z" fill="#ffe9a8"/>' : verfall)
            + (heil ? MOEBEL[raum.id].replace(/ ?rotate\([^)]*\)/g, '') : MOEBEL[raum.id]) + '</svg>';
    }

    const stil = el('style');
    stil.textContent = `
        #kehrseite { position:fixed; inset:0; z-index:60000; display:none; flex-direction:column; background:#060705; color:#b9c2a8; font-family:monospace; overflow:hidden; }
        #kehrseite .ks-kopf { display:flex; align-items:center; gap:10px; padding:10px 12px calc(8px); border-bottom:1px solid #2a3022; }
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
        #kehrseite .ks-etage { display:flex; gap:10px; align-items:stretch; height:96px; padding:4px; border:1px solid #23281b; border-radius:5px; background:#0b0d08; cursor:pointer; }
        #kehrseite .ks-etage.zu { cursor:default; opacity:0.45; }
        #kehrseite .ks-klein { position:relative; width:140px; flex-shrink:0; border-radius:4px; overflow:hidden; filter:saturate(0.5) brightness(0.7); }
        #kehrseite .ks-etage.zu .ks-klein { filter:brightness(0.18); }
        #kehrseite svg { display:block; width:100%; height:100%; }
        #kehrseite .ks-info { display:flex; flex-direction:column; justify-content:center; gap:4px; min-width:0; font-size:11px; color:#7a8468; }
        #kehrseite .ks-info b { font-family:Orbitron, monospace; font-size:11px; letter-spacing:1px; color:#c7d6ae; overflow-wrap:break-word; }
        #kehrseite .ks-satz { margin:0; text-align:center; font-size:12px; line-height:1.6; color:#8c9678; }
        #kehrseite .ks-szene { position:relative; width:100%; aspect-ratio:5/3.4; border:1px solid #2a3022; border-radius:6px; overflow:hidden; }
        #kehrseite .ks-szene .ks-dunkel { position:absolute; inset:0; background:radial-gradient(circle at 50% 30%, rgba(0,4,10,0.72), rgba(0,0,4,0.93)); transition:opacity 0.6s; pointer-events:none; }
        #kehrseite .ks-szene.hell .ks-dunkel { opacity:0; }
        #kehrseite .ks-torszene { cursor:pointer; }
        #kehrseite .ks-torszene span { position:absolute; left:0; right:0; bottom:6px; text-align:center; font-size:11px; letter-spacing:2px; color:#c7d6ae; text-shadow:0 0 4px #000, 0 0 4px #000; }
        #kehrseite .ks-szene.nacht svg { filter:hue-rotate(150deg) saturate(0.6); }
        #kehrseite .ks-punkt { position:absolute; width:40px; height:40px; margin:-20px 0 0 -20px; padding:0; border:0; border-radius:50%; background:radial-gradient(circle, rgba(232,200,96,0.95) 0 4px, rgba(232,200,96,0.28) 5px 12px, transparent 14px); box-shadow:none; animation:ks-puls 2.4s ease-in-out infinite; cursor:pointer; }
        #kehrseite .ks-punkt.dunkel { background:radial-gradient(circle, rgba(150,220,255,0.9) 0 3px, rgba(150,220,255,0.2) 4px 10px, transparent 12px); animation-duration:4s; }
        #kehrseite .ks-punkt.nacht { background:radial-gradient(circle, rgba(200,150,255,0.95) 0 3px, rgba(200,150,255,0.25) 4px 11px, transparent 13px); animation-duration:5.5s; }
        #kehrseite .ks-punkt.alt { opacity:0.4; animation:none; filter:grayscale(1); }
        @keyframes ks-puls { 0%, 100% { transform:scale(0.8); opacity:0.55; } 50% { transform:scale(1.15); opacity:1; } }
        #kehrseite .ks-karte { border:1px solid #56613f; border-radius:6px; background:#0e100a; padding:14px; }
        #kehrseite .ks-karte h4 { margin:0 0 8px; font-family:Orbitron, monospace; font-size:12px; letter-spacing:1px; color:#e8c860; }
        #kehrseite .ks-karte p { margin:0 0 8px; font-size:13px; line-height:1.7; color:#d5dcc4; white-space:pre-line; }
        #kehrseite .ks-notiz { margin:0 0 10px; padding:8px; border-left:2px solid #2a3022; color:#5d6650; font-size:12px; line-height:1.6; white-space:pre-wrap; overflow-wrap:anywhere; max-height:9em; overflow:hidden; }
        #kehrseite .ks-gitter { display:grid; grid-template-columns:1fr 1fr; gap:6px; }
        #kehrseite .ks-gitter .ks-knopf { padding:9px 6px; font-size:11px; }
        #kehrseite .ks-gitter .ks-knopf.gewaehlt { border-color:#e8c860; background:#2a2410; }
        #kehrseite .ks-gitter .ks-knopf.tipp { border-color:#9cf; box-shadow:0 0 10px rgba(150,200,255,0.6); }
        #kehrseite .ks-vorschau { position:sticky; bottom:-24px; }
        #kehrseite .ks-vorschau .ks-karte { max-height:30vh; overflow-y:auto; box-shadow:0 -10px 24px #000; }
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
        #kehrseite.hell .ks-klein, #kehrseite.hell .ks-szene svg { filter:sepia(0.45) brightness(1.7); }
        #kehrseite .ks-meldung { position:absolute; left:50%; top:60px; transform:translateX(-50%); width:min(90%, 420px); box-sizing:border-box; padding:12px 14px; border:1px solid #56613f; border-radius:6px; background:#10130c; text-align:center; font-size:13px; line-height:1.6; color:#ffe9a8; z-index:5; }`;
    document.head.appendChild(stil);

    // ---------- Fenster ----------
    let fenster = null, mitte = null, stromAnzeige = null, meldung = null, meldungUhr = 0;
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
        zu.onclick = () => window.closeKehrseite();
        stromAnzeige = el('div', 'ks-strom');
        kopf.append(el('div', 'ks-titel', 'KEHRSEITE'), stromAnzeige, zu);
        mitte = el('div', 'ks-mitte');
        meldung = el('div', 'ks-meldung');
        meldung.style.display = 'none';
        fenster.append(kopf, mitte, meldung);
        document.body.appendChild(fenster);
    }

    // ---------- Übersicht ----------
    function uebersicht(box) {
        const s = stand();
        box.appendChild(el('p', 'ks-satz', erhellt() ? 'Das Licht brennt. Es ist still, aber nicht mehr leer.'
            : istNacht() ? 'Es ist Nacht. Irgendwo weiter unten knarrt es.' : 'Deine Basis. Der Aufzug ist tot. Hier war sehr lange niemand.'));
        box.appendChild(knopf('ERMITTLUNGSTAFEL · ' + s.erkenntnisse.length + ' / ' + daten().erkenntnisse.length, '', () => zeige(tafel)));
        daten().raeume.forEach((raum, i) => {
            const offen = raumOffen(i), etage = el('div', 'ks-etage' + (offen ? '' : ' zu'));
            const bild = el('div', 'ks-klein');
            bild.innerHTML = raumBild(raum, erhellt());
            const info = el('div', 'ks-info');
            const rest = offeneFunde(raum).length;
            info.append(el('b', '', offen ? raum.name : '▒▒▒▒▒▒'), el('span', '', !offen ? 'Verschüttet' : erhellt() ? 'Erhellt'
                : rest ? (raum.funde.length - rest) + ' / ' + raum.funde.length + ' Funde'
                : raum.aufgabe && !s.aufgaben.includes(raum.id) ? 'Durchsucht · Weg versperrt' : 'Durchsucht'));
            etage.append(bild, info);
            if (offen) etage.onclick = () => { ton(700, 0.05); zeige(b => raumAnsicht(b, i)); };
            box.appendChild(etage);
        });
        const tor = el('div', 'ks-etage ks-tor'), bild = el('div', 'ks-klein'), info = el('div', 'ks-info');
        bild.innerHTML = raumBild({ id: 'tor' }, erhellt());
        info.append(el('b', '', 'DAS TOR'), el('span', '', 'Zurück'));
        tor.append(bild, info);
        tor.onclick = () => { ton(400, 0.08); zeige(torAnsicht); };
        box.appendChild(tor);
    }

    // Die große Ansicht des Tores: ein Antippen führt zurück in die eigene Basis.
    function torAnsicht(box) {
        box.appendChild(el('p', 'ks-satz', 'Dasselbe Tor, von der anderen Seite. Dahinter brennt deine Basis.'));
        const szene = el('div', 'ks-szene hell ks-torszene' + (istNacht() && !erhellt() ? ' nacht' : ''));
        szene.innerHTML = raumBild({ id: 'tor' }, erhellt()) + '<span>ANTIPPEN: ZURÜCK</span>';
        szene.setAttribute('role', 'button');
        szene.onclick = () => { ton(240, 0.15); surren(60); window.closeKehrseite(); };
        box.appendChild(szene);
        box.appendChild(knopf('◂ HOCH', 'leise', () => zeige(uebersicht)));
    }

    // ---------- Raum ----------
    function raumAnsicht(box, i) {
        const raum = daten().raeume[i], s = stand(), hell = erhellt() || s.licht.includes(raum.id), nacht = istNacht();
        box.appendChild(el('p', 'ks-satz', raum.name + ' — ' + raum.satz));
        const szene = el('div', 'ks-szene' + (hell ? ' hell' : '') + (nacht && !erhellt() ? ' nacht' : ''));
        szene.innerHTML = raumBild(raum, erhellt()) + '<div class="ks-dunkel"></div>';
        raum.funde.forEach(f => {
            const sichtbar = erhellt() || (f.art === 'licht' ? hell : !hell && (f.art === 'dunkel' || nacht || gefunden(f)));
            if (!sichtbar) return;
            const p = el('button', 'ks-punkt ' + f.art + (gefunden(f) ? ' alt' : ''));
            p.type = 'button';
            p.style.left = f.x + '%';
            p.style.top = f.y + '%';
            p.dataset.fund = f.id;
            p.setAttribute('aria-label', gefunden(f) ? text(f.titel) : 'Etwas');
            p.onclick = () => untersuche(f, i);
            szene.appendChild(p);
        });
        box.appendChild(szene);

        if (!erhellt()) {
            box.appendChild(knopf(hell ? 'LICHT AUS' : 'LICHT AN (1 Strom)', hell ? 'leise' : 'warm', () => {
                if (!hell && !verbrauche(1)) return;
                if (hell) s.licht = s.licht.filter(x => x !== raum.id); else s.licht.push(raum.id);
                ton(hell ? 200 : 900, 0.06);
                sichern();
                zeige(b => raumAnsicht(b, i));
            }));
            const rest = offeneFunde(raum);
            if (rest.length) {
                const n = a => rest.filter(f => f.art === a).length;
                const teile = [n('licht') && n('licht') + ' bei Licht', n('dunkel') && n('dunkel') + ' im Dunkeln', n('nacht') && 'eines zeigt sich nur nachts'].filter(Boolean);
                box.appendChild(el('p', 'ks-satz', 'Noch offen: ' + teile.join(' · ') + '. Untersuchen kostet 1 Strom.'));
            }
        }
        if (raum.aufgabe && !s.aufgaben.includes(raum.id)) {
            box.appendChild(aufgabeBereit(raum)
                ? knopf('▼ ' + raum.aufgabe.titel.toUpperCase(), 'warm', () => zeige(b => aufgabe(b, i)))
                : el('p', 'ks-satz', 'Der Weg nach unten ist versperrt. Erst alles ansehen.'));
        }
        if (!raum.aufgabe && !erhellt()) schlussKnopf(box);
        box.appendChild(knopf('◂ ZURÜCK', 'leise', () => zeige(uebersicht)));
    }

    function untersuche(f, i) {
        const neu = !gefunden(f);
        if (neu) {
            if (!verbrauche(1)) return;
            stand().funde.push(f.id);
            sichern();
            ton(f.art === 'licht' ? 520 : 140, 0.18);
            surren([30, 60, 30]);
        }
        zeige(box => {
            box.appendChild(fundKarte(f));
            box.appendChild(knopf('WEITER', '', () => zeige(b => raumAnsicht(b, i))));
        });
    }
    function fundKarte(f) {
        const karte = el('div', 'ks-karte');
        karte.appendChild(el('h4', '', text(f.titel)));
        if (f.notiz) { // die eigenen Notizen, verblasst (liegen nur auf diesem Gerät)
            const eigene = localStorage.getItem('flux_notizbuch_' + window.agentSlug(currentAgentName));
            karte.appendChild(el('div', 'ks-notiz', eigene && eigene.trim() ? eigene.slice(0, 400) : 'Leere Seiten. Bis auf die letzte.'));
        }
        karte.appendChild(el('p', '', text(f.text)));
        if (f.namen) karte.appendChild(el('div', 'ks-notiz', (gameState.agents || []).map(a => a.name || (a.isStarter ? 'Starter-Agent' : 'Agent · Stufe ' + a.level)).join('\n')));
        return karte;
    }

    // ---------- Ermittlungstafel ----------
    function tafel(box) {
        const s = stand(), alle = daten().raeume.flatMap(r => r.funde).filter(gefunden);
        const paare = daten().erkenntnisse;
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
                melde('Zusammenhang erkannt.');
            });
            k.dataset.fund = f.id;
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
            const k = el('div', 'ks-karte');
            k.appendChild(el('p', '', text(e.text)));
            box.appendChild(k);
        });
        box.appendChild(knopf('◂ ZURÜCK', 'leise', () => zeige(uebersicht)));
        box.appendChild(vorschau);
    }

    // ---------- Aufgaben ----------
    function aufgabe(box, i) {
        const raum = daten().raeume[i], a = raum.aufgabe, s = stand();
        const karte = el('div', 'ks-karte');
        karte.append(el('h4', '', a.titel), el('p', '', a.text));
        box.appendChild(karte);
        const geschafft = () => {
            stoppeUhren();
            if (!s.aufgaben.includes(raum.id)) s.aufgaben.push(raum.id);
            sichern();
            [300, 450, 650].forEach((f, n) => uhren.push(setTimeout(() => ton(f, 0.15), n * 180)));
            surren([60, 80, 160]);
            zeige(uebersicht);
            melde('Der Weg nach unten ist frei.');
        };
        AUFGABEN[a.art](box, a, geschafft);
        box.appendChild(knopf('◂ ZURÜCK', 'leise', () => zeige(b => raumAnsicht(b, i))));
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
        box.appendChild(knopf('◂ ZURÜCK', 'leise', () => zeige(uebersicht)));
    }
    function abschluss() {
        const s = stand();
        if (!s.ende) {
            s.ende = Date.now();
            ensureAgentsInitialized();
            gameState.pendingRewards.credits += 5000;
            gameState.pendingRewards.materiezellen += 20;
            gameState.pendingRewards.chronoszellen += 10;
            sichern();
            if (typeof window.logEreignis === 'function') window.logEreignis('Die Kehrseite: Das Licht brennt wieder.');
        }
        zeige(box => {
            const karte = el('div', 'ks-karte');
            box.appendChild(karte);
            let n = 0;
            const weiter = knopf('WEITER', 'warm', () => zeile());
            const zeile = () => {
                if (n >= daten().ende.length) return zeige(uebersicht);
                karte.appendChild(el('p', '', text(daten().ende[n++])));
                ton(200 + n * 110, 0.2);
                if (n >= daten().ende.length) {
                    karte.appendChild(el('p', '', '+ 5.000 Credits, 20 Materiezellen und 10 Chronos-Zellen liegen im Sammel-System.'));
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
        zeige(uebersicht);
        clearInterval(stromUhr);
        stromUhr = setInterval(kopfStrom, 5000);
    };
    window.closeKehrseite = function () {
        clearInterval(stromUhr);
        stoppeUhren();
        if (fenster) fenster.style.display = 'none';
        if (bunkerActive && document.getElementById('view-aktive-basis').style.display !== 'none') renderBunkerView();
    };
})();

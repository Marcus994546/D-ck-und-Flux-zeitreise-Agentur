// Inhalt des alten Terminals (elster.html). Fortschritt und Rückweg kommen vom Spiel darunter
// (window.parent.altApi, siehe altes-terminal.js). Man stöbert selbst: Start, Befehle, Knöpfe.
(function () {
    const api = window.parent !== window && window.parent.altApi;
    if (!api) { location.replace('index.html'); return; }
    const T = window.altTexte;
    const stand = api.stand;
    const $ = id => document.getElementById(id);
    const esc = s => String(s).replace(/[&<>"]/g, z => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[z]));
    const text = s => esc(String(s).split('{name}').join(api.spieler)).replace(/\n/g, '<br>');
    const brumm = m => { if (navigator.vibrate) navigator.vibrate(m); };
    const merke = was => { stand[was] = true; api.speichere(); brumm([40, 40, 40, 40, 160]); };

    window.zusatzBefehle = () => ['zurück'];

    // Was gerade läuft (Funkregler), wird beim Seitenwechsel beendet.
    let takt = null;
    function male(html, unterseite) {
        clearInterval(takt);
        takt = null;
        $('content-body').innerHTML = html;
        $('anzeige').scrollTop = 0;
        const weg = !!unterseite;
        document.querySelector('header').style.display = weg ? 'none' : '';
        document.querySelector('nav').style.display = weg ? 'none' : '';
        $('xp-leiste-auto').style.display = weg ? 'none' : 'flex';
        $('back-button-global').style.setProperty('display', weg ? 'block' : 'none', 'important');
        const strich = $('scanline');
        strich.classList.remove('scanning');
        void strich.offsetWidth;
        strich.classList.add('scanning');
    }
    const knopf = (beschriftung, tu, farbe) => '<button class="modell-btn" data-tu="' + tu + '"' + (farbe ? ' style="border-color:' + farbe + '; color:' + farbe + ';"' : '') + '>' + beschriftung + '</button>';
    const zurueckKnopf = () => knopf('ZURÜCK', 'start');
    const karteKasten = 'border:1px solid rgba(0,255,204,0.25); border-radius:4px; padding:10px; margin-bottom:8px; font-size:0.8em; line-height:1.6;';
    const blatt = (titel, inhalt) => '<div style="color:#0f8; padding:15px; text-align:left;">[ ' + titel + ' ]<br><br>' + inhalt + '</div>';

    // ---------- Startseite ----------
    function start() {
        male('<h2>Zentral-Terminal</h2>'
            + '<p style="font-size: 0.9em; margin-bottom: 15px;">Willkommen zurück, Agent ' + esc(T.name) + '.</p>'
            + '<div style="margin-top: 10px; border-top: 1px solid var(--neon-color); padding-top: 10px;">'
            + '<div style="font-size: 0.6em; text-align: left; opacity: 0.6; margin-bottom: 5px;">PROTOKOLLE:</div>'
            + '<div style="max-height: 80px; overflow-y: auto;">' + T.start.map(l => '<div class="log-entry">' + text(l) + '</div>').join('') + '</div></div>'
            + '<div style="display: flex; flex-direction: column; gap: 10px; margin-top: 15px;">'
            + '<button class="mission-master-btn" style="margin: 0; padding: 10px; font-size: 1em;" data-tu="missionen">MISSIONEN</button>'
            + '<button class="mission-master-btn" style="margin: 0; padding: 10px; font-size: 1em; border-color: #8844ff; color: #8844ff;" data-tu="basis">AGENTUR-BASIS</button></div>');
    }

    // ---------- Die Knöpfe ----------
    function missionen() {
        male('<h3>Missionsauswahl</h3><div style="display:flex; flex-direction:column; gap:12px; margin-bottom:20px;">'
            + T.missionen.map((m, i) => knopf(esc(m.titel), 'mission' + i)).join('') + '</div><div data-meldung style="font-size:0.85em; color:#ffcc00; min-height:3em;"></div>' + zurueckKnopf());
    }
    function basis() {
        male('<h3>Agentur-Basis</h3><p style="font-size:0.9em;">' + text(T.basis) + '</p>' + zurueckKnopf());
    }
    function flux() {
        male('<h3>Flux-Kopplung</h3><p style="font-size:0.9em; color:#ffcc00;">Kopplung nicht möglich.<br>Für dieses Gerät ist bereits jemand unterwegs.</p>'
            + '<p style="font-size:0.75em; opacity:0.6;">Abflug: Nacht 18, 03:12</p>' + zurueckKnopf());
    }
    function status() {
        male('<h3>System-Diagnose</h3><p style="color:#0f0; text-align:left; font-size:0.8em; font-family:monospace; min-height:100px;">' + T.status.map(text).join('<br>') + '</p>'
            + '<div data-meldung style="font-size:0.85em; color:#f44; min-height:1.5em;"></div>' + knopf('SYSTEM RESET', 'reset', '#f44') + zurueckKnopf());
    }
    function einstellungen() {
        male('<h2>System-Einstellungen</h2>'
            + '<div style="border: 1px solid rgba(0, 255, 204, 0.3); background: rgba(0, 255, 204, 0.05); padding: 15px; margin-bottom: 20px; border-radius: 4px;"><span style="color: #0f8; opacity: 0.8;">Aktiver Agent:</span> <b style="color: #fff;">' + esc(T.name) + '</b></div>'
            + knopf('HINTERGRUNDMUSIK: AUS', 'musik', '#f44') + knopf('KLICKGERÄUSCHE: AUS', 'klick', '#f44') + knopf('PROFIL', 'profil', '#ff8800')
            + '<div data-meldung style="font-size:0.85em; color:#ffcc00; min-height:3em; margin-top:10px;"></div>' + zurueckKnopf());
    }

    // ---------- Netzwerk: erst die Antenne, dann die alte Unterhaltung ----------
    function netzwerk() {
        if (!stand.funk) return antenne();
        male(blatt('KOMM-LINK', T.chat.map(([wer, satz]) => {
            const ich = wer === 'ich';
            return '<div style="display:flex; justify-content:' + (ich ? 'flex-end' : 'flex-start') + '; margin-bottom:6px;"><div style="max-width:80%; padding:7px 10px; border-radius:8px; font-size:0.8em; border:1px solid ' + (ich ? '#0f8' : '#b0f') + '; color:' + (ich ? '#0f8' : '#d8b4fe') + ';">'
                + '<div style="font-size:0.7em; opacity:0.6;">' + (ich ? esc(T.name) : '???') + '</div>' + text(satz) + '</div></div>';
        }).join('') + knopf('📎 ANHANG ÖFFNEN', 'karte', '#d8c9a0') + zurueckKnopf()), true);
    }
    function antenne() {
        male(blatt('KOMM-LINK', 'Kein Empfang. Die Antenne hat sich verstellt.<br><br>'
            + '<div data-schrift style="min-height:96px; border:1px solid rgba(0,255,204,0.25); border-radius:4px; padding:10px; font-family:monospace; font-size:0.85em;"></div>'
            + '<input type="range" min="0" max="1000" value="40" style="width:100%; margin:18px 0 6px; accent-color:#0f8;">'
            + '<div style="display:flex; justify-content:space-between; font-family:monospace; font-size:0.75em;"><span data-hz></span><span data-nr></span></div>' + zurueckKnopf()), true);
        const ort = $('content-body'), schrift = ort.querySelector('[data-schrift]'), regler = ort.querySelector('input');
        let nr = 0, ruhe = 0, wert = 40;
        regler.oninput = () => { wert = +regler.value; ruhe = 0; };
        const ZEICHEN = '▓▒░#%&?/\\=+*';
        takt = setInterval(() => {
            const s = T.sender[nr], abstand = Math.abs(wert - s.bei), klar = Math.max(0, 1 - Math.max(0, abstand - 6) / 110);
            schrift.textContent = Array.from(s.text.split('{name}').join(api.spieler), z => z === ' ' || Math.random() < klar ? z : ZEICHEN[Math.floor(Math.random() * ZEICHEN.length)]).join('');
            ort.querySelector('[data-hz]').textContent = (87 + wert / 50).toFixed(2) + ' MHz';
            ort.querySelector('[data-nr]').textContent = 'Sender ' + (nr + 1) + ' von ' + T.sender.length;
            ruhe = abstand <= 6 ? ruhe + 1 : 0;
            if (ruhe !== 22) return;
            brumm([30, 30, 30]);
            if (++nr >= T.sender.length) { merke('funk'); return netzwerk(); }
            ruhe = 0;
        }, 110);
    }
    function lochkarte() {
        const werte = [16, 8, 4, 2, 1], spalten = Array.from(T.karte.replace(/ /g, ''), z => z.charCodeAt(0) - 64);
        male(blatt('ANHANG', '<div style="background:#d8c9a0; border-radius:4px; padding:14px 8px; display:flex; justify-content:center; gap:4px;">'
            + spalten.map(n => '<div style="display:flex; flex-direction:column; gap:6px; flex:1; max-width:24px; align-items:center;">' + werte.map(w => '<div style="width:12px; height:17px; border-radius:3px; background:' + (n & w ? '#17130c' : 'rgba(0,0,0,0.12)') + ';"></div>').join('') + '</div>').join('')
            + '</div><div style="margin-top:12px; font-size:0.75em; opacity:0.7; text-align:center;">' + (stand.karte ? 'Gelöst.' : 'Mit Bleistift am Rand: „Antwort in die Befehlszeile.“') + '</div>' + knopf('ZURÜCK', 'netz')), true);
    }

    // ---------- Befehle ----------
    function log() {
        male(blatt('MISSIONS-LOG', T.log.map(e => '<div style="' + karteKasten + '"><div style="color:' + e.farbe + '; font-weight:bold;">' + esc(e.status) + '</div><div>' + esc(e.typ) + '</div><div style="opacity:0.85;">' + text(e.text) + '</div></div>').join('')), true);
    }

    let nacht = null;
    function protokoll() {
        const tage = stand.karte ? T.protokoll.concat([T.nachKarte]) : T.protokoll;
        if (nacht === null || nacht >= tage.length) nacht = tage.length - 1;
        const pfeil = (zeichen, tu) => '<button data-tu="' + tu + '" style="width:auto; margin:0; background:none; border:1px solid #0f8; color:#0f8; padding:4px 12px; border-radius:3px; font-family:monospace;">' + zeichen + '</button>';
        male('<div style="padding:15px; text-align:left;"><div style="display:flex; align-items:center; justify-content:center; gap:12px; color:#0f8; margin-bottom:12px;">'
            + pfeil('‹', 'vorher') + '<span style="font-weight:bold; min-width:110px; text-align:center;">' + esc(tage[nacht].tag) + '</span>' + pfeil('›', 'nachher') + '</div>'
            + '<div style="font-size:0.85em; color:#0f8;">' + tage[nacht].zeilen.map(([z, t]) => '<div class="log-entry" style="margin-bottom:4px;"><span style="opacity:0.6;">[' + z + ']</span> &gt; ' + text(t) + '</div>').join('') + '</div>'
            + (stand.karte && nacht === tage.length - 1 ? '<div style="opacity:0.5; font-size:0.75em; margin-top:14px; text-align:center;">' + esc(T.weiter) + '</div>' : '') + '</div>', true);
    }

    function flugbericht() {
        if (!stand.kabel) return rueckwand();
        male(blatt('FLUGBERICHTE', T.flugberichte.map(b => '<div style="' + karteKasten + '"><div style="color:#ffcc00; font-weight:bold;">' + text(b.titel) + '</div><div>' + esc(b.zeit) + '</div><div style="opacity:0.8;">' + text(b.text) + '</div></div>').join('')), true);
    }

    function rueckwand() {
        const FARBEN = { rot: '#c0473a', blau: '#3f74c9', gelb: '#d8b53c', gruen: '#4f9e57' };
        const NAMEN = { rot: 'Rot', blau: 'Blau', gelb: 'Gelb', gruen: 'Grün' };
        const buchsen = [null, null, null, null];
        let gewaehlt = null;
        male(blatt('FLUGBERICHTE', 'Drucker getrennt. An der Rückwand hängen vier lose Kabel.<br><br><div data-wand></div>' + zurueckKnopf()), true);
        const ort = $('content-body').querySelector('[data-wand]');
        const zeige = meldung => {
            ort.innerHTML = '<div style="display:flex; justify-content:space-around; margin-bottom:16px;">'
                + buchsen.map((f, i) => '<button data-buchse="' + i + '" style="width:54px; height:54px; margin:0; padding:0; border-radius:50%; border:4px solid #8a7b55; background:' + (f ? FARBEN[f] : '#0c0a07') + '; color:#d9caa0; font-size:12px;">' + (f ? NAMEN[f] : i + 1) + '</button>').join('')
                + '</div><div style="display:flex; justify-content:space-around;">'
                + Object.keys(FARBEN).map(f => '<button data-stecker="' + f + '" style="width:62px; height:34px; margin:0; padding:0; border-radius:6px; border:2px solid ' + (gewaehlt === f ? '#fff' : 'transparent') + '; background:' + FARBEN[f] + '; color:#fff; font-size:12px; opacity:' + (buchsen.includes(f) ? 0.25 : 1) + ';">' + NAMEN[f] + '</button>').join('')
                + '</div><div style="margin:12px 0; font-size:0.75em; text-align:center; color:#ffcc00;">' + (meldung || 'Stecker antippen, dann Buchse.') + '</div>';
            ort.querySelectorAll('[data-stecker]').forEach(k => k.onclick = () => {
                brumm(15);
                const f = k.dataset.stecker, wo = buchsen.indexOf(f);
                if (wo >= 0) buchsen[wo] = null;
                gewaehlt = f;
                zeige();
            });
            ort.querySelectorAll('[data-buchse]').forEach(k => k.onclick = () => {
                brumm(25);
                const i = +k.dataset.buchse;
                if (!gewaehlt) { buchsen[i] = null; return zeige(); }
                buchsen[i] = gewaehlt;
                gewaehlt = null;
                if (!buchsen.every(Boolean)) return zeige();
                if (buchsen.every((f, j) => f === T.kabel[j])) { merke('kabel'); return flugbericht(); }
                brumm(200);
                buchsen.fill(null);
                zeige('Funken. Alle Kabel sind wieder herausgesprungen.');
            });
        };
        zeige();
    }

    const antwort = (titel, satz, farbe) => male('<div style="color:' + (farbe || '#f44') + '; font-family:monospace; text-align:center; margin-top:10vh;">[ ' + titel + ' ]<br>&gt; ' + text(satz) + '</div>', true);

    function befehl(cmd) {
        if (cmd === 'zurück' || cmd === 'zurueck') return api.zurueck();
        if (cmd === 'log') return log();
        if (cmd === 'protokoll') { nacht = null; return protokoll(); }
        if (cmd === 'flugbericht' || cmd === 'flugberichte') return flugbericht();
        if (cmd === 'flux-reset') return antwort('RESET ABGEBROCHEN', 'Jemand hält dagegen.');
        if (cmd === 'rekrutieren') return antwort('REKRUTIERUNGS-SIGNAL', 'Bereits gesendet. Empfänger: {name}', '#ffcc00');
        if (stand.funk && cmd.replace(/ /g, '').toUpperCase() === T.karte.replace(/ /g, '')) {
            if (!stand.karte) merke('karte');
            nacht = null;
            return protokoll();
        }
        male('<p style="color:#f44; padding:20px;">UNBEKANNT: ' + esc(cmd) + '</p>', true);
    }
    $('terminal-input-field').addEventListener('keydown', e => {
        if (e.key !== 'Enter') return;
        const cmd = e.target.value.toLowerCase().trim();
        e.target.value = '';
        if (cmd) befehl(cmd);
    });

    // ---------- Antippen ----------
    const melde = satz => { const m = $('content-body').querySelector('[data-meldung]'); if (m) m.innerHTML = text(satz); };
    const AKTIONEN = {
        start, missionen, basis, netz: netzwerk, karte: lochkarte,
        vorher: () => { if (nacht > 0) nacht--; protokoll(); },
        nachher: () => { nacht++; protokoll(); },
        reset: () => melde('Nicht schon wieder.'),
        musik: () => melde('Es ist schon laut genug.'),
        klick: () => melde('Das Klicken kommt nicht von dir.'),
        profil: () => melde(T.profil)
    };
    $('content-body').addEventListener('click', e => {
        const k = e.target.closest('[data-tu]');
        if (!k) return;
        brumm(15);
        const tu = k.dataset.tu;
        if (tu.startsWith('mission') && tu !== 'missionen') return melde(T.missionen[+tu.slice(7)].text);
        AKTIONEN[tu]();
    });
    $('nav-flux').onclick = flux;
    $('netzwerk-nav-btn').onclick = netzwerk;
    $('status-nav-btn').onclick = status;
    $('zahnrad').onclick = einstellungen;
    $('back-button-global').onclick = start;

    // Die Uhr läuft rückwärts, beginnend bei 03:17.
    let sekunden = 3 * 3600 + 17 * 60;
    const zwei = n => String(n).padStart(2, '0');
    const uhr = () => {
        sekunden = (sekunden + 86399) % 86400;
        $('clock').textContent = zwei(Math.floor(sekunden / 3600)) + ':' + zwei(Math.floor(sekunden / 60) % 60) + ':' + zwei(sekunden % 60) + ' TX';
    };
    uhr();
    setInterval(uhr, 1000);

    // ---------- Moder: Schimmel, Rost, Wasserränder, ein Sprung im Glas ----------
    function moder() {
        const c = $('moder'), w = c.width = window.innerWidth, h = c.height = window.innerHeight, g = c.getContext('2d');
        let saat = 47; // immer dieselben Flecken
        const zufall = () => (saat = (saat * 16807) % 2147483647) / 2147483647;
        const rand = g.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.3, w / 2, h / 2, Math.max(w, h) * 0.65);
        rand.addColorStop(0, 'rgba(40,28,8,0)');
        rand.addColorStop(1, 'rgba(28,18,4,0.72)');
        g.fillStyle = rand;
        g.fillRect(0, 0, w, h);
        for (let i = 0; i < 7; i++) { // Rostläufer von oben
            const x = zufall() * w, lang = h * (0.12 + zufall() * 0.3), breit = 3 + zufall() * 12;
            const lauf = g.createLinearGradient(0, 0, 0, lang);
            lauf.addColorStop(0, 'rgba(120,58,18,0.55)');
            lauf.addColorStop(1, 'rgba(120,58,18,0)');
            g.fillStyle = lauf;
            g.fillRect(x, 0, breit, lang);
        }
        for (let i = 0; i < 3; i++) { // Wasserränder
            g.strokeStyle = 'rgba(150,120,60,' + (0.06 + zufall() * 0.08) + ')';
            g.lineWidth = 1 + zufall() * 3;
            g.beginPath();
            g.ellipse(zufall() * w, zufall() * h, 20 + zufall() * 70, 15 + zufall() * 50, zufall() * 3, 0, Math.PI * 2);
            g.stroke();
        }
        const ecken = [[0, 0], [w, h], [0, h * 0.78], [w, h * 0.12], [w * 0.15, h], [w, h * 0.55], [0, h * 0.32]];
        ecken.forEach(([ex, ey], n) => { // Schimmelkolonien an Rändern und Ecken
            const groesse = (n < 2 ? 0.34 : 0.14 + zufall() * 0.1) * Math.min(w, h);
            const hof = g.createRadialGradient(ex, ey, 0, ex, ey, groesse * 1.25);
            hof.addColorStop(0, 'rgba(45,62,28,0.7)');
            hof.addColorStop(1, 'rgba(45,62,28,0)');
            g.fillStyle = hof;
            g.fillRect(ex - groesse * 1.3, ey - groesse * 1.3, groesse * 2.6, groesse * 2.6);
            for (let i = 0; i < groesse * 7; i++) {
                const winkel = zufall() * Math.PI * 2, weit = Math.pow(zufall(), 1.4) * groesse * 1.2;
                g.fillStyle = ['rgba(28,40,16,', 'rgba(74,98,46,', 'rgba(146,160,112,', 'rgba(16,20,8,'][Math.floor(zufall() * 4)] + (0.25 + zufall() * 0.55) + ')';
                g.beginPath();
                g.arc(ex + Math.cos(winkel) * weit, ey + Math.sin(winkel) * weit, 0.4 + zufall() * zufall() * 4.5, 0, Math.PI * 2);
                g.fill();
            }
        });
        for (let i = 0; i < w * h / 900; i++) { // Dreck
            g.fillStyle = 'rgba(' + (zufall() < 0.7 ? '20,14,4,' : '180,165,120,') + zufall() * 0.4 + ')';
            g.fillRect(zufall() * w, zufall() * h, 1 + zufall(), 1 + zufall());
        }
        g.strokeStyle = 'rgba(210,225,200,0.28)'; // Sprung im Glas
        g.lineWidth = 1;
        for (let s = 0; s < 3; s++) {
            let x = w, y = h * 0.3;
            g.beginPath();
            g.moveTo(x, y);
            for (let i = 0; i < 6; i++) {
                x -= 8 + zufall() * 22;
                y += (zufall() - 0.5) * 34 + (s - 1) * 14;
                g.lineTo(x, y);
            }
            g.stroke();
        }
    }
    moder();
    window.addEventListener('resize', moder);

    start();
})();

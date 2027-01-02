// Inhalt des alten Terminals (modell0.html). Fortschritt und Rückweg kommen vom Spiel darunter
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
    const blatt = (titel, inhalt) => '<div style="text-align:left;">[ ' + titel + ' ]<br><br>' + inhalt + '</div>';

    const finale = window.altFinale({
        T, stand, api, male, knopf, zurueckKnopf, blatt, text, esc, brumm, merke, $,
        bild: art => bild(art), uhrGeht: () => uhrGeht(),
        takt: (fn, ms) => { clearInterval(takt); takt = setInterval(fn, ms); }
    });
    const F = T.finale;

    // ---------- Startseite ----------
    function start() {
        male('<h2>Zentral-Terminal</h2>'
            + '<p style="margin-bottom: 15px;">Willkommen zurück, Agent ' + esc(T.name) + '.</p>'
            + '<div style="margin-top: 10px; border-top: 1px solid var(--neon-color); padding-top: 10px;">'
            + '<div style="font-size: 0.6em; text-align: left; opacity: 0.6; margin-bottom: 5px;">PROTOKOLLE:</div>'
            + '<div style="max-height: 80px; overflow-y: auto;">' + (stand.ende ? F.startProtokoll : T.start).map(l => '<div class="log-entry">' + text(l) + '</div>').join('') + '</div></div>'
            + '<div style="display: flex; flex-direction: column; gap: 10px; margin-top: 15px;">'
            + '<button class="mission-master-btn" style="margin: 0; padding: 10px;" data-tu="missionen">MISSIONEN</button>'
            + '<button class="mission-master-btn" style="margin: 0; padding: 10px;" data-tu="basis">AGENTUR-BASIS</button></div>');
    }

    // ---------- Die Knöpfe ----------
    const meldungsfeld = '<div data-meldung style="min-height:3.5em; margin:10px 0;"></div>';
    function missionen() {
        male('<h3>Missionsauswahl</h3><div style="display:flex; flex-direction:column; gap:12px;">'
            + T.missionen.map((m, i) => knopf(esc(m.titel), 'mission' + i)).join('') + (stand.gefunden ? knopf(esc(F.turm), 'turm') : '') + '</div>' + meldungsfeld + zurueckKnopf());
    }
    function basis() {
        male('<h3>Agentur-Basis</h3><p>' + text(stand.ende ? F.basisEnde : T.basis) + '</p>'
            + (stand.gefunden && !stand.ende ? '<div class="eintrag">' + text(F.begehung) + '</div>' : '') + zurueckKnopf());
    }
    function flux() {
        if (stand.gefunden && !stand.rad) return finale.kopplung();
        if (stand.rad && !stand.ende) return finale.turmMission(); // wer oben war, landet wieder dort
        male('<h3>Flux-Kopplung</h3><p>' + text(stand.ende ? F.fluxEnde : T.flux) + '</p>' + zurueckKnopf());
    }
    function status() {
        male('<h3>System-Diagnose</h3><p style="text-align:left; line-height:1.4;">' + (stand.ende ? F.statusEnde.concat(stand.drucker ? [] : T.status.slice(4)) : T.status).map(text).join('<br>') + '</p>'
            + (stand.gefunden && !stand.ende ? '<div class="eintrag">' + F.wartung.map(text).join('<br>') + '</div>' : '')
            + meldungsfeld + knopf('SYSTEM RESET', 'reset') + zurueckKnopf());
    }
    function einstellungen() {
        male('<h2>Einstellungen</h2><p>Aktiver Agent: ' + esc(T.name) + '</p>'
            + knopf('MUSIK: AUS', 'musik') + knopf('KLICKS: AUS', 'klick') + knopf('PROFIL', 'profil') + meldungsfeld + zurueckKnopf());
    }

    // ---------- Netzwerk: erst die Antenne, dann die alte Unterhaltung ----------
    function netzwerk() {
        if (!stand.antenne) return antenne();
        let getrennt = false; // was danach geschrieben wurde, kam nie an
        male(blatt('KOMM-LINK', (stand.ende ? T.chat.concat(F.chat) : T.chat).map(([wer, satz]) => {
            if (wer === 'system') {
                getrennt = !getrennt; // der zweite Hinweis stellt die Verbindung wieder her
                return '<div style="margin:16px 0; padding:7px 0; text-align:center; font-size:0.75em; letter-spacing:1px; color:#c08a72; border-top:1px dashed rgba(192,138,114,0.5); border-bottom:1px dashed rgba(192,138,114,0.5);">' + text(satz) + '</div>';
            }
            const ich = wer === 'ich';
            return '<div class="eintrag" style="margin-' + (ich ? 'left' : 'right') + ':14%; ' + (ich ? '' : 'border-style:dashed;') + '">'
                + '<div style="opacity:0.6; font-size:0.85em;">' + (ich ? esc(T.name) : 'ZENTRALE') + '</div>' + text(satz)
                + (getrennt ? '<div style="margin-top:6px; text-align:right; font-size:0.8em; color:#c08a72;">nicht zugestellt</div>' : '') + '</div>';
        }).join('') + zurueckKnopf()), true);
    }
    function antenne() {
        male(blatt('KOMM-LINK', 'Kein Empfang. Die Antenne hat sich verstellt.<br><br>'
            + '<div data-schrift style="min-height:104px; border:1px solid rgba(123,166,155,0.28); padding:10px; line-height:1.25;"></div>'
            + '<button type="button" class="modell-btn" data-weiter style="display:none;">WEITER</button>'
            + '<input type="range" min="0" max="1000" value="40" style="width:100%; margin:18px 0 6px; accent-color:#76a386;">'
            + '<div style="display:flex; justify-content:space-between; font-size:0.9em;"><span data-hz></span><span data-nr></span></div>' + zurueckKnopf()), true);
        const ort = $('content-body'), schrift = ort.querySelector('[data-schrift]'), regler = ort.querySelector('input');
        const weiter = ort.querySelector('[data-weiter]');
        let nr = 0, ruhe = 0, wert = 40, steht = false;
        regler.oninput = () => { wert = +regler.value; ruhe = 0; };
        weiter.onclick = () => {
            if (++nr >= T.sender.length) { merke('antenne'); return netzwerk(); }
            steht = false;
            ruhe = 0;
            regler.disabled = false;
            weiter.style.display = 'none';
        };
        const ZEICHEN = '▓▒░#%&?/\\=+*';
        takt = setInterval(() => {
            if (steht) return;
            const s = T.sender[nr], abstand = Math.abs(wert - s.bei), klar = Math.max(0, 1 - Math.max(0, abstand - 6) / 110);
            schrift.textContent = Array.from(s.text, z => z === ' ' || Math.random() < klar ? z : ZEICHEN[Math.floor(Math.random() * ZEICHEN.length)]).join('');
            ort.querySelector('[data-hz]').textContent = (87 + wert / 50).toFixed(2) + ' MHz';
            ort.querySelector('[data-nr]').textContent = 'Sender ' + (nr + 1) + ' von ' + T.sender.length;
            ruhe = abstand <= 6 ? ruhe + 1 : 0;
            if (ruhe !== 22) return;
            brumm([30, 30, 30]);
            steht = true;
            schrift.textContent = s.text;
            regler.disabled = true;
            weiter.style.display = '';
        }, 110);
    }

    // ---------- Befehle ----------
    function log() {
        male(blatt('MISSIONS-LOG', T.log.map(e => '<div class="eintrag"><div class="' + e.art + '">' + esc(e.status) + ' · ' + esc(e.typ) + '</div><div>' + text(e.text) + '</div></div>').join('') + zurueckKnopf()), true);
    }

    let nacht = null;
    function protokoll() {
        const tage = T.protokoll.slice();
        if (stand.gefunden) tage.push({ tag: T.nachName.tag, zeilen: T.nachName.zeilen.concat([F.hinweis]) });
        if (stand.ende) tage.push(F.tag20);
        if (nacht === null || nacht >= tage.length) nacht = tage.length - 1;
        const pfeil = (zeichen, tu) => '<button data-tu="' + tu + '" style="flex:none; width:46px; margin:0; padding:2px 0;">' + zeichen + '</button>';
        male('<div style="text-align:left;"><div style="display:flex; align-items:center; justify-content:space-between; margin-bottom:12px;">'
            + pfeil('‹', 'vorher') + '<span style="font-size:1.25em;">' + esc(tage[nacht].tag) + '</span>' + pfeil('›', 'nachher') + '</div>'
            + tage[nacht].zeilen.map(([z, t]) => '<div class="log-entry" style="margin-bottom:6px;"><span style="opacity:0.55;">[' + z + ']</span> ' + text(t) + '</div>').join('') + '</div>', true);
    }

    // Kinderzeichnungen in Wachsstift
    function bild(art) {
        const strich = (d, farbe, breit) => '<path d="' + d + '" fill="none" stroke="' + (farbe || '#4a3514') + '" stroke-width="' + (breit || 2.5) + '" stroke-linecap="round" stroke-linejoin="round"/>';
        const mensch = (x, y, h, farbe, blass) => '<g opacity="' + (blass ? 0.22 : 1) + '"><circle cx="' + x + '" cy="' + y + '" r="' + h * 0.17 + '" fill="none" stroke="' + farbe + '" stroke-width="2.5"/>'
            + strich('M' + x + ' ' + (y + h * 0.17) + ' l1 ' + h * 0.43 + ' M' + x + ' ' + (y + h * 0.32) + ' l' + -h * 0.22 + ' ' + h * 0.12 + ' M' + x + ' ' + (y + h * 0.32) + ' l' + h * 0.23 + ' ' + h * 0.1
                + ' M' + (x + 1) + ' ' + (y + h * 0.6) + ' l' + -h * 0.18 + ' ' + h * 0.34 + ' M' + (x + 1) + ' ' + (y + h * 0.6) + ' l' + h * 0.19 + ' ' + h * 0.33, farbe) + '</g>';
        if (art === 'uhr') {
            return '<svg viewBox="0 0 240 160">' + strich('M150 152 L153 52 L186 18 L216 53 L218 151 Z', '#6b3f1a') + '<circle cx="185" cy="72" r="23" fill="none" stroke="#6b3f1a" stroke-width="2.5"/>'
                + strich('M185 72 L176 55 M185 72 L168 80', '#8c2f1d', 3) + '<text x="185" y="112" text-anchor="middle" font-family="Caveat, cursive" font-size="17" fill="#8c2f1d">13!</text>'
                + mensch(45, 45, 105, '#3c4a6b') + mensch(100, 80, 70, '#8c2f1d') + strich('M55 91 L86 103', '#3c4a6b') + strich('M8 152 Q70 147 142 153', '#55702f', 3) + '</svg>';
        }
        if (art === 'kerze') {
            return '<svg viewBox="0 0 240 150">' + mensch(70, 40, 100, '#3c4a6b') + strich('M150 140 L150 92 M136 140 L164 140', '#6b3f1a', 4) + strich('M150 88 Q136 74 150 52 Q164 74 150 88', '#c07a1d', 3)
                + mensch(196, 70, 70, '#8c2f1d', true) + '</svg>';
        }
        let leute = '';
        if (art === 'alle') {
            const FARBEN = ['#3c4a6b', '#8c2f1d', '#55702f', '#6b3f1a'];
            for (let i = 0; i < 12; i++) leute += mensch(22 + (i % 6) * 39, 24 + Math.floor(i / 6) * 70, 56, FARBEN[i % 4]);
            return '<svg viewBox="0 0 240 150">' + leute + '</svg>';
        }
        for (let i = 0; i < 12; i++) leute += mensch(22 + (i % 6) * 39, 24 + Math.floor(i / 6) * 70, 56, '#4a3514', [1, 2, 4, 5, 7, 9, 10].includes(i));
        return '<svg viewBox="0 0 240 150">' + leute + '</svg>';
    }

    function flugbericht() {
        if (!stand.drucker) return rueckwand();
        male(blatt('FLUGBERICHTE', (stand.ende ? T.flugberichte.concat([F.flug]) : T.flugberichte).map(b => '<div class="eintrag"><div class="offen">' + esc(b.titel) + '</div><div>' + esc(b.zeit) + '</div><div>' + text(b.text) + '</div></div>').join('')
            + T.bilder.map(b => '<div class="papier"><div>' + esc(b.kopf) + '</div>' + bild(b.bild) + '<div>' + esc(b.satz) + '</div><div class="kind">' + esc(b.zeichen) + '</div></div>').join('') + zurueckKnopf()), true);
    }

    function rueckwand() {
        const FARBEN = { rot: '#c0473a', blau: '#3f74c9', gelb: '#d8b53c', gruen: '#4f9e57' };
        const NAMEN = { rot: 'Rot', blau: 'Blau', gelb: 'Gelb', gruen: 'Grün' };
        const buchsen = [null, null, null, null];
        let gewaehlt = null;
        male(blatt('FLUGBERICHTE', 'Flugschreiber abgeklemmt. An seiner Rückwand hängen vier lose Kabel.<br><br><div data-wand></div>' + zurueckKnopf()), true);
        const ort = $('content-body').querySelector('[data-wand]');
        const zeige = meldung => {
            ort.innerHTML = '<div style="display:flex; justify-content:space-around; margin-bottom:16px;">'
                + buchsen.map((f, i) => '<button data-buchse="' + i + '" style="width:54px; height:54px; margin:0; padding:0; border-radius:50%; border:4px solid #8a7b55; background:' + (f ? FARBEN[f] : '#0c0a07') + '; color:#d9caa0; font-size:12px;">' + (f ? NAMEN[f] : i + 1) + '</button>').join('')
                + '</div><div style="display:flex; justify-content:space-around;">'
                + Object.keys(FARBEN).map(f => '<button data-stecker="' + f + '" style="width:62px; height:34px; margin:0; padding:0; border-radius:6px; border:2px solid ' + (gewaehlt === f ? '#fff' : 'transparent') + '; background:' + FARBEN[f] + '; color:#fff; font-size:12px; opacity:' + (buchsen.includes(f) ? 0.25 : 1) + ';">' + NAMEN[f] + '</button>').join('')
                + '</div><div style="margin:12px 0; text-align:center;">' + (meldung || 'Stecker antippen, dann Buchse.') + '</div>';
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
                if (buchsen.every((f, j) => f === T.kabel[j])) { merke('drucker'); return flugbericht(); }
                brumm(200);
                buchsen.fill(null);
                zeige('Funken. Alle Kabel sind wieder herausgesprungen.');
            });
        };
        zeige();
    }

    const antwort = (titel, satz) => male('<div style="text-align:center; margin-top:8vh;">[ ' + titel + ' ]<br>&gt; ' + text(satz) + '</div>', true);

    function befehl(cmd) {
        if (cmd === 'zurück' || cmd === 'zurueck') return api.zurueck();
        if (finale.befehl(cmd)) return;
        if (cmd === 'log') return log();
        if (cmd === 'protokoll') { nacht = null; return protokoll(); }
        if (cmd === 'flugbericht' || cmd === 'flugberichte') return flugbericht();
        if (cmd === 'flux-reset') return antwort('RESET', T.reset);
        if (cmd === 'rekrutieren') return antwort('REKRUTIERUNGS-SIGNAL', T.rekrut);
        if ((stand.drucker || stand.antenne) && cmd.toUpperCase() === T.antwort) {
            if (!stand.gefunden) merke('gefunden');
            nacht = null;
            return protokoll();
        }
        male('<p style="padding-top:12px;">UNBEKANNT: ' + esc(cmd) + '</p>', true);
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
        start, missionen, basis,
        turm: () => finale.turmMission(),
        vorher: () => { if (nacht > 0) nacht--; protokoll(); },
        nachher: () => { nacht++; protokoll(); },
        reset: () => melde(T.reset),
        musik: () => melde(T.musik),
        klick: () => melde(T.klick),
        profil: () => melde(stand.ende ? F.profil : T.profil)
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

    // Die Uhr kommt nie über 23:47 hinaus - bis alle wieder da sind.
    let sekunden = stand.ende ? 23 * 3600 + 48 * 60 : 23 * 3600 + 46 * 60, geht = !!stand.ende;
    function uhrGeht() { geht = true; sekunden = 23 * 3600 + 48 * 60; }
    const uhr = () => {
        sekunden = !geht && sekunden >= 23 * 3600 + 47 * 60 ? 23 * 3600 + 46 * 60 : sekunden + 1;
        $('clock').textContent = new Date(sekunden * 1000).toISOString().slice(11, 19) + ' TX';
    };
    uhr();
    setInterval(uhr, 1000);

    // Das Spiel darunter öffnet die Klappen und weckt dann das Gerät.
    window.aufwachen = function () {
        if (!document.body.classList.contains('dunkel')) return;
        document.body.classList.replace('dunkel', 'wach');
        // Danach weg damit, sonst zündet jeder Block beim Seitenwechsel erneut.
        setTimeout(() => document.body.classList.remove('wach'), 4000);
    };
    setTimeout(window.aufwachen, 5000); // falls das Wecken ausbleibt

    if (stand.ende) document.body.classList.add('heil');
    start();
})();

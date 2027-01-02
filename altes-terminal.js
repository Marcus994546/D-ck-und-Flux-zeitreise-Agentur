// Kapitel "Altes Terminal": Nach der Level-500-Belohnung meldet sich ein zweites, altes Gerät.
// Hier: Freischaltung, Befehl, Übergang und Fortschritt (agenten/{slug}.altTerminal).
// Das alte Terminal selbst ist eine eigene Seite (modell0.html), die als Fenster darüber liegt.
(function () {
    const T = () => window.altTexte;
    const testSchluessel = () => 'alt_test_' + String(window.agentName || '').toLowerCase();
    const frei = () => !!window.agentName && ((Array.isArray(window.levelBelohnungen) && window.levelBelohnungen.includes(500))
        || localStorage.getItem(testSchluessel()) === 'true');
    window.altTerminalFrei = frei;

    window.zusatzBefehle = () => frei() && window.altTexte ? [window.altTexte.befehl] : [];

    // Belohnung am Ende: das Design "Patina" fürs eigene Terminal (hintergrund.js bietet es an).
    const patinaSchluessel = () => 'patina_' + String(window.agentName || '').toLowerCase();
    const patinaFreigeben = () => localStorage.setItem(patinaSchluessel(), 'true');
    window.patinaFrei = () => !!window.agentName && localStorage.getItem(patinaSchluessel()) === 'true';
    // Auf einem zweiten Gerät steht der Abschluss nur im Profil.
    window.pruefePatina = async function () {
        if (!window.agentName || window.patinaFrei()) return false;
        try {
            const s = await window.getDoc(profil());
            if (!(s.exists() && s.data().altTerminal && s.data().altTerminal.ende)) return false;
            patinaFreigeben();
            return true;
        } catch (e) { return false; }
    };

    const profil = () => window.doc(window.db, 'agenten', window.agentSlug(window.agentName));
    const neu = () => ({ drucker: false, antenne: false, gefunden: false, oben: false, rad: false, namen: false, ende: false });
    let stand = neu();

    async function lade() {
        try {
            const s = await window.getDoc(profil());
            stand = Object.assign(neu(), (s.exists() && s.data().altTerminal) || {});
            return true;
        } catch (e) { console.warn('Altes Terminal:', e); return false; } // ohne Stand nichts überschreiben
    }
    function speichere() {
        window.setDoc(profil(), { altTerminal: stand }, { merge: true }).catch(e => console.warn('Altes Terminal:', e));
    }

    const esc = s => String(s).replace(/[&<>"]/g, z => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[z]));
    const brumm = m => { if (navigator.vibrate) navigator.vibrate(m); };

    const stil = document.createElement('style');
    stil.textContent = `
        #alt-terminal { position:fixed; inset:0; width:100%; height:100%; border:0; z-index:90000; background:#04090a; }

        /* ---- Unter Level 500 auf der Leiste ---- */
        .at-tiefe { padding:0 2px 8px; font-family:'Orbitron', monospace; }
        .at-kabel { width:0; height:38px; margin:-14px 0 0 85px; border-left:2px dashed rgba(91,153,138,0.65); -webkit-mask-image:linear-gradient(#000 40%, rgba(0,0,0,0.35)); mask-image:linear-gradient(#000 40%, rgba(0,0,0,0.35)); }
        .at-platte { position:relative; padding:16px 14px; border:1px solid rgba(91,153,138,0.45); border-radius:6px; background:linear-gradient(180deg,#0f1c1d,#060c0d); box-shadow:inset 0 0 26px rgba(0,0,0,0.85), 0 5px 14px rgba(0,0,0,0.6); color:#93d3bf; text-align:center; overflow:hidden; }
        .at-platte::before, .at-platte::after { content:""; position:absolute; width:18px; height:18px; border:0 solid #a58a55; }
        .at-platte::before { left:3px; top:3px; border-width:2px 0 0 2px; }
        .at-platte::after { right:3px; bottom:3px; border-width:0 2px 2px 0; }
        .at-kopf { font-size:10px; letter-spacing:3px; color:#a58a55; }
        .at-schloss { display:block; width:34px; height:34px; margin:10px auto 8px; color:#d6c290; filter:drop-shadow(0 0 7px rgba(214,194,144,0.35)); animation:at-atmen 3.6s ease-in-out infinite; }
        @keyframes at-atmen { 0%,100% { opacity:0.55; } 50% { opacity:1; } }
        .at-satz { font-size:13px; letter-spacing:1px; line-height:1.5; text-shadow:0 0 9px rgba(104,196,170,0.35); }
        .at-zensur { margin:12px auto 12px; width:86%; }
        .at-zensur i { display:block; height:7px; margin:7px auto; border-radius:2px; background:repeating-linear-gradient(90deg, rgba(147,211,191,0.22) 0 23px, transparent 23px 29px, rgba(147,211,191,0.15) 29px 64px, transparent 64px 71px); filter:blur(1.2px); }
        .at-riegel { display:inline-block; padding:5px 12px; font-size:10px; letter-spacing:1px; color:#d6c290; border:1px solid rgba(165,138,85,0.6); border-radius:3px; background:#0a0f0d; }
        .at-lampe { display:inline-block; width:6px; height:6px; margin-right:7px; border-radius:50%; background:#93d3bf; box-shadow:0 0 8px #93d3bf; animation:at-atmen 1.6s ease-in-out infinite; }
        .at-post p { margin:12px 0 0; font-size:12px; line-height:1.75; letter-spacing:0.5px; text-shadow:0 0 9px rgba(104,196,170,0.3); }
        .at-befehl { margin:16px auto 2px; padding:10px; border:1px solid rgba(165,138,85,0.65); border-radius:4px; background:#050a0a; box-shadow:inset 0 2px 8px #000; }
        .at-befehl span { display:block; margin-bottom:5px; font-size:9px; letter-spacing:3px; color:#a58a55; }
        .at-befehl b { font-family:monospace; font-size:19px; letter-spacing:3px; color:#d6c290; text-shadow:0 0 10px rgba(214,194,144,0.45); }

        /* ---- Übergang: das Terminal schaltet ab, die Jahre laufen zurück, das alte fährt hoch ---- */
        .portal-container.at-aus { animation:at-aus 0.9s ease-in forwards; }
        @keyframes at-aus { 0% { transform:none; filter:none; } 12% { transform:translateX(-5px) skewX(4deg); filter:brightness(1.9) hue-rotate(40deg); } 18% { transform:translateX(6px) skewX(-5deg); filter:brightness(0.6); } 26% { transform:none; filter:brightness(1.3); } 34% { transform:translateY(3px); filter:brightness(0.5); } 62% { transform:scale(1.03,0.006); filter:brightness(6); opacity:1; } 86% { transform:scale(0.03,0.005); filter:brightness(8); opacity:1; } 100% { transform:scale(0,0); filter:brightness(8); opacity:0; } }
        .portal-container.at-an { animation:at-an 0.65s ease-out both; }
        @keyframes at-an { 0% { transform:scale(0.02,0.005); filter:brightness(8); } 45% { transform:scale(1.02,0.006); filter:brightness(6); } 100% { transform:none; filter:none; } }
        #at-uebergang { position:fixed; inset:0; z-index:90500; overflow:hidden; font-family:'Orbitron', monospace; }
        #at-uebergang > * { position:absolute; }
        .at-nacht { inset:0; background:#020405; opacity:0; transition:opacity 0.35s; }
        .at-strich { left:50%; top:50%; width:7px; height:7px; border-radius:4px; background:#e9fff7; box-shadow:0 0 12px 3px #93d3bf, 0 0 40px 10px rgba(147,211,191,0.35); transform:translate(-50%,-50%); opacity:0; transition:width 0.35s ease-in, height 0.35s, opacity 0.2s; }
        .at-jahr { left:0; right:0; top:calc(50% - 74px); text-align:center; font-size:40px; letter-spacing:8px; color:#93d3bf; text-shadow:0 0 16px rgba(147,211,191,0.55); opacity:0; transition:opacity 0.3s; }
        .at-jahr.alt { color:#d6c290; text-shadow:0 0 18px rgba(214,194,144,0.65); }
        .at-zeile { left:0; right:0; top:calc(50% + 40px); text-align:center; font-size:10px; letter-spacing:4px; color:#5b998a; opacity:0; transition:opacity 0.3s; }
        .at-klappe { left:0; right:0; height:50.5%; background:#020405; transition:transform 0.65s cubic-bezier(0.7,0,0.25,1); }
        .at-klappe.oben { top:0; border-bottom:2px solid #cdeee2; box-shadow:0 0 22px 4px rgba(147,211,191,0.55); }
        .at-klappe.unten { bottom:0; border-top:2px solid #cdeee2; box-shadow:0 0 22px 4px rgba(147,211,191,0.55); }
        .at-klappe.oben.weg { transform:translateY(-110%); }
        .at-klappe.unten.weg { transform:translateY(110%); }`;
    document.head.appendChild(stil);

    // Unter der untersten Level-Belohnung (levelboost.js hängt das an): versiegelt, bis die 500er
    // abgeholt ist, danach die Nachricht mit dem Befehl.
    const SCHLOSS = '<svg class="at-schloss" viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2.4"><rect x="6" y="14" width="20" height="15" rx="2.5"/><path d="M10 14V10a6 6 0 0 1 12 0v4"/><circle cx="16" cy="20.5" r="2"/><path d="M16 22v3"/></svg>';
    window.altNachricht = function (level) {
        if (!T()) return '';
        if (frei()) {
            return '<div class="at-tiefe"><div class="at-kabel"></div><div class="at-platte at-post"><div class="at-kopf"><i class="at-lampe"></i>EMPFANG VON UNTEN</div>'
                + T().nachricht.map(z => '<p>' + esc(z) + '</p>').join('')
                + '<div class="at-befehl"><span>GIB EIN</span><b>' + esc(T().befehl) + '</b></div></div></div>';
        }
        const rest = 500 - Math.max(1, level || window.playerLevel || 1);
        return '<div class="at-tiefe"><div class="at-kabel"></div><div class="at-platte"><div class="at-kopf">UNTER LEVEL 500</div>' + SCHLOSS
            + '<div class="at-satz">Hier geht es noch weiter.</div><div class="at-zensur"><i></i><i style="width:82%"></i><i style="width:93%"></i></div>'
            + '<div class="at-riegel">' + (rest > 0 ? 'VERSIEGELT · NOCH ' + rest + ' LEVEL' : 'ERST DIE 500ER-BELOHNUNG ABHOLEN') + '</div></div></div>';
    };

    // ---------- Übergang ----------
    let fenster = null, schirm = null, lauf = 0;
    function baueSchirm() {
        const s = document.createElement('div');
        s.id = 'at-uebergang';
        s.className = 'top-level';
        s.innerHTML = '<div class="at-nacht"></div><div class="at-strich"></div><div class="at-jahr"></div><div class="at-zeile">SIGNAL WIRD GESUCHT</div>';
        document.body.appendChild(s);
        return s;
    }
    const terminal = () => document.querySelector('.portal-container');
    function klappen(s, offen) {
        return ['oben', 'unten'].map(lage => {
            const k = document.createElement('div');
            k.className = 'at-klappe ' + lage + (offen ? ' weg' : '');
            s.appendChild(k);
            return k;
        });
    }
    const warte = ms => new Promise(fertig => setTimeout(fertig, ms));

    // Die Jahreszahl läuft von heute zurück: erst rasend, dann immer langsamer.
    function zeitsturz(feld, meins) {
        const heute = new Date().getFullYear(), ziel = 1961, dauer = 1700, start = Date.now();
        return new Promise(fertig => {
            const takt = setInterval(() => {
                const t = Math.min(1, (Date.now() - start) / dauer);
                feld.textContent = Math.round(heute - (heute - ziel) * (1 - Math.pow(1 - t, 3)));
                if (t >= 1 || meins !== lauf) { clearInterval(takt); feld.classList.add('alt'); fertig(); }
            }, 40);
        });
    }

    // ---------- Das alte Terminal als Fenster ----------
    window.oeffneAltesTerminal = async function () {
        if (schirm || fenster) return;
        const meins = ++lauf, abgebrochen = () => meins !== lauf;
        const laden = lade();
        schirm = baueSchirm();
        const nacht = schirm.querySelector('.at-nacht'), strich = schirm.querySelector('.at-strich'),
            jahr = schirm.querySelector('.at-jahr'), zeile = schirm.querySelector('.at-zeile');
        if (terminal()) terminal().classList.add('at-aus');
        brumm([30, 40, 30, 40, 200]);
        await warte(520); if (abgebrochen()) return;
        nacht.style.opacity = '1';
        await warte(400); if (abgebrochen()) return;
        strich.style.opacity = '1';
        jahr.textContent = new Date().getFullYear();
        jahr.style.opacity = '1';
        await warte(350); if (abgebrochen()) return;
        zeile.style.opacity = '1';
        await zeitsturz(jahr, meins); if (abgebrochen()) return;
        brumm([90, 120, 90]);
        const da = await laden; if (abgebrochen()) return;
        if (!da) {
            window.schliesseAltesTerminal();
            const anzeige = document.getElementById('anzeige');
            if (anzeige) anzeige.innerHTML = '<div style="color:#9fe89f; font-family:monospace; text-align:center; margin-top:10vh;">[ KEIN SIGNAL ]<br>&gt; Ohne Verbindung bleibt es dunkel.</div>';
            return;
        }
        if (stand.ende) patinaFreigeben();
        window.altApi = { stand, speichere, zurueck, belohnung: patinaFreigeben, spieler: String(window.agentName || '') };
        fenster = document.createElement('iframe'); // jedes Mal neu, damit der Verlauf sauber bleibt
        fenster.id = 'alt-terminal';
        fenster.className = 'top-level';
        fenster.title = 'Altes Terminal';
        const geladen = new Promise(fertig => { fenster.onload = fertig; setTimeout(fertig, 7000); });
        fenster.src = 'modell0.html?v=20270102zzc';
        document.body.appendChild(fenster);
        await Promise.all([geladen, warte(450)]); if (abgebrochen()) return;
        jahr.style.opacity = zeile.style.opacity = '0';
        strich.style.width = '100%';
        strich.style.height = '2px';
        await warte(380); if (abgebrochen()) return;
        const [oben, unten] = klappen(schirm, false);
        nacht.remove(); strich.remove();
        await warte(60); if (abgebrochen()) return;
        oben.classList.add('weg'); unten.classList.add('weg');
        brumm(60);
        const innen = fenster.contentWindow;
        if (innen && innen.aufwachen) innen.aufwachen();
        await warte(700); if (abgebrochen()) return;
        schirm.remove(); schirm = null;
        if (terminal()) terminal().classList.remove('at-aus');
    };
    window.schliesseAltesTerminal = function () {
        lauf++;
        if (fenster) fenster.remove();
        if (schirm) schirm.remove();
        fenster = schirm = null;
        if (terminal()) terminal().classList.remove('at-aus');
    };
    // Zurück: die Klappen schließen sich, dann geht das eigene Terminal wieder an.
    async function zurueck() {
        if (schirm || !fenster) return;
        const meins = ++lauf;
        schirm = baueSchirm();
        const [oben, unten] = klappen(schirm, true);
        brumm([40, 60, 40]);
        await warte(40);
        oben.classList.remove('weg'); unten.classList.remove('weg');
        await warte(700); if (meins !== lauf) return;
        window.schliesseAltesTerminal();
        const blende = baueSchirm(), nacht = blende.querySelector('.at-nacht'), mein = terminal();
        blende.style.pointerEvents = 'none';
        nacht.style.transition = 'none';
        nacht.style.opacity = '1';
        if (mein) mein.classList.add('at-an');
        await warte(60);
        nacht.style.transition = 'opacity 0.45s';
        nacht.style.opacity = '0';
        await warte(650);
        blende.remove();
        if (mein) mein.classList.remove('at-an');
    }

    // ---------- Befehle im normalen Terminal (app.js fragt hier zuerst) ----------
    window.altBefehl = function (cmd) {
        if (!T() || !window.agentName) return false;
        const melde = html => {
            const anzeige = document.getElementById('anzeige');
            if (anzeige) anzeige.innerHTML = '<div style="color:#9fe89f; font-family:monospace; text-align:center; margin-top:8vh;">' + html + '</div>';
        };
        if (window.adminMerkerAktiv && (cmd === '/alt' || cmd === '/alt-reset')) {
            if (cmd === '/alt') {
                localStorage.setItem(testSchluessel(), 'true');
                melde('[ TEST ] Kapitel auf diesem Gerät freigeschaltet.<br>So steht es unter der Level-500-Belohnung:' + window.altNachricht());
            } else {
                stand = neu();
                speichere();
                localStorage.removeItem(testSchluessel());
                localStorage.removeItem(patinaSchluessel());
                localStorage.removeItem('design');
                document.body.classList.remove('patina');
                melde('[ TEST ] Kapitel zurückgesetzt.');
            }
            return true;
        }
        if (!frei() || cmd !== T().befehl) return false;
        const feld = document.getElementById('terminal-input-field');
        if (feld) feld.blur();
        if (window.fullSystemRestore) window.fullSystemRestore(); // dahinter wartet das normale Terminal
        window.oeffneAltesTerminal();
        return true;
    };
})();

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

    const profil = () => window.doc(window.db, 'agenten', window.agentSlug(window.agentName));
    const neu = () => ({ drucker: false, antenne: false, gefunden: false });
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
        #alt-terminal { position:fixed; inset:0; width:100%; height:100%; border:0; z-index:90000; background:#000; }
        #at-glitch { position:fixed; inset:0; z-index:90500; pointer-events:auto; }
        .at-botschaft { margin:26px 6px 14px; padding:14px 12px; text-align:left; font-family:'Courier New', monospace; font-size:13px; line-height:1.6; white-space:pre-wrap; color:#9fe89f; background:#020603; border:1px solid #27502a; border-radius:4px; text-shadow:1px 0 rgba(255,0,60,0.6), -1px 0 rgba(0,200,255,0.6); animation:at-zucken 4.2s steps(1) infinite; }
        @keyframes at-zucken { 0%,100% { transform:none; opacity:1; } 61% { transform:translateX(-3px) skewX(2deg); } 62% { transform:translateX(3px); opacity:0.55; } 63% { transform:none; opacity:1; } 88% { opacity:0.8; } 89% { opacity:1; } }`;
    document.head.appendChild(stil);

    // Die Nachricht unter der untersten Level-Belohnung (levelboost.js hängt sie an).
    window.altNachricht = () => T() ? '<div class="at-botschaft">' + T().nachricht.map(esc).join('\n') + '</div>' : '';

    // ---------- Übergang ----------
    function glitch(dauer, mitte) {
        const c = document.createElement('canvas');
        c.id = 'at-glitch';
        c.className = 'top-level';
        const w = c.width = Math.ceil(window.innerWidth / 3), h = c.height = Math.ceil(window.innerHeight / 3);
        c.style.cssText = 'width:100%; height:100%;';
        document.body.appendChild(c);
        const g = c.getContext('2d'), start = Date.now();
        let gewechselt = false;
        brumm([40, 60, 30, 60, 120]);
        const takt = setInterval(() => {
            const t = (Date.now() - start) / dauer, staerke = Math.sin(Math.min(1, t) * Math.PI);
            g.clearRect(0, 0, w, h);
            g.fillStyle = 'rgba(0,0,0,' + Math.min(1, staerke * 1.3) + ')';
            g.fillRect(0, 0, w, h);
            for (let i = 0; i < 60 * staerke; i++) {
                g.fillStyle = ['rgba(0,255,140,', 'rgba(255,0,80,', 'rgba(0,200,255,', 'rgba(230,230,200,'][i % 4] + Math.random() * staerke + ')';
                g.fillRect(Math.random() * w - w / 4, Math.random() * h, Math.random() * w * 0.8, Math.random() * 4 + 1);
            }
            if (!gewechselt && t >= 0.5) { gewechselt = true; mitte(); }
            if (t >= 1) { clearInterval(takt); c.remove(); }
        }, 45);
    }

    // ---------- Das alte Terminal als Fenster ----------
    let fenster = null;
    window.oeffneAltesTerminal = function () {
        const laden = lade();
        glitch(1500, () => laden.then(da => {
            if (!da) {
                window.schliesseAltesTerminal();
                const anzeige = document.getElementById('anzeige');
                if (anzeige) anzeige.innerHTML = '<div style="color:#9fe89f; font-family:monospace; text-align:center; margin-top:10vh;">[ KEIN SIGNAL ]<br>&gt; Ohne Verbindung bleibt es dunkel.</div>';
                return;
            }
            window.altApi = { stand, speichere, zurueck, spieler: String(window.agentName || '') };
            if (fenster) fenster.remove();
            fenster = document.createElement('iframe'); // jedes Mal neu, damit der Verlauf sauber bleibt
            fenster.id = 'alt-terminal';
            fenster.className = 'top-level';
            fenster.title = 'Altes Terminal';
            fenster.src = 'modell0.html?v=20270102zu';
            document.body.appendChild(fenster);
        }));
    };
    window.schliesseAltesTerminal = function () {
        if (fenster) fenster.remove();
        fenster = null;
    };
    function zurueck() {
        glitch(900, () => window.schliesseAltesTerminal());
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

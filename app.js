

/* ==== next block ==== */


    // Escaped Ausgabe des Agenten-Namens: der Name wird bei Registrierung frei vom
    // Nutzer vergeben und ist daher wie jede Nutzereingabe zu behandeln, bevor er
    // in innerHTML-Templates eingesetzt wird.
    window.escHtml = function(str) {
        const div = document.createElement('div');
        div.textContent = String(str ?? '');
        return div.innerHTML;
    };

    // Ersetzt den nativen Browser-confirm()-Dialog durch ein zum Spiel passendes Popup.
    // Nutzung: window.zeigeBestaetigung('Text', () => { /* bei Ja */ });
    window.zeigeBestaetigung = function(text, onJa) {
        const modal = document.getElementById('bestaetigungs-modal');
        const textEl = document.getElementById('bestaetigungs-modal-text');
        const jaBtn = document.getElementById('bestaetigungs-modal-ja');
        if (!modal || !textEl || !jaBtn) { if (confirm(text)) onJa(); return; }
        textEl.innerText = text;
        modal.style.display = 'flex';
        const neuerJaBtn = jaBtn.cloneNode(true);
        jaBtn.parentNode.replaceChild(neuerJaBtn, jaBtn);
        neuerJaBtn.addEventListener('click', () => {
            modal.style.display = 'none';
            onJa();
        });
    };

    // Ersetzt den nativen Browser-alert()-Dialog durch ein zum Spiel passendes Popup.
    window.zeigeInfo = function(text) {
        const modal = document.getElementById('info-modal');
        const textEl = document.getElementById('info-modal-text');
        if (!modal || !textEl) { alert(text); return; }
        textEl.innerText = text;
        modal.style.display = 'flex';
    };

    // Liest einmalig beim Login, welche PASSIVEN Basis-Räume gebaut wurden (Agentur-Basis,
    // eigene Firestore-Collection "Agent - Base"), und merkt sich JEWEILS DEREN RAUM-LEVEL
    // (0 = nicht gebaut) - Grundlage für alle passiven Raum-Effekte, die sich aufs Hauptterminal
    // auswirken (Kohärenz, XP-Bonus, GPS-Ankunftsradius, Loot-Chance, Server-Hub-Abfangen), jetzt
    // jeweils mit dem Raum-Level skaliert statt einem festen Wert.
    window.passiveRoomEffects = {
        quantenLabor: 0,
        kybernetikStation: 0,
        resonanzKammer: 0
    };
    window.loadPassiveRoomEffects = async function() {
        if (!window.db || !window.getDoc || !window.agentName) return;
        try {
            const baseRef = window.doc(window.db, "Agent - Base", window.agentSlug(window.agentName));
            const snap = await window.getDoc(baseRef);
            if (!snap.exists()) return;
            const rooms = snap.data().baseData;
            if (!Array.isArray(rooms)) return;
            const levelOf = (name) => { const r = rooms.find(r => r.type === name); return r ? (r.lvl || 1) : 0; };
            window.passiveRoomEffects = {
                quantenLabor: levelOf('QUANTEN-LABOR'),
                kybernetikStation: levelOf('KYBERNETIK-STATION'),
                resonanzKammer: levelOf('RESONANZ-KAMMER')
            };
        } catch (e) {}
    };

    // --- Level-Formeln für die passiven Raum-Effekte im Hauptterminal (müssen exakt zu den
    // gleichnamigen Formeln in base-app.js passen) ---
    function scaledQuantenLaborBonusPct(lvl) { return 2 + (lvl - 1) * 1; }
    function scaledKybernetikMeters(lvl) { return 2 + Math.floor((lvl - 1) / 2); }
    function scaledResonanzPct(lvl) { return 5 + (lvl - 1) * 1; }

    let statusCache = "";
    let isInstabil = false;
    let audioCtx;
    let currentCoherence = 98.4; 
    let activeAlertTimeout = null; 
    let currentSystemStatus = "STABIL"; 

    // Das Protokoll zeigt jetzt ausschließlich echte Ereignisse an (siehe protokoll.js,
    // window.logEreignis) - die vorherigen ausgedachten Platzhalter-Meldungen ("Agent B. Flux:
    // Rückkehr aus Sektor B-4 erfolgreich" usw.) und der Zufalls-Logpool sind komplett entfernt.
    let currentLogs = [];

    function initSystem() {
        startClock();
        startCoherenceTicker(); 
        aktualisiereStatusWerte();
        f_start();
        const warnungSeit = Number(localStorage.getItem('flux_warnung'));
        starteSynchronenZyklus();
        if (warnungSeit) { // noch nicht neu gestartet: Warnung wieder aufnehmen
            localStorage.setItem('flux_warnung', warnungSeit);
            currentCoherence = Math.max(4.5, 98.4 - (Date.now() - warnungSeit) / 500);
            erzeugeWarnSequenz();
        }
        if (typeof window.starteProtokollAnzeige === 'function') window.starteProtokollAnzeige();

        if (window.isAgentVerified) {
            setTimeout(() => {
                const startupLayer = document.getElementById('startup-layer');
                if(startupLayer) startupLayer.style.display = 'none';
            }, 100);
        }
    }


    // Bei jedem Druck auf einen der vier Haupt-Buttons (Flux-Kopplung, Zeit-Stränge, Komm-Link,
    // Status) besteht eine 5%-Chance, dass das System auf "WARNUNG" umspringt - ersetzt den
    // alten, rein zeitbasierten Zufalls-Trigger. Der ursprüngliche Button-Klick läuft danach
    // trotzdem ganz normal weiter, die Warnung nimmt nur zusätzlich ihren Lauf.
    function checkSystemWarningChance() {
        if (currentSystemStatus === "STABIL" && Math.random() < 0.05) {
            erzeugeWarnSequenz();
        }
    }

    window.triggerSystemMalfunction = function() {
        if (currentSystemStatus === "STABIL") {
            clearTimeout(activeAlertTimeout);
            playBeep(400, 0.2); 
            
            erzeugeWarnSequenz(); 
            
            if (document.getElementById('log-display')) f_start();
        }
    };

    let coherenceTickerId = null;
    let crashSequenceActive = false;
    window.missionActive = false;

    function startCoherenceTicker() {
        if (coherenceTickerId) clearInterval(coherenceTickerId);
        coherenceTickerId = setInterval(() => {
            if (crashSequenceActive) return;

            const display = document.getElementById('coherence-display');

            if (currentSystemStatus === "STABIL") {
                let change = Math.random() < 0.5 ? -0.1 : 0.1;
                currentCoherence = Math.min(99.9, Math.max(94.1, currentCoherence + change));
                currentCoherence = parseFloat(currentCoherence.toFixed(1));
                if (display) display.innerText = currentCoherence.toFixed(1) + "%";
            } else if (currentSystemStatus === "WARNUNG" || currentSystemStatus === "INSTABIL") {
                // Fällt bis auf 3 und pendelt dann zwischen 3 und 6, bis neu gestartet wird.
                currentCoherence = currentCoherence > 6
                    ? Math.max(3, currentCoherence - (0.5 + Math.random()))
                    : Math.min(6, Math.max(3, currentCoherence + Math.random() * 1.6 - 0.8));
                currentCoherence = parseFloat(currentCoherence.toFixed(1));
                if (display) display.innerText = currentCoherence.toFixed(1) + "%";

                if (currentCoherence <= 80.0 && currentSystemStatus === "WARNUNG") {
                    currentSystemStatus = "INSTABIL";
                    const navBtn = document.getElementById('status-nav-btn');
                    if (navBtn) navBtn.classList.remove('status-warn-pulse');
                    erzwingeStatus('INSTABIL', 'status-crit', true);
                    if (navBtn) navBtn.classList.add('alert-pulse');
                    if (document.getElementById('log-display')) f_start();
                    playBeep(200, 0.3);
                }
                // Die Kohärenz ist reine Anzeige und löst keinen Absturz aus.
            }
        }, 500);
    }

    function stopCoherenceTicker() {
        if (coherenceTickerId) { clearInterval(coherenceTickerId); coherenceTickerId = null; }
    }

    // --- Gemeinsame Crash-Übergangssequenz ---
    // Sound (Crash-Sound + Blackout-Hum), Flash/Solid-Black und der 7s-Reboot-Bildschirm - exakt
    // dieselbe Sequenz wie beim EMP-Trap-Klick (triggerTrap).
    window.runCrashTransition = function(afterBoot) {
        const bgMusic = document.getElementById('bg-music');
        if (bgMusic) { window._wasBgMusicPlayingBeforeCrash = !bgMusic.paused; bgMusic.pause(); }
        const sndCrash = document.getElementById('snd-emp-crash');
        if (sndCrash) { sndCrash.currentTime = 0; sndCrash.play().catch(e => {}); }
        const sndHum = document.getElementById('snd-blackout-hum');
        if (sndHum) { sndHum.volume = 0.0; sndHum.currentTime = 0; sndHum.play().catch(e => {}); }
        const solidBlack = document.getElementById('emp-solid-black');
        if (solidBlack) solidBlack.style.setProperty('display', 'block', 'important');
        const flash = document.getElementById('emp-flash-overlay');
        if (flash) {
            flash.style.transition = 'none'; flash.style.opacity = '1';
            flash.style.setProperty('display', 'block', 'important');
            setTimeout(() => {
                flash.style.transition = 'opacity 1.5s ease-out'; flash.style.opacity = '0';
                setTimeout(() => { flash.style.setProperty('display', 'none', 'important'); }, 1500);
            }, 50);
        }
        const bootLayer = document.getElementById('emp-boot-layer');
        if (bootLayer) bootLayer.style.setProperty('display', 'flex', 'important');
        setTimeout(() => {
            if (bootLayer) bootLayer.style.setProperty('display', 'none', 'important');
            if (sndHum) sndHum.volume = 0.6;
            if (typeof afterBoot === 'function') afterBoot();
        }, 7000);
    };

    function erzeugeWarnSequenz() {
        const navBtn = document.getElementById('status-nav-btn');
        // Sonst setzt der laufende 30-Sekunden-Zyklus die Warnung von selbst zurück.
        if (activeAlertTimeout) { clearTimeout(activeAlertTimeout); activeAlertTimeout = null; }
        if (!localStorage.getItem('flux_warnung')) { // nur beim Beginn, nicht beim Wiederaufnehmen
            localStorage.setItem('flux_warnung', Date.now());
            localStorage.removeItem('flux_warnung_ohne_xp');
            if (window.logEreignis) window.logEreignis('⚠ Warnung: Temporale Kohärenz fällt.');
        }
        currentSystemStatus = "WARNUNG";
        erzwingeStatus('WARNUNG', 'status-warn', true);
        if (navBtn) navBtn.classList.add('status-warn-pulse');
        if (document.getElementById('log-display')) f_start();
    }

    function starteSynchronenZyklus() {
        if (activeAlertTimeout) { clearTimeout(activeAlertTimeout); activeAlertTimeout = null; }
        const navBtn = document.getElementById('status-nav-btn');
        currentSystemStatus = "STABIL";
        currentCoherence = 98.4;
        localStorage.removeItem('flux_warnung');
        erzwingeStatus('STABIL', 'status-ok', false);
        
        if (navBtn) {
            navBtn.classList.remove('status-warn-pulse');
            navBtn.classList.remove('alert-pulse');
        }

        activeAlertTimeout = setTimeout(() => {
            activeAlertTimeout = null;
            starteSynchronenZyklus();
        }, 30000); 
    }

    function erzwingeStatus(text, klasse, glitch) {
        statusCache = `<div class="${glitch ? 'glitch' : ''}">` +
            `> Vektor-Abgleich: <span class="${klasse}">${text}</span><br>` +
            `> Temporale Kohärenz: <span id="coherence-display">${currentCoherence.toFixed(1)}%</span><br>` +
            `> Flux-Kondensator: GELADEN<br>` +
            `> Ereignishorizont: <span class="${klasse}">${text}</span><br>` +
            `> GlobalerAgentur-Sektor: ONLINE</div>`;
        const el = document.getElementById('status-werte');
        if (el) el.innerHTML = statusCache;
    }

    function playBeep(freq = 800, duration = 0.05) {
        if (window.klickTonAktiv === false) return;
        
        if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
        if (audioCtx.state === 'suspended') audioCtx.resume(); // z.B. nach dem Wechsel aus dem Hintergrund
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.type = 'square';
        osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
        gain.gain.setValueAtTime(0.05, audioCtx.currentTime);
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        osc.start();
        osc.stop(audioCtx.currentTime + duration);

    }

    function triggerScan() {
        const scan = document.getElementById('scanline');
        if (scan) {
            scan.classList.remove('scanning');
            void scan.offsetWidth;
            scan.classList.add('scanning');
            playBeep(1200, 0.03);
        }
    }

    function startClock() {
        setInterval(() => {
            const now = new Date();
            const clockEl = document.getElementById('clock');
            if (clockEl) clockEl.innerText = now.toLocaleTimeString() + " TX";
        }, 1000);
    }

    window.activeFluxModel = "";

    function f_buchen() {
        triggerScan();
        // Noch nicht geladen: warten, statt alle Module als gesperrt anzuzeigen.
        if (window.fortschrittFehlt && window.fortschrittFehlt()) { warteAufModulDaten(); return; }

        const lvl = window.playerLevel || 1;

        let hs1200 = window.hs1200 || 0;
        let hs3000 = window.hs3000 || 0;
        let hs4400 = window.hs4400 || 0;

        let btn1200 = lvl >= 5 
            ? `<div style="font-size: 0.65em; color: #ffcc00; text-align: right; margin-bottom: -10px; margin-top: 15px;">Highscore: ${hs1200}</div><button class="modell-btn" onclick="selectFlux('FLUX 1200')">FLUX 1200 (Bereit)</button>` 
            : `<div style="font-size: 0.65em; color: #555; text-align: right; margin-bottom: -10px; margin-top: 15px;">Highscore: ${hs1200}</div><button class="modell-btn" style="color: #f44; border-color: #f44; cursor: not-allowed; opacity: 0.5;" onclick="window.lockMessage(5)">FLUX 1200 [ GESPERRT - LVL 5 ]</button>`;

        let btn3000 = lvl >= 50 
            ? `<div style="font-size: 0.65em; color: #ffcc00; text-align: right; margin-bottom: -10px; margin-top: 15px;">Highscore: ${hs3000}</div><button class="modell-btn" onclick="selectFlux('FLUX 3000')">FLUX 3000 (Bereit)</button>` 
            : `<div style="font-size: 0.65em; color: #555; text-align: right; margin-bottom: -10px; margin-top: 15px;">Highscore: ${hs3000}</div><button class="modell-btn" style="color: #f44; border-color: #f44; cursor: not-allowed; opacity: 0.5;" onclick="window.lockMessage(50)">FLUX 3000 [ GESPERRT - LVL 50 ]</button>`;

        let btn4400 = lvl >= 300 
            ? `<div style="font-size: 0.65em; color: #ffcc00; text-align: right; margin-bottom: -10px; margin-top: 15px;">Highscore: ${hs4400}</div><button class="modell-btn" onclick="selectFlux('FLUX 4400')">FLUX 4400 (Bereit)</button>` 
            : `<div style="font-size: 0.65em; color: #555; text-align: right; margin-bottom: -10px; margin-top: 15px;">Highscore: ${hs4400}</div><button class="modell-btn" style="color: #f44; border-color: #f44; cursor: not-allowed; opacity: 0.5;" onclick="window.lockMessage(300)">FLUX 4400 [ GESPERRT - LVL 300 ]</button>`;

        document.getElementById('content-body').innerHTML = '<div style="position:relative;"><h3>Modul-Wahl</h3>' +
            '<button id="flux-hilfe-knopf" onclick="window.zeigeFluxHilfe()" aria-label="Erklärung der Blöcke" style="position:absolute; right:0; top:50%; transform:translateY(-50%); flex:none; width:34px; height:34px; padding:0; border-radius:50%; font-size:1em;">?</button></div>' +
            btn1200 + btn3000 + btn4400 +
            // Duo-Flug (duoflug.js): eigene Rekorde, der Solo-Highscore bleibt unberührt.
            (lvl >= 5 && typeof window.duoMenue === 'function'
                ? '<button class="modell-btn" style="border-color:#a855f7; color:#d8b4fe; margin-top:18px;" onclick="window.duoMenue()">👥 ZU ZWEIT FLIEGEN</button>'
                    + (window.hsDuo1200 || window.hsDuo3000 || window.hsDuo4400 ? '<div style="font-size:0.65em; color:#d8b4fe; text-align:center; margin-top:-4px;">Duo-Rekord: ' + [window.hsDuo1200, window.hsDuo3000, window.hsDuo4400].map(w => w || 0).join(' · ') + '</div>' : '')
                : '') +
            '<div id="lock-msg"></div>' +
            '<hr><button onclick="f_start()">Abbrechen</button>';
    }

    // Der lila Schmuggler: je Modul eine eigene Bauart, Spitze nach vorn wie das eigene Schiff.
    window.zeichneSchmuggler = function(c, x, y, mode, gold) {
        const farbe = gold ? '#ffd700' : '#a855f7', hell = gold ? '#fff7cc' : '#e9d5ff', flamme = gold ? '#ffb300' : '#c084fc';
        const form = (punkte) => { c.beginPath(); punkte.forEach(([px, py], i) => i ? c.lineTo(px, py) : c.moveTo(px, py)); c.closePath(); };
        c.save(); c.translate(x, y);
        if (mode === 1) { // Vektor-Grafik: nur Linien
            c.strokeStyle = farbe; c.lineWidth = 2;
            form([[0,-15],[14,12],[5,7],[0,13],[-5,7],[-14,12]]); c.stroke();
            c.strokeRect(-3, -3, 6, 6);
        } else if (mode === 2) { // Neon-Gleiter
            c.shadowBlur = 12; c.shadowColor = c.fillStyle = farbe;
            form([[0,-16],[5,-4],[15,10],[6,7],[3,12],[-3,12],[-6,7],[-15,10],[-5,-4]]); c.fill();
            c.shadowBlur = 0; c.fillStyle = hell; c.fillRect(-2, -6, 4, 7);
            c.fillStyle = flamme; c.fillRect(-2, 12, 4, 4 + Math.random() * 8);
        } else { // Warp-Jäger: Sichelflügel und langer Schweif
            const schweif = c.createLinearGradient(0, 8, 0, 42);
            schweif.addColorStop(0, gold ? 'rgba(255,215,0,0.85)' : 'rgba(168,85,247,0.85)'); schweif.addColorStop(1, gold ? 'rgba(255,215,0,0)' : 'rgba(168,85,247,0)');
            c.fillStyle = schweif; c.fillRect(-10, 8, 4, 34); c.fillRect(6, 8, 4, 34);
            c.shadowBlur = 18; c.shadowColor = c.fillStyle = farbe;
            form([[0,-18],[6,-2],[19,-9],[13,12],[5,6],[0,12],[-5,6],[-13,12],[-19,-9],[-6,-2]]); c.fill();
            c.shadowBlur = 0; c.fillStyle = '#fff'; c.beginPath(); c.arc(0, -3, 3, 0, Math.PI * 2); c.fill();
        }
        if (gold) { // Funkeln
            c.shadowBlur = 0; c.fillStyle = '#fff';
            for (let i = 0; i < 3; i++) c.fillRect(-18 + Math.random() * 36, -16 + Math.random() * 32, 2, 2);
        }
        c.restore();
    };

    // Erklärbereich: die Blöcke so gezeichnet wie im Flug
    window.zeigeFluxHilfe = function() {
        triggerScan();
        const eintrag = (bild, name, farbe, text) => `<div style="display:flex; align-items:center; gap:12px; padding:10px 0; border-bottom:1px solid rgba(0,255,136,0.25);">
                <canvas data-bild="${bild}" width="96" height="40" style="flex:none; width:96px; height:40px; background:#000;"></canvas>
                <div><b style="color:${farbe};">${name}</b><br>${text}</div>
            </div>`;
        document.getElementById('content-body').innerHTML = '<h3>Die Blöcke</h3>' +
            '<div style="text-align:left; font-family:monospace; font-size:0.8em; color:#0f8; line-height:1.5;">' +
            eintrag('gut', 'Energie-Block', '#0f8', 'Einsammeln! Gibt XP: +1 / +5 / +10') +
            eintrag('schlecht', 'Stör-Block', '#f44', 'Kostet XP: −3 / −15 / −30') +
            eintrag('tod', 'Sperr-Blöcke', '#ffcc00', 'Sofortiger Absturz. Deine XP bleiben dir.') +
            eintrag('anomalie', 'Anomalie', '#f0f', 'Absturz, und alle XP, Credits und Materiezellen dieser Runde sind weg.') +
            eintrag('schmuggler', 'Schmuggler', '#a855f7', 'Ein lila Flugkörper, der ab und zu vor dir auftaucht und ausweicht. Erwischst du ihn: +1 / +2 / +4 Materiezellen. Jedes Modul trifft auf eine andere Bauart.') +
            eintrag('gold', 'Goldener Flieger', '#ffd700', 'Seltener und flinker als der Schmuggler, er schlägt sogar Haken. Erwischst du ihn: +300 / +500 / +800 Credits.') +
            eintrag('portal', 'Portal', '#fff', 'Durch die bunte Lücke fliegen: +10 / +30 / +50 Credits, danach geht es schneller. Die graue Wand bedeutet Absturz.') +
            '<p><b>Pause:</b> Finger vom Spielfeld nehmen oder den Knopf drücken. 3 pro Flug.</p>' +
            '<p style="opacity:0.7;">Zahlen: FLUX 1200 / 3000 / 4400</p></div>' +
            '<button class="modell-btn" onclick="f_buchen()">SCHLIESSEN</button>';

        // Gezeigt wird nur, wie es im höchsten freigeschalteten Modul aussieht.
        const stufe = window.playerLevel >= 300 ? 3 : (window.playerLevel >= 50 ? 2 : 1);
        document.querySelectorAll('#content-body canvas[data-bild]').forEach(leinwand => {
            const c = leinwand.getContext('2d');
            const feld = (farbe, x, y, w, h) => { c.fillStyle = farbe; c.fillRect(x, y, w, h); };
            const art = leinwand.dataset.bild;
            if (art === 'gut' || art === 'schlecht') {
                // FLUX 1200 zeigt Rahmen, 3000 und 4400 gefüllte Felder
                const farbe = art === 'gut' ? '#0f8' : '#f44', w = art === 'gut' ? 25 : 35;
                if (stufe === 1) { c.strokeStyle = art === 'gut' ? '#0f0' : '#f44'; c.lineWidth = 2; c.strokeRect(48 - w / 2, 8, w, 25); }
                else feld(farbe, 48 - w / 2, 8, w, 25);
            } else if (art === 'tod') {
                feld('#fff', 4, 10, 40, 20);
                c.strokeStyle = '#f00'; c.lineWidth = 3; c.beginPath();
                c.moveTo(4, 10); c.lineTo(44, 30); c.moveTo(44, 10); c.lineTo(4, 30); c.stroke();
                feld('#ffcc00', 52, 10, 40, 20);
                [5, 15, 25].forEach(x => feld('#000', 52 + x, 10, 5, 20));
            } else if (art === 'schmuggler' || art === 'gold') {
                window.zeichneSchmuggler(c, 48, 19, stufe, art === 'gold');
            } else if (art === 'anomalie') {
                c.shadowBlur = 10; c.shadowColor = '#f0f'; feld('#f0f', 28, 10, 40, 20);
                c.shadowBlur = 0; feld('#fff', 38, 15, 20, 10);
            } else {
                feld('#555', 0, 13, 30, 14); feld('#555', 66, 13, 30, 14);
                const bunt = c.createLinearGradient(30, 0, 66, 0);
                ['#f44', '#ffcc00', '#0f8', '#0cf', '#f0f'].forEach((f, i) => bunt.addColorStop(i / 4, f));
                feld(bunt, 30, 13, 36, 14);
            }
        });
    };

    function warteAufModulDaten() {
        document.getElementById('content-body').innerHTML = '<h3>Modul-Wahl</h3>' +
            '<p id="modul-laden" style="color:#0f8;">Dein Fortschritt wird geladen …</p>' +
            '<hr><button onclick="f_start()">Abbrechen</button>';
        const hinweis = document.getElementById('modul-laden');
        window.loadProgress();
        const uhr = setInterval(() => {
            if (!hinweis.isConnected) { clearInterval(uhr); return; } // inzwischen woanders
            if (!window.fortschrittFehlt()) { clearInterval(uhr); f_buchen(); }
        }, 300);
    }

    window.lockMessage = function(req) {
        if (typeof playBeep === 'function') playBeep(300, 0.1);
        const msgBox = document.getElementById('lock-msg');
        if(msgBox) msgBox.innerHTML = `<p style="color:#f44; font-size:0.8em; font-weight:bold; text-shadow: 0 0 5px #f44;">> Zugriff verweigert. Agenten-Level ${req} erforderlich.</p>`;
    };

    window.selectFlux = function(modell) {
        triggerScan();
        window.activeFluxModel = modell;

        window.merkerFlux1200 = false;
        window.merkerFlux3000 = false;
        window.merkerFlux4400 = false;

        if (modell === 'FLUX 1200') window.merkerFlux1200 = true;
        if (modell === 'FLUX 3000') window.merkerFlux3000 = true;
        if (modell === 'FLUX 4400') window.merkerFlux4400 = true;

        if (typeof window.startMinigame === 'function') {
            window.startMinigame(modell);
        } else {
            document.getElementById('content-body').innerHTML = '<p style="color:#f44;">[ FEHLER ]<br>Minispiel-Block (Block 6) nicht gefunden.</p><button onclick="f_buchen()">Zurück</button>';
        }
    };

    function aktualisiereStatusWerte() {
        if (statusCache === "") erzwingeStatus('STABIL', 'status-ok', false);
    }

    function f_status() {
        triggerScan();
        document.getElementById('content-body').innerHTML = '<h3>System-Diagnose</h3>' +
            '<p id="status-werte" style="color:#0f0; text-align: left; font-size: 0.8em; font-family: monospace; min-height: 100px;"></p>' +
            '<button class="modell-btn" style="border-color:#f44; color:#f44;" onclick="window.startResetSequence()">SYSTEM RESET</button>' +
            '<button onclick="f_start()">Zurück</button>';
        document.getElementById('status-werte').innerHTML = statusCache;
    }

    // Eigenständiger Auslöser NUR für das Zahnrad-Icon (siehe backnav.js-Registrierung unten in
    // index.html) - f_einstellungen() selbst wird an 10 weiteren Stellen genutzt, um NACH einem
    // internen Vorgang (z.B. Passwort geändert) zur Einstellungs-Ansicht zurückzukehren. Würde
    // f_einstellungen() direkt als "öffnen"-Ziel registriert, würde JEDER dieser 10 Rücksprünge
    // fälschlich einen weiteren History-Eintrag anhäufen, statt einfach dieselbe Ansicht erneut
    // anzuzeigen - genau dasselbe Prinzip wie bei window.closeMissionsmenuUeberZurueck.
    window.openEinstellungenUeberIcon = function() {
        window.f_einstellungen();
    };

    window.f_einstellungen = function() {
        if (typeof triggerScan === 'function') triggerScan();

        const audio = document.getElementById('bg-music');
        const isMusikAn = (audio && !audio.paused);
        const isSoundAn = window.klickTonAktiv;

        const musikFarbe = isMusikAn ? '#0f8' : '#f44';
        const musikText = isMusikAn ? 'AN' : 'AUS';

        const soundFarbe = isSoundAn ? '#0f8' : '#f44';
        const soundText = isSoundAn ? 'AN' : 'AUS';

        const pushAn = !!window.pushZustand && window.pushZustand() === 'an';
        const pushFarbe = pushAn ? '#0f8' : '#f44';

        document.getElementById('content-body').innerHTML = `
            <h2>System-Einstellungen</h2>
            
            <div style="border: 1px solid rgba(0, 255, 204, 0.3); background: rgba(0, 255, 204, 0.05); padding: 15px; margin-bottom: 20px; border-radius: 4px;">
                <span style="color: #0f8; opacity: 0.8;">Aktiver Agent:</span> 
                <b style="color: #fff; text-shadow: 0 0 5px #fff; letter-spacing: 1px;">${window.escHtml(window.agentName) || "UNBEKANNT"}</b>
            </div>

            <button class="modell-btn" style="border-color: ${musikFarbe}; color: ${musikFarbe};" onclick="window.toggleMusik()">
                HINTERGRUNDMUSIK: ${musikText}
            </button>
            
            <button class="modell-btn" style="border-color: ${soundFarbe}; color: ${soundFarbe};" onclick="window.toggleKlick()">
                KLICKGERÄUSCHE: ${soundText}
            </button>

            <button id="push-schalter" class="modell-btn" style="border-color: ${pushFarbe}; color: ${pushFarbe};" onclick="window.oeffnePushFenster()">
                BENACHRICHTIGUNGEN: ${pushAn ? 'AN' : 'AUS'}
            </button>

            <button class="modell-btn" style="border-color: #0fc; color: #0fc;" onclick="window.oeffneHintergrund()">
                HINTERGRUND
            </button>

            <button class="modell-btn" style="border-color: #4488ff; color: #4488ff;" onclick="window.f_desc_choice()">
                SPIELBESCHREIBUNG
            </button>

            <button class="modell-btn" style="border-color: #c060ff; color: #c060ff;" onclick="window.open('datenschutz.html', '_blank')">
                DATENSCHUTZERKLÄRUNG
            </button>

            <button class="modell-btn" style="border-color: #c060ff; color: #c060ff;" onclick="window.f_kontakt()">
                KONTAKT
            </button>

            <button class="modell-btn" style="border-color: #ff8800; color: #ff8800; margin-top: 15px;" onclick="window.oeffneProfilFenster()">
                PROFIL
            </button>
            
            <hr style="border-color: rgba(0, 255, 204, 0.2); margin: 20px 0;">
            
            <button class="modell-btn" onclick="window.closeEinstellungenUeberZurueck()">ZURÜCK</button>
        `;
    };

    // Eigenständige "Schließen"-Funktion nur für die Zurück-Navigation (siehe backnav.js) -
    // ruft intern f_start() auf, ist aber selbst NICHT dasselbe wie f_start() (das an 27+
    // anderen Stellen für ganz andere Zwecke aufgerufen wird - siehe closeMissionsmenuUeberZurueck
    // weiter oben für dieselbe Überlegung).
    window.closeEinstellungenUeberZurueck = function() {
        window.f_start();
    };

    // --- Kontakt ---
    window.f_kontakt = function() {
        if (typeof triggerScan === 'function') triggerScan();
        document.getElementById('content-body').innerHTML = `
            <h3 style="color:#c060ff;">[ KONTAKT ]</h3>
            <div style="border: 1px solid rgba(192, 96, 255, 0.3); background: rgba(192, 96, 255, 0.05); padding: 20px; margin-bottom: 20px; border-radius: 4px; text-align:left; font-size: 0.9em; line-height: 2;">
                <div><span style="color:#c060ff; opacity:0.8;">E-Mail:</span> <a href="mailto:dueck.flux.zentrale@outlook.com" style="color:#0ff;">dueck.flux.zentrale@outlook.com</a></div>
                <div><span style="color:#c060ff; opacity:0.8;">Instagram:</span> <a href="https://www.instagram.com/dueck.flux.zeitreiseagentur" target="_blank" rel="noopener" style="color:#0ff;">@dueck.flux.zeitreiseagentur</a></div>
            </div>
            <button class="modell-btn" onclick="window.closeKontaktUeberZurueck()">ZURÜCK</button>
        `;
    };

    // Eigenständige "Schließen"-Funktion für Kontakt: Kontakt liegt EINE Ebene UNTER
    // Einstellungen (Terminal -> Einstellungen -> Kontakt) - "Zurück" muss deshalb zur
    // Einstellungen-ANSICHT zurückkehren, OHNE dabei selbst einen NEUEN History-Eintrag zu
    // erzeugen. Würde hier einfach window.f_einstellungen() aufgerufen, würde das die (durch
    // registerBackable) GEWRAPPTE Version treffen und fälschlich einen zusätzlichen Eintrag
    // pushen - deshalb wird bewusst die ungewrappte "_roh"-Variante genutzt (siehe backnav.js).
    window.closeKontaktUeberZurueck = function() {
        if (typeof window.f_einstellungen_roh === 'function') window.f_einstellungen_roh();
        else window.f_einstellungen();
    };

    // ---------- Fenster "Profil": Passwort, Abmelden, Löschen ----------
    let profilFenster = null;
    window.oeffneProfilFenster = function() {
        if (typeof triggerScan === 'function') triggerScan();
        if (!profilFenster) {
            profilFenster = document.createElement('div');
            profilFenster.className = 'top-level';
            profilFenster.id = 'profil-fenster';
            profilFenster.style.cssText = 'display:none; position:fixed; inset:0; z-index:70000; background:rgba(0,0,0,0.75); align-items:center; justify-content:center; padding:16px; box-sizing:border-box; font-family:Orbitron, monospace;';
            profilFenster.innerHTML = '<div style="width:100%; max-width:340px; max-height:100%; overflow:auto; background:rgba(11,14,20,0.98); border:1px solid #ff8800; border-radius:10px; box-shadow:0 0 25px rgba(255,136,0,0.25); padding:16px; text-align:center;">'
                + '<h3 style="margin:0 0 12px; color:#ff8800;">PROFIL</h3>'
                + '<button class="modell-btn" data-ziel="f_changePasswordStep1" style="border-color:#0af; color:#0af; margin:6px 0;">PASSWORT ÄNDERN</button>'
                + '<button class="modell-btn" data-ziel="f_logout_confirm" style="border-color:#ff8800; color:#ff8800; margin:6px 0;">AGENTEN ABMELDEN</button>'
                + '<button class="modell-btn" data-ziel="deleteAgentProfile" style="border-color:#f44; color:#f44; border-style:dashed; margin:18px 0 6px; font-size:0.7em;">PROFIL ENDGÜLTIG TERMINIEREN</button>'
                + '<button class="modell-btn" data-ziel="" style="margin:12px 0 0;">FERTIG</button></div>';
            profilFenster.addEventListener('click', (e) => {
                const b = e.target.closest('button');
                if (!b && e.target !== profilFenster) return;
                window.schliesseProfilFenster();
                if (b && b.dataset.ziel) window[b.dataset.ziel]();
            });
            document.body.appendChild(profilFenster);
        }
        profilFenster.style.display = 'flex';
    };
    window.schliesseProfilFenster = function() {
        if (profilFenster) profilFenster.style.display = 'none';
    };

    window.f_changePasswordStep1 = function() {
        if (typeof triggerScan === 'function') triggerScan();
        document.getElementById('content-body').innerHTML = `
            <h3 style="color:#0af;">[ PASSWORT ÄNDERN ]</h3>
            <input type="password" id="old-pass-confirm" placeholder="AKTUELLES PASSWORT..." style="width:80%; padding:10px; background:#000; border:1px solid #0af; color:#0af; margin-bottom:15px; outline:none; font-family:monospace; text-align:center;">
            <input type="password" id="new-pass-input" placeholder="NEUES PASSWORT (min. 6 Zeichen)..." style="width:80%; padding:10px; background:#000; border:1px solid #0af; color:#0af; margin-bottom:15px; outline:none; font-family:monospace; text-align:center;">
            <div id="change-error" style="color:#f44; font-size:0.8em; margin-bottom:10px; height:15px;"></div>
            <button class="modell-btn" style="border-color:#0af; color:#0af;" onclick="window.f_changePasswordConfirm()">ÄNDERN</button>
            <button class="modell-btn" onclick="window.f_einstellungen()">ABBRECHEN</button>
        `;
    };

    window.f_changePasswordConfirm = async function() {
        const oldPass = document.getElementById('old-pass-confirm').value;
        const newPass = document.getElementById('new-pass-input').value;
        const errDiv = document.getElementById('change-error');
        if (!oldPass || !newPass) { errDiv.innerText = "Bitte beide Felder ausfüllen."; return; }
        if (newPass.length < 6) { errDiv.innerText = "Neues Passwort zu kurz (min. 6 Zeichen)."; return; }

        try {
            const user = window.auth.currentUser;
            if (!user) { errDiv.innerText = "Keine aktive Sitzung."; return; }

            const cred = window.fbEmailAuthProvider.credential(user.email, oldPass);
            await window.fbReauthenticate(user, cred); // wirft bei falschem Passwort

            await window.fbUpdatePassword(user, newPass);

            errDiv.style.color = "#0f8";
            errDiv.innerText = "Passwort geändert!";
            setTimeout(() => window.f_einstellungen(), 1200);
        } catch (e) {
            errDiv.style.color = "#f44";
            errDiv.innerText = (e.code === 'auth/wrong-password' || e.code === 'auth/invalid-credential') ? "Aktuelles Passwort inkorrekt!" : "Fehler: " + (e.code || e.message);
        }
    };


/* ==== next block ==== */


    if (!document.getElementById('flux-chat-styles')) {
        const style = document.createElement('style');
        style.id = 'flux-chat-styles';
        style.innerHTML = `
            @keyframes nav-blink {
                0% { background: rgba(0, 255, 204, 0.1); border-color: #0f8; }
                50% { background: rgba(255, 68, 68, 0.4); border-color: #f44; box-shadow: 0 0 15px #f44; }
                100% { background: rgba(0, 255, 204, 0.1); border-color: #0f8; }
            }
            .chat-alert { animation: nav-blink 0.8s infinite !important; }
            body.vip-post #basis-nav-btn { animation: nav-blink 0.8s infinite !important; }
        `;
        document.head.appendChild(style);
    }

// Der komplette In-Terminal-Komm-Link (f_chat, openPrivateChat, sendMsg, deleteChat,
// renderRadarView, startRadarScan, startDirectFunk) wurde entfernt - Komm-Link läuft
// vollständig über die eigenständige Netzwerk-Seite (netzwerk.html/netzwerk-app.js), diese
// Funktionen hatten keinen einzigen verbliebenen Aufrufer mehr.

window.startGlobalNotification = function() {
    if (!window.agentName || !window.db) {
        setTimeout(window.startGlobalNotification, 2000);
        return;
    }
    const myName = window.agentSlug(window.agentName);
    const q = window.query(window.collection(window.db, "agenten_funk"), window.where("teilnehmer", "array-contains", myName));

    // Komm-Link ist jetzt Teil der eigenständigen Netzwerk-Seite (netzwerk.html) - der
    // "komm-link-btn" existiert im Hauptterminal nicht mehr. Der Netzwerk-Button im Dashboard
    // ("netzwerk-nav-btn") übernimmt jetzt genau dieselbe Puls-Funktion: orange, sobald
    // irgendwo eine ungelesene Nachricht, ein offenes Handelsangebot ODER eine offene
    // Mentoren-Anfrage wartet.
    let hasUnreadChat = false;
    let hasOpenTrade = false;
    let hasOpenMentorRequest = false;
    function updateNetzwerkPulse() {
        const navBtn = document.getElementById('netzwerk-nav-btn');
        if (!navBtn) return;
        if (hasUnreadChat || hasOpenTrade || hasOpenMentorRequest || (window.kontakt && window.kontakt.ungelesen())) navBtn.classList.add('status-warn-pulse');
        else navBtn.classList.remove('status-warn-pulse');
    }
    window.aktualisiereNetzPuls = updateNetzwerkPulse;

    if (window.globalChatListener) window.globalChatListener();
    let bekannteUngeleseneKanaele = new Set();
    let binAdmin = false;
    const chatStarten = () => { window.globalChatListener = window.onSnapshot(q, (snapshot) => {
        hasUnreadChat = false;
        let vipPost = false;
        const jetztUngelesen = new Set();
        snapshot.forEach((doc) => {
            const data = doc.data();
            if (data.ungelesen_fuer === myName) {
                // Antworten aus dem VIP-Raum stehen nicht im Komm-Link, sondern in der Basis.
                const imVipRaum = !!data.viaVip && !binAdmin;
                if (imVipRaum) vipPost = true; else hasUnreadChat = true;
                jetztUngelesen.add(doc.id);
                // Nur beim ÜBERGANG von gelesen -> ungelesen protokollieren, nicht bei jedem
                // erneuten Auslösen des Listeners für bereits bekannte ungelesene Nachrichten.
                if (!bekannteUngeleseneKanaele.has(doc.id)) {
                    const absender = (data.teilnehmer || []).find(n => n !== myName) || '?';
                    if (typeof window.logEreignis === 'function') window.logEreignis(absender + (imVipRaum ? ': Nachricht im VIP-Raum bekommen.' : ': Nachricht bekommen.'));
                }
            }
        });
        bekannteUngeleseneKanaele = jetztUngelesen;
        document.body.classList.toggle('vip-post', vipPost);
        updateNetzwerkPulse();
    }, (error) => console.error("Globaler Chat-Puls-Listener Fehler:", error)); };
    window.getDoc(window.doc(window.db, "agenten", myName))
        .then((snap) => { binAdmin = snap.exists() && !!snap.data().isAdmin; })
        .catch(() => {})
        .then(chatStarten);

    if (window.globalTradeListener) window.globalTradeListener();
    const qTrade = window.query(window.collection(window.db, "handelsangebote"), window.where("an", "==", myName), window.where("status", "==", "offen"));
    let bekannteAngebotIds = new Set();
    window.globalTradeListener = window.onSnapshot(qTrade, (snapshot) => {
        hasOpenTrade = !snapshot.empty;
        const jetzigeIds = new Set();
        snapshot.forEach((doc) => {
            jetzigeIds.add(doc.id);
            if (!bekannteAngebotIds.has(doc.id)) {
                const data = doc.data();
                if (typeof window.logEreignis === 'function') window.logEreignis('Handelsangebot von ' + data.von + ' bekommen.');
            }
        });
        bekannteAngebotIds = jetzigeIds;
        updateNetzwerkPulse();
    }, (error) => console.error("Globaler Handels-Puls-Listener Fehler:", error));

    if (window.globalMentorListener) window.globalMentorListener();
    const qMentor = window.query(window.collection(window.db, "mentorships"), window.where("menteeSlug", "==", myName), window.where("status", "==", "offen"));
    window.globalMentorListener = window.onSnapshot(qMentor, (snapshot) => {
        hasOpenMentorRequest = !snapshot.empty;
        updateNetzwerkPulse();
    }, (error) => console.error("Globaler Mentoren-Puls-Listener Fehler:", error));
};

    setTimeout(window.startGlobalNotification, 4000);
    // Radar-Ping, "zuletzt online" und Standort: siehe presence.js


/* ==== next block ==== */


    window.isAgentVerified = false;
    window.agentName = "";
    // Kommt jemand über einen Rekrutierungs-Link, merken wir uns den Namen für die Registrierung.
    const werberAusLink = new URLSearchParams(window.location.search).get('werber');
    if (werberAusLink) localStorage.setItem('flux_werber', werberAusLink.slice(0, 40));
    // Klickgeräusche: gleich ab dem ersten Tippen so, wie zuletzt auf diesem Gerät eingestellt.
    window.klickTonAktiv = localStorage.getItem('flux_sound_' + (localStorage.getItem('flux_last_agent') || '').toLowerCase()) !== 'false';
    window.playerXP = 0;
    window.playerLevel = 1;
    window.hs1200 = 0;
    window.hs3000 = 0;
    window.hs4400 = 0;
    window.playerCredits = 0;
    window.playerMateriezellen = 0;
    window.currentMissionType = 'normal';

    // Hinweis: 'flux_last_agent' wird NICHT mehr zur Verifizierung genutzt (das war eine
    // Sicherheitslücke - jeder konnte sich per DevTools als beliebiger Agent inkl. Admin ausgeben).
    // Es dient nur noch als reiner Komfort-Hinweis (z.B. Login-Feld vorausfüllen).
    window.lastKnownAgentHint = localStorage.getItem('flux_last_agent') || "";

    // Name, dessen Fortschritt wirklich geladen wurde. Vorher wird NICHT gespeichert, sonst
    // könnten nach einem Netzaussetzer Nullwerte die echten Credits und Level überschreiben.
    let fortschrittVon = '';
    let offeneXP = 0;
    let neuLadenTimer = null;
    // Solange das so ist, stehen Level und Highscores noch auf den Startwerten.
    window.fortschrittFehlt = () => !!window.agentName && fortschrittVon !== window.agentName;
    let wiederherstellungBeobachtet = false;
    // Ändert die Spielleitung Credits, Zellen oder das Level, während das Terminal offen ist, wird das übernommen.
    // Sonst schriebe das nächste Speichern den alten Wert wieder darüber.
    let adminVerbucht = {}, adminLvlAm = 0;
    function uebernimmAdminStand(profil) {
        let neu = false;
        [['credits', 'playerCredits'], ['materiezellen', 'playerMateriezellen']].forEach(([feld, name]) => {
            const summe = Number(profil.adminGabe && profil.adminGabe[feld]) || 0, dazu = summe - (adminVerbucht[feld] || 0);
            if (!dazu) return;
            adminVerbucht[feld] = summe;
            window[name] = Math.max(0, (window[name] || 0) + dazu);
            neu = true;
        });
        if ((profil.adminLvlAm || 0) > adminLvlAm) {
            adminLvlAm = profil.adminLvlAm;
            window.playerLevel = gespeichertesLevel = profil.lvl || 1;
            window.playerXP = profil.xp || 0;
            neu = true;
        }
        if (!neu) return;
        window.updateUI();
        window.saveProgress();
    }

    // Zuletzt gespeichertes Level. Die Datenbank lässt kein Level sinken und höchstens 3 auf einmal steigen.
    let gespeichertesLevel = 1;
    function levelNichtSinken() {
        if (window.playerLevel >= gespeichertesLevel) return;
        window.playerLevel = gespeichertesLevel;
        window.playerXP = 0;
        window.updateUI();
    }

    // Ein Flug wird gebündelt gespeichert statt nach jedem Block. "credits" ist, was seit dem letzten
    // Mal dazukam (nach einer Anomalie auch negativ). "mittendrin": App im Flug verlassen.
    window.speichereDuoRekord = function(feld, wert) {
        if (!window.agentName || fortschrittVon !== window.agentName) return;
        window.setDoc(window.doc(window.db, "agenten", window.agentSlug(window.agentName)), { [feld]: wert }, { merge: true })
            .catch(e => console.error('Duo-Rekord nicht gespeichert:', e));
    };

    window.speichereFlug = function(credits, mittendrin, zellen) {
        if (!window.agentName || fortschrittVon !== window.agentName) return;
        const ref = window.doc(window.db, "agenten", window.agentSlug(window.agentName));
        const schreibe = (daten) => window.setDoc(ref, daten, { merge: true }).catch(e => console.error('Flug nicht gespeichert:', e));
        const daten = { hs1200: window.hs1200, hs3000: window.hs3000, hs4400: window.hs4400 };
        window.playerCredits += credits;
        if (credits) daten.credits = window.increment(credits); // dazuzählen, nicht überschreiben
        if (zellen) {
            window.playerMateriezellen = (Number(window.playerMateriezellen) || 0) + zellen;
            daten.materiezellen = window.increment(zellen);
        }
        if (!mittendrin) levelNichtSinken();
        // Mitten im Flug bleibt ein neues Level offen: nach einer Anomalie ließe es sich nicht zurücknehmen.
        if (!mittendrin || window.playerLevel === gespeichertesLevel) {
            while (window.playerLevel > gespeichertesLevel + 3) { gespeichertesLevel += 3; schreibe({ lvl: gespeichertesLevel }); }
            gespeichertesLevel = window.playerLevel;
            daten.xp = window.playerXP;
            daten.lvl = window.playerLevel;
        }
        schreibe(daten);
    };

    // ---------- Flugberichte: liegen als Liste im Basis-Dokument des Agenten ----------
    const FLUGBERICHTE_MAX = 100;
    const zahlDe = (n) => (Number(n) || 0).toLocaleString('de-DE');
    const zeitDe = (t) => new Date(t).toLocaleString('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }) + ' Uhr';

    window.flugKarte = function(b) {
        return {
            titel: b.duo ? (b.hs ? 'NEUER DUO-REKORD' : 'DUO-FLUG') : (b.hs ? 'NEUER HIGHSCORE' : 'FLUG-BERICHT'),
            untertitel: b.modul + (b.duo ? ' · Zusammen mit ' + b.duo : ' · Flug durch den Zeitstrom'),
            icon: '🚀',
            boxLabel: 'BILANZ',
            faenge: { modus: /4400/.test(b.modul) ? 3 : (/3000/.test(b.modul) ? 2 : 1), schmuggler: Number(b.schmuggler) || 0, gold: Number(b.gold) || 0 },
            belohnungZeilen: b.duo ? [
                'Du: ' + zahlDe(b.score) + '  ·  ' + b.duo + ': ' + zahlDe(b.duoScore),
                'Portale durchquert: ' + zahlDe(b.portale),
                'Credits: ' + zahlDe(b.credits) + '  ·  XP: ' + zahlDe(b.xp) + (b.zellen ? '  ·  Materiezellen: ' + zahlDe(b.zellen) : '')
            ].concat(b.rettungen || b.gerettet ? [[b.rettungen ? 'Partner gerettet: ' + b.rettungen + ' ×' : '', b.gerettet ? 'Selbst gerettet: ' + b.gerettet + ' ×' : ''].filter(Boolean).join('  ·  ')] : [])
            : ['Score: ' + zahlDe(b.score), 'Portale durchquert: ' + zahlDe(b.portale), 'Credits erhalten: ' + zahlDe(b.credits), 'XP erhalten: ' + zahlDe(b.xp)].concat(b.zellen ? ['Materiezellen erhalten: ' + zahlDe(b.zellen)] : []),
            ortText: 'Im Zeitstrom',
            teilText: 'Mein Flug in Dück & Flux Zeitreise-Agentur: ' + zahlDe(b.score) + ' Punkte. Schaffst du mehr?',
            zeitpunkt: b.t,
            dateiname: 'flug-bericht-' + b.t
        };
    };

    window.speichereFlugbericht = async function(bericht) {
        if (!window.agentName || !window.arrayUnion) return;
        try {
            const ref = window.doc(window.db, 'Agent - Base', window.agentSlug(window.agentName));
            await window.setDoc(ref, { flugberichte: window.arrayUnion(bericht) }, { merge: true });
            // Nur die neuesten behalten, damit das Dokument nicht unbegrenzt wächst.
            const snap = await (window.getDocFromServer || window.getDoc)(ref);
            const alle = (snap.exists() && snap.data().flugberichte) || [];
            if (alle.length > FLUGBERICHTE_MAX) await window.setDoc(ref, { flugberichte: alle.slice(-FLUGBERICHTE_MAX) }, { merge: true });
        } catch (e) {
            console.error('Flugbericht nicht gespeichert:', e);
        }
    };

    window.zeigeFlugberichte = async function(container) {
        const meldung = (text, farbe) => { container.innerHTML = `<div style="color:${farbe || '#0f8'}; padding:20px;">[ FLUGBERICHTE ]<br>&gt; ${text}</div>`; };
        meldung('Lade Berichte...');
        for (let i = 0; i < 15 && (!window.db || !window.agentName); i++) await new Promise(r => setTimeout(r, 200));
        if (!window.db || !window.agentName) return meldung('Nicht angemeldet.', '#f44');
        let alle;
        try {
            const snap = await window.getDoc(window.doc(window.db, 'Agent - Base', window.agentSlug(window.agentName)));
            alle = ((snap.exists() && snap.data().flugberichte) || []).slice(-FLUGBERICHTE_MAX).reverse();
        } catch (e) {
            console.error('Flugberichte nicht geladen:', e);
            return meldung('Berichte konnten nicht geladen werden. Bitte erneut versuchen.', '#f44');
        }
        if (!alle.length) return meldung('Noch keine Flüge aufgezeichnet.');
        container.innerHTML = '<div id="flugberichte-liste" style="color:#0f8; padding:15px; text-align:left; max-height:70vh; overflow-y:auto;">[ FLUGBERICHTE ]<br><br></div>';
        const liste = document.getElementById('flugberichte-liste');
        alle.forEach(b => {
            const eintrag = document.createElement('div');
            eintrag.style.cssText = 'border:1px solid rgba(0,255,204,0.25); border-radius:4px; padding:10px; margin-bottom:8px; font-size:0.8em; line-height:1.6;';
            eintrag.innerHTML = `<div style="color:#ffcc00; font-weight:bold;">${window.escHtml(b.modul)}${b.hs ? ' · NEUER HIGHSCORE' : ''}</div>
                <div>${zeitDe(b.t)}${b.duo ? ' · <span style="color:#d8b4fe;">Duo mit ' + window.escHtml(b.duo) + '</span>' : ''}</div>
                <div style="opacity:0.8;">Score ${zahlDe(b.score)} · Portale ${zahlDe(b.portale)}<br>Credits ${zahlDe(b.credits)} · XP ${zahlDe(b.xp)}${b.zellen ? ' · Materiezellen ' + zahlDe(b.zellen) : ''}${b.schmuggler ? '<br><span style="color:#c084fc;">Schmuggler gefasst: ' + zahlDe(b.schmuggler) + '</span>' : ''}${b.gold ? '<br><span style="color:#ffd700;">Goldflieger gefasst: ' + zahlDe(b.gold) + '</span>' : ''}<br>${window.escHtml(b.ende || '')}</div>`;
            const knopf = document.createElement('button');
            knopf.textContent = '📤 Karte öffnen';
            knopf.style.cssText = 'margin-top:6px; background:none; border:1px solid #0ff; color:#0ff; padding:8px 12px; font-size:0.95em; border-radius:3px; cursor:pointer;';
            knopf.onclick = () => { if (window.zeigeShareKarte) window.zeigeShareKarte(window.flugKarte(b)); };
            eintrag.appendChild(knopf);
            liste.appendChild(eintrag);
        });
    };

    window.saveProgress = async function() {
        if (!window.agentName || window.agentName === "") return;
        if (fortschrittVon !== window.agentName) return;
        
        const uploadIcon = document.getElementById('upload-indicator');
        if(uploadIcon) uploadIcon.style.display = 'block';

        // Aktivitäts-Tage der letzten 10 Tage mitführen (Grundlage für den Allianz-
        // Nachfolge-Algorithmus, siehe netzwerk.js) - heutiges Datum ergänzen, alles älter als
        // 10 Tage verwerfen. Zusätzlich: ein täglicher Verlaufs-Snapshot (Credits/Level) der
        // letzten 14 Tage - Grundlage für die Saison-Rangliste (netzwerk.js), da ohne
        // Server-Cron-Job kein "harter" Wochenreset möglich ist. Stattdessen wird der
        // Fortschritt gegenüber dem ältesten verfügbaren Snapshot verglichen.
        let activeDays = [];
        let dailyHistory = [];
        let verlaufGelesen = false;
        try {
            if (window.db && window.getDoc) {
                const existingSnap = await window.getDoc(window.doc(window.db, "agenten", window.agentSlug(window.agentName)));
                verlaufGelesen = true;
                if (existingSnap.exists()) {
                    const ex = existingSnap.data();
                    if (Array.isArray(ex.activeDays)) activeDays = ex.activeDays;
                    if (Array.isArray(ex.dailyHistory)) dailyHistory = ex.dailyHistory;
                }
            }
        } catch (e) {}
        const todayIso = new Date().toISOString().slice(0, 10);
        if (!activeDays.includes(todayIso)) activeDays.push(todayIso);
        const tenDaysAgoTs = Date.now() - 10 * 86400000;
        activeDays = activeDays.filter(iso => new Date(iso + 'T00:00:00').getTime() >= tenDaysAgoTs);

        if (!dailyHistory.some(h => h.date === todayIso)) {
            dailyHistory.push({ date: todayIso, credits: window.playerCredits, lvl: window.playerLevel });
        }
        const fourteenDaysAgoTs = Date.now() - 14 * 86400000;
        dailyHistory = dailyHistory.filter(h => new Date(h.date + 'T00:00:00').getTime() >= fourteenDaysAgoTs);

        levelNichtSinken();
        const data = { 
            xp: window.playerXP, 
            lvl: window.playerLevel, 
            hs1200: window.hs1200, 
            hs3000: window.hs3000, 
            hs4400: window.hs4400,
            credits: window.playerCredits,
            materiezellen: window.playerMateriezellen,
            music: localStorage.getItem('flux_music_' + window.agentName.toLowerCase()) === 'true',
            sound: window.klickTonAktiv,
            lastSeen: new Date().toLocaleString('de-DE'),
            lastSeenTs: Date.now(),
            dailyHistory: dailyHistory,
            activeDays: activeDays
        };
        
        // Ließ sich der Verlauf nicht lesen, bleibt er in der Cloud unangetastet.
        if (!verlaufGelesen) { delete data.activeDays; delete data.dailyHistory; }

        localStorage.setItem('flux_agent_' + window.agentName.toLowerCase(), JSON.stringify(data));
        localStorage.setItem('flux_last_agent', window.agentName);

        if (window.db && window.setDoc) {
            try {
                const agentRef = window.doc(window.db, "agenten", window.agentSlug(window.agentName));
                gespeichertesLevel = data.lvl;
                await window.setDoc(agentRef, data, { merge: true });
            } catch (e) {
                console.error("Cloud-Fehler:", e);
            }
        }
        setTimeout(() => { if(uploadIcon) uploadIcon.style.display = 'none'; }, 1000);
    };

    window.loadProgress = async function() {
        if (!window.agentName || window.agentName === "") return;
        if (!window.db) { setTimeout(window.loadProgress, 200); return; }

        try {
            const agentRef = window.doc(window.db, "agenten", window.agentSlug(window.agentName));
            // Nur vom Server: ein unvollständig gelesenes Profil würde als Nullstand gespeichert.
            const docSnap = await (window.getDocFromServer || window.getDoc)(agentRef);
            
            if (docSnap.exists()) {
                const data = docSnap.data();
                if (['credits', 'lvl', 'xp', 'registered'].every(feld => data[feld] === undefined)) throw new Error('Profil unvollständig gelesen');
                window.playerXP = data.xp || 0;
                window.playerLevel = data.lvl || 1;
                gespeichertesLevel = window.playerLevel;
                window.hs1200 = data.hs1200 || 0;
                window.hs3000 = data.hs3000 || 0;
                window.hs4400 = data.hs4400 || 0;
                window.hsDuo1200 = data.hsDuo1200 || 0;
                window.hsDuo3000 = data.hsDuo3000 || 0;
                window.hsDuo4400 = data.hsDuo4400 || 0;
                window.playerCredits = data.credits || 0;
                // Abwärtskompatibel: alte Dokumente hatten das Feld "materialzellen" (Tippfehler).
                window.playerMateriezellen = (data.materiezellen !== undefined) ? data.materiezellen : (data.materialzellen || 0);
                window.levelBelohnungen = data.levelBelohnungen || []; // schon abgeholte (levelboost.js)
                
                // Die Einstellung dieses Geräts geht vor; der Server zählt nur auf einem neuen Gerät.
                const tonSchluessel = 'flux_sound_' + window.agentName.toLowerCase();
                const tonGemerkt = localStorage.getItem(tonSchluessel);
                window.klickTonAktiv = tonGemerkt !== null ? tonGemerkt !== 'false' : data.sound !== false;
                localStorage.setItem(tonSchluessel, window.klickTonAktiv);
                const musikSchluessel = 'flux_music_' + window.agentName.toLowerCase();
                const musikGemerkt = localStorage.getItem(musikSchluessel);
                const musikAn = musikGemerkt !== null ? musikGemerkt === 'true' : !!data.music;
                localStorage.setItem(musikSchluessel, musikAn);
                
                const bgMusic = document.getElementById('bg-music');
                if (bgMusic) {
                    if (musikAn) bgMusic.play().catch(e => {});
                    else bgMusic.pause();
                }
            }
            fortschrittVon = window.agentName;
            const profil = docSnap.exists() ? docSnap.data() : {};
            adminVerbucht = Object.assign({}, profil.adminGabe);
            adminLvlAm = profil.adminLvlAm || 0;
            if (!wiederherstellungBeobachtet && window.onSnapshot) {
                const beobachtet = window.agentSlug(window.agentName);
                wiederherstellungBeobachtet = true;
                const marke = (docSnap.exists() && docSnap.data().wiederhergestelltAm) || 0;
                window.onSnapshot(agentRef, (s) => {
                    if (s.exists() && (s.data().wiederhergestelltAm || 0) > marke) { fortschrittVon = ''; window.location.reload(); }
                    else if (s.exists() && fortschrittVon && window.agentSlug(fortschrittVon) === beobachtet) uebernimmAdminStand(s.data());
                });
            }
            if (offeneXP) { const xp = offeneXP; offeneXP = 0; window.updateXP(xp); }
        } catch (e) {
            console.error("Cloud-Ladefehler:", e);
            if (!neuLadenTimer) {
                neuLadenTimer = setTimeout(() => { neuLadenTimer = null; window.loadProgress(); }, 5000);
            }
        }
        window.updateUI();
    };

    // adminDeleteProfile entfernt - unerreichbar, da admin.html eine komplett eigenständige
    // Seite ist, die app.js nie lädt.

    window.updateXP = function(val, ohneSpeichern) {
        // Noch nicht geladen: merken und nach dem Laden gutschreiben.
        if (window.agentName && fortschrittVon !== window.agentName) { offeneXP += val; return; }
        // Quanten-Labor-Bonus gilt nur für tatsächliche Belohnungen (val > 0), nicht für
        // XP-Abzüge/Strafen - sonst würden Strafen durch denselben Faktor verschlimmert.
        if (val > 0 && window.passiveRoomEffects && window.passiveRoomEffects.quantenLabor > 0) {
            const pct = scaledQuantenLaborBonusPct(window.passiveRoomEffects.quantenLabor);
            val = val * (1 + pct / 100);
        }
        window.playerXP += val;
        while (window.playerXP >= 100) { window.playerLevel++; window.playerXP -= 100; }
        while (window.playerXP < 0) {
            if (window.playerLevel > 1) { window.playerLevel--; window.playerXP += 100; }
            else { window.playerXP = 0; break; }
        }
        window.updateUI();
        if (!ohneSpeichern) window.saveProgress();
    };

    window.updateUI = function() {
        const xpV = document.getElementById('xp-val'), lvlV = document.getElementById('lvl-val'), xpF = document.getElementById('xp-bar-fill');  
        // Angezeigt wird nur die abgerundete Ganzzahl (z.B. 99 statt 99.98) - der echte,
        // exakte Kommawert bleibt im Hintergrund bestehen und bestimmt weiterhin sowohl den
        // Levelaufstieg als auch die tatsächliche Füllbreite der Leiste.
        if (xpV) xpV.innerText = Math.floor(window.playerXP);
        if (lvlV) lvlV.innerText = window.playerLevel;
        if (xpF) xpF.style.width = window.playerXP + "%";
    };
  
    window.toggleMusik = function() {
        const audio = document.getElementById('bg-music');
        const panel = document.getElementById('audio-control-panel');
        if (!audio) return;

        let musicState = audio.paused; 
        
        window.saveAudioSettings(musicState, window.klickTonAktiv);

        if (musicState) {
            audio.volume = 0.4;
            audio.play().catch(e => {});
            if(panel) { panel.innerText = "🎵 AUDIO: AN"; panel.style.color = "#0f8"; panel.style.borderColor = "#0f8"; }
        } else {
            audio.pause();
            if(panel) { panel.innerText = "🎵 AUDIO: AUS"; panel.style.color = "#f44"; panel.style.borderColor = "#f44"; }
        }
        
        window.f_einstellungen(); 
    };

    // Derselbe Ladebildschirm wie in base.html: steht ab dem Antippen, bis die Basis fertig ist.
    window.oeffneBasis = function() {
        if (document.getElementById('basis-lade-sperre')) return;
        const sperre = document.createElement('div');
        sperre.id = 'basis-lade-sperre';
        sperre.className = 'top-level'; // sonst blendet style.css es aus
        sperre.style.cssText = 'position:fixed; inset:0; z-index:100000; background:#000; color:#0f8; display:flex; flex-direction:column; align-items:center; justify-content:center; gap:16px; padding:28px; text-align:center; font-family:monospace; line-height:1.6;';
        const text = document.createElement('div');
        text.textContent = 'Basis wird geladen …';
        const zurueck = document.createElement('button');
        zurueck.textContent = 'ZURÜCK ZUM TERMINAL';
        zurueck.style.cssText = 'background:none; color:#888; border:1px solid #555; border-radius:4px; padding:12px 22px; font-family:inherit; cursor:pointer;';
        zurueck.onclick = () => { window.stop(); sperre.remove(); };
        sperre.append(text, zurueck);
        document.body.appendChild(sperre);
        // Erst wechseln, wenn der Ladebildschirm wirklich zu sehen ist. Sonst hält der Browser
        // beim Seitenwechsel noch das alte Bild ohne ihn fest.
        let losgegangen = false;
        const los = () => {
            if (losgegangen || !sperre.isConnected) return;
            losgegangen = true;
            window.location.href = 'base.html?v=20270102zzb'; // gleiche Nummer wie das Terminal, sonst käme eine alte Seite aus dem Zwischenspeicher
        };
        requestAnimationFrame(() => requestAnimationFrame(los));
        setTimeout(los, 400);
    };
    // Kommt man mit "Zurück" wieder ins Terminal, darf der Ladebildschirm nicht mehr dastehen.
    window.addEventListener('pageshow', () => { const s = document.getElementById('basis-lade-sperre'); if (s) s.remove(); });

    window.toggleKlick = function() {
        window.klickTonAktiv = !window.klickTonAktiv;

        let savedMusic = localStorage.getItem('flux_music_' + window.agentName.toLowerCase()) === 'true';
        window.saveAudioSettings(savedMusic, window.klickTonAktiv);
        window.f_einstellungen();
    };

    // Benachrichtigungen an/aus (je Gerät). Klappt das Einschalten nicht, erscheint gleich die Anleitung.
    // ---------- Fenster "Benachrichtigungen": oben alles an oder aus, darunter jede Art einzeln ----------
    const PUSH_ARTEN = [
        ['nachricht', 'NACHRICHTEN IM NETZWERK'],
        ['dual', 'DUAL-MISSION-EINLADUNGEN'],
        ['anomalie', 'TÄGLICHE ZEITANOMALIE'],
        ['agent', 'AGENT FERTIG (BASIS)'],
        ['meldung', 'NEUE MELDUNGEN (ADMIN)']
    ];
    let pushFenster = null, pushWahl = null, pushLaeuft = false, pushHinweis = '';

    const pushKnopf = (marke, text, an, gesperrt) => '<button class="modell-btn" ' + marke + ' style="margin:6px 0; border-color:' + (an ? '#0f8' : '#f44')
        + '; color:' + (an ? '#0f8' : '#f44') + ';' + (gesperrt ? ' opacity:0.35;' : '') + '"' + (gesperrt ? ' disabled' : '') + '>' + text + '</button>';

    function fuellePushFenster() {
        const zustand = window.pushZustand ? window.pushZustand() : 'geht-nicht';
        const an = zustand === 'an';
        const warum = {
            erlaubnis: 'Noch nicht erlaubt. Tippe oben und dann auf „Zulassen“.',
            blockiert: 'Dein Gerät blockiert sie. Das „?“ zeigt, wie du sie erlaubst.',
            fehler: 'Die Anmeldung hat nicht geklappt. Das „?“ hilft weiter.',
            'geht-nicht': 'So wie das Spiel gerade geöffnet ist, geht das nicht. Das „?“ hilft weiter.'
        }[zustand] || 'Schalte oben ein, um einzeln zu wählen.';
        const arten = PUSH_ARTEN.filter(([art]) => art !== 'meldung' || (pushWahl && pushWahl.admin));
        pushFenster.firstElementChild.innerHTML = '<h3 style="margin:0 0 12px; color:#0af;">BENACHRICHTIGUNGEN</h3>'
            + '<div style="display:flex; gap:8px; align-items:center;"><div style="flex:1; min-width:0;">'
            + pushKnopf('data-alle', pushLaeuft ? '…' : 'BENACHRICHTIGUNGEN: ' + (an ? 'AN' : 'AUS'), an, pushLaeuft) + '</div>'
            // Hilfe nur, solange nichts ankommt.
            + (an || pushLaeuft ? '' : '<button data-hilfe aria-label="Hilfe zu Benachrichtigungen" style="flex:none; width:38px; height:38px; padding:0; border-radius:50%; border:1px solid #0af; background:#000; color:#0af; font-size:1em; cursor:pointer;">?</button>')
            + '</div>'
            + '<div style="margin:14px 0 4px; border-top:1px solid rgba(0,170,255,0.3); padding-top:10px; font-family:monospace; font-size:0.8em; color:#aaa;">Was soll dich erreichen?</div>'
            + arten.map(([art, name]) => {
                const artAn = !(pushWahl && pushWahl.aus[art]);
                return pushKnopf('data-art="' + art + '"', name + ': ' + (artAn ? 'AN' : 'AUS'), artAn, !an || !pushWahl);
            }).join('')
            + '<div style="margin-top:8px; font-family:monospace; font-size:0.7em; color:' + (pushHinweis ? '#ffcc00' : '#888') + ';">'
            + (pushHinweis || (an ? 'Der obere Schalter gilt für dieses Gerät, die Auswahl für dein Konto.' : warum)) + '</div>'
            + '<button class="modell-btn" data-fertig style="margin:12px 0 0;">FERTIG</button>';
    }

    async function schalteAlle() {
        if (!window.pushSchalten) { window.schliessePushFenster(); return window.f_pushHilfe('geht-nicht'); }
        const warAn = window.pushZustand() === 'an';
        const arbeit = window.pushSchalten(!warAn); // ohne Wartepunkt davor, sonst keine Erlaubnis-Frage
        pushLaeuft = true; pushHinweis = ''; fuellePushFenster();
        let ergebnis = 'fehler';
        try { ergebnis = await arbeit; } catch (e) { console.error(e); }
        pushLaeuft = false;
        if (pushFenster.style.display === 'none') return; // Fenster wurde inzwischen geschlossen
        if (ergebnis !== 'an' && ergebnis !== 'aus') { window.schliessePushFenster(); return window.f_pushHilfe(ergebnis); }
        fuellePushFenster();
        const knopf = document.getElementById('push-schalter'); // in den Einstellungen dahinter
        if (knopf) {
            knopf.innerText = 'BENACHRICHTIGUNGEN: ' + (ergebnis === 'an' ? 'AN' : 'AUS');
            knopf.style.color = knopf.style.borderColor = ergebnis === 'an' ? '#0f8' : '#f44';
        }
    }

    async function schalteArt(art) {
        const warAn = !pushWahl.aus[art];
        pushWahl.aus[art] = warAn;
        pushHinweis = '';
        fuellePushFenster();
        try {
            await window.pushArtSchalten(art, !warAn);
        } catch (e) {
            console.error('Benachrichtigungs-Wahl nicht gespeichert:', e);
            pushWahl.aus[art] = !warAn;
            pushHinweis = 'Nicht gespeichert. Prüfe deine Internetverbindung.';
            fuellePushFenster();
        }
    }

    window.oeffnePushFenster = function() {
        if (typeof triggerScan === 'function') triggerScan();
        if (!pushFenster) {
            pushFenster = document.createElement('div');
            pushFenster.className = 'top-level';
            pushFenster.id = 'push-fenster';
            pushFenster.style.cssText = 'display:none; position:fixed; inset:0; z-index:70000; background:rgba(0,0,0,0.75); align-items:center; justify-content:center; padding:16px; box-sizing:border-box; font-family:Orbitron, monospace;';
            pushFenster.innerHTML = '<div style="width:100%; max-width:340px; max-height:100%; overflow:auto; background:rgba(11,14,20,0.98); border:1px solid #0af; border-radius:10px; box-shadow:0 0 25px rgba(0,170,255,0.3); padding:16px; text-align:center;"></div>';
            pushFenster.addEventListener('click', (e) => {
                const b = e.target.closest('button');
                if (e.target === pushFenster || (b && 'fertig' in b.dataset)) return window.schliessePushFenster();
                if (!b) return;
                if ('hilfe' in b.dataset) {
                    const grund = window.pushZustand ? window.pushZustand() : 'geht-nicht';
                    window.schliessePushFenster();
                    window.f_pushHilfe(grund === 'aus' ? undefined : grund);
                }
                else if ('alle' in b.dataset) schalteAlle();
                else if (b.dataset.art) schalteArt(b.dataset.art);
            });
            document.body.appendChild(pushFenster);
        }
        pushWahl = null; pushHinweis = ''; pushLaeuft = false;
        fuellePushFenster();
        pushFenster.style.display = 'flex';
        if (window.pushArtenLaden) {
            window.pushArtenLaden().then((w) => { pushWahl = w; fuellePushFenster(); })
                .catch((e) => { console.error(e); pushHinweis = 'Deine Auswahl konnte nicht geladen werden.'; fuellePushFenster(); });
        }
    };
    window.schliessePushFenster = function() {
        if (pushFenster) pushFenster.style.display = 'none';
    };

    window.f_pushHilfe = function(grund) {
        if (typeof triggerScan === 'function') triggerScan();
        const meldung = {
            blockiert: 'Dein Gerät blockiert die Benachrichtigungen. So erlaubst du sie:',
            erlaubnis: 'Noch nicht erlaubt. Tippe unter „Benachrichtigungen“ auf den oberen Schalter und dann auf „Zulassen“. Kommt keine Frage, hilft das hier:',
            fehler: 'Die Anmeldung hat nicht geklappt. Prüfe deine Internetverbindung und tippe unter „Benachrichtigungen“ nochmal auf den oberen Schalter.',
            'geht-nicht': 'So wie das Spiel gerade geöffnet ist, gehen keine Benachrichtigungen. Das hier hilft:',
            spaeter: 'Ausgeschaltet. Ohne Verbindung hat der Server das noch nicht erfahren, das wird beim nächsten Start nachgeholt.'
        }[grund];
        const liste = (punkte) => '<ol style="padding-left:20px; margin:8px 0;">' + punkte.map(p => '<li style="margin-bottom:8px;">' + p + '</li>').join('') + '</ol>';
        let anleitung;
        if (/iPhone|iPad|iPod/.test(navigator.userAgent)) {
            anleitung = '<b>iPhone / iPad</b>' + liste([
                'Das Spiel in Safari öffnen, auf <b>Teilen</b> tippen und <b>Zum Home-Bildschirm</b> wählen.',
                'Das Spiel über das neue Symbol öffnen und anmelden.',
                'Unter <b>Benachrichtigungen</b> den oberen Schalter auf <b>AN</b> stellen und <b>Erlauben</b> antippen.',
                'Schon einmal abgelehnt? iPhone-Einstellungen → <b>Mitteilungen</b> → Dück &amp; Flux → erlauben.'
            ]);
        } else if (/Android/.test(navigator.userAgent)) {
            anleitung = '<b>Android (App)</b>' + liste([
                'Handy-Einstellungen → <b>Apps</b> → Dück &amp; Flux → <b>Benachrichtigungen</b> einschalten.',
                'Handy-Einstellungen → <b>Apps</b> → <b>Chrome</b> → <b>Beenden erzwingen</b>. Dabei wird nichts gelöscht. Ohne diesen Schritt merkt das Spiel die neue Erlaubnis oft nicht.',
                'Das Spiel neu öffnen und unter <b>Benachrichtigungen</b> den oberen Schalter auf <b>AN</b> stellen.'
            ]) + '<b>Du spielst im Browser statt in der App?</b><p style="margin:6px 0 12px;">Auf das Symbol links neben der Adresse tippen → <b>Berechtigungen</b> → <b>Benachrichtigungen</b> zulassen, dann die Seite neu laden.</p>' +
               '<b>Kommen sie spät oder gar nicht?</b><p style="margin:6px 0 12px;">Handy neu starten, Akku-Sparmodus und „Nicht stören“ prüfen.</p>';
        } else {
            anleitung = '<b>Computer</b>' + liste([
                'Auf das Symbol links neben der Adresse klicken → <b>Benachrichtigungen</b> zulassen.',
                'Die Seite neu laden und unter <b>Benachrichtigungen</b> den oberen Schalter auf <b>AN</b> stellen.'
            ]);
        }
        document.getElementById('content-body').innerHTML =
            '<h3 style="color:#0af;">[ BENACHRICHTIGUNGEN ]</h3>' +
            '<div style="text-align:left; font-size:0.8em; line-height:1.5; border:1px solid rgba(0,170,255,0.4); border-radius:6px; padding:12px;">' +
            (meldung ? '<p style="color:#ffcc00; margin-top:0;">' + meldung + '</p>' : '') +
            anleitung +
            '<p style="opacity:0.7; margin-bottom:0;">Der Schalter gilt für dieses Gerät. Benachrichtigungen bekommt je Konto nur ein Gerät: das, auf dem du das Spiel zuletzt geöffnet hast.</p></div>' +
            '<button class="modell-btn" onclick="window.f_einstellungen()">ZURÜCK</button>';
    };

    window.saveAudioSettings = function(musicState, soundState) {
        localStorage.setItem('flux_music_' + window.agentName.toLowerCase(), musicState);
        localStorage.setItem('flux_sound_' + window.agentName.toLowerCase(), soundState);
        window.saveProgress();
    };

    window.loadAudioSettings = function() {
        if(!window.agentName) return;
        let isMusicOn = localStorage.getItem('flux_music_' + window.agentName.toLowerCase()) === 'true';
        let isSoundOn = localStorage.getItem('flux_sound_' + window.agentName.toLowerCase()) !== 'false'; 

        window.klickTonAktiv = isSoundOn; 
        const bgMusic = document.getElementById('bg-music');
        if (bgMusic) {
            bgMusic.volume = 0.4;
            if (isMusicOn) {
                const startMusic = () => {
                    if (localStorage.getItem('flux_music_' + window.agentName.toLowerCase()) === 'true') {
                        bgMusic.play().catch(e => {});
                    }
                    document.removeEventListener('click', startMusic);
                };
                document.addEventListener('click', startMusic);
            } else { bgMusic.pause(); }
        }
    };

    window.f_logout_confirm = function() {
        if (typeof triggerScan === 'function') triggerScan();
        document.getElementById('content-body').innerHTML = `
            <h3>Sicherheitsabfrage</h3>
            <p style="color: #ff8800; font-size: 0.9em; margin-bottom: 20px;">Soll die aktuelle Agenten-Sitzung wirklich beendet werden?</p>
            <button class="modell-btn" style="background: rgba(255, 136, 0, 0.1); border-color: #ff8800; color: #ff8800;" onclick="window.f_logout_execute()">JA, ABMELDEN</button>
            <button class="modell-btn" onclick="window.f_einstellungen()">ABBRECHEN</button>
        `;
    };

    window.f_logout_execute = async function() {
        localStorage.removeItem('flux_last_agent');
        if (window.pushAbmelden) await window.pushAbmelden(); // vor dem Abmelden, sonst fehlt das Schreibrecht
        try { if (window.auth) await window.fbSignOut(window.auth); } catch(e) {}
        window.isAgentVerified = false;
        window.agentName = "";
        location.reload(); 
    };

    setTimeout(window.loadAudioSettings, 500);


/* ==== next block ==== */


(function() {
    const overlay = document.createElement('div');
    overlay.id = 'mission-overlay'; overlay.classList.add('top-level'); 
    overlay.style.cssText = "position:fixed; top:0; left:0; width:100%; height:100%; background:#000; color:#0f8; z-index:10001; display:none; flex-direction:column; justify-content:center; align-items:center; padding:20px; font-family:monospace; text-align:center; box-sizing:border-box;";
    document.body.appendChild(overlay);

    let mStartTime;
    // missionHistory (leere, nie befüllte lokale Variable) entfernt - der 'log'-Befehl nutzt
    // jetzt die echte, in Firestore geführte Missions-Historie (siehe unten).

    function missionSpeak(text) {
        window.speechSynthesis.cancel();
        const msg = new SpeechSynthesisUtterance(text);
        msg.lang = 'de-DE'; msg.pitch = 0.8;
        window.speechSynthesis.speak(msg);
    }

    function startResetSequence(isEMP = false) {
        if (window.logEreignis) window.logEreignis('System-Reset durchgeführt.');
        crashSequenceActive = true;
        stopCoherenceTicker();

        const rbLayer = document.getElementById('reboot-layer');
        const rbBar = document.getElementById('reboot-bar-container');
        const rbFill = document.getElementById('reboot-bar-fill');
        const rbStatus = document.getElementById('reboot-status');
        const rbHeader = document.getElementById('reboot-header');

        if (currentSystemStatus === "WARNUNG" || currentSystemStatus === "INSTABIL") {
            currentSystemStatus = "STABIL"; // nur einmal gutschreiben
            localStorage.removeItem('flux_warnung');
            // Per Befehl ausgelöste Warnungen bringen keine XP.
            if (typeof updateXP === 'function' && !localStorage.getItem('flux_warnung_ohne_xp')) updateXP(50);
        }

        rbLayer.style.display = 'flex';
        rbBar.style.display = 'block';
        rbStatus.style.display = 'block';
        rbStatus.style.color = "#f44";
        rbFill.style.transition = "none";
        rbFill.style.width = "100%";
        
        const shutdownSteps = [
            { text: "Beende Chrono-Prozesse...", w: "85%", t: 500 },
            { text: "Deaktiviere Zeit-Relais...", w: "65%", t: 1500 },
            { text: "Sichere Agenten-Logbuch...", w: "40%", t: 2800 },
            { text: "Fahre Hardware-Kern herunter...", w: "15%", t: 4200 },
            { text: "SYSTEM OFFLINE.", w: "0%", t: 5500 }
        ];

        shutdownSteps.forEach(step => {
            setTimeout(() => {
                rbFill.style.transition = "width 1.3s ease-in-out";
                rbStatus.innerText = step.text;
                rbFill.style.width = step.w;
            }, step.t);
        });

        setTimeout(() => {
            rbBar.style.display = 'none'; rbStatus.style.display = 'none'; rbHeader.style.display = 'none';
        }, 7200);

        setTimeout(() => {
            rbHeader.style.display = 'block'; rbHeader.innerText = "[ SYSTEM REBOOT ]";
            rbBar.style.display = 'block'; rbStatus.style.display = 'block'; rbStatus.style.color = "#0f8";
            rbFill.style.width = "0%";
            
            const bootSteps = [
                { text: "Initialisiere BIOS V5.2...", w: "20%", t: 0 },
                { text: "Fuchs Generator wird geladen...", w: "40%", t: 1500, glitch: true },
                { text: "Fuchs Generator: Energie-Synchronisation...", w: "40%", t: 3500, glitch: true }, 
                { text: "Spannung stabilisiert. Lade Chrono-Matrix...", w: "65%", t: 5500, glitch: false },
                { text: "Verbinde mit Sektoren...", w: "90%", t: 7500 },
                { text: "Systemstarting...", w: "100%", t: 9500 }
            ];

            bootSteps.forEach(step => {
                setTimeout(() => {
                    rbStatus.innerText = step.text;
                    rbFill.style.transition = "width 1s linear";
                    rbFill.style.width = step.w;
                    if (step.glitch) rbLayer.classList.add('flicker-active');
                    else rbLayer.classList.remove('flicker-active');
                }, step.t);
            });
        }, 8500);

        setTimeout(() => {
            crashSequenceActive = false;
            currentCoherence = 98.4;
            if (typeof starteSynchronenZyklus === 'function') starteSynchronenZyklus();
            startCoherenceTicker();
            window.fullSystemRestore();
            rbLayer.classList.remove('flicker-active');
            rbHeader.innerText = "[ SYSTEM RESET ]";
        }, 19500);
    }
    window.startResetSequence = startResetSequence;

    window.fullSystemRestore = function() {
        overlay.style.display = 'none';
        document.getElementById('reboot-layer').style.display = 'none';
        document.getElementById('back-button-global').style.setProperty('display', 'none', 'important');
        ['header', 'nav', '#xp-leiste-auto'].forEach(s => {
            const el = document.querySelector(s);
            if(el) el.style.setProperty('display', s.includes('xp') ? 'flex' : 'block', 'important');
        });
        const anzeige = document.getElementById('anzeige');
        if (anzeige) anzeige.innerHTML = '<div id="scanline" class="scanline"></div><div id="content-body"></div>';
        if (typeof f_start === 'function') setTimeout(f_start, 50);
    };
  
    document.addEventListener('keydown', async function(e) {
        const field = document.getElementById('terminal-input-field');
        if (!field || e.target !== field || e.key !== 'Enter') return;
        const cmd = field.value.toLowerCase().trim();
        field.value = '';
        
        if (cmd === '') return;

        const anzeige = document.getElementById('anzeige');
        ['header', 'nav', '#xp-leiste-auto'].forEach(s => { const el = document.querySelector(s); if(el) el.style.display = 'none'; });
        document.getElementById('back-button-global').style.setProperty('display', 'block', 'important');

        if (window.sonderBefehl && window.sonderBefehl(cmd)) return;
        if (window.altBefehl && window.altBefehl(cmd)) return;

        if (cmd === '/kontakt') {
            // Nur Administration: der unbekannte Kontakt meldet sich sofort (nur auf diesem Gerät).
            const was = window.adminMerkerAktiv && window.kontakt ? window.kontakt.ausloesen() : '';
            anzeige.innerHTML = !window.adminMerkerAktiv
                ? '<p style="color:#f44; padding:20px;">[ FEHLER ]<br>> Zugriff verweigert.<br>> Keine Administrator-Rechte detektiert.</p>'
                : '<div style="color:#c9b8ff; font-family:monospace; text-align:center; margin-top:10vh;">[ SIGNAL ERZWUNGEN ]<br>> ' + (was ? 'Etwas ist im Komm-Link angekommen.' : 'Keine Verbindung möglich.') + '</div>';
            setTimeout(window.fullSystemRestore, 2000);
            return;
        }

        if (cmd === '/flux-warning' || cmd === '/flux-crash' || cmd === '/flux-loeschen' || cmd === 'control') {
            // Nur "control" braucht Admin-Rechte. Die /flux-Befehle gehen für alle, stehen aber nicht in der Hilfe.
            if (cmd === 'control' && !window.adminMerkerAktiv) {
                anzeige.innerHTML = '<p style="color:#f44; padding:20px;">[ FEHLER ]<br>> Zugriff verweigert.<br>> Keine Administrator-Rechte detektiert.</p>';
                return;
            }

            if (cmd === 'control') {
                // Admin-Dashboard prüft die isAdmin===true-Berechtigung selbst noch einmal
                // eigenständig über Firebase Auth/Firestore - dieser Befehl ist nur der Aufruf.
                anzeige.innerHTML = '<div style="color:#0f8; font-family:monospace; text-align:center; margin-top:10vh;">[ CONTROL ]<br>> Admin-Terminal wird geöffnet...</div>';
                window.open('admin.html?t=' + Date.now(), '_blank'); // nie aus dem Zwischenspeicher
                setTimeout(window.fullSystemRestore, 1000);
                return;
            }

            if (cmd === '/flux-warning') {
                if (typeof window.triggerSystemMalfunction === 'function' && currentSystemStatus === "STABIL") {
                    window.triggerSystemMalfunction();
                    localStorage.setItem('flux_warnung_ohne_xp', '1');
                }
                anzeige.innerHTML = '<div style="color:#ff8800; font-family:monospace; text-align:center; margin-top:10vh;">[ TEST-MODUS AKTIVIERT ]<br>> Warn-Sequenz eingeleitet.<br>> Status: WARNUNG</div>';
                setTimeout(window.fullSystemRestore, 1500);
                return;
            } else if (cmd === '/flux-crash') {
                window.fullSystemRestore();
                window.triggerTrap(true); // wie der zufällige EMP-Crash, nur ohne XP
                return;
            } else if (cmd === '/flux-loeschen') {
                let geloescht = 0;
                let keys = [];
                for (let i = 0; i < localStorage.length; i++) {
                    let k = localStorage.key(i);
                    if (k.startsWith('flux_agent_') || k === 'flux_last_agent') keys.push(k);
                }
                keys.forEach(k => { localStorage.removeItem(k); geloescht++; });
                window.isAgentVerified = false;
                window.agentName = "";
                anzeige.innerHTML = `<div style="color:#f44; font-family:monospace; text-align:center; margin-top:10vh;">[ DATENBANK FORMATIERT ]<br>> ${geloescht} Datensätze restlos vernichtet.<br>> System startet neu...</div>`;
                setTimeout(() => location.reload(), 2500);
                return;
            }
        }

        if (cmd === 'flux-reset') {
            startResetSequence(); 
        } else if (cmd === 'rekrutieren') {
            window.f_shareVideo = function() {
                const webLink = "https://marcus994546.github.io/D-ck-und-Flux-zeitreise-Agentur/?werber=" + encodeURIComponent(window.agentName);
                const videoLink = "https://marcus994546.github.io/D-ck-und-Flux-zeitreise-Agentur/Audio%20%26%20Bild/Flux%20Agentur%20Werbung.mp4";
                const shareText = "Die Realität, die du kennst, ist fehlerhaft. Sieh dir diese geleakte Übertragung an:\n" + videoLink + "\n\nWir brauchen fähige Agenten. Klinke dich in das Terminal ein und stabilisiere die Zeitlinie:\n" + webLink;
                const shareData = { title: 'Dück & Flux Zeitreise-Agentur', text: shareText };
                
                if (navigator.share) { navigator.share(shareData).catch(console.error); } 
                else { navigator.clipboard.writeText(shareText).then(() => window.zeigeInfo("Signal-Link kopiert. Bereit zur Übertragung.")); }
            };
            if (typeof triggerScan === 'function') triggerScan();
            anzeige.innerHTML = `
                <div style="color:#0f8; text-align:center; padding:10px;">
                    <h3 style="text-shadow: 0 0 10px #0f8;">[ REKRUTIERUNGS-SIGNAL ]</h3>
                    <video src="Audio%20%26%20Bild/Flux%20Agentur%20Werbung.mp4" controls autoplay style="width:100%; max-width:400px; border:1px solid #0f8; margin-bottom:15px; box-shadow: 0 0 10px rgba(0,255,204,0.3);"></video>
                    <p style="font-size:0.8em; color:#aaa; margin-bottom:15px;">Leite dieses Signal weiter, um neue Agenten für den Sektor zu rekrutieren. Die Zeitlinie ist instabil.</p>
                    <button class="modell-btn" style="padding:8px; font-size:0.75em;" onclick="const i = document.getElementById('rekrut-info'); i.hidden = !i.hidden;">ℹ SO FUNKTIONIERT'S</button>
                    <div id="rekrut-info" hidden style="text-align:left; font-size:0.8em; line-height:1.6; border:1px solid rgba(0,255,136,0.4); border-radius:6px; padding:12px; margin-bottom:10px;">
                        <b>1.</b> Tippe auf „Signal teilen“ und schick die Nachricht weiter.<br>
                        <b>2.</b> Wer sich über den Link registriert, hat deinen Namen schon bei „Geworben von“ stehen. Wer die App im Play Store lädt, trägt dort deinen Agentennamen <b style="color:#ffcc00;">${window.escHtml(window.agentName)}</b> selbst ein.<br>
                        <b>3.</b> Erreicht dein Rekrut <b>Level 5</b>, bekommst du <b style="color:#ffcc00;">2.000 Credits und 3 Materiezellen</b> und er 500 Credits. Abholen im Sammel-System der Agentur-Basis.<br>
                        Belohnt werden bis zu 10 Rekruten. Im Protokoll siehst du, wer dir gefolgt ist.
                    </div>
                    <button class="modell-btn" style="border-color:#ffcc00; color:#ffcc00;" onclick="window.f_shareVideo()">SIGNAL TEILEN</button>
                </div>
            `;
        } else if (cmd === 'log') {
            anzeige.innerHTML = '<div style="color:#0f8; padding:20px;">[ MISSIONS-LOG ]<br>&gt; Lade Historie...</div>';
            if (typeof window.zeigeMissionsLog === 'function') {
                await window.zeigeMissionsLog(anzeige);
            } else {
                anzeige.innerHTML = '<div style="color:#f44; padding:20px;">[ FEHLER ]<br>&gt; Missions-Log-Modul nicht geladen.</div>';
            }
        } else if (cmd === 'flugbericht' || cmd === 'flugberichte') {
            await window.zeigeFlugberichte(anzeige);
        } else if (cmd === 'protokoll') {
            anzeige.innerHTML = '<div style="color:#0f8; padding:20px;">[ PROTOKOLL ]<br>&gt; Lade Einträge...</div>';
            if (typeof window.zeigeProtokollPanel === 'function') {
                await window.zeigeProtokollPanel(anzeige);
            } else {
                anzeige.innerHTML = '<div style="color:#f44; padding:20px;">[ FEHLER ]<br>&gt; Protokoll-Modul nicht geladen.</div>';
            }
        } else if (!(window.koordinatenBefehl && window.koordinatenBefehl(cmd, anzeige))) {
            anzeige.innerHTML = `<p style="color:#f44; padding:20px;">UNBEKANNT: ${cmd}</p>`;
        }
    });

    const mount = setInterval(() => {
        const p = document.querySelector('.portal-container');
        const f = document.querySelector('footer');
        if(p && f) {
            p.insertBefore(document.getElementById('terminal-input-area'), f);
            p.insertBefore(document.getElementById('back-button-global'), f);
            clearInterval(mount);
        }
    }, 100);
})();


/* ==== next block ==== */


    const header = document.querySelector('header');
    const xpElement = document.getElementById('xp-leiste-auto');
    if (header && xpElement) {
        header.parentNode.insertBefore(xpElement, header.nextSibling);
    }


/* ==== next block ==== */


    window.activeEpoch = null;

    window.epochenDaten = [
        { id: 'steinzeit', title: 'Sektor Prime: Steinzeit', minLevel: 1, gefahr: 'Wilde Fauna', range: [8000, 13000], sfx: ' v. Chr.' },
        { id: 'bronzezeit', title: 'Sektor Beta: Bronzezeit', minLevel: 5, gefahr: 'Artefakt-Schmuggler', range: [1300, 3300], sfx: ' v. Chr.' },
        { id: 'eisenzeit', title: 'Sektor Gamma: Eisenzeit', minLevel: 10, gefahr: 'Antike Kriegsführung', range: [50, 1200], sfx: ' v. Chr.' },
        { id: 'fruehmittelalter', title: 'Sektor Delta: Frühmittelalter', minLevel: 15, gefahr: 'Dunkle Relikte', range: [400, 1000], sfx: ' n. Chr.' },
        { id: 'hochmittelalter', title: 'Sektor Epsilon: Hochmittelalter', minLevel: 20, gefahr: 'Temporale Schismen', range: [1000, 1250], sfx: ' n. Chr.' },
        { id: 'spaetmittelalter', title: 'Sektor Zeta: Spätmittelalter', minLevel: 25, gefahr: 'Inquisition', range: [1250, 1500], sfx: ' n. Chr.' },
        { id: 'kolonialzeit', title: 'Sektor Eta: Kolonialzeit', minLevel: 30, gefahr: 'Entdecker-Paradoxien', range: [1500, 1800], sfx: ' n. Chr.' },
        { id: 'industriezeitalter', title: 'Sektor Theta: Industriezeitalter', minLevel: 35, gefahr: 'Smog-Anomalien', range: [1800, 1890], sfx: ' n. Chr.' },
        { id: 'jahrhundertwende', title: 'Sektor Iota: Jahrhundertwende', minLevel: 40, gefahr: 'Tech-Schmuggel', range: [1890, 1914], sfx: ' n. Chr.' },
        { id: 'moderne', title: 'Sektor Kappa: Moderne', minLevel: 50, gefahr: 'Zeitschleifen', range: [1920, 1950], sfx: ' n. Chr.' },
        { id: 'postmoderne', title: 'Sektor Lambda: Postmoderne', minLevel: 60, gefahr: 'Spionage-Paradoxien', range: [1960, 1989], sfx: ' n. Chr.' },
        { id: 'gegenwart', title: 'Sektor My: Gegenwart', minLevel: 70, gefahr: 'KI-Singularität', range: [1990, 2026], sfx: ' n. Chr.' },
        { id: 'dasmorgen', title: 'Sektor Ny: Das Morgen', minLevel: 80, gefahr: 'Fusions-Lecks', range: [2030, 2090], sfx: ' n. Chr.' },
        { id: 'zukunft', title: 'Sektor Xi: Zukunft', minLevel: 95, gefahr: 'Raum-Zeit-Faltung', range: [2100, 2300], sfx: ' n. Chr.' },
        { id: 'ozeanische_zukunft', title: 'Sektor Omicron: Ozeanische Zukunft', minLevel: 110, gefahr: 'Tiefsee-Paradoxien', range: [2300, 2500], sfx: ' n. Chr.' },
        { id: 'virtuelle_zukunft', title: 'Sektor Sigma: Virtuelle Zukunft', minLevel: 125, gefahr: 'Glitch-Anomalien', range: [2500, 2700], sfx: ' n. Chr.' },
        { id: 'mars_zeitalter', title: 'Sektor Ares: Mars', minLevel: 140, gefahr: 'Vakuum-Lecks', range: [2700, 2900], sfx: ' n. Chr.' },
        { id: 'venus_zeitalter', title: 'Sektor Phosphorus: Venus', minLevel: 170, gefahr: 'Säureregen', range: [3100, 3300], sfx: ' n. Chr.' },
        { id: 'jupiter_zeitalter', title: 'Sektor Galilei: Jupitermond', minLevel: 185, gefahr: 'Strahlungs-Echos', range: [3300, 3500], sfx: ' n. Chr.' },
        { id: 'titan_zeitalter', title: 'Sektor Rhea: Titan', minLevel: 205, gefahr: 'Methan-Stürme', range: [3500, 3700], sfx: ' n. Chr.' },
        { id: 'space_hub', title: 'Sektor Omega: Weltraumbasis', minLevel: 250, gefahr: 'Realitäts-Kollaps', range: [4000, 9999], sfx: ' n. Chr.' }
    ];

    window.renderEpochen = function() {
        if (typeof triggerScan === 'function') triggerScan();
        let html = '<h3>Zeit Stränge</h3><div style="max-height: 380px; overflow-y: auto; padding-right: 5px;">';
        let currentLevel = window.playerLevel || 1;

        window.epochenDaten.forEach(ep => {
            let levelOk = (currentLevel >= ep.minLevel);
            let isAktiv = (window.activeEpoch === ep.id);
            
            let color = levelOk ? (ep.minLevel < 60 ? '#0f8' : (ep.minLevel < 140 ? '#08f' : (ep.minLevel < 250 ? '#f80' : '#b0f'))) : '#555';
            let bg = isAktiv ? 'rgba(0, 255, 204, 0.15)' : 'rgba(255, 255, 255, 0.03)';
            
            html += `
                <div onclick="${levelOk ? `selectEpoch('${ep.id}')` : ''}" style="
                    border: 1px solid ${levelOk ? color : '#333'};
                    background: ${bg};
                    margin-bottom: 8px; padding: 10px; border-radius: 4px;
                    cursor: ${levelOk ? 'pointer' : 'not-allowed'};
                    opacity: ${levelOk ? 1 : 0.5};
                    text-align: left; position: relative;">
                    <div style="font-size: 0.85em; color: ${color}; font-weight: bold;">${ep.title}</div>
                    <div style="font-size: 0.7em; color: #aaa;">${levelOk ? ep.gefahr : `ZUGRIFF AB LVL ${ep.minLevel}`}</div>
                    ${isAktiv ? '<div style="position:absolute; right:10px; top:10px; color:#0f8; font-size:0.6em; font-weight:bold;">[ AKTIV ]</div>' : ''}
                </div>`;
        });

        html += '</div><hr><button onclick="f_start()">Zurück</button>';
        document.getElementById('content-body').innerHTML = html;
    };

    window.selectEpoch = function(id) {
        window.activeEpoch = id;
        if (typeof playBeep === 'function') playBeep(1000, 0.05);
        renderEpochen();
    };


/* ==== next block ==== */


    window.adminMerkerAktiv = window.adminMerkerAktiv || false;

    const canvas = document.getElementById('matrix-canvas');
    const ctx = canvas.getContext('2d');
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    const characters = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789$+-*/=%#&@<>πΩ";
    const fontSize = 16;
    const columns = canvas.width / fontSize;
    const drops = Array(Math.floor(columns)).fill(1);

    function drawMatrix() {
        ctx.fillStyle = "rgba(0, 0, 0, 0.05)";
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.fillStyle = "#0f8";
        ctx.font = fontSize + "px monospace";
        for (let i = 0; i < drops.length; i++) {
            const text = characters.charAt(Math.floor(Math.random() * characters.length));
            ctx.fillText(text, i * fontSize, drops[i] * fontSize);
            if (drops[i] * fontSize > canvas.height && Math.random() > 0.975) drops[i] = 0;
            drops[i]++;
        }
    }
    let matrixInterval = setInterval(drawMatrix, 35);

    window.f_start = function() {
        if (typeof triggerScan === 'function') triggerScan();
        if (window.isAgentVerified) {
            window.loadProgress();
            localStorage.setItem('flux_last_agent', window.agentName);
        }
        
        let begruessung = `<p style="font-size: 0.9em; margin-bottom: 15px;">Willkommen zurück, Agent ${window.escHtml(window.agentName)}.</p>`;
        
        if (window.adminMerkerAktiv) {
            begruessung = `<div style="color: #ff8800; font-weight: bold; font-size: 1.1em; margin-bottom: 15px; text-shadow: 0 0 10px #ff8800; border: 1px dashed #ff8800; padding: 10px;">[ ADMINISTRATOR EINGELOGGT ]<br><span style="font-size: 0.8em; color: #0f8; text-shadow: none; font-weight: normal;">Systemzugriff gewährt.</span></div>`;
        }

        const logs = currentLogs || [];
        
        if (window.isAgentVerified) {
            document.getElementById('content-body').innerHTML = `
                <h2>Zentral-Terminal</h2>
                ${begruessung}
                <div style="margin-top: 10px; border-top: 1px solid var(--neon-color); padding-top: 10px;">
                    <div style="font-size: 0.6em; text-align: left; opacity: 0.6; margin-bottom: 5px;">PROTOKOLLE:</div>
                    <div id="log-display" style="max-height: 80px; overflow-y: auto;">
                        ${logs.map(l => `<div class="log-entry">${l}</div>`).join('')}
                    </div>
                </div>
                <div style="display: flex; flex-direction: column; gap: 10px; margin-top: 15px;">
                    <button id="missionen-nav-btn" class="mission-master-btn" style="margin: 0; padding: 10px; font-size: 1em;" onclick="window.showMissionMenu()">MISSIONEN</button>
                    <button id="basis-nav-btn" class="mission-master-btn" style="margin: 0; padding: 10px; font-size: 1em; border-color: #8844ff; color: #8844ff; box-shadow: 0 0 15px rgba(136, 68, 255, 0.2), inset 0 0 10px rgba(136, 68, 255, 0.1); text-shadow: 0 0 10px #8844ff;" onmouseover="this.style.background='#8844ff'; this.style.color='#000'; this.style.textShadow='none'; this.style.boxShadow='0 0 25px #8844ff';" onmouseout="this.style.background='rgba(0, 255, 204, 0.05)'; this.style.color='#8844ff'; this.style.textShadow='0 0 10px #8844ff'; this.style.boxShadow='0 0 15px rgba(136, 68, 255, 0.2), inset 0 0 10px rgba(136, 68, 255, 0.1)';" onclick="window.oeffneBasis()">AGENTUR-BASIS</button>
                </div>`;
            // WICHTIG: f_start() erzeugt oben ein KOMPLETT NEUES #log-display-Element bei jedem
            // Aufruf. Der Firestore-Listener aus protokoll.js wurde aber nur EINMAL beim Login
            // gestartet und feuert nur bei echten Datenänderungen erneut - nicht bei einem reinen
            // DOM-Neuaufbau. Ohne diesen erneuten Aufruf blieb das frische Element nach jedem
            // f_start() (z.B. nach Warnungen, Override, Crashout) leer, bis zufällig die nächste
            // echte Protokoll-Änderung eintraf. Das war die Ursache für "zeigt manchmal nichts an".
            if (typeof window.starteProtokollAnzeige === 'function') window.starteProtokollAnzeige();
        } else {
            document.getElementById('content-body').innerHTML = `
                <h2>Zentral-Terminal</h2>
                <p style="font-size: 0.9em; margin-bottom: 30px;">Identität wird geprüft...</p>`;
        }
    };

    // Admin-Status vom Server lesen. Klappt das nicht (Funkloch, Netzwechsel), wird weiter gefragt -
    // sonst bliebe die Spielleitung bis zum nächsten Neuladen ohne Rechte.
    window.ladeAdminStatus = async function(versuch = 0) {
        try {
            const snap = await window.getDoc(window.doc(window.db, "agenten", window.agentSlug(window.agentName)));
            const ist = snap.exists() && !!snap.data().isAdmin;
            if (ist === window.adminMerkerAktiv) return;
            window.adminMerkerAktiv = ist;
            if (versuch && document.getElementById('log-display')) window.f_start(); // Startseite neu zeichnen
        } catch (e) {
            setTimeout(() => window.ladeAdminStatus(versuch + 1), Math.min(30000, 2000 * (versuch + 1)));
        }
    };

    window.addEventListener('load', async () => {
        const startupLayer = document.getElementById('startup-layer');
        const bootContainer = document.getElementById('startup-boot-container');
        const setupContainer = document.getElementById('startup-setup-container');
        const barFill = document.getElementById('startup-bar-fill');
        const statusText = document.getElementById('startup-status');

        // Auf die ECHTE, von Firebase verifizierte Session warten (nicht auf localStorage).
        const fbUser = await window.fbAuthReady;
        if (fbUser) {
            window.agentName = fbUser.displayName || (fbUser.email || '').split('@')[0];
            window.isAgentVerified = true;
            await window.ladeAdminStatus();

            window.loadPassiveRoomEffects();

            clearInterval(matrixInterval);
            startupLayer.style.display = "none";
            window.f_start();
            if (window.wurmlochAus) window.wurmlochAus(); // Ankunft von der Kehrseite

            // App-Verknüpfung (Manifest-Shortcut) "Tägliche Zeitanomalie": öffnet direkt das
            // Missionsmenü, das den Tages-Anomalie-Button (inkl. aktuellem Streak) ohnehin schon
            // selbst rendert - kein Grund, dessen Aufbau-Logik hier zu duplizieren.
            const urlParams = new URLSearchParams(window.location.search);
            if (urlParams.get('shortcut') === 'taeglich' && typeof window.showMissionMenu === 'function') {
                window.showMissionMenu();
            }
            return;
        }

        if (window.wurmlochAus) window.wurmlochAus();
        setTimeout(() => {
            barFill.style.transition = "width 0.4s ease-out";
            const bootSteps = [
                { text: "Lade Kernel-Module...", w: "15%", t: 0, glitch: false },
                { text: "Synchronisiere Zeit-Relais...", w: "35%", t: 1500, glitch: false },
                { text: "FLUX-KONDENSATOR AKTIVIERT", w: "55%", t: 3000, glitch: true }, 
                { text: "FLUX-KONDENSATOR ÜBERLASTET...", w: "75%", t: 4500, glitch: true },
                { text: "Matrix stabilisiert. Zugriffsbereit.", w: "100%", t: 6500, glitch: false }
            ];

            bootSteps.forEach(step => {
                setTimeout(() => {
                    statusText.innerText = step.text;
                    barFill.style.width = step.w;
                    if (step.glitch) startupLayer.classList.add('flicker-active');
                    else startupLayer.classList.remove('flicker-active');
                }, step.t);
            });

            setTimeout(() => {
                bootContainer.style.display = "none";
                setupContainer.style.display = "flex";
            }, 8000);
        }, 1000);
    });

// Die App aus dem Play Store (ab dem Vollbild-Paket: Startadresse mit ?app=voll) und die als Vollbild
// installierte Web-App sind von selbst im Vollbild. Schaltet die Seite dann noch selbst um, blendet
// Chrome nach jedem Seitenwechsel seinen Hinweis ein.
try { if (new URLSearchParams(location.search).get('app') === 'voll') sessionStorage.setItem('flux_vollbild_app', '1'); } catch (e) {}
function istVollbildApp() {
    try { if (sessionStorage.getItem('flux_vollbild_app')) return true; } catch (e) {}
    return window.matchMedia('(display-mode: fullscreen)').matches;
}
window.activateFullscreen = function() {
    if (istVollbildApp()) return;
    const elem = document.documentElement;
    if (document.fullscreenElement || document.webkitFullscreenElement) return; // schon aktiv
    if (elem.requestFullscreen) {
        elem.requestFullscreen().catch(err => console.log(err));
    } else if (elem.webkitRequestFullscreen) {
        elem.webkitRequestFullscreen();
    } else if (elem.msRequestFullscreen) {
        elem.msRequestFullscreen();
    }
};

// Vollbild bei JEDER Nutzer-Interaktion erneut anfordern, nicht nur einmalig beim Login.
// WICHTIG (bitte lesen): Safari auf dem iPhone unterstützt die Fullscreen-API für normale
// Webseiten grundsätzlich NICHT - das ist eine Plattform-Einschränkung von Apple, kein Bug
// in diesem Code. Dieser Re-Trigger hilft auf Android/Desktop zuverlässig. Für echtes,
// dauerhaftes Vollbild auf dem iPhone: Seite über "Teilen -> Zum Home-Bildschirm" hinzufügen
// und darüber starten - das öffnet die Seite chrome-los im eigenen Fenster (dank der
// apple-mobile-web-app-capable-Meta-Tags im <head>).
document.addEventListener('click', () => {
    if (window.isAgentVerified) window.activateFullscreen();
}, { capture: true });


/* ==== next block ==== */


    const agbText = `
        <b>§1 Geltungsbereich</b><br>
        Mit der Registrierung und der Verifizierung der Agenten-ID tritt dieser Kodex in Kraft. Das Terminal dient der Simulation von Zeitreise-Szenarien, der verschlüsselten Kommunikation zwischen autorisierten Agenten sowie dem Aufbau und Betrieb einer eigenen Agentur-Basis.<br><br>

        <b>§2 Datenerhebung und technische Speicherung</b><br>
        Zur Gewährleistung der Synchronisation innerhalb der Zeitlinie werden folgende Daten auf dem Zentral-Server (Cloud-Datenbank) sowie lokal auf dem Endgerät verarbeitet:<br>
        1. Profil-Daten: Agenten-Name, Zugangsdaten (verwaltet über einen externen Authentifizierungs-Dienst) sowie der aktuelle Fortschritt (XP und Level).<br>
        2. Einsatz-Statistiken: Erreichte Rekordwerte (Highscores) in den spezifischen Flux-Modulen.<br>
        3. Technische Metadaten: Der Zeitpunkt der letzten Aktivität (lastSeen) sowie regelmäßige Radar-Pings zur Anzeige der Online-Präsenz.<br>
        4. Standort-Uplink: Zur Missions-Navigation wird bei aktiven GPS-Missionen dein <b>präziser Gerätestandort</b> in Echtzeit abgefragt und für die Dauer der Mission verarbeitet, um Distanz und Peilung zum Zieleinsatzort zu berechnen. Ohne erteilte Standortfreigabe können GPS-Missionen nicht gestartet werden.<br>
        5. Kamera-Zugriff: Zur Erfassung von Anomalien am Zielort wird bei Erreichen des Missionsziels kurzzeitig auf die Gerätekamera zugegriffen. Aufnahmen werden ausschließlich lokal auf dem Endgerät verarbeitet und nicht an den Zentral-Server übertragen.<br>
        6. Agentur-Basis-Daten: Guthaben (Credits, Materiezellen), ausgebaute Räume, sowie - sofern freigeschaltet - Status, Level und Standort deiner Agenten innerhalb der Basis.<br>
        7. Präferenz-Daten: Individuelle Systemeinstellungen wie Hintergrundmusik und akustische Signale.<br>
        8. Kommunikations-Logbuch: Alle im „Komm-Link" gesendeten Nachrichten inklusive Absenderkennung und Zeitstempel.<br>
        9. Schutzfunktionen: Deine Liste blockierter Spieler sowie Meldungen über Regelverstöße.<br><br>

        <b>§3 Haftungsbeschränkung</b><br>
        Die Administration haftet nicht für gewöhnliche Fahrlässigkeit, insbesondere nicht für Datenverlust (XP, Level, Fortschritt, Basis-Stand), technische Defekte, Ausfallzeiten oder temporale Paradoxa. Unberührt bleibt die Haftung für Vorsatz, grobe Fahrlässigkeit sowie für Schäden aus der Verletzung von Leben, Körper oder Gesundheit - diese lässt sich nach geltendem Recht ohnehin nicht wirksam ausschließen. Die Nutzung des Terminals erfolgt im Übrigen auf eigenes Risiko.<br><br>

        <b>§4 Selbstbestimmung und Profillöschung</b><br>
        Jeder Agent behält die Kontrolle über seine Daten:<br>
        - Kanal-Reinigung: Kommunikationsverläufe können manuell im Komm-Link-Menü aus dem Zentral-Server gelöscht werden.<br>
        - Zugangsdaten-Verwaltung: Passwort und Wiederherstellungsdaten können jederzeit selbst über das Einstellungs-Menü geändert werden.<br>
        - Profil-Terminierung: Über das Einstellungs-Menü kann das gesamte Agenten-Profil inklusive aller Daten (Fortschritt, Basis, Zugangsdaten) sowie der Login-Zugang selbst jederzeit unwiderruflich und ohne Rücksprache vollständig gelöscht werden.<br><br>

        <b>§5 Verhalten</b><br>
        ${window.VERHALTENSREGELN_HTML}<br><br>

        <b>§6 Ausführliche Datenschutzerklärung</b><br>
        Eine vollständige, formelle Datenschutzerklärung mit allen Details zur Datenverarbeitung (u. a. zu Firebase/Google als technischem Dienstleister) findest du jederzeit über das Einstellungs-Menü.
    `;

    window.f_showAuthMain = function() {
        document.getElementById('auth-form-container').style.display = 'none';
        document.getElementById('auth-main-menu').style.display = 'flex';
    };

    // Passwortfeld mit "Auge"-Symbol rechts im Feld: ein Tipp darauf zeigt bzw. verbirgt das Passwort
    // (wie bei den meisten Apps üblich). Gibt das HTML für Feld + Symbol zurück.
    const PW_AUGE_AN = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M1 12s4-7 11-7 11 7 11 7-4 7-11 7S1 12 1 12z"/><circle cx="12" cy="12" r="3"/></svg>';
    const PW_AUGE_DURCHGESTRICHEN = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 19c-7 0-11-7-11-7a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 7 11 7a18.5 18.5 0 0 1-2.16 3.19M14.12 14.12a3 3 0 1 1-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/></svg>';
    window.f_pwFeld = function(id, platzhalter, farbe, abstandUnten) {
        return `<div style="position: relative; display: flex; margin-bottom: ${abstandUnten}px;">
            <input type="password" id="${id}" placeholder="${platzhalter}" style="flex: 1; min-width: 0; padding: 10px 44px 10px 10px; background: #000; border: 1px solid ${farbe}; color: ${farbe}; outline: none; font-family: monospace;">
            <button type="button" aria-label="Passwort anzeigen" onclick="window.f_togglePw('${id}', this)" style="position: absolute; right: 0; top: 0; bottom: 0; width: 42px; flex: none; padding: 0; background: none; border: none; border-radius: 0; color: ${farbe}; display: flex; align-items: center; justify-content: center; cursor: pointer;">${PW_AUGE_AN}</button>
        </div>`;
    };
    window.f_togglePw = function(id, btn) {
        const feld = document.getElementById(id);
        if (!feld) return;
        const verborgen = feld.type === 'password';
        feld.type = verborgen ? 'text' : 'password';
        btn.innerHTML = verborgen ? PW_AUGE_DURCHGESTRICHEN : PW_AUGE_AN;
        btn.setAttribute('aria-label', verborgen ? 'Passwort verbergen' : 'Passwort anzeigen');
    };

    window.f_renderLogin = function() {
        document.getElementById('auth-main-menu').style.display = 'none';
        const form = document.getElementById('auth-form-container');
        form.style.display = 'flex';
        form.innerHTML = `
            <div style="font-size: 16px; font-weight: bold; color: #0f8; margin-bottom: 15px; text-align: center;">[ LOGIN ]</div>
            <input type="text" id="auth-name" placeholder="AGENTEN-ID..." style="padding: 10px; background: #000; border: 1px solid #0f8; color: #0f8; margin-bottom: 10px; text-transform: uppercase; outline: none; font-family: monospace;">
            ${window.f_pwFeld('auth-pass', 'PASSWORT...', '#0f8', 15)}
            <div id="auth-error" style="color: #f44; font-size: 0.8em; margin-bottom: 10px; text-align: center; height: 15px;"></div>
            <button class="setup-btn" onclick="window.f_executeLogin()">VERIFIZIEREN</button>
            <button class="setup-btn" style="background: transparent; color: #aaa; border: none; margin-top: 10px; font-size: 0.8em;" onclick="window.f_showAuthMain()"><< ZURÜCK</button>
        `;
    };

    window.f_renderRegister = function() {
        document.getElementById('auth-main-menu').style.display = 'none';
        const form = document.getElementById('auth-form-container');
        form.style.display = 'flex';
        form.innerHTML = `
            <div style="font-size: 16px; font-weight: bold; color: #ffaa00; margin-bottom: 15px; text-align: center;">[ REKRUTIERUNG ]</div>
            <input type="text" id="auth-name" placeholder="NEUE AGENTEN-ID..." style="padding: 10px; background: #000; border: 1px solid #ffaa00; color: #ffaa00; margin-bottom: 10px; text-transform: uppercase; outline: none; font-family: monospace;">
            ${window.f_pwFeld('auth-pass', 'PASSWORT WÄHLEN...', '#ffaa00', 10)}
            <input type="text" id="auth-werber" maxlength="40" placeholder="GEWORBEN VON (FREIWILLIG)" style="padding: 10px; background: #000; border: 1px dashed #ffaa00; color: #ffaa00; margin-bottom: 10px; outline: none; font-family: monospace;">
            
            <button class="setup-btn" style="background: rgba(0,255,204,0.1); border: 1px dashed #0f8; color: #0f8; font-size: 0.7em; padding: 5px; margin-bottom: 10px;" onclick="window.f_showAGB()">KODEX LESEN</button>
            
            <label style="display: flex; align-items: flex-start; gap: 10px; font-size: 0.7em; color: #aaa; margin-bottom: 15px; cursor: pointer; text-align: left;">
                <input type="checkbox" id="auth-agb" style="margin-top: 2px;">
                <span>Ich akzeptiere den Agentur-Kodex und die <a href="datenschutz.html" target="_blank" rel="noopener" style="color:#0ff;">Datenschutzerklärung</a>.</span>
            </label>

            <div id="auth-error" style="color: #f44; font-size: 0.8em; margin-bottom: 10px; text-align: center; height: 15px;"></div>
            <button class="setup-btn" style="background: #ffaa00; border-color: #ffaa00;" onclick="window.f_executeRegister()">REGISTRIEREN</button>
            <button class="setup-btn" style="background: transparent; color: #aaa; border: none; margin-top: 10px; font-size: 0.8em;" onclick="window.f_showAuthMain()"><< ZURÜCK</button>
        `;
        // Als Wert gesetzt, nicht ins HTML geschrieben: der Name kann aus einem fremden Link stammen.
        document.getElementById('auth-werber').value = localStorage.getItem('flux_werber') || '';
    };

    window.f_showAGB = function() {
        document.getElementById('agb-text-content').innerHTML = agbText;
        document.getElementById('agb-modal').style.display = 'flex';
    };

    window.f_executeLogin = async function() {
        const nameInput = document.getElementById('auth-name').value.trim();
        const passInput = document.getElementById('auth-pass').value;
        const errDiv = document.getElementById('auth-error');
        
        if(nameInput === "" || passInput === "") { errDiv.innerText = "Daten unvollständig!"; return; }
        errDiv.style.color = "#0f8"; errDiv.innerText = "Verifiziere Uplink...";

        if (!window.db || !window.auth) { errDiv.style.color = "#f44"; errDiv.innerText = "Datenbank offline!"; return; }

        const email = window.agentNameToEmail(nameInput);

        try {
            await window.fbSignIn(window.auth, email, passInput);
            window.callFunction('loginMelden', {}).catch(() => {}); // reine Statistik fürs Admin-Dashboard, darf nie stören

            if (window.auth.currentUser && window.auth.currentUser.displayName !== nameInput) {
                try { await window.fbUpdateProfile(window.auth.currentUser, { displayName: nameInput }); } catch(e) {}
            }

            const agentRef = window.doc(window.db, "agenten", window.agentSlug(nameInput));
            const docSnap = await window.getDoc(agentRef);
            const data = docSnap.exists() ? docSnap.data() : {};

            // Selbstheilung: Alte Konten ohne "ownerUid"-Feld tragen es beim nächsten Login
            // automatisch nach - ein zusätzlicher, robuster Besitznachweis unabhängig vom Namen.
            if (window.auth.currentUser && !data.ownerUid) {
                try { await window.setDoc(agentRef, { ownerUid: window.auth.currentUser.uid }, { merge: true }); } catch(e) {}
            }

            window.agentName = nameInput;
            window.isAgentVerified = true;
            window.adminMerkerAktiv = !!data.isAdmin;
            
            if (typeof window.activateFullscreen === 'function') window.activateFullscreen();
            try { await window.loadProgress(); } catch(e) {}
            
            document.getElementById('startup-layer').style.opacity = "0";
            setTimeout(() => { 
                document.getElementById('startup-layer').style.display = "none"; 
                window.f_start();
            }, 500);

        } catch (e) {
            errDiv.style.color = "#f44";
            if (e.code === 'auth/user-disabled' && window.pruefeSperreBeimLogin) {
                try {
                    if (await window.pruefeSperreBeimLogin(nameInput)) { errDiv.innerText = ''; return; }
                    errDiv.style.color = "#0f8"; errDiv.innerText = 'Sperre vorbei - bitte erneut tippen.';
                } catch (x) { errDiv.innerText = 'Zugang gesperrt.'; }
                return;
            }
            errDiv.innerText = (e.code === 'auth/wrong-password' || e.code === 'auth/invalid-credential') ? "Passwort inkorrekt!" : (e.code === 'auth/user-not-found' ? "Agenten-ID unbekannt!" : "Fehler: " + (e.code || e.message || "unbekannt"));
        }
    };

    window.f_executeRegister = async function() {
        const nameInput = document.getElementById('auth-name').value.trim();
        const passInput = document.getElementById('auth-pass').value;
        const agbCheck = document.getElementById('auth-agb').checked;
        const errDiv = document.getElementById('auth-error');
        
        if(nameInput === "" || passInput === "") { errDiv.innerText = "Daten unvollständig!"; return; }
        if(!agbCheck) { errDiv.innerText = "Kodex muss akzeptiert werden!"; return; }
        
        errDiv.style.color = "#0f8"; errDiv.innerText = "Prüfe Zentral-Server...";

        if (!window.db || !window.auth) { errDiv.style.color = "#f44"; errDiv.innerText = "Datenbank offline!"; return; }

        try {
            const email = window.agentNameToEmail(nameInput);
            // Account UND Profil legt die Cloud Function "registrieren" an - sie prüft dabei auch
            // das Registrierungs-Limit (aus dem Admin-Dashboard einstellbar) und ob der Name noch
            // frei ist. Das lässt sich nur serverseitig wirklich durchsetzen.
            await window.callFunction('registrieren', { name: nameInput, passwort: passInput, agbBestaetigt: true, kodexVersion: window.KODEX_VERSION, werber: document.getElementById('auth-werber').value.trim() });
            localStorage.removeItem('flux_werber');

            // Erst jetzt existiert der Account - normal einloggen.
            await window.fbSignIn(window.auth, email, passInput);
            if (window.auth.currentUser) {
                try { await window.fbUpdateProfile(window.auth.currentUser, { displayName: nameInput }); } catch(e) {}
            }
            window.callFunction('loginMelden', {}).catch(() => {}); // reine Statistik, darf nie stören

            window.playerXP = 0;
            window.playerLevel = 1;
            window.agentName = nameInput;
            window.isAgentVerified = true;
            window.adminMerkerAktiv = false; // Admin-Rechte werden NIE beim Registrieren vergeben, sondern nur manuell in der Firestore-Konsole gesetzt.
            await window.loadProgress(); // Startwerte des neuen Kontos vom Server holen

            if (typeof window.activateFullscreen === 'function') window.activateFullscreen();
            
            document.getElementById('startup-layer').style.opacity = "0";
            setTimeout(() => { 
                document.getElementById('startup-layer').style.display = "none"; 
                if (typeof window.f_desc_choice === 'function') window.f_desc_choice();
                else window.f_start();
            }, 500);

        } catch (e) {
            console.error("Registrierungsfehler:", e);
            errDiv.style.color = "#f44";
            // Mit der erfundenen E-Mail (aus dem Agentennamen abgeleitet) bedeutet
            // "email-already-in-use" wieder exakt "diese Agenten-ID ist schon vergeben".
            // Meldungen der Cloud Function (z.B. "Registrierung aktuell geschlossen", "Agenten-ID
            // bereits vergeben") kommen als verständlicher Text in e.message - nur bei einem
            // allgemeinen Serverfehler ("internal") bleibt es bei einer neutralen Meldung.
            if (e && typeof e.code === 'string' && e.code.indexOf('functions/') === 0 && e.code !== 'functions/internal' && e.message) {
                errDiv.innerText = e.message;
            } else {
                errDiv.innerText = (e.code === 'auth/email-already-in-use') ? "Agenten-ID bereits vergeben!" : (e.code === 'auth/weak-password' ? "Passwort zu schwach (min. 6 Zeichen)!" : "Fehler: " + (e.code || e.message || "unbekannt"));
            }
        }
    };

    window.deleteAgentProfile = function() {
        if (typeof triggerScan === 'function') triggerScan();
        
        document.getElementById('content-body').innerHTML = `
            <h3 style="color: #f44; text-shadow: 0 0 10px #f44;">[ KRITISCHE WARNUNG ]</h3>
            <p style="color: #ff8800; font-size: 0.9em; margin-bottom: 20px;">Willst du dein Profil wirklich endgültig löschen?</p>
            <button class="modell-btn" style="background: rgba(255, 68, 68, 0.1); border-color: #f44; color: #f44;" onclick="window.delProfileStep2()">JA, PROFIL LÖSCHEN</button>
            <button class="modell-btn" onclick="window.f_einstellungen()">ABBRECHEN</button>
        `;
    };

    window.delProfileStep2 = function() {
        if (typeof triggerScan === 'function') triggerScan();
        
        const anzeige = document.getElementById('anzeige');
        anzeige.classList.add('flicker-active');
        
        setTimeout(() => {
            anzeige.classList.remove('flicker-active');
            document.getElementById('content-body').innerHTML = `
                <h3 style="color: #f44; font-size: 1.5em; text-shadow: 0 0 15px #f44;">[ SYSTEM-WARNUNG ]</h3>
                <p style="color: #f44; font-weight: bold; margin-bottom: 20px;">WILLST DU DEINEN ACCOUNT WIRKLICH WIRKLICH WIRKLICH LÖSCHEN?</p>
                <button class="modell-btn" style="background: #f44; color: #000; font-weight: bold;" onclick="window.delProfileStep3()">JA, UNWIDERRUFLICH LÖSCHEN</button>
                <button class="modell-btn" onclick="window.f_einstellungen()">ABBRECHEN</button>
            `;
        }, 600);
    };

    window.delProfileStep3 = function() {
        if (typeof triggerScan === 'function') triggerScan();
        document.getElementById('content-body').innerHTML = `
            <h3 style="color: #f44;">[ AUTORISIERUNG ]</h3>
            <p style="color: #aaa; font-size: 0.8em; margin-bottom: 10px;">Gelöscht werden Profil, Basis, Missionen, Protokoll, Handelsangebote, Mentorschaften, Allianz-Mitgliedschaft und deine Chats - auch die Nachrichten deines Gegenübers darin.</p>
            <p style="color: #aaa; font-size: 0.8em; margin-bottom: 15px;">Zur finalen Terminierung Passwort eingeben:</p>
            <input type="password" id="term-pass" placeholder="PASSWORT..." style="width: 80%; padding: 10px; background: #000; border: 1px solid #f44; color: #f44; margin-bottom: 15px; outline: none; font-family: monospace; text-align: center;">
            <div id="term-error" style="color: #f44; font-size: 0.8em; margin-bottom: 10px; height: 15px;"></div>
            <button class="modell-btn" style="border-color: #f44; color: #f44;" onclick="window.delProfileExecute()">BESTÄTIGEN</button>
            <button class="modell-btn" onclick="window.f_einstellungen()">ABBRECHEN</button>
        `;
    };

    window.delProfileExecute = async function() {
        const myName = window.agentName;
        const passInput = document.getElementById('term-pass').value;
        const errDiv = document.getElementById('term-error');
        
        if(!myName || !passInput) { errDiv.innerText = "PASSWORT ERFORDERLICH!"; return; }
        if (window.loeschungLaeuft) return;
        window.loeschungLaeuft = true;
        errDiv.innerText = "VERIFIZIERE...";

        try {
            const user = window.auth.currentUser;
            if (!user) { errDiv.innerText = "KEINE AKTIVE SITZUNG."; return; }

            const cred = window.fbEmailAuthProvider.credential(user.email, passInput);
            await window.fbReauthenticate(user, cred); // wirft bei falschem Passwort

            await user.getIdToken(true); // der Server verlangt eine frische Passworteingabe
            errDiv.innerText = "LÖSCHE ALLE DATEN...";

            // Währenddessen nichts mehr unter diesem Namen speichern (Online-Ping, Protokoll,
            // Missionsabfragen) - das würde gelöschte Daten sofort neu anlegen.
            window.agentName = '';
            try {
                await window.callFunction('kontoLoeschen');
            } catch (e) {
                window.agentName = myName;
                throw e;
            }

            ['flux_agent_', 'flux_music_', 'flux_sound_', 'flux_push_angefragt_', 'flux_base_cache_', 'flux_base_inventory_'].forEach(vorsatz => {
                localStorage.removeItem(vorsatz + myName.toLowerCase());
                localStorage.removeItem(vorsatz + myName);
            });
            localStorage.removeItem('flux_last_agent');
            try { await window.fbSignOut(window.auth); } catch (e) {}

            document.getElementById('content-body').innerHTML = `<h3 style="color: #f44;">[ PROFIL VERNICHTET ]</h3><p>System startet neu...</p>`;
            setTimeout(() => location.reload(), 2000);
        } catch (e) {
            window.loeschungLaeuft = false;
            console.error('Kontolöschung fehlgeschlagen:', e);
            if (e.code === 'auth/wrong-password' || e.code === 'auth/invalid-credential') errDiv.innerText = "ZUGRIFF VERWEIGERT: PASSWORT INKORREKT.";
            else if ((e.code === 'functions/failed-precondition' || e.code === 'functions/permission-denied') && e.message) errDiv.innerText = e.message;
            else errDiv.innerText = "SERVER-FEHLER. BITTE ERNEUT VERSUCHEN.";
        }
    };


/* ==== next block ==== */


    // Bei WARNUNG oder INSTABIL gibt es keine Flugfreigabe, erst muss das System neu gestartet werden.
    function zeigeFlugFehlerbericht(modell) {
        if (typeof playBeep === 'function') playBeep(300, 0.1);
        const zeile = (name, wert, farbe) => `<div style="display:flex; justify-content:space-between; gap:10px; border-bottom:1px solid rgba(255,68,68,0.2); padding:6px 0;"><span style="color:#aaa;">${name}</span><span style="color:${farbe || '#fff'}; font-weight:bold; text-align:right;">${wert}</span></div>`;
        document.getElementById('content-body').innerHTML = '<h3 style="color:#f44; text-shadow:0 0 10px #f44;">[ FEHLERBERICHT ]</h3>' +
            '<div id="flug-fehlerbericht" style="font-family:monospace; font-size:0.85em; text-align:left; border:1px solid #f44; border-radius:4px; padding:12px; background:rgba(255,0,0,0.06);">' +
            '<div style="color:#f44; font-weight:bold; margin-bottom:8px;">&gt; FLUGSTART ABGEBROCHEN</div>' +
            zeile('Fehlercode', 'TK-0417') +
            zeile('Modul', modell) +
            zeile('Systemstatus', currentSystemStatus, currentSystemStatus === 'INSTABIL' ? '#f44' : '#ff8800') +
            zeile('Temporale Kohärenz', currentCoherence.toFixed(1) + '%') +
            '<div style="color:#ccc; margin-top:10px; line-height:1.5;">Die temporale Kohärenz fällt. Eine Kopplung mit dem Zeitstrom ist so nicht möglich.</div>' +
            '<div style="color:#ffcc00; font-weight:bold; margin-top:10px; line-height:1.5;">Vor dem Start muss erst ein SYSTEM-RESET durchgeführt werden.</div>' +
            '</div>' +
            '<button class="modell-btn" style="border-color:#f44; color:#f44;" onclick="window.startResetSequence()">SYSTEM RESET</button>' +
            '<button onclick="f_buchen()">Zurück</button>';
    }

    window.duoFlugBereit = () => currentSystemStatus === "STABIL";

    // "duo" kommt aus duoflug.js: gemeinsame Saat und Startzeit, Name und Stand des Partners.
    window.startMinigame = function(modell, duo) {
        if (typeof triggerScan === 'function') triggerScan();
        if (currentSystemStatus !== "STABIL") {
            if (duo) { duo.sende({ tot: true, p: 0 }); duo.beenden(); }
            zeigeFlugFehlerbericht(modell); return;
        }

        let mode = 1; 
        let xpPlus = 1, xpMinus = 3, portalCredits = 10;
        // Jedes Portal macht um PORTAL_PLUS schneller. FLUX 3000 startet so schnell, wie FLUX 1200 nach dem
        // dritten Portal ist, FLUX 4400 so schnell wie FLUX 3000 nach dem dritten Portal.
        const PORTAL_PLUS = 0.8;
        let startSpeed = 2.5;

        if (modell.includes('3000')) {
            mode = 2; xpPlus = 5; xpMinus = 15; portalCredits = 30;
            startSpeed = 2.5 + 3 * PORTAL_PLUS; // 4.9
        } else if (modell.includes('4400')) {
            mode = 3; xpPlus = 10; xpMinus = 30; portalCredits = 50;
            startSpeed = 2.5 + 6 * PORTAL_PLUS; // 7.3
        }

        document.getElementById('content-body').innerHTML = `
            <div style="display: flex; justify-content: space-between; font-size: 0.75em; margin-bottom: 5px; color: #0f8; font-family: monospace;">
                <span>${duo ? 'Duo · ' : 'Modul: '}${modell}</span>
                <span id="mg-score" style="color: #ffcc00; font-weight: bold; text-shadow: 0 0 5px #ffcc00;">Score: 0</span>
                <span id="mg-status" style="font-weight: bold;">System stabil</span>
            </div>
            <div id="game-container" style="position: relative; width: 100%; height: 450px; background: #000; border: 2px solid var(--neon-color); overflow: hidden; border-radius: 4px; touch-action: none;">
                <canvas id="minigame-canvas" style="display: block; width: 100%; height: 100%;"></canvas>
                <div id="mg-date-display" style="position: absolute; top: 10px; left: 10px; color: #fff; font-size: 12px; font-weight: bold; pointer-events: none; text-shadow: 0 0 5px #000;">Aktuelle Zeitlinie</div>
            </div>
            <button id="mg-action-btn" style="margin-top: 15px; border-color: #0f8; color: #0f8; background: rgba(0,255,136,0.1);">Flug pausieren (noch 3)</button>
        `;

        const canvas = document.getElementById('minigame-canvas');
        const ctx = canvas.getContext('2d');
        const container = document.getElementById('game-container');
        const actionBtn = document.getElementById('mg-action-btn');
        
        canvas.width = canvas.clientWidth;
        canvas.height = canvas.clientHeight;

        let gameActive = true;
        let pausiert = false; // gilt auch während des Countdowns beim Weiterfliegen
        let pausenUebrig = 3; // pro Flug
        let bildAnfrage = 0;
        let anlauf = null; // am Start und nach der Pause: aus langsamem Tempo zügig aufs eigentliche
        const ANLAUF_MS = 4000;
        // Alle Geschwindigkeiten gelten je Schritt. 60 Schritte je Sekunde - auch auf 90- oder 120-Hz-Displays.
        const SCHRITT_MS = 1000 / 60;
        let letzteZeit = null;
        let offeneZeit = 0;
        let countdownNr = 0; // ein neuer Halt macht einen laufenden Countdown ungültig
        let speed = startSpeed;
        let targetSpeed = startSpeed; 
        let shipX = canvas.width / 2;
        const shipW = 20;
        const shipH = 30;

        let objects = [];
        let frameCount = 0;
        let schritteSeitPortal = 0;
        let totalScore = 0; 
        const PORTAL_SCHRITTE = 15 * 60; // 15 Sekunden von Portal zu Portal, egal wie schnell man fliegt
        // Blöcke gleichmäßig verteilen: fester Abstand, Art und Spalte werden aus gemischten Stapeln gezogen.
        let seitBlock = 0, gruenNr = 0, zusatzStoer = 0, letzteSpalte = -1;
        const artStapel = [], spaltenStapel = [];
        // Im Duo kommt die Strecke aus einer gemeinsamen Saat, damit beide dieselbe fliegen.
        function saatZufall(saat) {
            let a = saat >>> 0;
            return () => {
                a = (a + 0x6D2B79F5) >>> 0;
                let t = a;
                t = Math.imul(t ^ (t >>> 15), t | 1);
                t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
                return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
            };
        }
        const zufall = duo ? saatZufall(duo.seed) : Math.random;
        const mische = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(zufall() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
        // Liefert Werte von 0 bis 1, die sich über je 20 Blöcke gleich verteilen.
        function naechsteArt() {
            if (!artStapel.length) artStapel.push(...mische(Array.from({ length: 20 }, (_, i) => (i + zufall()) / 20)));
            return artStapel.pop();
        }
        // x-Position aus fünf Spalten, jede einmal je Durchgang und nie zweimal direkt nacheinander.
        function naechstesX(breite) {
            if (!spaltenStapel.length) {
                spaltenStapel.push(...mische([0, 1, 2, 3, 4]));
                if (spaltenStapel[4] === letzteSpalte) spaltenStapel.unshift(spaltenStapel.pop());
            }
            letzteSpalte = spaltenStapel.pop();
            return (letzteSpalte + zufall()) / 5 * (canvas.width - breite);
        }
        let postPortalGrace = 0; 
        let themeHue = mode === 1 ? 120 : (mode === 2 ? 200 : 280);

        // Was diese Runde wirklich eingebracht hat (samt Raum-Bonus), für den lila-weißen Baustein.
        let rundenXP = 0;
        let portale = 0; // durchquerte Portale in dieser Runde
        let rundenCredits = 0; // aus Portalen, die Anomalie nimmt sie wieder weg
        let gebuchteCredits = 0; // davon schon gespeichert
        let rundenZellen = 0, gebuchteZellen = 0; // vom Schmuggler; die Anomalie nimmt auch sie
        let flieger = [], fliegerNr = 0; // Schmuggler und goldener Flieger
        let strecke = 0; // wie totalScore, läuft im Duo aber auch beim Zuschauen weiter
        let blockNr = 0; // im Duo tragen dieselben Blöcke auf beiden Handys dieselbe Nummer
        let duoGruen = 0, duoStoer = 0; // sammeln die zusätzlichen Duo-Blöcke an
        let rundenSchmuggler = 0, rundenGold = 0; // gefasste Flieger, für Bericht und Karte
        // Gemeinsame Beute: was einer einsammelt, ist auch beim anderen weg.
        const genommen = new Set(), gefangen = new Set(), meineBeute = [], meineFaenge = [];
        let funken = [], letzterStand = null, sendeSofort = false, verlassen = false;
        // Rettungsschlüssel: wer noch fliegt, kann den anderen damit zurückholen.
        let schluessel = null, schluesselAb = null, schluesselFern = null;
        let rettungen = 0, gerettet = 0, rettungenGesehen = 0, rettungBis = 0, schutzBis = 0, knopfStil = '';
        let zeichen = null, zeichenGesehen = 0, marke = null; // Zeigefinger des Zuschauers
        let portaleVerpasst = 0; // beim Zuschauen durchlaufen, zählt nicht

        // Erst ab dem Tempo, das man in FLUX 1200 bei Score 4000 hat (nach dem 5. Portal).
        const SCHMUGGLER_TEMPO = 2.5 + 5 * PORTAL_PLUS;
        let schmugglerAb = null; // Score, ab dem der nächste auftauchen darf
        let goldAb = null; // dasselbe für den goldenen Flieger (solo ist immer nur einer von beiden unterwegs)
        let bericht = null;
        let lebt = true; // im Duo: nach einem Absturz schaut man dem Partner nur noch zu
        let partnerX = null, partnerGemeldet = false, duoNeuerRekord = false;
        // Flug ist vorbei: Highscore, Beute und Bericht speichern.
        function schliesseFlugAb(ende, vorlaeufig) {
            const neuerHighscore = saveHighscore();
            sichereFlug(!!vorlaeufig);
            bericht = { t: Date.now(), modul: modell, score: Math.floor(totalScore), portale: portale - portaleVerpasst, credits: rundenCredits, xp: Math.round(rundenXP) || 0, zellen: rundenZellen, schmuggler: rundenSchmuggler, gold: rundenGold, hs: neuerHighscore, ende: ende, ...(duo ? { duo: duo.partnerName, rettungen: rettungen, gerettet: gerettet } : {}) };
            // Im Duo erst am Ende, wenn auch der Stand des Partners feststeht.
            if (!duo && typeof window.speichereFlugbericht === 'function') window.speichereFlugbericht(bericht);
            return neuerHighscore;
        }
        function sichereFlug(mittendrin) {
            if (typeof window.speichereFlug !== 'function') return;
            window.speichereFlug(rundenCredits - gebuchteCredits, mittendrin, rundenZellen - gebuchteZellen);
            gebuchteCredits = rundenCredits;
            gebuchteZellen = rundenZellen;
        }
        const stand = () => window.playerLevel * 100 + window.playerXP;
        function gibXP(wert) {
            if (typeof window.updateXP !== 'function') return;
            const vorher = stand();
            window.updateXP(wert, true); // gespeichert wird gesammelt
            rundenXP += stand() - vorher;
        }

        function moveShip(x) {
            if (pausiert) return; // in der Pause wird nicht heimlich ausgewichen
            shipX = Math.max(shipW, Math.min(canvas.width - shipW, x));
        }

        canvas.addEventListener('pointerdown', e => {
            if (!duo || lebt || !gameActive) return;
            const rect = canvas.getBoundingClientRect();
            zeichen = { n: (zeichen ? zeichen.n : 0) + 1, x: (e.clientX - rect.left) / rect.width };
            sendeSofort = true;
            funke(zeichen.x * canvas.width, canvas.height - 40);
        });

        canvas.addEventListener('touchmove', e => {
            e.preventDefault();
            const rect = canvas.getBoundingClientRect();
            moveShip(e.touches[0].clientX - rect.left);
        }, {passive: false});

        // Finger vom Spielfeld genommen = Pause (zählt wie der Knopf). Ein kurzes Antippen zählt nicht,
        // und sind die Pausen verbraucht, fliegt das Schiff einfach weiter.
        let fingerSeit = 0;
        canvas.addEventListener('touchstart', () => { fingerSeit = performance.now(); }, {passive: true});
        canvas.addEventListener('touchend', e => {
            if (e.targetTouches.length || performance.now() - fingerSeit < 250) return;
            if (pausenUebrig > 0) pausiere();
        });

        canvas.addEventListener('mousemove', e => {
            const rect = canvas.getBoundingClientRect();
            moveShip(e.clientX - rect.left);
        });

        function generateDate() {
            const seltsam = window.seltenesZiel && window.seltenesZiel();
            if (seltsam) return seltsam;
            let r = Math.random();
            if (mode === 1) return Math.floor(Math.random() * (2350 - 1750 + 1)) + 1750 + " n. Chr.";
            if (mode === 2) return r < 0.5 ? Math.floor(Math.random() * 1750) + " n. Chr." : Math.floor(Math.random() * (4000 - 2351 + 1)) + 2351 + " n. Chr.";
            return r < 0.5 ? Math.floor(Math.random() * 5000) + 1 + " v. Chr." : Math.floor(Math.random() * 5999) + 4001 + " n. Chr.";
        }

        function triggerGlitch() {
            container.classList.remove('glitch-retro', 'glitch-cyber', 'glitch-warp');
            void container.offsetWidth; 
            if (mode === 1) container.classList.add('glitch-retro');
            else if (mode === 2) container.classList.add('glitch-cyber');
            else container.classList.add('glitch-warp');
            if (typeof playBeep === 'function') playBeep(1200, 0.1);
        }

        function saveHighscore() {
            let finalScore = Math.floor(totalScore);
            let isNewHigh = false;
            
            if (duo) {
                const feld = 'hsDuo' + (mode === 1 ? 1200 : (mode === 2 ? 3000 : 4400));
                if (finalScore <= (window[feld] || 0)) return false;
                window[feld] = finalScore;
                if (typeof window.speichereDuoRekord === 'function') window.speichereDuoRekord(feld, finalScore);
                return true;
            }
            if (mode === 1 && finalScore > window.hs1200) { window.hs1200 = finalScore; isNewHigh = true; }
            if (mode === 2 && finalScore > window.hs3000) { window.hs3000 = finalScore; isNewHigh = true; }
            if (mode === 3 && finalScore > window.hs4400) { window.hs4400 = finalScore; isNewHigh = true; }
            
            if (isNewHigh) {
                const modellName = mode === 1 ? 'FLUX 1200' : (mode === 2 ? 'FLUX 3000' : 'FLUX 4400');
                if (typeof window.logEreignis === 'function') window.logEreignis('Neuer Highscore bei ' + modellName + ': ' + finalScore + ' Punkte.');
            }
            return isNewHigh;
        }

        function vibriere(muster) {
            if (navigator.vibrate) navigator.vibrate(muster);
        }

        // --- Duo ---
        const duoStand = () => ({
            x: shipX / canvas.width, p: Math.floor(totalScore), tot: !lebt, n: frameCount, aus: verlassen,
            g: meineBeute.slice(-20), c: meineFaenge.slice(-6),
            r: rettungen, u: frameCount < schutzBis, z: zeichen,
            k: schluessel ? { x: schluessel.x / canvas.width, y: schluessel.y, t: schluessel.phase === 'schimmer' || schluessel.phase === 'sturz' ? schluessel.tx / canvas.width : -1 } : null,
            f: ichLenke() ? flieger.map(s => ({ i: s.id, x: s.x / canvas.width, y: s.y, v: s.vx / canvas.width, g: s.gold })) : []
        });
        const funke = (x, y) => funken.push({ x: x, y: y, n: 16 });
        const partnerDa = () => partnerX !== null && !!duo.partner && !duo.partner.tot && !duo.partnerWeg();

        // Im Duo beendet ein Absturz nur den eigenen Flug, danach wird zugeschaut.
        function duoAbsturz(reason) {
            if (!lebt) return;
            lebt = false;
            schluessel = null;
            knopfStil = actionBtn.style.cssText;
            vibriere([120, 60, 200]);
            if (typeof playBeep === 'function') playBeep(200, 0.4);
            container.style.borderColor = '#f44';
            const statusEl = document.getElementById('mg-status');
            statusEl.innerText = '[ ABSTURZ ]';
            statusEl.style.color = '#f44';
            duoNeuerRekord = schliesseFlugAb(reason, true) || duoNeuerRekord;
            duo.sende(duoStand());
            actionBtn.textContent = 'Zuschauen beenden';
            actionBtn.style.borderColor = actionBtn.style.color = '#f44';
            actionBtn.style.background = 'rgba(255,0,0,0.1)';
        }

        // Der andere hat den Schlüssel gefangen: weiterfliegen, kurz unverwundbar.
        function duoZurueck() {
            lebt = true;
            gerettet++;
            schutzBis = frameCount + 180;
            schluesselFern = null;
            vibriere([40, 40, 40, 40, 160]);
            container.style.borderColor = 'var(--neon-color)';
            const statusEl = document.getElementById('mg-status');
            statusEl.innerText = '[ GERETTET ]';
            statusEl.style.color = '#67e8f9';
            actionBtn.textContent = 'Duo-Flug verlassen';
            actionBtn.style.cssText = knopfStil;
            sendeSofort = true;
        }

        function zeichneSchluessel(x, y) {
            const fluegel = Math.sin(frameCount / 4) * 5;
            ctx.save(); ctx.translate(x, y);
            ctx.shadowBlur = 16; ctx.shadowColor = '#67e8f9';
            ctx.fillStyle = 'rgba(165,243,252,0.75)';
            for (const seite of [-1, 1]) {
                ctx.beginPath(); ctx.moveTo(seite * 5, -4);
                ctx.quadraticCurveTo(seite * 24, -16 - fluegel, seite * 27, -2 - fluegel);
                ctx.quadraticCurveTo(seite * 16, 2, seite * 5, 3); ctx.fill();
            }
            ctx.strokeStyle = '#fef9c3'; ctx.lineWidth = 3; ctx.beginPath();
            ctx.arc(0, -8, 6, 0, 2 * Math.PI);
            ctx.moveTo(0, -2); ctx.lineTo(0, 16);
            ctx.moveTo(0, 9); ctx.lineTo(7, 9);
            ctx.moveTo(0, 15); ctx.lineTo(6, 15);
            ctx.stroke();
            ctx.restore();
        }

        // Hier taucht der Schlüssel gleich hinab.
        function zeichneSchimmer(x) {
            const y = canvas.height - 40, puls = (frameCount % 30) / 30;
            ctx.save();
            ctx.strokeStyle = 'rgba(103,232,249,' + (1 - puls) + ')'; ctx.lineWidth = 2;
            ctx.beginPath(); ctx.arc(x, y, 8 + puls * 18, 0, 2 * Math.PI); ctx.stroke();
            ctx.fillStyle = '#a5f3fc';
            for (let i = 0; i < 6; i++) {
                const hoch = (frameCount * 3 + i * 37) % 110;
                ctx.globalAlpha = 1 - hoch / 110;
                ctx.fillRect(x - 15 + (i * 13) % 30, y - hoch, 2, 6);
            }
            ctx.restore();
        }

        // Läuft auf dem Handy dessen, der noch fliegt: erscheinen, kreisen, Schimmer, Sturzflug - und wieder.
        function schluesselSchritt() {
            const p = duo.partner;
            if (!lebt || !p || !p.tot || duo.partnerWeg() || frameCount < rettungBis) {
                schluessel = null;
                if (p && !p.tot) schluesselAb = null;
                return;
            }
            if (schluesselAb === null) schluesselAb = frameCount + 600; // 10 Sekunden nach dem Absturz
            const breite = canvas.width, zeile = canvas.height - 40, oben = 130;
            const innen = x => Math.max(30, Math.min(breite - 30, x));
            if (!schluessel) {
                if (frameCount < schluesselAb) return;
                schluessel = { x: innen(Math.random() * breite), y: -30, phase: 'an', t: 0, alter: 0, tx: 0, y0: 0, haken: false };
                const statusEl = document.getElementById('mg-status');
                statusEl.innerText = 'Rettungsschlüssel!';
                statusEl.style.color = '#67e8f9';
            }
            const k = schluessel;
            const weiter = phase => { k.phase = phase; k.t = 0; };
            k.t++; k.alter++;
            if (k.phase === 'an') {
                k.y += (oben - k.y) * 0.06;
                if (k.t >= 50) weiter('schweb');
            } else if (k.phase === 'schweb') {
                k.x = innen(k.x + Math.sin(k.alter / 17) * 2.6);
                k.y += (oben + Math.sin(k.alter / 9) * 10 - k.y) * 0.2;
                if (k.t >= 70) {
                    if (k.alter >= 700) weiter('weg'); // nach rund 12 Sekunden zieht er weiter
                    else { k.tx = innen(30 + Math.random() * (breite - 60)); weiter('schimmer'); }
                }
            } else if (k.phase === 'schimmer') {
                k.x += (k.tx - k.x) * 0.03;
                k.y += (oben - 20 + Math.sin(k.alter / 5) * 4 - k.y) * 0.2;
                if (k.t >= 60) { k.y0 = k.y; k.haken = false; weiter('sturz'); }
            } else if (k.phase === 'sturz') {
                // Steht man schon an der Stelle, schlägt er kurz vorher einen Haken.
                if (!k.haken && k.y > 280) {
                    k.haken = true;
                    if (Math.abs(shipX - k.tx) < 50) k.tx = innen(k.tx + (k.tx >= shipX ? 55 : -55));
                } else if (k.y > 330 && Math.abs(shipX - k.x) < 60) k.tx = innen(k.tx + (k.x >= shipX ? 1.5 : -1.5));
                k.x += Math.max(-6, Math.min(6, (k.tx - k.x) * 0.2));
                k.y = k.y0 + (zeile + 12 - k.y0) * Math.min(1, k.t / 62);
                if (k.t >= 70) weiter('steig');
            } else if (k.phase === 'steig') {
                k.y += (oben - k.y) * 0.08;
                if (k.t >= 45) weiter('schweb');
            } else {
                k.y -= 5;
                if (k.y < -40) { schluessel = null; schluesselAb = frameCount + 1200; return; } // der nächste in 20 Sekunden
            }

            const g = 14;
            if (k.x - g < shipX + shipW / 2 && k.x + g > shipX - shipW / 2 && k.y - g < zeile + shipH / 2 && k.y + g > zeile - shipH / 2) {
                rettungen++;
                rettungBis = frameCount + 180;
                schluessel = null;
                schluesselAb = null;
                sendeSofort = true;
                const statusEl = document.getElementById('mg-status');
                statusEl.innerText = duo.partnerName + ' gerettet!';
                statusEl.style.color = '#67e8f9';
                vibriere([40, 30, 40, 30, 120]);
                if (typeof playBeep === 'function') playBeep(2400, 0.2);
                return;
            }
            if (k.phase === 'schimmer' || k.phase === 'sturz') zeichneSchimmer(k.tx);
            zeichneSchluessel(k.x, k.y);
        }

        // Anderes Schiff, Hinweise und der eigene Stand für den Partner.
        function duoSchritt() {
            const p = duo.partner, name = duo.partnerName;
            if (p && p !== letzterStand) { // neue Meldung vom anderen
                letzterStand = p;
                Object.values(p.g || {}).forEach(id => genommen.add(id));
                Object.values(p.c || {}).forEach(id => {
                    gefangen.add(id);
                    const s = flieger.find(f => f.id === id);
                    if (s) { funke(s.x, s.y); fliegerFort(s); }
                });
                uebernehme(p);
                if ((Number(p.r) || 0) > rettungenGesehen) { rettungenGesehen = Number(p.r); if (!lebt) duoZurueck(); }
                if (p.z && p.z.n > zeichenGesehen) { zeichenGesehen = p.z.n; marke = { x: p.z.x * canvas.width, bis: frameCount + 100 }; }
            }
            // Kurzer lila Ring, wo der andere gerade etwas weggeschnappt hat.
            funken = funken.filter(f => f.n-- > 0);
            funken.forEach(f => {
                ctx.strokeStyle = 'rgba(216,180,254,' + (f.n / 16) + ')'; ctx.lineWidth = 2;
                ctx.beginPath(); ctx.arc(f.x, f.y += speed, 22 - f.n, 0, 2 * Math.PI); ctx.stroke();
            });
            schluesselSchritt();
            // Wer zuschaut, sieht den Schlüssel des anderen.
            if (!lebt && p && p.k && !p.tot) {
                const zx = p.k.x * canvas.width;
                if (!schluesselFern) schluesselFern = { x: zx, y: p.k.y };
                schluesselFern.x += (zx - schluesselFern.x) * 0.3;
                schluesselFern.y += (p.k.y - schluesselFern.y) * 0.3;
                if (p.k.t >= 0) zeichneSchimmer(p.k.t * canvas.width);
                zeichneSchluessel(schluesselFern.x, schluesselFern.y);
            } else schluesselFern = null;
            if (marke && frameCount < marke.bis) { // "Hier!" vom Zuschauer
                const y = canvas.height - 75 + Math.sin(frameCount / 5) * 4;
                ctx.fillStyle = '#d8b4fe';
                ctx.beginPath(); ctx.moveTo(marke.x - 9, y - 12); ctx.lineTo(marke.x + 9, y - 12); ctx.lineTo(marke.x, y); ctx.fill();
            }
            if (sendeSofort || frameCount % 6 === 0) { sendeSofort = false; duo.sende(duoStand()); }
            if (p && !p.tot && !duo.partnerWeg() && typeof p.x === 'number') {
                const ziel = p.x * canvas.width;
                partnerX = partnerX === null ? ziel : partnerX + (ziel - partnerX) * 0.3;
                ctx.save();
                ctx.globalAlpha = p.u && frameCount % 12 >= 7 ? 0.1 : 0.45; // frisch gerettet: blinkt
                drawShip(partnerX, canvas.height - 40);
                ctx.globalAlpha = 0.85;
                ctx.fillStyle = '#d8b4fe'; ctx.font = '10px monospace'; ctx.textAlign = 'center';
                ctx.fillText(name, partnerX, canvas.height - 68);
                ctx.restore();
            }
            if (!lebt) {
                // Nach einer Rettung kurz warten, bis der andere sich zurückmeldet.
                if (duo.partnerRaus() && !(frameCount < rettungBis && !duo.partnerWeg())) { duoEnde(); return; }
                ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillRect(0, 30, canvas.width, 30);
                ctx.fillStyle = '#f66'; ctx.font = 'bold 12px monospace'; ctx.textAlign = 'center';
                ctx.fillText('DU BIST RAUS – ' + name + ' fliegt weiter', canvas.width / 2, 49, canvas.width - 12);
                ctx.fillStyle = '#a5f3fc'; ctx.font = '10px monospace';
                ctx.fillText(p && p.k ? 'Schlüssel da! Tippe, um ihn zu lotsen' : 'Ein Schlüssel kann dich retten', canvas.width / 2, 74, canvas.width - 12);
                return;
            }
            if (partnerGemeldet && p && !p.tot && !duo.partnerWeg()) {
                partnerGemeldet = false;
                const statusEl = document.getElementById('mg-status');
                statusEl.innerText = name + ' ist zurück';
                statusEl.style.color = '#67e8f9';
            }
            if (!partnerGemeldet && duo.partnerRaus()) {
                partnerGemeldet = true;
                const statusEl = document.getElementById('mg-status');
                statusEl.innerText = name + (p && p.tot ? ' ist raus' : ' ist weg');
                statusEl.style.color = '#d8b4fe';
            }
        }

        // Für mich ist der Duo-Flug vorbei (Partner auch raus, oder selbst verlassen).
        function duoEnde() {
            if (!gameActive) return;
            duoAbsturz('Duo-Flug verlassen');
            gameActive = false;
            cancelAnimationFrame(bildAnfrage);
            sichereFlug(false); // jetzt endgültig
            bericht.duoScore = Number(duo.partner && duo.partner.p) || 0;
            if (typeof window.speichereFlugbericht === 'function') window.speichereFlugbericht(bericht);
            verlassen = true;
            duo.sende(duoStand());
            duo.beenden();

            const mitte = canvas.width / 2, hoehe = canvas.height / 2;
            ctx.fillStyle = 'rgba(20,0,35,0.82)'; ctx.fillRect(0, 0, canvas.width, canvas.height);
            ctx.textAlign = 'center';
            ctx.fillStyle = '#d8b4fe'; ctx.font = 'bold 20px monospace'; ctx.fillText('DUO-FLUG BEENDET', mitte, hoehe - 55);
            ctx.fillStyle = '#ffcc00'; ctx.font = 'bold 16px monospace';
            ctx.fillText('DU: ' + Math.floor(totalScore), mitte, hoehe - 10);
            ctx.fillText(duo.partnerName + ': ' + bericht.duoScore, mitte, hoehe + 18);
            if (duoNeuerRekord) { ctx.fillStyle = '#0f8'; ctx.fillText('NEUER DUO-REKORD!', mitte, hoehe + 58); }

            actionBtn.innerText = 'WEITER';
            actionBtn.onclick = () => zeigeFlugbericht(Math.floor(totalScore), duoNeuerRekord);
            actionBtn.style.borderColor = actionBtn.style.color = '#fff';
            actionBtn.style.background = 'rgba(255,255,255,0.1)';
        }

        function gameOver(reason) {
            if (duo) { duoAbsturz(reason); return; }
            gameActive = false;
            vibriere([120, 60, 200]);
            let isNewHigh = schliesseFlugAb(reason);
            let finalScore = Math.floor(totalScore);

            if (typeof playBeep === 'function') playBeep(200, 0.4);
            container.style.borderColor = "#f44";
            document.getElementById('mg-status').innerText = "[ ABSTURZ ]";
            document.getElementById('mg-status').style.color = "#f44";
            
            ctx.fillStyle = "rgba(255, 0, 0, 0.3)";
            ctx.fillRect(0, 0, canvas.width, canvas.height);
            ctx.fillStyle = "#fff";
            ctx.textAlign = "center";
            
            ctx.font = "bold 22px monospace";
            ctx.fillText("SYSTEM-AUSFALL", canvas.width/2, canvas.height/2 - 30);
            
            ctx.font = "12px monospace";
            ctx.fillText(reason, canvas.width/2, canvas.height/2 - 5);
            
            ctx.font = "bold 18px monospace";
            ctx.fillStyle = "#ffcc00";
            ctx.fillText("SCORE: " + finalScore, canvas.width/2, canvas.height/2 + 30);

            if (isNewHigh) {
                ctx.fillStyle = "#0f8";
                ctx.fillText("NEUER HIGHSCORE!", canvas.width/2, canvas.height/2 + 55);
            }
            
            actionBtn.innerText = "WEITER";
            actionBtn.onclick = () => zeigeFlugbericht(finalScore, isNewHigh);
            actionBtn.style.borderColor = "#fff";
            actionBtn.style.color = "#fff";
            actionBtn.style.background = "rgba(255,255,255,0.1)";
        }

        // Nach dem Absturz: Bilanz der Runde, "Schließen" führt zurück zur Modul-Wahl.
        function zeigeFlugbericht(score, neuerHighscore) {
            if (typeof triggerScan === 'function') triggerScan();
            const zeile = (name, wert) => `<div style="display:flex; justify-content:space-between; gap:12px; padding:10px 0; border-bottom:1px solid rgba(0,255,136,0.25);"><span>${name}</span><b style="color:#ffcc00;">${wert}</b></div>`;
            const fang = (anzahl, name, gold, farbe, grund) => `<div style="flex:1; text-align:center; padding:8px 4px; border:1px solid ${farbe}; border-radius:10px; background:${grund}; color:${farbe}; opacity:${anzahl ? 1 : 0.35};">
                    <canvas data-fang="${gold ? 'gold' : 'lila'}" width="96" height="72" style="width:72px; height:54px;"></canvas>
                    <div style="font-size:1.5em; font-weight:bold;">${anzahl} ×</div><div style="font-size:0.85em;">${name} gefasst</div></div>`;
            document.getElementById('content-body').innerHTML = '<h3>Flug-Bericht</h3>' +
                `<div style="font-family:monospace; color:#0f8; margin-bottom:20px; text-align:left;">` +
                zeile('Modul', modell) +
                (duo ? zeile('Duo-Flug mit', window.escHtml(duo.partnerName)) + zeile('Score von ' + window.escHtml(duo.partnerName), (bericht.duoScore || 0).toLocaleString('de-DE')) : '') +
                zeile('Score', score.toLocaleString('de-DE')) +
                (duo && bericht.rettungen ? zeile(window.escHtml(duo.partnerName) + ' gerettet', bericht.rettungen + ' ×') : '') +
                (duo && bericht.gerettet ? zeile('Selbst gerettet worden', bericht.gerettet + ' ×') : '') +
                zeile('Portale durchquert', bericht.portale) +
                zeile('Credits erhalten', rundenCredits.toLocaleString('de-DE')) +
                zeile('XP erhalten', (Math.round(rundenXP) || 0).toLocaleString('de-DE')) +
                (rundenZellen ? zeile('Materiezellen erhalten', rundenZellen) : '') +
                (rundenSchmuggler || rundenGold ? '<div style="display:flex; gap:10px; margin-top:14px;">' +
                    fang(rundenSchmuggler, 'Schmuggler', false, '#c084fc', 'rgba(168,85,247,0.14)') +
                    fang(rundenGold, 'Goldflieger', true, '#ffd700', 'rgba(255,215,0,0.12)') + '</div>' : '') +
                (neuerHighscore ? '<div style="text-align:center; margin-top:14px; font-weight:bold;">' + (duo ? 'NEUER DUO-REKORD!' : 'NEUER HIGHSCORE!') + '</div>' : '') +
                '</div><button class="modell-btn" id="flug-teilen">📤 KARTE TEILEN</button>' +
                '<button class="modell-btn" onclick="f_buchen()">SCHLIESSEN</button>';

            document.querySelectorAll('#content-body canvas[data-fang]').forEach(l => window.zeichneSchmuggler(l.getContext('2d'), 48, 24, mode, l.dataset.fang === 'gold'));
            const karte = window.flugKarte(bericht);
            document.getElementById('flug-teilen').onclick = () => {
                if (window.zeigeShareKarte) window.zeigeShareKarte(karte);
            };
        }

        function drawBackground() {
            if (mode === 1) {
                ctx.fillStyle = "#000"; ctx.fillRect(0, 0, canvas.width, canvas.height);
            } else if (mode === 2) {
                ctx.fillStyle = `hsla(${themeHue}, 50%, 10%, 0.8)`; ctx.fillRect(0, 0, canvas.width, canvas.height);
                ctx.strokeStyle = `hsla(${themeHue}, 100%, 50%, 0.2)`; ctx.lineWidth = 1; ctx.beginPath();
                for(let i=0; i<canvas.width; i+=40) { ctx.moveTo(i, 0); ctx.lineTo(i, canvas.height); }
                for(let i=(frameCount*speed)%40; i<canvas.height; i+=40) { ctx.moveTo(0, i); ctx.lineTo(canvas.width, i); }
                ctx.stroke();
            } else {
                ctx.fillStyle = `hsla(${themeHue}, 80%, 5%, 0.4)`; ctx.fillRect(0, 0, canvas.width, canvas.height);
                ctx.fillStyle = "#fff";
                for(let i=0; i<5; i++) ctx.fillRect(Math.random()*canvas.width, Math.random()*canvas.height, 2, Math.random()*50 + 20);
            }
        }

        function drawShip(x, y) {
            ctx.save(); ctx.translate(x, y);
            if (mode === 1) { 
                ctx.strokeStyle = "#0f0"; ctx.lineWidth = 2; ctx.beginPath(); 
                ctx.moveTo(0, -shipH/2); ctx.lineTo(-shipW/2, shipH/2); ctx.lineTo(shipW/2, shipH/2); ctx.closePath(); ctx.stroke();
            } else if (mode === 2) { 
                ctx.fillStyle = "#0ff"; ctx.shadowBlur = 10; ctx.shadowColor = "#0ff"; ctx.beginPath(); 
                ctx.moveTo(0, -shipH/2); ctx.lineTo(-shipW/2, shipH/2); ctx.lineTo(shipW/2, shipH/2); ctx.fill();
                ctx.fillStyle = "#f0f"; ctx.fillRect(-4, shipH/2, 8, Math.random()*15 + 5);
            } else { 
                ctx.fillStyle = "#fff"; ctx.shadowBlur = 20; ctx.shadowColor = "#f0f"; ctx.beginPath(); 
                ctx.moveTo(0, -shipH/2 - 10); ctx.lineTo(-shipW/2 - 5, shipH/2); ctx.lineTo(shipW/2 + 5, shipH/2); ctx.fill();
                ctx.fillStyle = "#0ff"; ctx.fillRect(-6, shipH/2, 12, Math.random()*30 + 10);
            }
            ctx.restore();
        }

        function loop(jetzt) {
            if (!gameActive || pausiert || !container.isConnected) return;
            if (duo) {
                // Beide fliegen nach der gemeinsamen Uhr; nach einem Hänger zügig aufholen.
                const soll = Math.floor((performance.now() - duo.startLokal) / SCHRITT_MS);
                for (let n = 0; gameActive && frameCount < soll && n < 3; n++) schritt();
                if (gameActive) bildAnfrage = requestAnimationFrame(loop);
                return;
            }
            // Nach einem Hänger höchstens 100 ms nachholen, sonst spränge das Schiff durch die Wand.
            offeneZeit += letzteZeit === null ? SCHRITT_MS : Math.min(jetzt - letzteZeit, 100);
            letzteZeit = jetzt;
            // 1 ms Spielraum, damit leicht schwankende Bildabstände nicht ruckeln.
            while (gameActive && offeneZeit >= SCHRITT_MS - 1) { offeneZeit -= SCHRITT_MS; schritt(); }
            if (gameActive) bildAnfrage = requestAnimationFrame(loop);
        }

        function schritt() {
            frameCount++;
            
            if (anlauf) {
                const anteil = (++anlauf.schritt * SCHRITT_MS) / ANLAUF_MS;
                if (anteil < 1) speed = anlauf.von + (anlauf.ziel - anlauf.von) * anteil;
                else { speed = anlauf.ziel; anlauf = null; }
            } else if (speed < targetSpeed) speed += 0.002;
            
            schritteSeitPortal++;
            if (lebt) totalScore += (speed * 0.2); 
            strecke += speed * 0.2;
            
            document.getElementById('mg-score').innerText = "Score: " + Math.floor(totalScore);
            
            drawBackground();

            if (schritteSeitPortal >= PORTAL_SCHRITTE) {
                schritteSeitPortal = 0; 
                let gapW = 70; 
                let gapX = zufall() * (canvas.width - gapW);
                objects.push({ type: 'portal', y: -30, h: 15, gapX: gapX, gapW: gapW, date: generateDate(), passed: false });
                postPortalGrace = 250; 
            } else if ((PORTAL_SCHRITTE - schritteSeitPortal) * speed > 300) { // kurz vor dem Portal bleibt es frei
                if (postPortalGrace > 0) {
                    postPortalGrace -= speed; 
                } else if ((seitBlock += speed) >= Math.max(82, 10 * speed)) {
                    seitBlock = 0;
                    let r = naechsteArt();
                    
                    // FLUX 4400 verteilt wie FLUX 3000 nach dem zweiten Portal.
                    const wie3000 = mode === 3;
                    const stufe = wie3000 ? portale + 2 : portale;
                    let probGood = mode === 1 ? 0.70 : (mode === 2 || wie3000 ? 0.64 : 0.57); 
                    
                    if (r < 0.25) { 
                        let variant = Math.floor(zufall() * 2);
                        objects.push({ type: 'deadly', x: naechstesX(40), y: -20, w: 40, h: 20, variant: variant, id: ++blockNr });
                    } else if (r < 0.35) { 
                        objects.push({ type: 'deadly_penalty', x: naechstesX(40), y: -20, w: 40, h: 20, id: ++blockNr });
                    } else if (r < probGood) { 
                        // Grüne Felder: anfangs 3 von 4, ab dem 3. Portal 7 von 8, ab dem 6. alle. Sonst bleibt die Stelle frei.
                        gruenNr++;
                        if (stufe >= 6 || gruenNr % (stufe >= 3 ? 8 : 4) !== 0) objects.push({ type: 'good', x: naechstesX(25), y: -20, w: 25, h: 25, id: ++blockNr });
                    } else { 
                        objects.push({ type: 'bad', x: naechstesX(35), y: -20, w: 35, h: 25, id: ++blockNr });
                    }
                    // Zusätzliche Stör-Blöcke, halb versetzt zwischen den anderen - in den ersten zwei Portalen häufiger.
                    zusatzStoer += stufe < 2 ? 0.35 : 0.15;
                    if (zusatzStoer >= 1) {
                        zusatzStoer -= 1;
                        objects.push({ type: 'bad', x: naechstesX(35), y: -20 - Math.max(82, 10 * speed) / 2, w: 35, h: 25, id: ++blockNr });
                    }
                    // Zu zweit wird geteilt: etwas mehr Beute (Energie +60 %, Stör +25 %), die gefährlichen wie solo.
                    if (duo) {
                        const reihe = Math.max(82, 10 * speed);
                        duoGruen += 0.6 * (probGood - 0.35) * (stufe >= 6 ? 1 : (stufe >= 3 ? 0.875 : 0.75));
                        duoStoer += 0.25 * (1 - probGood + (stufe < 2 ? 0.35 : 0.15));
                        if (duoGruen >= 1) { duoGruen -= 1; objects.push({ type: 'good', x: naechstesX(25), y: -20 - reihe * 0.28, w: 25, h: 25, id: ++blockNr }); }
                        if (duoStoer >= 1) { duoStoer -= 1; objects.push({ type: 'bad', x: naechstesX(35), y: -20 - reihe * 0.75, w: 35, h: 25, id: ++blockNr }); }
                    }
                }
            }

            let shipBox = { x: shipX - shipW/2, y: canvas.height - 40 - shipH/2, w: shipW, h: shipH };

            for (let i = objects.length - 1; i >= 0; i--) {
                let obj = objects[i];
                obj.y += speed;

                if (obj.type === 'portal') {
                    ctx.fillStyle = "#555"; 
                    ctx.fillRect(0, obj.y, obj.gapX, obj.h); 
                    ctx.fillRect(obj.gapX + obj.gapW, obj.y, canvas.width - (obj.gapX + obj.gapW), obj.h); 
                    
                    ctx.fillStyle = `hsla(${frameCount%360}, 100%, 60%, 0.9)`;
                    ctx.fillRect(obj.gapX, obj.y, obj.gapW, obj.h);
                    
                    ctx.fillStyle = "#fff"; ctx.font = "12px monospace"; ctx.textAlign = "left";
                    ctx.fillText("ZIEL: " + obj.date, 5, obj.y - 5);

                    if (obj.y < shipBox.y + shipBox.h && obj.y + obj.h > shipBox.y) {
                        if (lebt && frameCount >= schutzBis && (shipBox.x < obj.gapX || shipBox.x + shipBox.w > obj.gapX + obj.gapW)) {
                            gameOver("Kollision mit Barriere");
                            if (!duo) return;
                        }
                        if (!obj.passed) {
                            obj.passed = true;
                            portale++;
                            if (!lebt) portaleVerpasst++;
                            if (lebt) vibriere(40);
                            triggerGlitch();
                            themeHue = Math.random() * 360;
                            document.getElementById('mg-date-display').innerText = "Vektor: " + obj.date;
                            
                            targetSpeed += PORTAL_PLUS; 
                            
                            if (lebt) {
                                rundenCredits += portalCredits;
                                const statusEl = document.getElementById('mg-status');
                                statusEl.innerText = `+${portalCredits} Credits!`;
                                statusEl.style.color = "#ffcc00";
                            }
                        }
                    }
                } else {
                    if (duo && genommen.has(obj.id)) { funke(obj.x + obj.w / 2, obj.y + obj.h / 2); objects.splice(i, 1); continue; }
                    if (obj.type === 'deadly') {
                        if (obj.variant === 0) {
                            ctx.fillStyle = "#fff"; ctx.fillRect(obj.x, obj.y, obj.w, obj.h);
                            ctx.strokeStyle = "#f00"; ctx.lineWidth = 3; ctx.beginPath();
                            ctx.moveTo(obj.x, obj.y); ctx.lineTo(obj.x + obj.w, obj.y + obj.h);
                            ctx.moveTo(obj.x + obj.w, obj.y); ctx.lineTo(obj.x, obj.y + obj.h);
                            ctx.stroke();
                        } else {
                            ctx.fillStyle = "#ffcc00"; ctx.fillRect(obj.x, obj.y, obj.w, obj.h);
                            ctx.fillStyle = "#000"; 
                            ctx.fillRect(obj.x + 5, obj.y, 5, obj.h);
                            ctx.fillRect(obj.x + 15, obj.y, 5, obj.h);
                            ctx.fillRect(obj.x + 25, obj.y, 5, obj.h);
                        }
                    } else if (obj.type === 'deadly_penalty') {
                        ctx.fillStyle = "#f0f"; ctx.shadowBlur = 15; ctx.shadowColor = "#f0f";
                        ctx.fillRect(obj.x, obj.y, obj.w, obj.h);
                        ctx.fillStyle = "#fff"; ctx.shadowBlur = 0;
                        ctx.fillRect(obj.x + obj.w/4, obj.y + obj.h/4, obj.w/2, obj.h/2);
                    } else if (mode === 1) { 
                        ctx.strokeStyle = obj.type === 'good' ? "#0f0" : "#f44"; ctx.lineWidth = 2; ctx.strokeRect(obj.x, obj.y, obj.w, obj.h);
                    } else { 
                        ctx.fillStyle = obj.type === 'good' ? "#0f8" : "#f44"; ctx.shadowBlur = 10; ctx.shadowColor = ctx.fillStyle; ctx.fillRect(obj.x, obj.y, obj.w, obj.h); ctx.shadowBlur = 0;
                    }

                    if (lebt && (frameCount >= schutzBis || obj.type === 'good') && obj.x < shipBox.x + shipBox.w && obj.x + obj.w > shipBox.x && obj.y < shipBox.y + shipBox.h && obj.y + obj.h > shipBox.y) {
                        const statusEl = document.getElementById('mg-status');
                        
                        if (obj.type === 'deadly') {
                            gameOver("Kritischer Treffer");
                            if (!duo) return;
                            continue;
                        } else if (obj.type === 'deadly_penalty') {
                            // Kein Abzug, aber die XP dieser Runde sind weg (+ Winzigkeit gegen Rundungsfehler).
                            const verloren = rundenXP > 0.001 || rundenCredits > 0 || rundenZellen > 0;
                            rundenCredits = 0;
                            rundenZellen = 0;
                            if (rundenXP > 0.001) gibXP(1e-7 - rundenXP);
                            gameOver(verloren ? "Anomalie: Runden-Beute verloren!" : "Anomalie-Kollision");
                            if (!duo) return;
                            continue;
                        } else if (obj.type === 'good') {
                            gibXP(xpPlus);
                            if (typeof playBeep === 'function') playBeep(2000, 0.05);
                            statusEl.innerText = `+${xpPlus} XP`; statusEl.style.color = "#0f8";
                        } else if (obj.type === 'bad') {
                            gibXP(-xpMinus);
                            if (typeof playBeep === 'function') playBeep(300, 0.1);
                            statusEl.innerText = `-${xpMinus} XP`; statusEl.style.color = "#f44";
                            container.style.borderColor = "#f44";
                            setTimeout(() => { container.style.borderColor = "var(--neon-color)"; }, 200);
                        }
                        if (duo) { meineBeute.push(obj.id); sendeSofort = true; }
                        objects.splice(i, 1);
                        continue;
                    }
                }
                if (obj.y > canvas.height + 50) objects.splice(i, 1);
            }

            fliegeSchmuggler(shipBox);
            if (duo) duoSchritt();
            if (gameActive && lebt && (frameCount >= schutzBis || frameCount % 12 < 7)) drawShip(shipX, canvas.height - 40);
        }

        // --- Flieger ---
        // Sie fliegen in dieselbe Richtung (du holst sie nur langsam ein) und weichen seitlich aus.
        // Solo ist immer nur einer unterwegs, zu zweit von jeder Sorte einer. Zu zweit lenkt das
        // Handy des Gastgebers; der Gast zeigt dessen Flieger an und fängt selbst.
        function ichLenke() { return !duo || duo.rolle === 'wirt' || duo.partnerWeg(); }
        const sinkt = s => speed * (s.gold ? 0.52 : 0.45);

        function fliegerFort(s) {
            flieger = flieger.filter(f => f !== s);
            if (!ichLenke()) return;
            if (s.gold) goldAb = strecke + 3000 + Math.random() * 3000;
            else schmugglerAb = strecke + 2500 + Math.random() * 2500;
        }

        function neueFlieger() {
            // Nur zwischen zwei Portalen, damit keine Wand durch sie hindurchfährt.
            if (speed < SCHMUGGLER_TEMPO - 0.01 || (mode === 3 && portale < 1)) return; // 4400 erst nach dem 1. Portal
            if (schmugglerAb === null) { schmugglerAb = strecke + Math.random() * 500; goldAb = strecke + 800 + Math.random() * 2000; }
            if (schritteSeitPortal * speed < 700 || (PORTAL_SCHRITTE - schritteSeitPortal) * speed < 1250) return;
            for (const gold of [true, false]) {
                if (strecke < (gold ? goldAb : schmugglerAb) || flieger.some(f => !duo || f.gold === gold)) continue;
                flieger.push({ id: ++fliegerNr, x: 30 + Math.random() * (canvas.width - 60), y: -30, vx: 0, gold: gold, haken: 0, gehakt: false });
            }
        }

        function lenke(s) {
            const schiffe = [];
            if (lebt) schiffe.push(shipX);
            if (duo && partnerDa()) schiffe.push(partnerX);
            const vorsprung = (canvas.height - 40) - s.y;
            if (s.haken > 0) s.haken--; // mitten im Haken: Richtung halten
            else {
                const nah = schiffe.map(x => s.x - x).filter(d => Math.abs(d) < (s.gold ? 115 : 90));
                if (vorsprung > 0 && vorsprung < (s.gold ? 260 : 220) && nah.length) {
                    // Zwischen beiden Schiffen zögert er - so nimmt man ihn in die Zange.
                    if (nah.some(d => d > 0) && nah.some(d => d <= 0)) s.vx *= 0.8;
                    else s.vx = (nah[0] >= 0 ? 1 : -1) * (s.gold ? 3.4 : 2.2);
                } else s.vx *= 0.92;
            }
            // Der goldene bricht einmal zur anderen Seite aus, wenn man ihn an den Rand drängt.
            if (s.gold && !s.gehakt && vorsprung > 0 && vorsprung < 220 && (s.x <= 35 || s.x >= canvas.width - 35) && schiffe.some(x => Math.abs(s.x - x) < 100)) {
                s.gehakt = true; s.haken = 35;
                s.vx = (s.x < canvas.width / 2 ? 1 : -1) * 6;
            }

            // Sperr-Blöcke und Anomalien kommen schneller von oben: ihre Spalten meidet er.
            const halb = 18, sperrt = o => o.type === 'deadly' || o.type === 'deadly_penalty';
            if (!duo && s.y < 90) objects = objects.filter(o => !(sperrt(o) && o.y < 0 && s.x + halb > o.x && s.x - halb < o.x + o.w));
            const belegt = objects.filter(o => sperrt(o) && o.y < s.y + 16 && o.y + o.h > s.y - 170)
                .map(o => [o.x - halb, o.x + o.w + halb]).sort((a, b) => a[0] - b[0])
                .reduce((liste, feld) => { const v = liste[liste.length - 1]; if (v && feld[0] <= v[1]) v[1] = Math.max(v[1], feld[1]); else liste.push(feld); return liste; }, []);
            const spalte = x => belegt.find(([a, b]) => x > a && x < b);
            const rand = x => Math.max(20, Math.min(canvas.width - 20, x));
            let neuX = rand(s.x + s.vx);
            const drin = spalte(s.x);
            if (drin) { // raus zum näheren freien Rand
                const links = drin[0] >= 20 ? drin[0] : -Infinity, rechts = drin[1] <= canvas.width - 20 ? drin[1] : Infinity;
                const ziel = s.x - links <= rechts - s.x ? links : rechts, tempo = Math.max(3.5, speed * 0.8);
                if (Number.isFinite(ziel)) neuX = rand(s.x + Math.max(-tempo, Math.min(tempo, ziel - s.x)));
                s.vx = 0;
            } else if (spalte(neuX)) { neuX = s.x; s.vx = 0; } // beim Ausweichen nicht hineinfliegen
            s.x = neuX;
            s.y += sinkt(s);
        }

        // Gast: die gemeldeten Flieger übernehmen, umgerechnet auf den eigenen Schritt.
        function uebernehme(p) {
            if (ichLenke()) return;
            const alter = Math.max(0, Math.min(60, frameCount - (p.n || 0)));
            const liste = Object.values(p.f || {}).filter(f => !gefangen.has(f.i));
            flieger = flieger.filter(s => liste.some(f => f.i === s.id));
            liste.forEach(f => {
                let s = flieger.find(x => x.id === f.i);
                const neu = !s;
                if (neu) { s = { id: f.i, gold: !!f.g, haken: 0, gehakt: false }; flieger.push(s); fliegerNr = Math.max(fliegerNr, f.i); }
                s.vx = f.v * canvas.width;
                s.zx = f.x * canvas.width + s.vx * Math.min(alter, 12);
                s.zy = f.y + sinkt(s) * alter;
                if (neu) { s.x = s.zx; s.y = s.zy; }
            });
        }

        function faengt(s) {
            const statusEl = document.getElementById('mg-status');
            if (s.gold) {
                const beute = mode === 1 ? 300 : (mode === 2 ? 500 : 800); // FLUX 1200 / 3000 / 4400
                rundenCredits += beute;
                rundenGold++;
                statusEl.innerText = '+' + beute + ' Credits';
                statusEl.style.color = '#ffd700';
                vibriere([40, 30, 40, 30, 120]);
                if (typeof playBeep === 'function') playBeep(2400, 0.2);
            } else {
                const beute = mode === 1 ? 1 : (mode === 2 ? 2 : 4); // FLUX 1200 / 3000 / 4400
                rundenZellen += beute;
                rundenSchmuggler++;
                statusEl.innerText = '+' + beute + (beute === 1 ? ' Materiezelle' : ' Materiezellen');
                statusEl.style.color = '#c084fc';
                vibriere([40, 30, 80]);
                if (typeof playBeep === 'function') playBeep(1600, 0.15);
            }
        }

        function fliegeSchmuggler(shipBox) {
            const lenkt = ichLenke();
            if (lenkt) neueFlieger();
            for (const s of flieger.slice()) {
                if (lenkt) lenke(s);
                else { // zwischen zwei Meldungen selbst weiterrechnen
                    s.zy += sinkt(s); s.y += sinkt(s);
                    s.y += (s.zy - s.y) * 0.2;
                    s.x += (s.zx - s.x) * 0.3;
                }
                const g = s.gold ? 10 : 14; // der goldene muss genauer getroffen werden
                if (lebt && s.x - g < shipBox.x + shipBox.w && s.x + g > shipBox.x && s.y - g < shipBox.y + shipBox.h && s.y + g > shipBox.y) {
                    faengt(s);
                    if (duo) { meineFaenge.push(s.id); gefangen.add(s.id); sendeSofort = true; }
                    fliegerFort(s);
                    continue;
                }
                window.zeichneSchmuggler(ctx, s.x, s.y, mode, s.gold);
                if (lenkt && s.y > canvas.height + 50) fliegerFort(s);
            }
        }
        
        // Auch FLUX 3000 und 4400 beginnen im Tempo von FLUX 1200 und ziehen dann rasch an.
        if (startSpeed > 2.5) { anlauf = { von: 2.5, ziel: startSpeed, schritt: 0 }; speed = 2.5; }
        bildAnfrage = requestAnimationFrame(loop);

        // Wechselt man mitten im Flug die Ansicht, zählt das wie "Flug beenden".
        const waechter = setInterval(() => {
            if (gameActive && container.isConnected) return;
            clearInterval(waechter);
            if (!gameActive) return;
            gameActive = false;
            if (!duo) { schliesseFlugAb('Flug beendet'); return; }
            if (lebt) { lebt = false; schliesseFlugAb('Flug beendet'); }
            else sichereFlug(false);
            verlassen = true;
            duo.sende(duoStand());
            if (typeof window.speichereFlugbericht === 'function') window.speichereFlugbericht(bericht);
            duo.beenden();
        }, 500);

        // --- Pause ---
        function beendeFlug() {
            gameActive = false;
            cancelAnimationFrame(bildAnfrage);
            const neuerHighscore = schliesseFlugAb('Flug beendet');
            zeigeFlugbericht(Math.floor(totalScore), neuerHighscore);
        }

        // Sind die Pausen verbraucht, beendet derselbe Knopf den Flug - sonst käme man nur noch durch Absturz raus.
        function zeigeFlugKnopf() {
            actionBtn.style.visibility = '';
            if (pausenUebrig > 0) { actionBtn.textContent = 'Flug pausieren (noch ' + pausenUebrig + ')'; return; }
            actionBtn.textContent = 'Flug beenden';
            actionBtn.style.borderColor = actionBtn.style.color = '#f44';
            actionBtn.style.background = 'rgba(255,0,0,0.1)';
        }

        function pausiere() {
            if (!gameActive || pausiert || duo) return;
            if (pausenUebrig <= 0) { beendeFlug(); return; }
            pausenUebrig--;
            halteAn('Noch ' + pausenUebrig + (pausenUebrig === 1 ? ' Pause' : ' Pausen') + ' in diesem Flug');
        }

        // App verlassen oder Anruf: anhalten, auch mitten im Countdown.
        function beimVerlassen() {
            if (!gameActive || !container.isConnected) { document.removeEventListener('visibilitychange', beimVerlassen); return; }
            if (!document.hidden) return;
            if (duo) { duoEnde(); return; } // zu zweit gibt es keine Pause
            saveHighscore();
            sichereFlug(true);
            if (pausiert && container.querySelector('#mg-pause button')) return; // Pausenmenü steht schon
            halteAn('Automatisch angehalten - keine Pause verbraucht.');
        }
        document.addEventListener('visibilitychange', beimVerlassen);

        function halteAn(hinweis) {
            countdownNr++;
            const offen = container.querySelector('#mg-pause');
            if (offen) offen.remove();
            pausiert = true;
            cancelAnimationFrame(bildAnfrage);
            actionBtn.style.visibility = 'hidden';

            const menue = document.createElement('div');
            menue.id = 'mg-pause';
            menue.style.cssText = 'position:absolute; inset:0; z-index:5; display:flex; flex-direction:column; justify-content:center; gap:12px; padding:24px; background:rgba(0,0,0,0.85); text-align:center; font-family:monospace;';
            const titel = document.createElement('div');
            titel.textContent = 'PAUSE';
            titel.style.cssText = 'color:#0f8; font-size:22px; font-weight:bold; margin-bottom:8px;';
            menue.appendChild(titel);
            const rest = document.createElement('div');
            rest.textContent = pausenUebrig === 0 && !document.hidden ? 'Das war deine letzte Pause.' : hinweis;
            rest.style.cssText = 'color:#0f8; opacity:0.7; font-size:12px; margin-bottom:8px;';
            menue.appendChild(rest);
            const knopf = (text, klick, farbe) => {
                const k = document.createElement('button');
                k.className = 'modell-btn';
                k.textContent = text;
                k.style.flex = 'none';
                k.style.margin = '0';
                if (farbe) { k.style.color = farbe; k.style.borderColor = farbe; }
                k.onclick = () => { if (typeof playBeep === 'function') playBeep(1200, 0.03); klick(); };
                menue.appendChild(k);
            };
            knopf('Flug weiterführen', () => weiterNachCountdown(menue));
            knopf('Flug neu starten', () => { gameActive = false; schliesseFlugAb('Neu gestartet'); window.startMinigame(modell); });
            knopf('Flug beenden', beendeFlug, '#f44');
            container.appendChild(menue);
        }

        // 3-2-1, damit der Finger wieder am Schiff ist, bevor es weitergeht.
        function weiterNachCountdown(menue) {
            menue.textContent = '';
            const zahl = document.createElement('div');
            zahl.style.cssText = 'color:#fff; font-size:64px; font-weight:bold;';
            menue.style.background = 'rgba(0,0,0,0.35)';
            menue.style.pointerEvents = 'none'; // der Finger darf schon während des Countdowns ans Schiff
            menue.appendChild(zahl);
            let rest = 3;
            const nr = ++countdownNr;
            const zaehle = () => {
                if (!container.isConnected || nr !== countdownNr) return; // woanders hingewechselt oder neu angehalten
                if (rest === 0) {
                    menue.remove();
                    zeigeFlugKnopf();
                    pausiert = false;
                    // Wurde schon während eines Anlaufs pausiert, zählt dessen Zieltempo.
                    const von = Math.min(speed, startSpeed); // mitten im Start-Anlauf pausiert: nicht schneller weiter
                    anlauf = { von: von, ziel: anlauf ? anlauf.ziel : speed, schritt: 0 };
                    speed = von;
                    letzteZeit = null;
                    offeneZeit = 0;
                    bildAnfrage = requestAnimationFrame(loop);
                    return;
                }
                zahl.textContent = rest--;
                setTimeout(zaehle, 700);
            };
            zaehle();
        }
        actionBtn.onclick = pausiere;
        if (duo) { actionBtn.textContent = 'Duo-Flug verlassen'; actionBtn.onclick = duoEnde; }
    };


/* ==== next block ==== */


window.f_desc_choice = function() {
    if (typeof triggerScan === 'function') triggerScan();
    document.getElementById('content-body').innerHTML = `
        <h3 style="color: #0f8;">System-Einweisung</h3>
        <p style="font-size: 0.8em; margin-bottom: 25px; color: #0f8; opacity: 0.8;">Möchten Sie das Einsatz-Handbuch aufrufen?</p>
        <button class="modell-btn" onclick="window.f_showDescription(false)">Einweisung anzeigen</button>
        <button class="modell-btn" onclick="window.f_showDescription(true)">Anzeigen & Vorlesen</button>
        <button class="modell-btn" style="border-color: #f44; color: #f44;" onclick="window.f_start()">Nein, danke</button>
    `;
};

window.f_showDescription = function(withVoice) {
    if (typeof triggerScan === 'function') triggerScan();
    const txt = "System-Einweisung. Erstens: Eingabe und Missionen. Nutze das Eingabefeld am unteren Rand für alle Interaktionen. Tippe auf Missionen, um Aufträge zu starten. Missionen führen dich per GPS zu einem realen Ort in deiner Nähe. Unten rechts hilft dir dabei ein Kompass: Das Zifferblatt zeigt immer nach Norden, die Nadel zeigt unabhängig davon immer zum Missionsziel. Bist du nah genug dran, startet automatisch eine Kamera-Anomalie, die du einfangen musst. Mit log prüfst du deinen Fortschritt. Tippst du unten auf die Befehlszeile, siehst du alle Befehle. Zweitens: Flux-Kopplung. Dieses Modul wird ab Level 5 freigeschaltet. Hier steuerst du dein FLUX-Modul aktiv durch den instabilen Zeitstrom, sammelst XP und holst dir an den Portalen Credits. Was die Blöcke bedeuten, zeigt das Fragezeichen in der Modulwahl. Drittens: Komm-Link. Hier chattest du mit anderen Agenten in Echtzeit. Viertens: Status. Zeigt dir die aktuelle System-Diagnose. Springt der Status auf Warnung oder fällt die Kohärenz unter fünfzig Prozent, startet automatisch eine Krisensituation, die du lösen musst. Über den System-Reset-Button unter Status kannst du die Zeitlinie auch jederzeit selbst manuell stabilisieren. Fünftens: Agentur-Basis. Deine unterirdische Anlage mit zwei Ansichten. Die Aktive Basis zeigt einen Aufzug-Querschnitt durch alle deine Räume. Im Basisausbaumenü kaufst und baust du neue Räume mit Credits und Materiezellen aus. Ab einem bestimmten Level und Räume-Stand kannst du dort zudem das Agenten-System freischalten. Danach arbeitet ein Agent selbstständig für dich: Du schickst ihn per Klick in einen Raum, er reist immer erst über die Agenten-Quartiere, wartet dort eine Stunde, und arbeitet danach automatisch weiter, während du offline bist, und generiert dabei Credits, Materiezellen, Erfahrung oder sogar neue Agenten. Bist du länger als vierundzwanzig Stunden weg, ruhen Agenten und Räume, bis du wieder da bist. Sechstens: Einstellungen. Dort kannst du Musik, Klickgeräusche und Benachrichtigungen ein- und ausschalten, dein Passwort ändern und, falls nötig, dein Profil endgültig löschen. Siebtens: App-Installation. Damit das Terminal als festes Werkzeug auf deinem Handy landet, wähle im Browser-Menü Zum Startbildschirm hinzufügen. Viel Erfolg. Ende der Übertragung.";

    if (withVoice) {
        window.speechSynthesis.cancel();
        const msg = new SpeechSynthesisUtterance(txt);
        msg.lang = 'de-DE';
        window.speechSynthesis.speak(msg);
    }

    const c = (t) => `<b style="color: #fff; font-style: italic;">${t}</b>`;

    document.getElementById('content-body').innerHTML = `
        <h3 style="color: #0f8;">Einsatz-Handbuch</h3>
        <div style="font-size: 0.85em; text-align: left; line-height: 1.6; border: 1px solid #0f8; padding: 15px; background: rgba(0,255,204,0.05); margin-bottom: 15px; max-height: 400px; overflow-y: auto; color: #0f8;">
            <p><strong>1. Eingabe & Missionen:</strong> Nutze das Eingabefeld unten. Tippe auf ${c('MISSIONEN')} und wähle einen Auftrag, um zu einem realen Ort in deiner Nähe geführt zu werden. Unten rechts zeigt dir ein <b>Kompass</b> den Weg: Das Zifferblatt (N/O/S/W) steht fest und zeigt immer nach Norden, nur die <b>Nadel</b> dreht sich - sie zeigt immer relativ zu deiner Blickrichtung zum Ziel. Bist du nah genug dran, startet automatisch eine Kamera-Anomalie zum Einfangen. Mit ${c('log')} prüfst du deinen Fortschritt. Tippst du unten auf die Befehlszeile, siehst du alle Befehle.</p>
            <p><strong>2. Flux-Kopplung:</strong> Ab <b>Level 5</b> freigeschaltet. Steuere dein FLUX-Modul aktiv durch den Zeitstrom, sammle XP und hol dir an den Portalen Credits. Was die Blöcke bedeuten, zeigt das ${c('?')} in der Modulwahl.</p>
            <p><strong>3. Komm-Link:</strong> Echtzeit-Chat mit anderen Agenten.</p>
            <p><strong>4. Status & System-Reset:</strong> Gelegentlich springt der Status auf <b>WARNUNG</b>/<b>INSTABIL</b>. Über den <b>SYSTEM RESET</b>-Button unter Status kannst du das System jederzeit selbst stabilisieren - während einer Warnung gibt es dafür 50 XP. Solange die Warnung anliegt, ist auch kein Flug möglich.</p>
            <p><strong>5. Agentur-Basis:</strong> Deine unterirdische Anlage, in zwei Ansichten. <b>Aktive Basis</b> zeigt einen Aufzug-Querschnitt durch alle Räume. Im <b>Basisausbaumenü</b> kaufst/baust du Räume mit Credits &amp; Materiezellen aus.</p>
            <p><strong>6. Agenten-System:</strong> Ab bestimmtem Level &amp; Raum-Ausbau in der Aktiven Basis freischaltbar. Danach arbeitet ein Agent selbstständig: per Klick in einen Raum schicken - er reist immer erst über die <b>Agenten-Quartiere</b> (1h Wartezeit), arbeitet danach automatisch weiter, auch während du offline bist, und liefert Credits, Materiezellen, XP oder sogar neue Agenten. Jedes Agenten-Level verkürzt alle Aufgaben-Zeiten um 5%. Bist du länger als <b>24 Stunden</b> weg, ruhen Agenten und Räume, bis du wieder da bist.</p>
            <p><strong>7. Einstellungen:</strong> Musik, Klickgeräusche und Benachrichtigungen ein- oder ausschalten, Passwort ändern, Profil endgültig löschen.</p>
            <p><strong>8. App-Installation:</strong> Über das Browser-Menü <b>"Zum Startbildschirm hinzufügen"</b> als App installieren.</p>
            <p style="text-align: center; margin-top: 15px; border-top: 1px solid rgba(0,255,204,0.3); padding-top: 10px;"><b>Viel Erfolg. Ende der Übertragung.</b></p>
        </div>
        <button class="modell-btn" onclick="window.speechSynthesis.cancel(); window.f_start()">Initialisierung beenden</button>
    `;
};


/* ==== next block ==== */


(function initEMPSystem() {
    let blackoutTimer;
    let taskIntervals = []; 
    let timeRemaining = 30;
    let isPaused = false;
    let currentMission = -1;

    const origBuchen = window.f_buchen;
    const origStatus = window.f_status;

    function checkEMPTrigger(originalAction) {
        // Nur das echte Level zählt (früher aus dem Seitentext gelesen, samt "LVL 150" der Modul-Wahl).
        if (window.playerLevel >= 5 && Math.random() < 0.03) {
            document.getElementById('emp-trap').style.setProperty('display', 'block', 'important');
        } else {
            if (typeof originalAction === 'function') originalAction();
        }
    }

    window.f_buchen = function() { checkSystemWarningChance(); checkEMPTrigger(origBuchen); };
    window.f_status = function() { checkSystemWarningChance(); checkEMPTrigger(origStatus); };
    // Netzwerk (vorher Zeit-Stränge) ist jetzt ein eigenständiges Modul (netzwerk.js) - erhält
    // aber weiterhin dieselbe Warn-/EMP-Zufallschance wie die anderen drei Haupt-Buttons.
    const origOpenNetzwerk = window.openNetzwerk;
    window.openNetzwerk = function() { checkSystemWarningChance(); checkEMPTrigger(origOpenNetzwerk); };

    let crashOhneXP = false; // per Befehl ausgelöst
    window.triggerTrap = function(ohneXP) {
        crashOhneXP = ohneXP === true;
        if (window.logEreignis) window.logEreignis('Crash-Out: EMP-Impuls hat das System lahmgelegt.');
        document.getElementById('emp-trap').style.setProperty('display', 'none', 'important');
        window.runCrashTransition(() => { window.showBlackoutMenu(); });
    };

    window.showBlackoutMenu = function() {
        clearAllIntervals();
        document.getElementById('blackout-layer').style.setProperty('display', 'flex', 'important');
        document.getElementById('blackout-content').innerHTML = `
            <h3 style="color:#f44; font-size:1.6em; text-shadow: 0 0 10px #f44;">[ SYSTEM-NOTSTART ]</h3>
            <p style="color:#f44; font-weight:bold; margin-bottom:20px;">EXTERNER EMP-IMPULS DETEKTIERT.</p>
            <p style="color:#aaa; font-size:0.9em; margin-bottom:30px;">Notstrom-Modus instabil. Manuelle Hardware-Synchronisation erforderlich.</p>
            <button class="modell-btn" style="border-color:#ff8800; color:#ff8800;" onclick="window.startBlackoutMission()">SYSTEM STABILISIEREN</button>
        `;
    };

    window.openHelp = function(type) {
        isPaused = true;
        const text = document.getElementById('emp-help-text');
        if (type === 'phase') text.innerHTML = "Passe die rote Welle an die grüne Zielwelle an.<br><span style='color:#0f8;'>AMPLITUDE:</span> Spannung (Höhe).<br><span style='color:#0f8;'>FREQUENZ:</span> Schwingung (Breite).";
        if (type === 'load') text.innerHTML = "Die Netzlast ist kritisch.<br>Trenne Sektoren per Klick vom Netz, um unter 100% zu kommen.<br><span style='color:#f44;'>ROT:</span> Überlebenswichtige Systeme (Absturz).<br><span style='color:#ffcc00;'>GELB:</span> Wichtige Systeme (4s Verzögerung).<br><span style='color:#0f8;'>GRÜN:</span> Unwichtige Systeme (Sofort).";
        if (type === 'ohm') text.innerHTML = "Der Messwiderstand ist defekt.<br>Stelle den Ziel-Ohm-Wert (Ω) exakt ein.";
        if (type === 'jumper') text.innerHTML = "Platine überbrücken.<br>Ziehe mit dem Finger einen Pfad vom grünen Start zum orangen Ziel.";
        document.getElementById('emp-help-modal').style.display = 'flex';
    };

    window.closeHelp = function() { document.getElementById('emp-help-modal').style.display = 'none'; isPaused = false; };

    function clearAllIntervals() {
        clearInterval(blackoutTimer);
        taskIntervals.forEach(clearInterval);
        taskIntervals = [];
    }

    window.startBlackoutMission = function() {
        clearAllIntervals();
        isPaused = false;
        document.getElementById('emp-help-modal').style.display = 'none';
        let nextMission;
        do { nextMission = Math.floor(Math.random() * 4); } while (nextMission === currentMission);
        currentMission = nextMission;
        
        if (currentMission === 1) timeRemaining = 15;
        else if (currentMission === 3) timeRemaining = 45;
        else timeRemaining = 30;

        if (currentMission === 0) renderPhaseMission();
        if (currentMission === 1) renderLoadMission();
        if (currentMission === 2) renderOhmMission();
        if (currentMission === 3) renderJumperMission();
        
        blackoutTimer = setInterval(() => {
            if (isPaused) return;
            timeRemaining--;
            const timerEl = document.getElementById('emp-timer');
            if (timerEl) {
                timerEl.innerText = `ZEIT: ${timeRemaining}s`;
                if (timeRemaining <= 5) timerEl.style.color = '#f44';
            }
            if (timeRemaining <= 0) window.failBlackout("ZEITÜBERSCHREITUNG.");
        }, 1000);
    };
    function renderPhaseMission() {
        const targetV = Math.floor(Math.random() * 50) + 20;
        const targetHz = Math.floor(Math.random() * 50) + 20;
        const content = document.getElementById('blackout-content');
        
        content.innerHTML = `
            <button class="help-btn" onclick="window.openHelp('phase')">[?]</button>
            <h3 style="color:#f44; margin-top:0;">PHASEN-SYNCHRONISATION</h3>
            <div id="emp-timer" style="font-size: 1.2em; font-weight: bold; margin-bottom: 5px;">ZEIT: ${timeRemaining}s</div>
            <canvas id="phase-canvas" width="350" height="100" style="background:#000; border:1px solid #0f8; width:100%; margin-bottom:10px;"></canvas>
            <input type="range" id="slider-v" min="10" max="90" value="50" style="width:100%; margin-bottom:10px;">
            <input type="range" id="slider-hz" min="10" max="90" value="50" style="width:100%;">
            <button id="btn-schuetz" class="modell-btn" onclick="window.checkPhase()">HAUPTSCHÜTZ EINLEGEN</button>
        `;
        
        const canvas = document.getElementById('phase-canvas'); 
        const ctx = canvas.getContext('2d');
        const sV = document.getElementById('slider-v'); 
        const sHz = document.getElementById('slider-hz');
        
        function drawWaves() {
            if (!document.getElementById('phase-canvas')) return;
            requestAnimationFrame(drawWaves); 
            if (isPaused) return;
            
            ctx.clearRect(0, 0, canvas.width, canvas.height);
            const userV = parseInt(sV.value); 
            const userHz = parseInt(sHz.value);
            
            ctx.strokeStyle = "rgba(0, 255, 0, 0.5)"; ctx.lineWidth = 2; ctx.beginPath();
            for(let x=0; x<canvas.width; x++) { let y = 50 + Math.sin(x * (targetHz/1000) + (Date.now()/500)) * targetV; x === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y); }
            ctx.stroke();
            
            ctx.strokeStyle = "#f44"; ctx.lineWidth = 2; ctx.beginPath();
            for(let x=0; x<canvas.width; x++) { let y = 50 + Math.sin(x * (userHz/1000) + (Date.now()/500)) * userV; x === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y); }
            ctx.stroke();
        }
        drawWaves();

        window.checkPhase = function() {
            if (isPaused) return;
            const userV = parseInt(sV.value);
            const userHz = parseInt(sHz.value);
            
            if (Math.abs(userV - targetV) <= 3 && Math.abs(userHz - targetHz) <= 3) {
                window.successBlackout();
            } else {
                window.failBlackout("PHASEN-ASYNCHRONITÄT. KURZSCHLUSS.");
            }
        };
    }
    function renderLoadMission() {
        const sectors = [
            { name: "Kern-Kühlung (Flux)", load: Math.floor(Math.random()*10)+40, type: 'crit', a: true },
            { name: "Eindämmungsfeld", load: Math.floor(Math.random()*10)+25, type: 'crit', a: true },
            { name: "Lebenserhaltung", load: Math.floor(Math.random()*10)+15, type: 'crit', a: true },
            { name: "Nav-Computer", load: 15, type: 'warn', a: true },
            { name: "Chronos-Antrieb", load: 20, type: 'warn', a: true },
            { name: "Holo-Deck", load: 10, type: 'safe', a: true },
            { name: "Beleuchtung", load: 5, type: 'safe', a: true },
            { name: "Replikatoren", load: 7, type: 'safe', a: true },
            { name: "Funk", load: 4, type: 'safe', a: true }
        ];
        sectors.sort(() => Math.random() - 0.5);
        let targetReduction = 40; let currentLoad = 140;
        let isProcessing = false;
        const content = document.getElementById('blackout-content');

        function updateUI() {
            let html = `<button class="help-btn" onclick="window.openHelp('load')">[?]</button>
                <h3 style="color:#f44; margin-top:0;">NETZ-ÜBERLASTUNG</h3>
                <div id="emp-timer" style="font-size: 1.2em; font-weight: bold; margin-bottom: 5px;">ZEIT: ${timeRemaining}s</div>
                <div style="font-size: 1.4em; font-weight:bold; margin-bottom:5px; color:${currentLoad > 100 ? '#f44' : '#0f8'};">LAST: ${currentLoad}%</div>
                <div style="height:4px; background:#000; border:1px solid #555; margin-bottom:10px; visibility:${isProcessing ? 'visible' : 'hidden'};">
                    <div id="load-progress-bar" style="height:100%; width:0%; background:#ffcc00; transition: width 4s linear;"></div>
                </div>
                <div style="max-height:170px; overflow-y:auto;">`;
            
            sectors.forEach((s, idx) => {
                let color = s.type === 'crit' ? '#f44' : (s.type === 'warn' ? '#ffcc00' : '#0f8');
                let btnClass = s.a ? 'sector-btn' : 'sector-btn off';
                let styleStr = s.a ? `color:${color}; border-color:${color};` : ''; 
                html += `<button class="${btnClass}" style="${styleStr}" onclick="window.toggleSector(${idx})">${s.a ? '' : 'OFF - '}${s.name} [${s.load}%]</button>`;
            });
            
            const canReboot = currentLoad <= 100 && !isProcessing;
            html += `</div><button class="modell-btn" style="border-color:${canReboot ? '#0f8' : '#555'}; color:${canReboot ? '#0f8' : '#555'}; pointer-events:${canReboot ? 'auto' : 'none'};" onclick="window.checkLoadReboot()">KOPPELN</button>`;
            content.innerHTML = html;

            if (isProcessing) {
                setTimeout(() => {
                    const bar = document.getElementById('load-progress-bar');
                    if (bar) bar.style.width = '100%';
                }, 50);
            }
        }

        window.toggleSector = function(idx) {
            if (isPaused || isProcessing) return; 
            let s = sectors[idx]; 
            if (!s.a) return; 

            if (s.type === 'crit') {
                s.a = false; currentLoad -= s.load;
                window.failBlackout("KRITISCHER SEKTOR GETRENNT.");
            } else if (s.type === 'warn') {
                isProcessing = true;
                updateUI();
                
                let loadTimer = setTimeout(() => {
                    if (!isPaused && isProcessing) {
                        s.a = false; 
                        currentLoad -= s.load;
                        isProcessing = false;
                        updateUI();
                    }
                }, 4000);
                taskIntervals.push(loadTimer);
            } else {
                s.a = false; currentLoad -= s.load;
                updateUI();
            }
        };

        window.checkLoadReboot = function() { 
            if (currentLoad <= 100 && !isProcessing) window.successBlackout(); 
        };
        
        updateUI();
    }

    function renderOhmMission() {
        let targetOhm = Math.floor(Math.random() * 800) + 150;
        const content = document.getElementById('blackout-content');
        content.innerHTML = `
            <button class="help-btn" onclick="window.openHelp('ohm')">[?]</button>
            <h3 style="color:#f44; margin-top:0;">WIDERSTANDS-BRÜCKE</h3>
            <div id="emp-timer" style="font-size: 1.2em; font-weight: bold; margin-bottom: 5px;">ZEIT: ${timeRemaining}s</div>
            <div id="target-ohm-display" style="font-size: 1.8em; color:#ff8800; margin-bottom:10px;"><sup>ZIEL:</sup> ${targetOhm} Ω</div>
            <div id="current-ohm-display" style="font-size: 2.2em; font-weight:bold; color:#f44; margin-bottom:15px; background:#000; padding:10px; border:1px solid #555;">0 Ω</div>
            <input type="range" id="ohm-100" min="0" max="9" value="0" style="width:100%; margin-bottom:8px;">
            <input type="range" id="ohm-10" min="0" max="9" value="0" style="width:100%; margin-bottom:8px;">
            <input type="range" id="ohm-1" min="0" max="9" value="0" style="width:100%; margin-bottom:15px;">
            <button class="modell-btn" onclick="window.checkOhm()">KONTROLLMESSUNG</button>
        `;
        const s100 = document.getElementById('ohm-100'); const s10 = document.getElementById('ohm-10'); const s1 = document.getElementById('ohm-1');
        const display = document.getElementById('current-ohm-display'); const tDisp = document.getElementById('target-ohm-display');
        function updateOhmDisplay() {
            let base = (parseInt(s100.value) * 100) + (parseInt(s10.value) * 10) + parseInt(s1.value);
            display.innerText = `${base} Ω`;
            display.style.color = (base === targetOhm) ? '#0f8' : '#f44';
        }
        s100.oninput = updateOhmDisplay; s10.oninput = updateOhmDisplay; s1.oninput = updateOhmDisplay;
        let tDrift = setInterval(() => {
            if (isPaused) return; targetOhm += (Math.floor(Math.random() * 7) - 3);
            if (targetOhm > 999) targetOhm = 999; if (targetOhm < 100) targetOhm = 100;
            tDisp.innerHTML = `<sup>ZIEL:</sup> ${targetOhm} Ω`; updateOhmDisplay();
        }, 2000);
        taskIntervals.push(tDrift);
        window.checkOhm = function() {
            let base = (parseInt(s100.value) * 100) + (parseInt(s10.value) * 10) + parseInt(s1.value);
            if (base === targetOhm) window.successBlackout(); else window.failBlackout("FEHLKALIBRIERUNG.");
        };
    }

    function renderJumperMission() {
        const content = document.getElementById('blackout-content');
        content.innerHTML = `<button class="help-btn" onclick="window.openHelp('jumper')">[?]</button>
            <h3 style="color:#f44; margin-top:0;">PLATINE ÜBERBRÜCKEN</h3>
            <div id="emp-timer" style="font-size: 1.2em; font-weight: bold;">ZEIT: ${timeRemaining}s</div>
            <div id="jumper-grid"></div>`;
        const grid = document.getElementById('jumper-grid'); let path = [0]; let enemies = []; let isDrawing = false;
        for(let i=0; i<81; i++) {
            let cell = document.createElement('div'); cell.className = 'jumper-cell'; cell.dataset.idx = i;
            if(i === 0) cell.classList.add('start', 'path'); if(i === 80) cell.classList.add('end');
            grid.appendChild(cell);
        }
        function moveEnemies() {
            if(isPaused) return; enemies.forEach(idx => grid.children[idx].classList.remove('enemy'));
            enemies = []; while(enemies.length < 6) {
                let r = Math.floor(Math.random() * 81);
                if(r !== 0 && r !== 80 && !path.includes(r) && !enemies.includes(r)) { enemies.push(r); grid.children[r].classList.add('enemy'); }
            }
        }
        let eInt = setInterval(moveEnemies, 1500); taskIntervals.push(eInt);
        function handleMove(cX, cY) {
            if(!isDrawing || isPaused) return; let el = document.elementFromPoint(cX, cY);
            if(el && el.classList.contains('jumper-cell')) {
                let idx = parseInt(el.dataset.idx); let last = path[path.length-1];
                if (enemies.includes(idx)) { isDrawing = false; window.failBlackout("KURZSCHLUSS."); return; }
                const rA = Math.floor(last/9), cA = last%9, rB = Math.floor(idx/9), cB = idx%9;
                if(!path.includes(idx) && (Math.abs(rA-rB) + Math.abs(cA-cB)) === 1) {
                    path.push(idx); el.classList.add('path'); if(idx === 80) window.successBlackout();
                }
            }
        }
        grid.addEventListener('touchstart', (e) => { e.preventDefault(); isDrawing = true; handleMove(e.touches[0].clientX, e.touches[0].clientY); }, {passive: false});
        grid.addEventListener('touchmove', (e) => { e.preventDefault(); handleMove(e.touches[0].clientX, e.touches[0].clientY); }, {passive: false});
        grid.addEventListener('touchend', () => isDrawing = false);
    }

    window.successBlackout = function() {
        clearAllIntervals();
        document.getElementById('emp-help-modal').style.display = 'none';
        if (typeof playBeep === 'function') playBeep(2000, 0.1); 
        
        const content = document.getElementById('blackout-content');
        content.innerHTML = `
            <h3 style="color:#0f8;">HARDWARE KOPPLUNG...</h3>
            <p style="color:#0f8; font-size:0.9em; margin-bottom:10px;">Hauptschütz wird eingelegt. Spannungsaufbau läuft.</p>
            <div style="width:100%; height:20px; border:1px solid #0f8; background:#000; margin-top:20px;">
                <div id="emp-schuetz-bar" style="width:0%; height:100%; background:#0f8; transition:width 2.8s ease-in-out;"></div>
            </div>
        `;
        setTimeout(() => { const bar = document.getElementById('emp-schuetz-bar'); if(bar) bar.style.width = '100%'; }, 50);
        
        setTimeout(() => {
            content.innerHTML = `
                <h3 style="color:#0f8; animation: glitch-flicker 2s infinite;">[ SYSTEM NEUSTART ]</h3>
                <p style="color:#0f8; font-size:0.9em; margin-bottom:10px;">Energie stabilisiert. Lade Kernsysteme...</p>
                <div style="width:100%; height:20px; border:1px solid #0f8; background:#000; margin-top:20px; position:relative;">
                    <div class="reboot-stutter-fill"></div>
                </div>
                <p style="color:#ff8800; font-size:0.75em; margin-top:10px; animation: glitch-flicker 0.5s infinite;">WARNUNG: DATENINTEGRITÄT FLUKTUIERT</p>
            `;
        }, 3000);

        setTimeout(() => {
            const sndHum = document.getElementById('snd-blackout-hum');
            if (sndHum) { sndHum.pause(); sndHum.currentTime = 0; }
            
            if (window._wasBgMusicPlayingBeforeCrash) {
                const bgMusic = document.getElementById('bg-music');
                if (bgMusic) bgMusic.play().catch(e => {});
            }

            document.getElementById('emp-solid-black').style.setProperty('display', 'none', 'important');
            document.getElementById('blackout-layer').style.setProperty('display', 'none', 'important');

            if (typeof updateXP === 'function' && !crashOhneXP) updateXP(100);

            // WICHTIG: Vorher wurde hier nur lautlos direkt auf STABIL zurückgesetzt, ohne die
            // dramatische Shutdown-/Reboot-Sequenz zu zeigen, die es beim manuellen
            // /flux-reset-Befehl gibt. Jetzt läuft nach einer erfolgreich überstandenen
            // Krisensituation dieselbe volle Reset-Sequenz - crashSequenceActive wird darin
            // selbst korrekt verwaltet, daher hier NICHT mehr manuell zurücksetzen.
            crashSequenceActive = false; // kurz freigeben, damit startResetSequence sauber neu greifen kann
            startResetSequence();
        }, 8600);
    };

    window.failBlackout = function(r) {
        clearAllIntervals(); document.getElementById('blackout-content').innerHTML = `<h3 style="color:#f44;">FEHLSCHLAG: ${r}</h3><button class="modell-btn" onclick="window.startBlackoutMission()">RETRY</button>`;
    };
})();


/* ==== next block ==== */


// holeMissionFuerEpoche (altes Zeit-Stränge-Feature, durch Netzwerk ersetzt) entfernt - keine Aufrufer mehr.



/* ==== next block ==== */


    window.missionLootTables = {
        normal:       { level: 1,  xp: 50,    credits: 700,  materiezellen: 1 },
        fortgeschritten: { level: 3, xp: 0,     credits: 1200,  materiezellen: 4 },
        weit:         { level: 6,  xp: 50,    credits: 3000,  materiezellen: 8 },
        galaktisch:   { level: 25, xp: 0,     credits: 2000, materiezellen: 15 },
        dual:         { level: 8,  xp: 0,     credits: 4000, materiezellen: 10 },
        // Wird täglich dynamisch von dailyanomaly.js befüllt (Belohnung steigt mit der Streak) -
        // dieser Platzhalter verhindert nur, dass ein Zugriff vor dem ersten Setzen crasht.
        taeglich:     { level: 0,  xp: 0,     credits: 0,    materiezellen: 0 }
    };

    window.missionLabels = {
        normal: 'Normale Mission',
        fortgeschritten: 'Fortgeschrittene Mission',
        weit: 'Weit entfernte Mission',
        galaktisch: 'Galaktische Mission',
        dual: 'Dual Mission',
        taeglich: 'Tägliche Zeitanomalie'
    };

    window.missionColors = {
        normal: '#0f8',
        fortgeschritten: '#ffaa00',
        weit: '#ff8800',
        galaktisch: '#b0f',
        dual: '#b0f',
        taeglich: '#ffe066'
    };

    window.missionDistances = {
        normal: [50, 100],
        fortgeschritten: [300, 500],
        weit: [1000, 5000],
        galaktisch: [50000, 60000],
        taeglich: [300, 800]
    };

    // Wie nah man dem Zielpunkt kommen muss, damit die Mission als "erreicht" gilt. Bei
    // "galaktisch" wird bewusst kein straßenbezogener Zielpunkt gesucht (siehe
    // generateRoadBasedTarget) - ein großzügigerer Ankunftsradius von 100m verhindert, dass
    // man exakt auf eine private Einfahrt o.ä. treten müsste, ein "ungefähr" in der Nähe reicht.
    window.missionArrivalRadius = {
        normal: 10,
        fortgeschritten: 10,
        weit: 10,
        galaktisch: 100,
        taeglich: 10
    };

    window.showMissionMenu = function() {
        if (typeof triggerScan === 'function') triggerScan();
        const navBtn = document.getElementById('missionen-nav-btn');
        if (navBtn) navBtn.classList.remove('status-warn-pulse');
        const types = ['normal', 'fortgeschritten', 'weit'];
        let html = '<h3>Missionsauswahl</h3><div style="display:flex;flex-direction:column;gap:12px;margin-bottom:20px;">';
        types.forEach(function(type) {
            const loot = window.missionLootTables[type];
            const color = window.missionColors[type];
            const label = window.missionLabels[type];
            const dist = window.missionDistances[type];
            const distText = type === 'weit' ? '1 km - 5 km' : (dist[0] + ' m - ' + dist[1] + ' m');
            html += `
                <div style="display:flex;align-items:center;gap:10px;border:1px solid ${color};background:rgba(0,0,0,0.3);border-radius:6px;padding:12px;">
                    <button class="modell-btn" style="flex:1;margin:0;border-color:${color};color:${color};text-align:left;padding:12px;" onclick="window.startGpsMission('${type}')">${label}<br><span style="font-size:0.7em;opacity:0.7;">Distanz: ${distText}</span></button>
                    <button onclick="window.showLootPopup('${type}')" style="background:none;border:none;cursor:pointer;padding:5px;font-size:1.8em;" title="Belohnungen ansehen">📦</button>
                </div>`;
        });
        // An exakt dieser Stelle (vorher: Galaktische Mission) sitzt jetzt die Dual-Mission.
        html += `
            <div style="display:flex;align-items:center;gap:10px;border:1px solid #b0f;background:rgba(0,0,0,0.3);border-radius:6px;padding:12px;">
                <button class="modell-btn" style="flex:1;margin:0;border-color:#b0f;color:#b0f;text-align:left;padding:12px;" onclick="window.openDualMissionMenu()">Dual Mission<br><span style="font-size:0.7em;opacity:0.7;">Gemeinsam mit einem anderen Spieler vor Ort</span></button>
                <button onclick="window.showLootPopup('dual')" style="background:none;border:none;cursor:pointer;padding:5px;font-size:1.8em;" title="Belohnungen ansehen">📦</button>
            </div>`;
        html += '<div id="taegliche-anomalie-eintrag"></div>';
        html += '</div><hr><button onclick="window.closeMissionsmenuUeberZurueck()">Zurück</button>';
        document.getElementById('content-body').innerHTML = html;
        if (typeof window.renderTaeglicheAnomalieEintrag === 'function') window.renderTaeglicheAnomalieEintrag();
    };

    // Eigenständige "Schließen"-Funktion nur für die Zurück-Navigation (siehe backnav.js) -
    // ruft intern f_start() auf, ist aber selbst NICHT dasselbe wie f_start(). f_start() wird an
    // 27 weiteren Stellen im Code für ganz andere Zwecke aufgerufen; würde man f_start() direkt
    // als "Schließen"-Ziel registrieren, könnte das an anderer Stelle unbeabsichtigt einen
    // History-Eintrag konsolidieren, der gar nichts mit dem Missionsmenü zu tun hat.
    window.closeMissionsmenuUeberZurueck = function() {
        window.f_start();
    };

    window.showLootPopup = function(type) {
        if (typeof playBeep === 'function') playBeep(700, 0.05);
        const loot = window.missionLootTables[type];
        const label = window.missionLabels[type];
        const color = window.missionColors[type];
        let items = [];
        if (loot.level > 0) items.push(`<div style="color:#0f8;">⬆ ${loot.level} Level</div>`);
        if (loot.xp > 0) items.push(`<div style="color:#00aaff;">⚡ ${loot.xp} XP</div>`);
        if (loot.credits > 0) items.push(`<div style="color:#ffcc00;">💰 ${loot.credits} Credits</div>`);
        if (loot.materiezellen > 0) items.push(`<div style="color:#b0f;">🧬 ${loot.materiezellen} Materiezellen</div>`);

        const popup = document.getElementById('loot-popup');
        const popupContent = document.getElementById('loot-popup-content');
        popupContent.innerHTML = `
            <div style="color:${color};font-weight:bold;font-size:1.1em;margin-bottom:15px;text-align:center;">📦 ${label}</div>
            <div style="display:flex;flex-direction:column;gap:8px;font-size:0.9em;">${items.join('')}</div>
            <div style="font-size:0.7em;color:#aaa;margin-top:15px;text-align:center;">Potenzielle Belohnungen bei Abschluss</div>
            <button class="modell-btn" style="margin-top:15px;" onclick="window.closeLootPopup()">Schließen</button>
        `;
        popup.style.display = 'flex';
    };

    window.closeLootPopup = function() {
        document.getElementById('loot-popup').style.display = 'none';
    };

    window.applyMissionRewards = async function(type) {
        // WICHTIG: Die eigentliche Berechnung passiert jetzt AUSSCHLIESSLICH serverseitig in der
        // Cloud Function "missionAbschliessen" (siehe functions-index.js) - der Client schickt
        // nur noch "diese Mission ist fertig" und übernimmt die vom Server zurückgegebenen,
        // bereits geprüften Beträge für die Anzeige. Vorher wurde die Belohnung komplett im
        // Browser berechnet und selbst geschrieben - über die Konsole ließe sich das theoretisch
        // manipulieren, jetzt nicht mehr.
        if (!window.currentMissionHistoryId) {
            console.error('Keine Missions-Historie-ID vorhanden - Belohnung kann nicht angefordert werden.');
            return { xp: 0, credits: 0, materiezellen: 0, levelBonus: 0, doubled: false, quantenLaborAktiv: false, mentorBonusAktiv: false };
        }
        try {
            const result = await window.callFunction('missionAbschliessen', {
                missionHistoryId: window.currentMissionHistoryId,
                missionType: type,
                lat: gpsTargetLat || null,
                lng: gpsTargetLng || null
            });
            const r = result.data;
            window.currentMissionHistoryId = null;

            if (r.xp > 0) { window.playerXP += r.xp; while (window.playerXP >= 100) { window.playerLevel++; window.playerXP -= 100; } }
            window.playerLevel += r.levelBonus;
            gespeichertesLevel = window.playerLevel; // hat der Server schon so gespeichert
            window.playerCredits += r.credits;
            window.playerMateriezellen += r.materiezellen;
            window.updateUI();

            return {
                xp: r.xp, credits: r.credits, materiezellen: r.materiezellen,
                levelBonus: r.levelBonus, doubled: r.doubled,
                quantenLaborAktiv: r.quantenLaborAktiv, mentorBonusAktiv: r.mentorBonusAktiv, levelBoost: r.levelBoost
            };
        } catch (e) {
            console.error('Missionsbelohnung fehlgeschlagen:', e);
            window.currentMissionHistoryId = null;
            if (typeof window.zeigeInfo === 'function') window.zeigeInfo('Belohnung konnte nicht verarbeitet werden: ' + (e && e.message ? e.message : 'unbekannter Fehler'));
            return { xp: 0, credits: 0, materiezellen: 0, levelBonus: 0, doubled: false, quantenLaborAktiv: false, mentorBonusAktiv: false };
        }
    };

    // Zeigt nach einer abgeschlossenen Mission ein Popup mit der tatsächlich gutgeschriebenen
    // Belohnung an - inkl. Hinweis, falls die Resonanz-Kammer den Loot verdoppelt hat.
    function showMissionRewardPopup(result) {
        if (!result) return;
        if (typeof window.vibriere === 'function') window.vibriere(result.doubled ? [60, 40, 60, 40, 120] : [60, 40, 100]);
        // Guter Moment, um nach der Push-Erlaubnis zu fragen - Spieler hat gerade einen Erfolg
        // erlebt, statt sofort beim allerersten Öffnen der App gefragt zu werden. Die Funktion
        // selbst verhindert wiederholtes Nachfragen (siehe firebase-init.js).
        if (typeof window.registriereFuerPushBenachrichtigungen === 'function') window.registriereFuerPushBenachrichtigungen();
        const lines = [];
        if (result.credits > 0) lines.push(result.credits + ' Credits');
        if (result.materiezellen > 0) lines.push(result.materiezellen + ' Materiezelle' + (result.materiezellen === 1 ? '' : 'n'));
        if (result.xp > 0) lines.push(result.xp + ' XP' + (result.quantenLaborAktiv ? ' (inkl. Quanten-Labor-Bonus)' : ''));
        if (result.levelBonus > 0) lines.push('+' + result.levelBonus + ' Level');

        const el = document.createElement('div');
        el.className = 'top-level';
        el.style.cssText = 'position:fixed; top:20px; left:50%; transform:translateX(-50%); z-index:99999; background:rgba(0,20,15,0.96); color:#0f8; border:1px solid #0f8; box-shadow:0 0 20px rgba(0,255,136,0.4); padding:14px 22px; border-radius:6px; font-family:monospace; font-size:0.85em; text-align:center; max-width:90vw;';
        el.innerHTML = (result.doubled ? '<div style="color:#ffcc00; font-weight:bold; margin-bottom:6px;">⚡ RESONANZ-KAMMER: DOPPELTER LOOT!</div>' : '') +
            (result.mentorBonusAktiv ? '<div style="color:#0ff; font-size:0.85em; margin-bottom:4px;">🎓 Mentee-Bonus: +20% angewendet</div>' : '') +
            (result.levelBoost > 0 ? '<div style="color:#0f8; font-size:0.85em; margin-bottom:4px;">📈 Level-Boost: +' + result.levelBoost + ' % angewendet</div>' : '') +
            '<div><b>Mission abgeschlossen</b></div>' +
            (lines.length > 0 ? '<div style="margin-top:4px;">Erhalten: ' + lines.join(' · ') + '</div>' : '<div style="margin-top:4px; opacity:0.7;">Keine Belohnung für diese Mission.</div>');
        document.body.appendChild(el);

        if (typeof window.knoepfeShareKarte === 'function') {
            window.knoepfeShareKarte(el, {
                titel: 'ANOMALIE EXTRAHIERT',
                untertitel: window.missionLabels[window.currentMissionType] || window.currentMissionType,
                icon: '⏱',
                agentName: window.agentName,
                belohnungZeilen: lines,
                lat: gpsTargetLat || null,
                lng: gpsTargetLng || null,
                dateiname: 'mission-erfolg'
            }, '#0ff');
        }
    }


/* ==== next block ==== */


    let gpsWatchId = null;
    let gpsMap = null;
    let gpsPlayerMarker = null;
    let gpsTargetLat = 0;
    let gpsTargetLng = 0;
    let gpsArmed = false;
    let gpsTargetReady = false;
    let gpsHeading = null;
    let gpsSmoothHeading = null;
    let gpsOrientationHandler = null;

    // Peilung (Bearing) vom aktuellen Standort zum Missionsziel, in Grad (0=Nord, im Uhrzeigersinn).
    function calcBearing(lat1, lng1, lat2, lng2) {
        const toRad = d => d * Math.PI / 180;
        const y = Math.sin(toRad(lng2 - lng1)) * Math.cos(toRad(lat2));
        const x = Math.cos(toRad(lat1)) * Math.sin(toRad(lat2)) -
                  Math.sin(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.cos(toRad(lng2 - lng1));
        return (Math.atan2(y, x) * 180 / Math.PI + 360) % 360;
    }

    function updateCompass() {
        const needle = document.querySelector('#gps-compass .compass-needle');
        if (!needle) return;
        const heading = gpsSmoothHeading || 0;
        // Zifferblatt (N/O/S/W) bleibt fest stehen - "N" zeigt immer nach oben, so wie auf einer
        // Karte. NUR die Nadel bewegt sich: sie zeigt relativ zur eigenen Blickrichtung immer
        // dorthin, wo das Ziel liegt (Peilung zum Ziel minus eigene Ausrichtung).
        if (gpsTargetReady) {
            const bearing = calcBearing(gpsLastLat, gpsLastLng, gpsTargetLat, gpsTargetLng);
            needle.style.transform = 'rotate(' + (bearing - heading) + 'deg)';
            needle.style.opacity = '1';
        } else {
            needle.style.opacity = '0.3';
        }
    }

    function startGpsOrientation() {
        stopGpsOrientation(); // Sicherheitshalber: keinen doppelten/verwaisten Listener anhäufen.
        gpsOrientationHandler = (e) => {
            let heading = null;
            if (typeof e.webkitCompassHeading === 'number') heading = e.webkitCompassHeading;
            else if (e.alpha !== null && e.alpha !== undefined) heading = 360 - e.alpha;
            if (heading !== null) {
                if (gpsSmoothHeading === null) gpsSmoothHeading = heading;
                else {
                    // Kürzeste Drehrichtung interpolieren (sonst Sprung bei Nord-Übergang 359°->0°).
                    let diff = ((heading - gpsSmoothHeading + 540) % 360) - 180;
                    gpsSmoothHeading = (gpsSmoothHeading + diff * 0.35 + 360) % 360;
                }
                updateCompass();
            }
        };
        if (typeof DeviceOrientationEvent !== 'undefined') {
            if (typeof DeviceOrientationEvent.requestPermission === 'function') {
                // Läuft innerhalb des echten Klicks auf den Missionsstart - erforderlich, damit
                // iOS die Berechtigung überhaupt gewährt (siehe AR-Kamera-Fix weiter unten).
                DeviceOrientationEvent.requestPermission().then((s) => {
                    if (s === 'granted') window.addEventListener('deviceorientation', gpsOrientationHandler);
                }).catch(() => { window.addEventListener('deviceorientationabsolute', gpsOrientationHandler); });
            } else {
                window.addEventListener('deviceorientation', gpsOrientationHandler);
            }
        }
    }

    function stopGpsOrientation() {
        if (gpsOrientationHandler) {
            window.removeEventListener('deviceorientation', gpsOrientationHandler);
            window.removeEventListener('deviceorientationabsolute', gpsOrientationHandler);
            gpsOrientationHandler = null;
        }
        gpsSmoothHeading = null;
    }

    let gpsLastLat = 0, gpsLastLng = 0;

    // --- Anomalie-Optik: Land -> Farbe, Postleitzahl -> Animations-Variante ---
    window.currentAnomalyCountryCode = 'xx';
    window.currentAnomalyPostcode = '';
    window.currentAnomalyHue = 260;       // Fallback: das bisherige Standard-Lila
    window.currentAnomalyVariant = 0;
    window.currentAnomalyHueJitter = 0;
    window.currentAnomalySpeedJitter = 1;
    window.currentAnomalyArmJitter = 0;

    // Einfacher, deterministischer String-Hash (32-bit). Gleicher Input -> immer derselbe Wert,
    // dadurch bekommt z.B. "de" (Deutschland) IMMER denselben Farbton, "fr" einen anderen usw.
    function hashStringToInt(str) {
        let hash = 0;
        for (let i = 0; i < str.length; i++) {
            hash = (hash * 31 + str.charCodeAt(i)) | 0;
        }
        return Math.abs(hash);
    }

    async function resolveAnomalyTraits(lat, lng) {
        // Fallback, falls die Geocoding-Abfrage fehlschlägt (z.B. kein Netz): aus den
        // Koordinaten selbst einen stabilen Ersatzwert ableiten, statt ganz auszufallen.
        let countryCode = 'xx';
        let postcode = Math.round(lat * 500) + '_' + Math.round(lng * 500);

        try {
            const resp = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&zoom=14&addressdetails=1`);
            const data = await resp.json();
            if (data && data.address) {
                if (data.address.country_code) countryCode = data.address.country_code.toLowerCase();
                if (data.address.postcode) postcode = data.address.postcode;
            }
        } catch (e) {}

        window.currentAnomalyCountryCode = countryCode;
        window.currentAnomalyPostcode = postcode;
        // Land -> Farbton (0-360°), berechnet statt fest hinterlegt: jedes Länderkürzel hasht
        // auf einen eigenen, aber immer gleichbleibenden Farbwert.
        window.currentAnomalyHue = hashStringToInt(countryCode) % 360;
        // Postleitzahl -> eine von 4 strukturellen Animations-Varianten (Spiralarme, Bewegungsmuster).
        window.currentAnomalyVariant = hashStringToInt(String(postcode)) % 4;
        // Zusätzlich bei JEDEM Besuch eine kleine, neue Zufalls-Abweichung obendrauf, damit es
        // nie exakt identisch aussieht, auch am selben Ort nicht.
        window.currentAnomalyHueJitter = (Math.random() - 0.5) * 30;
        window.currentAnomalySpeedJitter = 0.8 + Math.random() * 0.4;
        window.currentAnomalyArmJitter = Math.floor(Math.random() * 2);
    }

    window.startGpsMission = function(missionType) {
        if (typeof triggerScan === 'function') triggerScan();
        if (typeof playBeep === 'function') playBeep(800, 0.1);
        window.missionActive = true;
        window.currentMissionType = missionType || 'normal';
        if (typeof window.logEreignis === 'function') window.logEreignis((window.missionLabels[window.currentMissionType] || window.currentMissionType) + ' gestartet.');
        window.currentMissionHistoryId = null;
        if (window.db && window.agentName) {
            window.addDoc(window.collection(window.db, "protokolle", window.agentSlug(window.agentName), "missionsverlauf"), {
                typ: window.currentMissionType,
                startTs: window.serverTimestamp(),
                status: 'gestartet'
            }).then(ref => { window.currentMissionHistoryId = ref.id; }).catch(e => console.error(e));

            // Öffentlich sichtbarer Missions-Zähler fürs Profil (siehe zeigeSpielerProfil in
            // netzwerk-app.js) - bewusst NUR ein Zählerstand pro Typ, nicht die komplette
            // Missionshistorie (die bleibt privat, keine Standort-/Zeitstempel-Details werden
            // damit öffentlich). Liegt direkt auf dem ohnehin schon öffentlichen agenten-Dokument,
            // damit der Profil-Aufruf keine zusätzliche Abfrage braucht.
            if (window.increment) {
                window.setDoc(window.doc(window.db, "agenten", window.agentSlug(window.agentName)), {
                    ['missionen_' + window.currentMissionType + '_gestartet']: window.increment(1)
                }, { merge: true }).catch(e => console.error(e));
            }
        }

        if (!navigator.geolocation) {
            document.getElementById('content-body').innerHTML = '<h3 style="color:#f44;">[ GPS OFFLINE ]</h3><p style="color:#aaa;font-size:0.9em;">Dein Gerät unterstützt keine GPS-Navigation.</p><button class="modell-btn" onclick="window.f_start()">ZURÜCK</button>';
            return;
        }

        const overlay = document.getElementById('gps-mission-overlay');
        overlay.style.display = 'flex';
        startGpsOrientation();
        document.getElementById('gps-distance').innerText = '--- m';
        document.getElementById('gps-status').innerText = 'Suche GPS-Signal...';
        gpsArmed = false;

        if (gpsMap) { gpsMap.remove(); gpsMap = null; }
        gpsMap = L.map('gps-map', { zoomControl: false, attributionControl: false }).setView([0, 0], 18);
        L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 22 }).addTo(gpsMap);

        starteGpsWache(
            (pos) => {
                const lat = pos.coords.latitude;
                const lng = pos.coords.longitude;
                const acc = pos.coords.accuracy || 0;
                gpsLastLat = lat; gpsLastLng = lng;

                if (!gpsPlayerMarker) {
                    gpsPlayerMarker = L.marker([lat, lng], { icon: L.divIcon({ className: 'gps-player-marker', iconSize: [16,16], iconAnchor: [8,8] }) }).addTo(gpsMap);
                    generateRoadBasedTarget(lat, lng);
                } else {
                    gpsPlayerMarker.setLatLng([lat, lng]);
                }

                gpsMap.setView([lat, lng], 18);

                if (gpsTargetReady) {
                    const dist = haversine(lat, lng, gpsTargetLat, gpsTargetLng);
                    document.getElementById('gps-distance').innerText = dist < 1000 ? Math.round(dist) + ' m' : (dist/1000).toFixed(2) + ' km';
                    document.getElementById('gps-status').innerText = 'GPS-Genauigkeit: ±' + Math.round(acc) + ' m';
                    updateCompass();

                    let arrivalRadius = window.missionArrivalRadius[window.currentMissionType] || 10;
                    if (window.passiveRoomEffects && window.passiveRoomEffects.kybernetikStation > 0) arrivalRadius += scaledKybernetikMeters(window.passiveRoomEffects.kybernetikStation);
                    if (dist <= arrivalRadius && !gpsArmed) {
                        gpsArmed = true;
                        stopGpsTracking();
                        if (typeof playBeep === 'function') playBeep(1500, 0.2);

                        // Land/PLZ-Merkmale schon jetzt im Hintergrund auflösen, während der Spieler
                        // das Popup sieht - so steht die Optik bereit, sobald "RADAR STARTEN" fällt.
                        resolveAnomalyTraits(gpsTargetLat, gpsTargetLng);

                        setTimeout(() => {
                            const gpsOverlay = document.getElementById('gps-mission-overlay');
                            if (gpsOverlay) gpsOverlay.style.display = 'none';
                            if (gpsMap) { gpsMap.remove(); gpsMap = null; gpsPlayerMarker = null; gpsTargetReady = false; }
                            stopGpsOrientation();

                            const popup = document.getElementById('radar-arrival-popup');
                            if (popup) popup.style.display = 'flex';
                        }, 600);
                    }
                }
            },
        );
    };

    // Startet die laufende Standort-Abfrage der Navigation. Klappt sie nicht, erscheint eine Anleitung.
    function starteGpsWache(beiPosition) {
        let wiederholt = false;
        const los = () => {
            if (gpsWatchId !== null) navigator.geolocation.clearWatch(gpsWatchId);
            gpsWatchId = navigator.geolocation.watchPosition(
                (pos) => { zeigeGpsHilfe(null); beiPosition(pos); },
                (err) => {
                    const status = document.getElementById('gps-status');
                    // "NoTwaFound": Die Android-Hülle war für Chrome gerade nicht erreichbar - oft hilft ein zweiter Versuch.
                    if (/NoTwaFound/i.test(err.message || '') && !wiederholt) {
                        wiederholt = true;
                        status.innerText = 'GPS wird neu verbunden...';
                        const wache = gpsWatchId;
                        setTimeout(() => { if (gpsWatchId === wache) los(); }, 1500); // nicht, wenn abgebrochen wurde
                        return;
                    }
                    if (err.code === 3) { status.innerText = 'Noch kein GPS-Signal. Am besten ins Freie gehen.'; return; }
                    status.innerText = 'Standort nicht verfügbar';
                    zeigeGpsHilfe(err, () => { wiederholt = false; status.innerText = 'Suche GPS-Signal...'; los(); });
                },
                { enableHighAccuracy: true, maximumAge: 0, timeout: 30000 }
            );
        };
        zeigeGpsHilfe(null);
        los();
    }

    // Kasten über der Karte; ohne Fehler wird er entfernt.
    function zeigeGpsHilfe(err, nochmal) {
        let kasten = document.getElementById('gps-hilfe');
        if (!err) { if (kasten) kasten.remove(); return; }
        if (!kasten) {
            kasten = document.createElement('div');
            kasten.id = 'gps-hilfe';
            kasten.style.cssText = 'position:absolute; left:14px; right:14px; top:110px; max-height:calc(100% - 320px); overflow-y:auto; z-index:2000; background:rgba(0,12,10,0.96); border:1px solid #ffcc00; border-radius:8px; padding:14px; color:#cfeee4; font-size:0.8em; line-height:1.5; text-align:left;';
            document.getElementById('gps-mission-overlay').appendChild(kasten);
        }
        let punkte;
        if (/iPhone|iPad|iPod/.test(navigator.userAgent)) {
            punkte = ['iPhone-Einstellungen → <b>Datenschutz &amp; Sicherheit</b> → <b>Ortungsdienste</b> einschalten.',
                'Dort bei Safari bzw. Dück &amp; Flux <b>Beim Verwenden</b> wählen und <b>Genauer Standort</b> einschalten.',
                'Das Spiel neu öffnen.'];
        } else if (/Android/.test(navigator.userAgent)) {
            punkte = ['Fragt das Handy nach dem Standort, tippe auf <b>Zulassen</b>.',
                'Kommt keine Frage: Handy-Einstellungen → <b>Apps</b> → <b>Chrome</b> → <b>Berechtigungen</b> → <b>Standort</b> → <b>Nur während der Nutzung der App</b> zulassen und <b>Genauen Standort verwenden</b> einschalten.',
                'Früher abgelehnt? In Chrome: Menü (drei Punkte) → <b>Einstellungen</b> → <b>Website-Einstellungen</b> → <b>Standort</b> → bei dieser Seite zulassen.',
                'Den Standort am Handy eingeschaltet lassen und das Spiel neu öffnen.'];
            // Diese Meldung kommt nur von der ersten App-Version, die den Standort selbst weiterreichen wollte.
            if (/NoTwaFound/i.test(err.message || '')) punkte.unshift('Aktualisiere zuerst die App im <b>Play Store</b>.');
        } else {
            punkte = ['Auf das Symbol links neben der Adresse klicken → <b>Standort</b> zulassen.', 'Die Seite neu laden.'];
        }
        kasten.innerHTML = '<b style="color:#ffcc00;">So bekommt das Spiel deinen Standort:</b>' +
            '<ol style="padding-left:20px; margin:8px 0;">' + punkte.map(p => '<li style="margin-bottom:8px;">' + p + '</li>').join('') + '</ol>' +
            '<button id="gps-nochmal" style="display:block; width:100%; padding:11px; background:#0f8; color:#000; border:0; border-radius:6px; font-family:inherit; font-weight:bold; cursor:pointer;">NOCHMAL VERSUCHEN</button>' +
            '<div style="opacity:0.55; font-size:0.85em; margin-top:8px;">Meldung: ' + window.escHtml(err.message || ('Code ' + err.code)) + '</div>';
        document.getElementById('gps-nochmal').onclick = () => { zeigeGpsHilfe(null); nochmal(); };
    }

    async function generateRoadBasedTarget(lat, lng) {
        gpsTargetReady = false;
        document.getElementById('gps-status').innerText = 'Suche erreichbare Wege...';

        // Tägliche Zeitanomalie: fester, einmal am Tag generierter Zielpunkt (siehe
        // dailyanomaly.js) statt eines neu ausgewürfelten Ziels bei jedem Versuch.
        if (window.currentMissionType === 'taeglich') {
            if (window.dailyAnomalyLat && window.dailyAnomalyLng) {
                gpsTargetLat = window.dailyAnomalyLat;
                gpsTargetLng = window.dailyAnomalyLng;
                gpsTargetReady = true;
                document.getElementById('gps-status').innerText = 'Anomalie geortet. Navigation per Meter-Anzeige.';
            } else {
                document.getElementById('gps-status').innerText = 'Heutige Anomalie nicht verfügbar. Bitte erneut versuchen.';
                setTimeout(closeGpsOverlay, 2500);
            }
            return;
        }

        const distRange = window.missionDistances[window.currentMissionType] || [50, 100];
        const targetDist = distRange[0] + Math.random() * (distRange[1] - distRange[0]);

        // Nur für "normal"/"fortgeschritten"/"weit" wird per Overpass nach echten, öffentlich
        // begehbaren Straßen gesucht. Bei "galaktisch" (50-60 km) wäre eine Straßensuche über
        // diesen Radius für die Overpass-API viel zu schwer/langsam - dort bleibt es beim
        // groben, richtungslosen Zielpunkt weiter unten.
        if (window.currentMissionType === 'normal' || window.currentMissionType === 'fortgeschritten' || window.currentMissionType === 'weit') {
            // Suchradius deckt die tatsächliche Zieldistanz ab (plus etwas Puffer), statt eines
            // fixen 150m-Radius - bei größeren Missionsdistanzen (z.B. "weit": 1-5 km) lag ein
            // fixer 150m-Radius um den Spieler fast nie im Zielbereich, wodurch praktisch immer
            // der richtungslose Fallback ohne jeden Straßenbezug griff.
            const radius = Math.min(distRange[1] + 100, 5500);
            // Nur echte, öffentlich begehbare Straßen/Wege - explizit KEINE Feld-/Wirtschaftswege
            // (track), Trampelpfade (path/footway/bridleway) oder Zufahrten mit Zugangsbeschränkung
            // (access=private/no). Ziel: Spieler sollen nie über Wiesen, Felder oder fremde
            // Grundstücke laufen müssen, sondern immer auf echten Straßen bleiben können.
            // "track" (Land-/Forstwirtschaftswege) bewusst mit aufgenommen: Diese Wege sind zu
            // Fuß i.d.R. frei begehbar (kein privates Grundstück, kein Betreten einer offenen
            // Wiese/eines Feldes selbst) und in ländlichen Gegenden oft die einzige reale
            // Wegverbindung überhaupt - ohne sie griff der Missions-Abbruch viel zu oft.
            const query = '[out:json][timeout:15];(way["highway"~"^(motorway|trunk|primary|secondary|tertiary|unclassified|residential|living_street|pedestrian|service|track)$"]["access"!~"^(private|no)$"](around:' + radius + ',' + lat + ',' + lng + '););out geom;';

            try {
                const response = await fetch('https://overpass-api.de/api/interpreter', {
                    method: 'POST',
                    body: 'data=' + encodeURIComponent(query)
                });
                const data = await response.json();

                if (data.elements && data.elements.length > 0) {
                    const candidates = [];
                    data.elements.forEach(function(el) {
                        if (el.geometry) {
                            el.geometry.forEach(function(node) {
                                const d = haversine(lat, lng, node.lat, node.lon);
                                if (d >= distRange[0] && d <= distRange[1]) {
                                    candidates.push({ lat: node.lat, lng: node.lon });
                                }
                            });
                        }
                    });

                    if (candidates.length > 0) {
                        const pick = candidates[Math.floor(Math.random() * candidates.length)];
                        gpsTargetLat = pick.lat;
                        gpsTargetLng = pick.lng;
                        gpsTargetReady = true;
                        document.getElementById('gps-status').innerText = 'Anomalie geortet. Navigation per Meter-Anzeige.';
                        return;
                    }
                }
            } catch(e) {}

            // Kein echter Straßenpunkt im passenden Abstand gefunden (z.B. sehr ländliche
            // Gegend ohne Treffer im Suchradius, oder Overpass-Anfrage fehlgeschlagen). Statt
            // auf den richtungslosen Wiesen-Fallback zurückzufallen, wird die Mission hier
            // sauber abgebrochen - lieber ein neuer Versuch als ein Ziel auf privatem Grund.
            document.getElementById('gps-status').innerText = 'Keine geeignete Route in erreichbarer Nähe gefunden. Bitte erneut versuchen.';
            setTimeout(closeGpsOverlay, 2500);
            return;
        }

        const bearing = Math.random() * 2 * Math.PI;
        const R = 6371000;
        const latRad = lat * Math.PI / 180;
        const deltaLat = targetDist / R;
        const deltaLng = targetDist / (R * Math.cos(latRad));
        gpsTargetLat = lat + (deltaLat * 180 / Math.PI) * Math.cos(bearing);
        gpsTargetLng = lng + (deltaLng * 180 / Math.PI) * Math.sin(bearing);
        gpsTargetReady = true;
        document.getElementById('gps-status').innerText = 'Anomalie geortet. Navigation per Meter-Anzeige.';
    }

    function haversine(lat1, lng1, lat2, lng2) {
        const R = 6371000;
        const dLat = (lat2 - lat1) * Math.PI / 180;
        const dLng = (lng2 - lng1) * Math.PI / 180;
        const a = Math.sin(dLat/2) * Math.sin(dLat/2) + Math.cos(lat1*Math.PI/180) * Math.cos(lat2*Math.PI/180) * Math.sin(dLng/2) * Math.sin(dLng/2);
        return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    }

    function stopGpsTracking() {
        if (gpsWatchId !== null) { navigator.geolocation.clearWatch(gpsWatchId); gpsWatchId = null; }
        zeigeGpsHilfe(null);
    }

    function closeGpsOverlay() {
        document.getElementById('gps-mission-overlay').style.display = 'none';
        stopGpsTracking();
        stopGpsOrientation();
        if (gpsMap) { gpsMap.remove(); gpsMap = null; gpsPlayerMarker = null; gpsTargetReady = false; }
        dualPartnerMarker = null;
        const partnerZeile = document.getElementById('gps-partner');
        if (partnerZeile) partnerZeile.textContent = '';
        const ankunftInfo = document.getElementById('radar-arrival-info');
        if (ankunftInfo && ankunftInfoStandard) ankunftInfo.textContent = ankunftInfoStandard;
    }

    // --- Dual-Mission: nutzt exakt dieselbe Vollbild-Navigation (Karte, Zielpunkt, Kompass,
    // ABBRECHEN) wie eine normale Mission. Ziel, Partner und Speicherung liegen in dualmission.js. ---
    let dualPartnerMarker = null;
    let ankunftInfoStandard = null;

    window.zeigeDualNavigation = function(zielLat, zielLng, radius, meldePosition) {
        if (!navigator.geolocation) { window.zeigeInfo('Dein Gerät unterstützt keine GPS-Navigation.'); return; }
        const ankunftInfo = document.getElementById('radar-arrival-info');
        if (ankunftInfo && !ankunftInfoStandard) ankunftInfoStandard = ankunftInfo.textContent;
        closeGpsOverlay(); // sauberer Ausgangszustand

        window.missionActive = true;
        window.currentMissionType = 'dual';
        window.currentMissionHistoryId = null;
        gpsTargetLat = zielLat; gpsTargetLng = zielLng;
        gpsTargetReady = true;
        gpsArmed = false;

        document.getElementById('gps-mission-overlay').style.display = 'flex';
        startGpsOrientation();
        document.getElementById('gps-distance').innerText = '--- m';
        document.getElementById('gps-status').innerText = 'Suche GPS-Signal...';

        gpsMap = L.map('gps-map', { zoomControl: false, attributionControl: false }).setView([zielLat, zielLng], 18);
        L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 22 }).addTo(gpsMap);
        L.marker([zielLat, zielLng], { icon: L.divIcon({ className: 'gps-target-marker', iconSize: [18,18], iconAnchor: [9,9] }) }).addTo(gpsMap);

        starteGpsWache(
            (pos) => {
                const lat = pos.coords.latitude, lng = pos.coords.longitude;
                gpsLastLat = lat; gpsLastLng = lng;
                if (typeof meldePosition === 'function') meldePosition(lat, lng);
                if (!gpsMap) return;
                if (!gpsPlayerMarker) gpsPlayerMarker = L.marker([lat, lng], { icon: L.divIcon({ className: 'gps-player-marker', iconSize: [16,16], iconAnchor: [8,8] }) }).addTo(gpsMap);
                else gpsPlayerMarker.setLatLng([lat, lng]);
                gpsMap.setView([lat, lng], 18);

                const dist = haversine(lat, lng, zielLat, zielLng);
                document.getElementById('gps-distance').innerText = dist < 1000 ? Math.round(dist) + ' m' : (dist/1000).toFixed(2) + ' km';
                document.getElementById('gps-status').innerText = 'GPS-Genauigkeit: ±' + Math.round(pos.coords.accuracy || 0) + ' m';
                updateCompass();

                if (dist <= radius && !gpsArmed) {
                    gpsArmed = true;
                    if (typeof playBeep === 'function') playBeep(1500, 0.2);
                    resolveAnomalyTraits(zielLat, zielLng);
                    // Die Navigation läuft im Hintergrund weiter, damit der Partner aktuell bleibt.
                    document.getElementById('gps-mission-overlay').style.display = 'none';
                    const popup = document.getElementById('radar-arrival-popup');
                    if (popup) popup.style.display = 'flex';
                }
            },
        );
    };

    // Zweiter Agent: Textzeile oben (bzw. im Ankunfts-Fenster) und zweiter Punkt auf der Karte.
    window.setzeDualPartner = function(text, pos) {
        const zeile = document.getElementById('gps-partner');
        if (zeile) zeile.textContent = text;
        const ankunftInfo = document.getElementById('radar-arrival-info');
        if (ankunftInfo && window.currentMissionType === 'dual') ankunftInfo.textContent = 'Du befindest dich am Zielort. ' + text;
        if (pos && gpsMap) {
            if (!dualPartnerMarker) dualPartnerMarker = L.marker([pos.lat, pos.lng], { icon: L.divIcon({ className: 'gps-partner-marker', iconSize: [16,16], iconAnchor: [8,8] }) }).addTo(gpsMap);
            else dualPartnerMarker.setLatLng([pos.lat, pos.lng]);
        }
    };

    // Die Dual-Mission wurde von außen beendet (Partner hat abgebrochen oder abgeschlossen).
    window.beendeDualNavigation = function() {
        window.missionActive = false;
        const popup = document.getElementById('radar-arrival-popup');
        if (popup) popup.style.display = 'none';
        closeGpsOverlay();
        const ar = document.getElementById('ar-mission-overlay');
        if (ar && getComputedStyle(ar).display !== 'none') {
            stopArCamera();
            closeArOverlay();
            restoreHomescreen();
        }
        window.f_start();
    };

    // WICHTIG: Muss direkt aus einem echten Klick heraus laufen (nicht aus einem GPS-Callback
    // oder setTimeout) - iOS blockiert DeviceOrientationEvent.requestPermission() sonst
    // stillschweigend, wenn es nicht innerhalb einer direkten Nutzer-Interaktion aufgerufen wird.
    // Das war vermutlich der Grund, warum die Anomalie zuletzt gar nicht mehr aufgetaucht ist.
    window.confirmStartRadar = function() {
        // Dual-Mission: Radar erst, wenn BEIDE am Ziel sind.
        if (window.currentMissionType === 'dual') {
            if (typeof window.dualMissionDarfRadarStarten !== 'function' || !window.dualMissionDarfRadarStarten()) return;
            closeGpsOverlay();
        }
        const popup = document.getElementById('radar-arrival-popup');
        if (popup) popup.style.display = 'none';

        const portal = document.querySelector('.portal-container');
        if (portal) portal.style.display = 'none';
        const anzeige = document.getElementById('anzeige');
        if (anzeige) anzeige.style.display = 'none';
        ['header', 'nav', '#xp-leiste-auto'].forEach(function(s) {
            const el = document.querySelector(s);
            if (el) el.style.display = 'none';
        });

        startArMission();
    };

    function fuehreGpsMissionAbbruchAus() {
        if (typeof playBeep === 'function') playBeep(300, 0.15);
        window.missionActive = false;
        if (window.currentMissionType === 'dual' && typeof window.dualMissionAbbrechen === 'function') {
            window.dualMissionAbbrechen();
        }
        if (window.db && window.agentName && window.currentMissionHistoryId) {
            window.setDoc(window.doc(window.db, "protokolle", window.agentSlug(window.agentName), "missionsverlauf", window.currentMissionHistoryId), {
                status: 'abgebrochen',
                endTs: window.serverTimestamp()
            }, { merge: true }).catch(e => console.error(e));
            window.currentMissionHistoryId = null;
        }
        if (window.currentMissionType === 'taeglich' && typeof window.taeglicheAnomalieAbgebrochen === 'function') {
            window.taeglicheAnomalieAbgebrochen();
        }
        const popup = document.getElementById('radar-arrival-popup');
        if (popup) popup.style.display = 'none';
        closeGpsOverlay();
        window.f_start();
    }

    window.cancelGpsMission = function() {
        // Bei der Täglichen Zeitanomalie ist ein Abbruch endgültig (heute nicht wiederholbar) -
        // deshalb hier eine explizite Bestätigung, bei allen anderen Missionstypen bricht
        // "ABBRECHEN" wie gewohnt sofort ab.
        if (window.currentMissionType === 'taeglich' && typeof window.zeigeBestaetigung === 'function') {
            window.zeigeBestaetigung('Willst du diese Mission wirklich abbrechen? Die Tägliche Zeitanomalie kann heute danach nicht mehr wiederholt werden.', fuehreGpsMissionAbbruchAus);
        } else {
            fuehreGpsMissionAbbruchAus();
        }
    };

    let arStream = null;
    let arOrientationHandler = null;
    let arAnomalyAzimuth = 0;
    let arAnomalyElevation = 0;
    let arCurrentAlpha = 0;
    let arCurrentBeta = 0;
    let arCharging = false;
    let arChargeStart = 0;
    let arChargeRaf = null;
    let arRenderRaf = null;
    let arHasOrientation = false;
    let arAshCanvas = null;
    let arAshCtx = null;
    let arAshParticles = [];
    let arAshRaf = null;
    let arAshPanX = 0;
    let arAshPanY = 0;
    let arAshLastAlpha = null;
    let arAshLastBeta = null;
    let arSmoothAlpha = null;
    let arSmoothBeta = null;
    let arAnomalyCanvas = null;
    let arAnomalyCtx = null;
    let arNebulaParticles = [];
    let arNebulaRaf = null;
    let arNebulaTime = 0;

    function initAshRain() {
        arAshCanvas = document.getElementById('ar-ash-canvas');
        if (!arAshCanvas) return;
        arAshCtx = arAshCanvas.getContext('2d');
        resizeAshCanvas();
        arAshParticles = [];
        arAshPanX = 0; arAshPanY = 0;
        arAshLastAlpha = null; arAshLastBeta = null;
        for (let i = 0; i < 90; i++) {
            const isEmber = Math.random() < 0.08;
            const tintBase = 160 + Math.floor(Math.random() * 40);
            arAshParticles.push({
                x: Math.random() * arAshCanvas.width,
                y: Math.random() * arAshCanvas.height,
                vy: 0.5 + Math.random() * 1.5,
                vx: (Math.random() - 0.5) * 0.3,
                size: isEmber ? (0.8 + Math.random() * 1.3) : (1 + Math.random() * 2.5),
                opacity: 0.3 + Math.random() * 0.4,
                drift: Math.random() * Math.PI * 2,
                isEmber: isEmber,
                tint: 'rgba(' + tintBase + ',' + Math.floor(tintBase * 0.65) + ',' + Math.floor(tintBase * 0.4) + ',1)'
            });
        }
        animateAshRain();
    }

    function resizeAshCanvas() {
        if (!arAshCanvas) return;
        arAshCanvas.width = window.innerWidth;
        arAshCanvas.height = window.innerHeight;
    }

    function animateAshRain() {
        if (!arAshCtx || !arAshCanvas) return;

        // Parallaxe: Ascheregen schwenkt leicht mit, wenn sich die Kamera dreht/neigt - dadurch
        // wirken die Partikel wie echte Objekte im Raum statt wie ein starres Bildschirm-Overlay.
        if (arAshLastAlpha !== null) {
            let dAlpha = arCurrentAlpha - arAshLastAlpha;
            if (dAlpha > 180) dAlpha -= 360;
            if (dAlpha < -180) dAlpha += 360;
            arAshPanX -= dAlpha * 2.5;
            arAshPanY += (arCurrentBeta - arAshLastBeta) * 2.5;
        }
        arAshLastAlpha = arCurrentAlpha;
        arAshLastBeta = arCurrentBeta;

        arAshCtx.clearRect(0, 0, arAshCanvas.width, arAshCanvas.height);
        arAshCtx.save();
        arAshCtx.translate(arAshPanX % arAshCanvas.width, arAshPanY % arAshCanvas.height);

        arAshParticles.forEach(function(p) {
            p.drift += 0.02;
            p.y += p.vy;
            p.x += p.vx + Math.sin(p.drift) * 0.3;
            if (p.y > arAshCanvas.height) {
                p.y = -10;
                p.x = Math.random() * arAshCanvas.width;
            }
            if (p.x < -10) p.x = arAshCanvas.width + 10;
            if (p.x > arAshCanvas.width + 10) p.x = -10;

            arAshCtx.globalAlpha = p.opacity;
            if (p.isEmber) {
                arAshCtx.fillStyle = 'rgba(255, 130, 40, 1)';
                arAshCtx.shadowColor = 'rgba(255, 110, 20, 0.85)';
                arAshCtx.shadowBlur = 5;
            } else {
                arAshCtx.fillStyle = p.tint;
                arAshCtx.shadowBlur = 0;
            }
            // Leicht elliptisch entlang der Fallrichtung gedreht - wirkt wie eine
            // Bewegungsunschärfe einer fallenden Ascheflocke statt wie ein reiner Punkt.
            const fallAngle = Math.atan2(p.vy, p.vx || 0.0001);
            arAshCtx.save();
            arAshCtx.translate(p.x, p.y);
            arAshCtx.rotate(fallAngle);
            arAshCtx.beginPath();
            arAshCtx.ellipse(0, 0, p.size, p.size * 2, 0, 0, Math.PI * 2);
            arAshCtx.fill();
            arAshCtx.restore();
        });

        arAshCtx.shadowBlur = 0;
        arAshCtx.globalAlpha = 1;
        arAshCtx.restore();
        arAshRaf = requestAnimationFrame(animateAshRain);
    }

    function stopAshRain() {
        if (arAshRaf) { cancelAnimationFrame(arAshRaf); arAshRaf = null; }
        if (arAshCtx && arAshCanvas) arAshCtx.clearRect(0, 0, arAshCanvas.width, arAshCanvas.height);
        arAshParticles = [];
    }

    function initAnomalyCanvas() {
        arAnomalyCanvas = document.getElementById('ar-anomaly-canvas');
        if (!arAnomalyCanvas) return;
        arAnomalyCtx = arAnomalyCanvas.getContext('2d');
        arNebulaParticles = [];
        const cx = 110, cy = 110;
        // Basis-Farbton kommt vom Land (+ kleine Zufalls-Abweichung pro Besuch), damit jedes
        // Land eine eigene, aber wiedererkennbare Farbe hat.
        const baseHue = (window.currentAnomalyHue + window.currentAnomalyHueJitter + 360) % 360;
        const particleCount = 90 + (window.currentAnomalyVariant * 15);
        for (let i = 0; i < particleCount; i++) {
            const angle = Math.random() * Math.PI * 2;
            const dist = Math.pow(Math.random(), 0.5) * 80;
            arNebulaParticles.push({
                x: cx + Math.cos(angle) * dist,
                y: cy + Math.sin(angle) * dist,
                angle: angle,
                dist: dist,
                size: 0.5 + Math.random() * 2.5,
                speed: (0.3 + Math.random() * 0.8) * window.currentAnomalySpeedJitter,
                hue: (baseHue - 60 + Math.random() * 100 + 360) % 360,
                alpha: 0.2 + Math.random() * 0.6,
                twinkle: Math.random() * Math.PI * 2
            });
        }
        for (let i = 0; i < 15; i++) {
            arNebulaParticles.push({
                x: cx, y: cy,
                angle: Math.random() * Math.PI * 2,
                dist: 0,
                size: 1 + Math.random() * 3,
                speed: (0.5 + Math.random() * 1.5) * window.currentAnomalySpeedJitter,
                hue: (baseHue + 20 + Math.random() * 60) % 360,
                alpha: 0.5 + Math.random() * 0.5,
                twinkle: Math.random() * Math.PI * 2,
                isStar: true
            });
        }
        animateNebula();
    }

    function animateNebula() {
        if (!arAnomalyCtx || !arAnomalyCanvas) return;
        const ctx = arAnomalyCtx;
        const w = arAnomalyCanvas.width;
        const h = arAnomalyCanvas.height;
        const cx = w / 2, cy = h / 2;
        arNebulaTime += 0.016;

        const baseHue = (window.currentAnomalyHue + window.currentAnomalyHueJitter + 360) % 360;
        // Variante steuert Drehrichtung (2 von 4 Varianten laufen rückwärts) + Armzahl (2 oder 3).
        const spinDir = (window.currentAnomalyVariant % 2 === 0) ? 1 : -1;
        const armCount = 2 + window.currentAnomalyArmJitter + (window.currentAnomalyVariant >= 2 ? 1 : 0);
        // Länglich wie die Milchstraße statt kreisrund: die X-Achse wird deutlich stärker
        // gestreckt als die Y-Achse gestaucht, das ergibt ein schmales, langes Band.
        const stretchX = 2.1;
        const stretchY = 0.42;

        ctx.clearRect(0, 0, w, h);

        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(arNebulaTime * 0.06 * spinDir);
        ctx.scale(stretchX, stretchY);
        const bgGrad = ctx.createRadialGradient(0, 0, 0, 0, 0, 100);
        bgGrad.addColorStop(0, 'hsla(' + baseHue + ', 95%, 60%, 0.65)');
        bgGrad.addColorStop(0.3, 'hsla(' + baseHue + ', 90%, 45%, 0.4)');
        bgGrad.addColorStop(0.6, 'hsla(' + baseHue + ', 85%, 30%, 0.2)');
        bgGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = bgGrad;
        ctx.fillRect(-w/2, -h/2, w, h);
        ctx.restore();

        ctx.save();
        ctx.translate(cx, cy);
        ctx.scale(stretchX, stretchY);
        const armGrad = ctx.createRadialGradient(0, 0, 5, 0, 0, 95);
        armGrad.addColorStop(0, 'rgba(255, 250, 235, 0.55)');
        armGrad.addColorStop(0.15, 'hsla(' + baseHue + ', 95%, 80%, 0.4)');
        armGrad.addColorStop(0.4, 'hsla(' + baseHue + ', 90%, 60%, 0.22)');
        armGrad.addColorStop(0.7, 'hsla(' + baseHue + ', 80%, 35%, 0.1)');
        armGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = armGrad;
        ctx.beginPath();
        ctx.arc(0, 0, 95, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        for (let arm = 0; arm < armCount; arm++) {
            ctx.save();
            ctx.translate(cx, cy);
            ctx.scale(stretchX, stretchY);
            ctx.rotate(arNebulaTime * 0.15 * spinDir + arm * (2 * Math.PI / armCount));
            for (let t = 0; t < 1; t += 0.01) {
                const r = t * 90;
                const a = t * 4.5;
                const x = Math.cos(a) * r;
                const y = Math.sin(a) * r * 0.4;
                const alpha = (1 - t) * 0.5;
                const size = (1 - t) * 3.5 + 0.6;
                const hue = (baseHue + t * 60) % 360;
                ctx.fillStyle = 'hsla(' + hue + ', 95%, ' + (55 + t * 20) + '%, ' + alpha + ')';
                ctx.beginPath();
                ctx.arc(x, y, size, 0, Math.PI * 2);
                ctx.fill();
            }
            ctx.restore();
        }

        arNebulaParticles.forEach(function(p) {
            p.twinkle += 0.05;
            p.angle += 0.002 * p.speed * spinDir;
            if (!p.isStar) {
                p.x = cx + Math.cos(p.angle) * p.dist;
                p.y = cy + Math.sin(p.angle) * p.dist;
            } else {
                p.dist += p.speed * 0.3;
                p.x = cx + Math.cos(p.angle) * p.dist;
                p.y = cy + Math.sin(p.angle) * p.dist;
                if (p.dist > 100) { p.dist = 0; p.angle = Math.random() * Math.PI * 2; }
            }
            const flicker = 0.5 + Math.sin(p.twinkle) * 0.5;
            ctx.fillStyle = 'hsla(' + p.hue + ', 90%, 70%, ' + (p.alpha * flicker) + ')';
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
            ctx.fill();
            if (p.size > 1.5) {
                ctx.fillStyle = 'hsla(' + p.hue + ', 90%, 90%, ' + (p.alpha * flicker * 0.3) + ')';
                ctx.beginPath();
                ctx.arc(p.x, p.y, p.size * 2.5, 0, Math.PI * 2);
                ctx.fill();
            }
        });

        const coreGrad = ctx.createRadialGradient(cx, cy, 0, cx, cy, 30);
        coreGrad.addColorStop(0, 'rgba(255, 255, 255, 0.9)');
        coreGrad.addColorStop(0.2, 'hsla(' + baseHue + ', 60%, 85%, 0.6)');
        coreGrad.addColorStop(0.5, 'hsla(' + baseHue + ', 80%, 65%, 0.3)');
        coreGrad.addColorStop(1, 'hsla(' + baseHue + ', 80%, 45%, 0)');
        ctx.fillStyle = coreGrad;
        ctx.beginPath();
        ctx.arc(cx, cy, 30, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = 'rgba(255, 255, 255, ' + (0.15 + Math.sin(arNebulaTime * 3) * 0.1) + ')';
        ctx.lineWidth = 1;
        ctx.beginPath();
        // Statt eines exakten Kreises: Radius pro Winkel mit mehreren überlagerten,
        // unregelmäßig schnellen Sinus-Frequenzen verzerrt - ein spontaner Riss im
        // Zeitstrom soll ausgefranst wirken, nicht wie ein sauberer geometrischer Kreis.
        const ringSegments = 48;
        for (let i = 0; i <= ringSegments; i++) {
            const a = (i / ringSegments) * Math.PI * 2;
            const noise = Math.sin(a * 5 + arNebulaTime * 1.7) * 7
                        + Math.sin(a * 3 - arNebulaTime * 2.3) * 5
                        + Math.sin(a * 8 + arNebulaTime * 0.9) * 3;
            const r = 95 + Math.sin(arNebulaTime * 2) * 5 + noise;
            const rx = cx + Math.cos(a) * r;
            const ry = cy + Math.sin(a) * r * 0.75;
            if (i === 0) ctx.moveTo(rx, ry); else ctx.lineTo(rx, ry);
        }
        ctx.closePath();
        ctx.stroke();

        if (Math.random() < 0.05) {
            const gx = cx + (Math.random() - 0.5) * 60;
            const gy = cy + (Math.random() - 0.5) * 60;
            ctx.fillStyle = 'hsla(' + ((baseHue + 180) % 360) + ', 90%, 65%, 0.4)';
            ctx.fillRect(gx - 15, gy - 1, 30, 2);
        }

        arNebulaRaf = requestAnimationFrame(animateNebula);
    }

    function stopAnomalyCanvas() {
        if (arNebulaRaf) { cancelAnimationFrame(arNebulaRaf); arNebulaRaf = null; }
        if (arAnomalyCtx && arAnomalyCanvas) arAnomalyCtx.clearRect(0, 0, arAnomalyCanvas.width, arAnomalyCanvas.height);
        arNebulaParticles = [];
    }

    function startArMission() {
        const overlay = document.getElementById('ar-mission-overlay');
        overlay.style.display = 'flex';
        overlay.style.zIndex = '9999';
        const bgOverlay = document.querySelector('.background-overlay');
        if (bgOverlay) bgOverlay.style.display = 'none';
        document.getElementById('ar-instructions').innerText = 'Drehe dich, um die Anomalie zu finden!';
        document.getElementById('ar-extract-bar').style.width = '0%';
        document.getElementById('ar-extract-btn').classList.remove('ar-active');
        arCharging = false;
        arHasOrientation = false;

        arAnomalyAzimuth = Math.random() * 360;
        // Elevation nach oben verschoben, damit die Anomalie eher "am Himmel" erscheint statt
        // auf Augenhöhe (10°-45° über dem Horizont statt zufällig auch nach unten).
        arAnomalyElevation = 10 + Math.random() * 35;

        const video = document.getElementById('ar-video');
        if (video) { video.srcObject = null; video.style.filter = 'sepia(0.6) hue-rotate(-30deg) saturate(2) contrast(1.5) brightness(0.7)'; }

        initAshRain();
        initAnomalyCanvas();
        arSmoothAlpha = null;
        arSmoothBeta = null;
        updateAnomalyPosition();
        arRenderRaf = requestAnimationFrame(arRenderLoop);

        if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
            document.getElementById('ar-instructions').innerText = 'Kamera nicht verfügbar - Demo-Modus aktiv';
        } else {
            navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } })
                .then((stream) => {
                    arStream = stream;
                    if (!video) return;
                    video.srcObject = stream;
                    video.setAttribute('playsinline', '');
                    video.muted = true;
                    video.play().then(() => {
                        overlay.style.display = 'flex';
                    }).catch(() => {
                        overlay.style.display = 'flex';
                    });
                })
                .catch(() => {
                    if (video) video.srcObject = null;
                    document.getElementById('ar-instructions').innerText = 'Kamera nicht verfügbar - Demo-Modus aktiv';
                    overlay.style.display = 'flex';
                });
        }

        arOrientationHandler = (e) => {
            let alpha = null;
            if (typeof e.webkitCompassHeading === 'number') {
                alpha = e.webkitCompassHeading;
            } else if (e.alpha !== null && e.alpha !== undefined) {
                alpha = 360 - e.alpha;
            }
            if (alpha !== null) {
                if (arSmoothAlpha === null) arSmoothAlpha = alpha;
                else arSmoothAlpha = arSmoothAlpha * 0.8 + alpha * 0.2;
                arCurrentAlpha = arSmoothAlpha;
                arHasOrientation = true;
            }
            if (e.beta !== null && e.beta !== undefined) {
                if (arSmoothBeta === null) arSmoothBeta = e.beta;
                else arSmoothBeta = arSmoothBeta * 0.8 + e.beta * 0.2;
                arCurrentBeta = arSmoothBeta;
            }
        };

        if (typeof DeviceOrientationEvent !== 'undefined') {
            if (typeof DeviceOrientationEvent.requestPermission === 'function') {
                DeviceOrientationEvent.requestPermission().then((s) => {
                    if (s === 'granted') window.addEventListener('deviceorientation', arOrientationHandler);
                }).catch(() => {
                    window.addEventListener('deviceorientationabs', arOrientationHandler);
                });
            } else {
                window.addEventListener('deviceorientation', arOrientationHandler);
            }
        }

        const btn = document.getElementById('ar-extract-btn');
        const startCharge = (e) => {
            e.preventDefault();
            if (!btn.classList.contains('ar-active')) return;
            arCharging = true;
            arChargeStart = performance.now();
            if (typeof playBeep === 'function') playBeep(600, 0.05);
            animateCharge();
        };
        const endCharge = (e) => {
            if (e) e.preventDefault();
            if (!arCharging) return;
            arCharging = false;
            const elapsed = performance.now() - arChargeStart;
            if (elapsed >= 3000) {
                if (window.activeDualMissionId && typeof window.handleDualExtractionAttempt === 'function') {
                    window.handleDualExtractionAttempt();
                } else {
                    completeExtraction();
                }
            } else {
                document.getElementById('ar-extract-bar').style.width = '0%';
                if (window.activeDualMissionId && typeof window.dualMissionMarkNotCharging === 'function') window.dualMissionMarkNotCharging();
            }
        };
        btn.addEventListener('mousedown', startCharge);
        btn.addEventListener('touchstart', startCharge, { passive: false });
        btn.addEventListener('mouseup', endCharge);
        btn.addEventListener('mouseleave', endCharge);
        btn.addEventListener('touchend', endCharge);
        btn.addEventListener('touchcancel', endCharge);
    }
    window.startArMission = startArMission;

    function arRenderLoop() {
        updateAnomalyPosition();
        arRenderRaf = requestAnimationFrame(arRenderLoop);
    }

    function updateAnomalyPosition() {
        const anomaly = document.getElementById('ar-anomaly');
        if (!anomaly) return;
        const overlay = document.getElementById('ar-mission-overlay');
        if (!overlay) return;
        const w = overlay.clientWidth || window.innerWidth;
        const h = overlay.clientHeight || window.innerHeight;
        const hint = document.getElementById('ar-direction-hint');

        let deltaAz = arAnomalyAzimuth - arCurrentAlpha;
        if (deltaAz > 180) deltaAz -= 360;
        if (deltaAz < -180) deltaAz += 360;

        const pitch = arCurrentBeta - 90;
        let deltaEl = arAnomalyElevation - pitch;

        const fovH = 60;
        const fovV = 45;
        const pxPerDegH = w / fovH;
        const pxPerDegV = h / fovV;
        let x = w / 2 + deltaAz * pxPerDegH;
        let y = h / 2 - deltaEl * pxPerDegV;

        const azVisible = Math.abs(deltaAz) < fovH / 2 + 10;
        const elVisible = Math.abs(deltaEl) < fovV / 2 + 10;
        const fullyVisible = azVisible && elVisible;

        if (fullyVisible) {
            x = Math.max(0, Math.min(w - 220, x - 110));
            y = Math.max(0, Math.min(h - 220, y - 110));
            anomaly.style.left = x + 'px';
            anomaly.style.top = y + 'px';
            anomaly.style.display = 'block';
            if (hint) hint.style.display = 'none';
        } else {
            anomaly.style.display = 'none';
            if (hint && arHasOrientation) {
                const angleRad = Math.atan2(deltaEl, deltaAz);
                const angleDeg = -angleRad * 180 / Math.PI;
                hint.style.display = 'block';
                hint.style.transform = 'translate(-50%, -50%) rotate(' + angleDeg + 'deg)';
                let label = '';
                const absAz = Math.abs(deltaAz);
                const absEl = Math.abs(deltaEl);
                if (absEl > absAz) {
                    label = deltaEl > 0 ? '↑' : '↓';
                } else {
                    label = deltaAz > 0 ? '→' : '←';
                }
                hint.innerText = label;
            }
        }

        const inCrosshair = Math.abs(deltaAz) < 10 && Math.abs(deltaEl) < 10;
        const btn = document.getElementById('ar-extract-btn');
        if (inCrosshair) {
            btn.classList.add('ar-active');
            anomaly.style.opacity = '1';
        } else {
            btn.classList.remove('ar-active');
            anomaly.style.opacity = '0.7';
            if (arCharging) {
                arCharging = false;
                document.getElementById('ar-extract-bar').style.width = '0%';
                if (typeof playBeep === 'function') playBeep(200, 0.15);
                document.getElementById('ar-instructions').innerText = 'Kurzschluss! Anomalie aus dem Fadenkreuz gedriftet.';
                setTimeout(() => { const inst = document.getElementById('ar-instructions'); if (inst) inst.innerText = 'Drehe dich, um die Anomalie zu finden!'; }, 2000);
                if (window.activeDualMissionId && typeof window.dualMissionMarkNotCharging === 'function') window.dualMissionMarkNotCharging();
            }
        }
    }

    function animateCharge() {
        if (!arCharging) return;
        const elapsed = performance.now() - arChargeStart;
        const pct = Math.min(100, (elapsed / 3000) * 100);
        document.getElementById('ar-extract-bar').style.width = pct + '%';
        if (pct >= 100) { completeExtraction(); return; }
        arChargeRaf = requestAnimationFrame(animateCharge);
    }

    async function completeExtraction() {
        arCharging = false;
        cancelAnimationFrame(arChargeRaf);
        document.getElementById('ar-extract-bar').style.width = '100%';
        if (typeof playBeep === 'function') playBeep(2000, 0.3);
        document.getElementById('ar-instructions').innerText = 'Extraktion erfolgreich!';

        stopArCamera();
        closeArOverlay();

        document.getElementById('mission-return-anim').style.display = 'flex';
        setTimeout(() => { document.getElementById('mission-return-bar').style.width = '100%'; }, 50);
        setTimeout(async () => {
            document.getElementById('mission-return-anim').style.display = 'none';
            document.getElementById('mission-return-bar').style.width = '0%';
            restoreHomescreen();
            window.missionActive = false;
            if (window.activeDualMissionId) {
                // Dual-Mission: eigene Belohnungslogik statt des normalen Missions-Loots.
                if (typeof window.grantDualMissionReward === 'function') await window.grantDualMissionReward();
                window.activeDualMissionId = null;
                window.f_start();
            } else {
                // WICHTIG: Die Cloud Function "missionAbschliessen" setzt bei "taeglich" den
                // Status der täglichen Anomalie bereits selbst serverseitig mit - ein separater
                // Client-Aufruf hier würde denselben Serverstand redundant und ungeprüft
                // überschreiben, genau das sollte diese ganze Umstellung ja verhindern.
                const rewardResult = await window.applyMissionRewards(window.currentMissionType);
                if (window.currentMissionType === 'taeglich' && typeof window.renderTaeglicheAnomalieEintrag === 'function') {
                    window.renderTaeglicheAnomalieEintrag();
                }
                window.f_start();
                showMissionRewardPopup(rewardResult);
            }
        }, 2200);
    }
    window._arCompleteExtraction = completeExtraction;

    function stopArCamera() {
        if (arStream) { arStream.getTracks().forEach(t => t.stop()); arStream = null; }
        const video = document.getElementById('ar-video');
        if (video) video.srcObject = null;
        if (arRenderRaf) { cancelAnimationFrame(arRenderRaf); arRenderRaf = null; }
        stopAshRain();
        stopAnomalyCanvas();
        const hint = document.getElementById('ar-direction-hint');
        if (hint) hint.style.display = 'none';
    }

    function closeArOverlay() {
        document.getElementById('ar-mission-overlay').style.display = 'none';
        if (arOrientationHandler) { window.removeEventListener('deviceorientation', arOrientationHandler); window.removeEventListener('deviceorientationabs', arOrientationHandler); arOrientationHandler = null; }
        stopAshRain();
    }

    function restoreHomescreen() {
        const portal = document.querySelector('.portal-container');
        if (portal) portal.style.display = '';
        const bgOverlay = document.querySelector('.background-overlay');
        if (bgOverlay) bgOverlay.style.display = '';
        const anzeige = document.getElementById('anzeige');
        if (anzeige) anzeige.style.display = '';
        ['header', 'nav', '#xp-leiste-auto'].forEach(function(s) {
            const el = document.querySelector(s);
            if (el) el.style.display = s.includes('xp') ? 'flex' : 'block';
        });
    }

    window.cancelArMission = function() {
        if (typeof playBeep === 'function') playBeep(300, 0.15);
        window.missionActive = false;
        if (window.activeDualMissionId && typeof window.dualMissionAbbrechen === 'function') window.dualMissionAbbrechen();
        stopArCamera();
        closeArOverlay();
        restoreHomescreen();
        window.f_start();
    };

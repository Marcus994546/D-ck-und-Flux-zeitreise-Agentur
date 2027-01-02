// Level-Boost: je 10 Level 2 % mehr auf Missionsbelohnungen, höchstens 100 % (ab Level 500).
// Den Boost schreibt der Server gut (functions/index.js, mitLevelBoost) - hier wird er nur angezeigt.
// Alle 50 Level gibt es dazu eine Belohnung, die man hier auf der Leiste selbst abholt.
(function () {
    const STUFE = 40; // Pixel je 10 Level auf der Leiste
    const ENDE = 500;
    const prozent = level => Math.min(100, Math.floor((level || 1) / 10) * 2);
    window.levelBoostPct = prozent;

    // 50, 150, 250 ... immer gleich; die vollen Hunderter wachsen mit (Zellen: 15, 20, 25, dann je 10 mehr).
    const belohnung = marke => marke % 100 ? { credits: 5000, mz: 5 } : { credits: marke * 100, mz: marke <= 300 ? 10 + marke / 20 : marke / 10 - 5 };
    const zahl = n => n.toLocaleString('de-DE');
    let geholt = null; // schon abgeholte Marken; null = noch nicht gelesen
    let laeuft = false, meldung = '', stufeJetzt = 1;

    const profil = () => window.doc(window.db, 'agenten', window.agentSlug(window.agentName));

    // Wartet eine Belohnung, blinkt die XP-Leiste wie der Netzwerk-Knopf bei neuer Post.
    const stil = document.createElement('style');
    stil.textContent = '@keyframes belohnung-blink { 0%, 100% { background: rgba(0,255,204,0.1); border-color: #0f8; box-shadow: none; } 50% { background: rgba(168,85,247,0.6); border-color: #d8b4fe; box-shadow: 0 0 16px #a855f7; } }'
        + '.xp-wrapper.belohnung-wartet .lvl-badge, .xp-wrapper.belohnung-wartet .xp-container { animation: belohnung-blink 1.1s ease-in-out infinite; }'
        // Die Belohnungskarten auf der Leiste
        + '.lb-karte { box-sizing:border-box; height:46px; margin:0; padding:2px; border-radius:10px; overflow:hidden; text-align:center; font-family:monospace; line-height:1.35; }'
        + '.lb-karte b { display:block; font-size:12px; letter-spacing:1px; } .lb-karte span { display:block; font-size:10px; }'
        + '.lb-zu { background:rgba(10,16,24,0.9); border:1px solid #34475a; color:#6b8199; }'
        + '.lb-geholt { background:rgba(0,70,42,0.45); border:1px solid #0a7a55; color:#5fd9a0; }'
        + '.lb-frei { background:linear-gradient(135deg,#5b21b6,#9333ea 55%,#c026d3); border:1px solid #e9d5ff; color:#fff; text-shadow:0 1px 3px rgba(0,0,0,0.6); cursor:pointer; animation:lb-atmen 1.8s ease-in-out infinite; }'
        + '.lb-frei b { font-size:14px; letter-spacing:2px; }'
        + '.lb-frei::after { content:""; position:absolute; top:-4px; bottom:-4px; left:-45px; width:28px; transform:skewX(-20deg); background:linear-gradient(90deg,transparent,rgba(255,255,255,0.55),transparent); animation:lb-glanz 2.6s ease-in-out infinite; }'
        + '.lb-frei:active { filter:brightness(1.25); }'
        + '@keyframes lb-atmen { 0%, 100% { box-shadow:0 0 8px rgba(168,85,247,0.7); } 50% { box-shadow:0 0 22px rgba(217,70,239,1); } }'
        + '@keyframes lb-glanz { 0% { left:-45px; } 55%, 100% { left:115%; } }';
    document.head.appendChild(stil);

    function wartet() {
        const l = window.levelBelohnungen, stufe = Math.min(window.playerLevel || 1, ENDE);
        if (!Array.isArray(l)) return false; // Profil noch nicht geladen
        for (let m = 50; m <= stufe; m += 50) if (!l.includes(m)) return true;
        return false;
    }
    window.pruefeLevelBelohnung = () => {
        const leiste = document.querySelector('.xp-wrapper');
        if (leiste) leiste.classList.toggle('belohnung-wartet', wartet());
    };
    // Bei jeder neuen Anzeige von Level und XP mitprüfen.
    const anzeigen = window.updateUI;
    if (anzeigen) window.updateUI = function (...a) { const r = anzeigen.apply(this, a); window.pruefeLevelBelohnung(); return r; };
    window.pruefeLevelBelohnung();

    const ton = () => { const f = window.playBeepBase || window.playBeep; if (typeof f === 'function') f(1200, 0.05); };

    function baue() {
        let huelle = document.getElementById('levelboost-overlay');
        if (huelle) return huelle;
        huelle = document.createElement('div');
        huelle.id = 'levelboost-overlay';
        huelle.className = 'top-level';
        huelle.style.cssText = 'display:none; position:fixed; inset:0; z-index:100000; background:rgba(0,0,0,0.88); align-items:center; justify-content:center; font-family:monospace;';
        huelle.innerHTML = '<div style="background:#05100c; border:1px solid #0f8; box-shadow:0 0 30px rgba(0,255,136,0.4); border-radius:6px; padding:18px; width:min(340px, 90vw); max-height:82vh; box-sizing:border-box; display:flex; flex-direction:column; text-align:center; color:#ddd;">'
            + '<h3 style="color:#0f8; text-shadow:0 0 10px #0f8; margin:0 0 8px;">[ LEVEL-BOOST ]</h3>'
            + '<div data-teil="stand" style="font-size:0.85em; line-height:1.6;"></div>'
            + '<div data-teil="rolle" style="overflow-y:auto; margin:12px 0; border-top:1px solid rgba(0,255,136,0.25); border-bottom:1px solid rgba(0,255,136,0.25); min-height:120px;"></div>'
            + '<button type="button" class="btn-back" style="width:100%; flex-shrink:0;">SCHLIESSEN</button></div>';
        huelle.querySelector('button').onclick = () => window.schliesseLevelBoost();
        document.body.appendChild(huelle);
        return huelle;
    }

    // Leiste von oben (Level 0) nach unten, gefüllt bis zum eigenen Level.
    function leiste(level) {
        const y = l => 20 + l / 10 * STUFE;
        const hier = Math.min(level, ENDE);
        const mitte = 'position:absolute; transform:translateY(-50%); white-space:nowrap;';
        let html = '<div style="position:relative; height:' + (y(ENDE) + 20) + 'px; font-size:11px;">'
            + '<div style="position:absolute; left:80px; top:' + y(0) + 'px; width:10px; height:' + (y(ENDE) - y(0)) + 'px; background:rgba(0,255,136,0.08); border:1px solid rgba(0,255,136,0.4); border-radius:6px;"></div>'
            + '<div style="position:absolute; left:81px; top:' + y(0) + 'px; width:10px; height:' + (y(hier) - y(0)) + 'px; background:#0f8; box-shadow:0 0 10px #0f8; border-radius:6px;"></div>';
        for (let l = 0; l <= ENDE; l += 10) {
            const da = level >= l;
            html += '<div style="' + mitte + 'right:calc(100% - 72px); top:' + y(l) + 'px; color:' + (da ? '#0f8' : '#678') + ';">Level ' + l + '</div>';
            html += '<div style="position:absolute; left:76px; top:' + (y(l) - 1) + 'px; width:20px; height:2px; background:' + (da ? '#cfe' : '#466') + ';"></div>'
                + '<div style="' + mitte + 'left:102px; top:' + y(l) + 'px; color:' + (da ? '#fff' : '#678') + '; font-weight:bold;">+' + prozent(l) + ' %</div>';
            if (l && l % 50 === 0) html += knopf(l, da, mitte + 'left:150px; right:2px; top:' + y(l) + 'px;');
        }
        return html + '</div>';
    }

    function knopf(marke, da, lage) {
        const b = belohnung(marke), war = !!geholt && geholt.includes(marke), frei = da && !war && !!geholt;
        const werte = '<span>' + zahl(b.credits) + ' C · ' + b.mz + ' MZ</span>';
        const inhalt = frei ? '<b>🎁 ABHOLEN</b>' + werte
            : war ? '<b>✓ ERHALTEN</b>' + werte
            : werte + '<span>' + (da ? '…' : '🔒 Level ' + marke) + '</span>';
        return '<button type="button" data-marke="' + marke + '"' + (frei ? '' : ' disabled') + ' class="lb-karte ' + (frei ? 'lb-frei' : war ? 'lb-geholt' : 'lb-zu') + '" style="' + lage + '">' + inhalt + '</button>';
    }

    function male(mitSprung) {
        const huelle = baue(), level = stufeJetzt;
        const naechste = (Math.floor(level / 10) + 1) * 10;
        huelle.querySelector('[data-teil="stand"]').innerHTML = 'Level ' + level + ' · <b style="color:#0f8;">+' + prozent(level) + ' %</b> auf Missionsbelohnungen'
            + '<br><span style="color:#9ab;">' + (prozent(level) >= 100 ? 'Höchste Stufe erreicht.' : 'Nächste Stufe: Level ' + naechste + ' · +' + prozent(naechste) + ' %') + '</span>'
            + (meldung ? '<br><span style="color:#ffcc00;">' + meldung + '</span>' : '');
        const rolle = huelle.querySelector('[data-teil="rolle"]'), stelle = rolle.scrollTop;
        // Unter der untersten Belohnung wartet nach dem Abholen eine Nachricht (altes-terminal.js).
        rolle.innerHTML = leiste(level) + (geholt && geholt.includes(ENDE) && window.altNachricht ? window.altNachricht() : '');
        rolle.querySelectorAll('button[data-marke]').forEach(k => k.onclick = () => hole(Number(k.dataset.marke)));
        rolle.scrollTop = mitSprung ? 20 + Math.min(level, ENDE) / 10 * STUFE - rolle.clientHeight / 2 : stelle; // eigene Stelle in die Mitte
    }

    async function hole(marke) {
        if (laeuft || !window.agentName) return;
        laeuft = true;
        const b = belohnung(marke), ref = profil();
        try {
            // Als Transaktion, damit dieselbe Marke auch auf zwei Geräten nur einmal zählt.
            const ergebnis = await window.runTransaction(window.db, async tx => {
                const d = (await tx.get(ref)).data() || {};
                if (Array.isArray(d.levelBelohnungen) && d.levelBelohnungen.includes(marke)) return 'schon';
                if ((d.lvl || 1) < marke) return 'frueh';
                tx.set(ref, { credits: window.increment(b.credits), materiezellen: window.increment(b.mz), levelBelohnungen: window.arrayUnion(marke) }, { merge: true });
                return 'ok';
            });
            if (ergebnis === 'frueh') meldung = 'Dein Level wird noch gespeichert. Gleich nochmal versuchen.';
            else {
                geholt = (geholt || []).concat(marke);
                window.levelBelohnungen = geholt;
                window.pruefeLevelBelohnung();
                if (ergebnis === 'ok') {
                    window.playerCredits = (Number(window.playerCredits) || 0) + b.credits;
                    window.playerMateriezellen = (Number(window.playerMateriezellen) || 0) + b.mz;
                    if (window.updateUI) window.updateUI();
                    if (window.vibriere) window.vibriere([40, 30, 80]);
                    ton();
                    meldung = '✓ ' + zahl(b.credits) + ' Credits und ' + b.mz + ' Materiezellen gutgeschrieben';
                    if (window.logEreignis) window.logEreignis('Level-Belohnung ' + marke + ': +' + b.credits + ' Credits, +' + b.mz + ' Materiezellen.');
                } else meldung = 'Diese Belohnung hast du schon.';
            }
        } catch (e) {
            console.error('Level-Belohnung:', e);
            meldung = 'Das hat nicht geklappt. Bitte mit Internet nochmal versuchen.';
        }
        laeuft = false;
        male(false);
        if (marke === ENDE && geholt && geholt.includes(ENDE)) {
            const rolle = baue().querySelector('[data-teil="rolle"]');
            setTimeout(() => rolle.scrollTo({ top: rolle.scrollHeight, behavior: 'smooth' }), 900);
        }
    }

    window.oeffneLevelBoost = function (level) {
        stufeJetzt = Math.max(1, Math.floor(level || 1));
        meldung = '';
        geholt = null;
        ton();
        baue().style.display = 'flex';
        male(true);
        if (!window.agentName || !window.db) return;
        window.getDoc(profil()).then(s => {
            geholt = (s.exists() && s.data().levelBelohnungen) || [];
            window.levelBelohnungen = geholt;
            window.pruefeLevelBelohnung();
            male(false);
            // Wartet eine Belohnung, gleich dorthin springen.
            const knopfOffen = baue().querySelector('button[data-marke]:not([disabled])');
            if (knopfOffen) baue().querySelector('[data-teil="rolle"]').scrollTop = knopfOffen.offsetTop - 60;
            else if (geholt.includes(ENDE)) baue().querySelector('[data-teil="rolle"]').scrollTop = 1e6;
        }).catch(e => console.warn('Level-Belohnungen:', e));
    };

    window.schliesseLevelBoost = function () {
        const huelle = document.getElementById('levelboost-overlay');
        if (huelle) huelle.style.display = 'none';
    };
})();

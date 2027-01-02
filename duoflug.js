// Duo-Flug (Flux-Kopplung zu zweit): Einladen, gemeinsamer Start und die Leitung zwischen den beiden Handys.
// Die Flugdaten laufen über die Realtime Database; Zugriff haben nur die zwei Beteiligten (database.rules.json).
// Der Flug selbst steckt in app.js (startMinigame mit "duo").
(function () {
    const DB_URL = 'https://zeitreise-agentur-default-rtdb.europe-west1.firebasedatabase.app';
    const SDK = 'https://www.gstatic.com/firebasejs/10.7.1/';
    const FRIST = 60000;      // so lange gilt eine Einladung
    const ONLINE = 180000;    // bis zu diesem Alter des letzten Pings gilt ein Kontakt als online
    const VORLAUF = 3300;     // Zeit zwischen "angenommen" und Start (3, 2, 1)
    const FUNKSTILLE = 15000; // so lange darf vom anderen nichts kommen, bevor er als weg gilt
    const STAND = 5;          // ändert sich die Strecke, müssen beide Handys denselben Stand haben

    // ---------- Leitung ----------
    let netzVersprechen = null;
    function netz() {
        if (window.duoNetz) return Promise.resolve(window.duoNetz); // Probeläufe ohne Server
        if (!netzVersprechen) netzVersprechen = (async () => {
            const [{ getApp }, d] = await Promise.all([import(SDK + 'firebase-app.js'), import(SDK + 'firebase-database.js')]);
            const db = d.getDatabase(getApp(), DB_URL);
            let versatz = 0; // Abstand der Geräteuhr zur Serveruhr
            d.onValue(d.ref(db, '.info/serverTimeOffset'), s => { versatz = s.val() || 0; });
            const r = pfad => d.ref(db, pfad);
            return {
                uid: () => window.auth.currentUser.uid,
                jetzt: () => Date.now() + versatz,
                setze: (pfad, wert) => d.set(r(pfad), wert),
                lies: async pfad => (await d.get(r(pfad))).val(),
                hoere: (pfad, cb, fehler) => d.onValue(r(pfad), s => cb(s.val()), fehler || (() => {})),
                beiTrennung: (pfad, wert) => { d.onDisconnect(r(pfad)).set(wert).catch(() => {}); },
                beiTrennungWeg: pfad => { d.onDisconnect(r(pfad)).remove().catch(() => {}); },
                beiTrennungNicht: pfad => { d.onDisconnect(r(pfad)).cancel().catch(() => {}); },
                entferne: pfad => d.remove(r(pfad))
            };
        })().catch(e => { netzVersprechen = null; throw e; });
        return netzVersprechen;
    }

    const ichSlug = () => window.agentSlug(window.agentName);
    const MODULE = [['FLUX 1200', 5], ['FLUX 3000', 50], ['FLUX 4400', 300]]; // wie in der Modul-Wahl
    const kannFliegen = () => typeof window.startMinigame === 'function'; // nur im Haupt-Terminal
    const esc = t => String(t).replace(/[&<>"']/g, z => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[z]));
    const zufallsCode = () => Array.from(crypto.getRandomValues(new Uint8Array(20)), b => 'abcdefghijklmnopqrstuvwxyz0123456789'[b % 36]).join('');
    const ruhig = versprechen => Promise.resolve(versprechen).catch(() => {});

    async function profil(slug) {
        const s = await window.getDoc(window.doc(window.db, 'agenten', slug));
        return s.exists() ? s.data() : null;
    }
    async function blockiertListe() {
        try {
            const s = await window.getDocs(window.collection(window.db, 'agenten', ichSlug(), 'blockiert'));
            const menge = new Set(); s.forEach(d => menge.add(d.id)); return menge;
        } catch (e) { return new Set(); }
    }

    // Die anderen Teilnehmer meiner Komm-Link-Kanäle.
    async function kontakte() {
        const ich = ichSlug();
        const kanaele = await window.getDocs(window.query(window.collection(window.db, 'agenten_funk'), window.where('teilnehmer', 'array-contains', ich)));
        const namen = new Set();
        kanaele.forEach(d => (d.data().teilnehmer || []).forEach(t => { if (t !== ich) namen.add(t); }));
        return namen;
    }

    // ---------- Anzeigen im Terminal ----------
    const feld = () => document.getElementById('content-body');
    const zurueckKnopf = '<button type="button" class="modell-btn" onclick="window.f_buchen()">ZURÜCK</button>';
    function meldung(text) {
        const box = feld();
        if (!box) return;
        box.innerHTML = '<h3>Duo-Flug</h3><p style="font-family:monospace; font-size:0.85em; color:#e9d5ff;">' + esc(text) + '</p>'
            + '<button type="button" class="modell-btn" onclick="window.duoMenue()">NOCHMAL</button>' + zurueckKnopf;
    }

    window.duoMenue = async function () {
        if (typeof window.triggerScan === 'function') window.triggerScan();
        const box = feld();
        box.innerHTML = '<h3>👥 Zu zweit fliegen</h3>'
            + '<p style="font-family:monospace; font-size:0.75em; color:#aaa;">Was einer einsammelt, ist für beide weg.<br>Ist einer raus, kann der andere ihn retten.<br>Deine Komm-Link-Kontakte, die gerade online sind:</p>'
            + '<div id="duo-lobby" style="font-family:monospace; color:#0f8;">Suche …</div>'
            + '<button type="button" class="modell-btn" onclick="window.duoMenue()">↻ NEU SUCHEN</button>' + zurueckKnopf;
        const lobby = document.getElementById('duo-lobby');
        try {
            const n = await netz();
            const [kreis, blockiert] = await Promise.all([kontakte(), blockiertListe()]);
            const namen = [...kreis].filter(t => !blockiert.has(t));
            const alle = await Promise.all(namen.map(async slug => ({ slug: slug, p: await profil(slug) })));
            const online = alle.filter(k => k.p && Date.now() - (k.p.last_ping || 0) < ONLINE);
            if (!lobby.isConnected) return;
            if (!online.length) {
                lobby.textContent = namen.length ? 'Gerade ist keiner deiner Kontakte online.' : 'Du hast noch keine Komm-Link-Kontakte. Die findest du unter Netzwerk.';
                return;
            }
            lobby.textContent = '';
            online.forEach(k => {
                const gesperrt = Math.min(window.playerLevel || 1, k.p.lvl || 1) < MODULE[0][1];
                const knopf = document.createElement('button');
                knopf.type = 'button';
                knopf.className = 'modell-btn';
                knopf.innerHTML = '🟢 ' + esc(k.slug) + ' · LVL ' + (Number(k.p.lvl) || 1) + '<br><span style="font-size:0.7em; opacity:0.8;">'
                    + (gesperrt ? 'Flux-Kopplung noch gesperrt' : !k.p.ownerUid ? 'muss sich einmal neu anmelden' : 'MODUL WÄHLEN') + '</span>';
                if (gesperrt || !k.p.ownerUid) { knopf.disabled = true; knopf.style.opacity = '0.45'; }
                else knopf.onclick = () => modulWahl(n, k);
                lobby.appendChild(knopf);
            });
        } catch (e) {
            console.error('Duo-Lobby:', e);
            if (lobby.isConnected) lobby.textContent = 'Der Duo-Flug ist gerade nicht erreichbar.';
        }
    };

    // Welche Module können beide? Das gewählte geht mit der Einladung raus.
    function modulWahl(n, k) {
        if (typeof window.triggerScan === 'function') window.triggerScan();
        const ich = window.playerLevel || 1, er = Number(k.p.lvl) || 1;
        const box = feld();
        box.innerHTML = '<h3>Duo mit ' + esc(k.slug) + '</h3>'
            + '<p style="font-family:monospace; font-size:0.75em; color:#aaa;">Du: LVL ' + ich + ' · ' + esc(k.slug) + ': LVL ' + er + '<br>Welches Modul fliegt ihr?</p>'
            + '<div id="duo-module"></div><button type="button" class="modell-btn" onclick="window.duoMenue()">ZURÜCK</button>';
        const liste = document.getElementById('duo-module');
        MODULE.forEach(([modell, ab]) => {
            const knopf = document.createElement('button');
            knopf.type = 'button';
            knopf.className = 'modell-btn';
            if (Math.min(ich, er) >= ab) {
                knopf.textContent = modell + ' – EINLADEN';
                knopf.onclick = () => einladen(n, k.slug, k.p.ownerUid, modell).catch(e => {
                    console.error('Einladung fehlgeschlagen:', e);
                    meldung('Die Einladung hat nicht geklappt.');
                });
            } else {
                const wem = ich < ab && er < ab ? 'ihr braucht beide' : ich < ab ? 'du brauchst' : k.slug + ' braucht';
                knopf.innerHTML = esc(modell) + '<br><span style="font-size:0.7em;">gesperrt – ' + esc(wem) + ' LVL ' + ab + '</span>';
                knopf.disabled = true;
                knopf.style.opacity = '0.45';
            }
            liste.appendChild(knopf);
        });
    }

    // ---------- Gastgeber ----------
    async function einladen(n, slug, ziel, modell) {
        if (window.duoFlugBereit && !window.duoFlugBereit()) return meldung('Dein System ist nicht stabil. Erst stabilisieren, dann einladen.');
        const code = zufallsCode(), uid = n.uid();
        const raum = 'fluege/' + code, einladung = 'einladungen/' + ziel + '/' + code;
        const daten = { wirt: uid, gast: ziel, v: STAND, modell: modell, seed: crypto.getRandomValues(new Uint32Array(1))[0], t: n.jetzt() };
        feld().innerHTML = '<h3>Duo-Flug</h3><p id="duo-warten" style="font-family:monospace; font-size:0.85em; color:#e9d5ff;">Warte auf Antwort von ' + esc(slug) + ' …</p>'
            + '<button type="button" class="modell-btn" id="duo-abbrechen">ABBRECHEN</button>';
        const anzeige = document.getElementById('duo-warten');
        let fertig = false, stopp = null, uhr = null, wache = null;
        const ende = (raeumen) => {
            fertig = true;
            clearTimeout(uhr); clearInterval(wache);
            if (stopp) stopp();
            ruhig(n.entferne(einladung));
            if (raeumen) ruhig(n.entferne(raum));
        };
        document.getElementById('duo-abbrechen').onclick = () => { ende(true); window.duoMenue(); };

        await n.setze(raum, daten);
        n.beiTrennungWeg(raum);
        await n.setze(einladung, { vonUid: uid, von: ichSlug(), modell: modell, t: n.jetzt() });
        n.beiTrennungWeg(einladung);
        if (fertig) { ruhig(n.entferne(einladung)); ruhig(n.entferne(raum)); return; }

        uhr = setTimeout(() => { if (fertig) return; ende(true); meldung(slug + ' hat nicht geantwortet.'); }, FRIST);
        wache = setInterval(() => { if (!anzeige.isConnected) ende(true); }, 500); // woanders hingewechselt
        stopp = n.hoere(raum + '/antwort', async antwort => {
            if (fertig || !antwort) return;
            ende(false);
            if (antwort === 'nein') { ruhig(n.entferne(raum)); return meldung(slug + ' hat abgelehnt.'); }
            if (antwort === 'stoerung') { ruhig(n.entferne(raum)); return meldung('Das System von ' + slug + ' ist gerade nicht stabil.'); }
            // Ab jetzt soll ein kurzer Wackler beim Gastgeber nicht mehr den ganzen Flug löschen.
            n.beiTrennungNicht(raum);
            if (antwort !== 'ja' + STAND) { ruhig(n.entferne(raum)); return meldung(slug + ' hat noch eine ältere Version. Dort einmal neu laden, dann nochmal einladen.'); }
            const start = n.jetzt() + VORLAUF;
            await n.setze(raum + '/start', start);
            countdown(n, code, 'wirt', Object.assign({ start: start }, daten), slug);
        });
    }

    // ---------- Gast ----------
    async function tritt(n, code, von) {
        const raum = 'fluege/' + code, einladung = 'einladungen/' + n.uid() + '/' + code;
        if (window.duoFlugBereit && !window.duoFlugBereit()) {
            await ruhig(n.setze(raum + '/antwort', 'stoerung'));
            ruhig(n.entferne(einladung));
            return meldung('Dein System ist nicht stabil. Erst stabilisieren, dann nochmal einladen lassen.');
        }
        feld().innerHTML = '<h3>Duo-Flug</h3><p id="duo-warten" style="font-family:monospace; font-size:0.85em; color:#e9d5ff;">Verbinde mit ' + esc(von) + ' …</p>';
        const anzeige = document.getElementById('duo-warten');
        try {
            const offen = await n.lies(raum);
            if (!offen) throw new Error('Raum ist weg');
            if (offen.v !== STAND) {
                await n.setze(raum + '/antwort', 'nein');
                ruhig(n.entferne(einladung));
                return meldung('Ihr habt verschiedene Versionen. Beide einmal neu laden, dann nochmal einladen.');
            }
            await n.setze(raum + '/antwort', 'ja' + STAND);
        } catch (e) { return meldung('Die Einladung ist nicht mehr gültig.'); }
        ruhig(n.entferne(einladung));
        let fertig = false, stopp = null;
        const uhr = setTimeout(() => { if (fertig) return; fertig = true; if (stopp) stopp(); meldung('Die Einladung ist abgelaufen.'); }, 12000);
        stopp = n.hoere(raum, daten => {
            if (fertig || !daten || !daten.start) return;
            fertig = true; clearTimeout(uhr);
            setTimeout(() => stopp && stopp(), 0);
            if (anzeige.isConnected) countdown(n, code, 'gast', daten, von);
        });
    }

    // ---------- Flug ----------
    function sitzung(n, code, rolle, daten, partnerName) {
        const raum = 'fluege/' + code, anderer = rolle === 'wirt' ? 'gast' : 'wirt';
        const s = { rolle: rolle, partnerName: partnerName, modell: daten.modell, seed: daten.seed, startLokal: performance.now() + (daten.start - n.jetzt()), partner: null };
        let zuletzt = 0, fertig = false;
        // Die Trennmeldung "weg" zählt nicht als Lebenszeichen, beendet aber auch nicht sofort: ein kurzes Funkloch ist erlaubt.
        const stopp = n.hoere(raum + '/s/' + anderer, v => { if (v) { s.partner = v; if (!v.weg) zuletzt = performance.now(); } });
        n.beiTrennung(raum + '/s/' + rolle + '/weg', true);
        s.sende = stand => ruhig(n.setze(raum + '/s/' + rolle, stand));
        s.partnerWeg = () => !!(s.partner && s.partner.aus) || performance.now() - Math.max(zuletzt, s.startLokal) > FUNKSTILLE;
        s.partnerRaus = () => !!(s.partner && s.partner.tot) || s.partnerWeg();
        // Wer als Letzter geht, räumt den Flug aus der Datenbank.
        s.beenden = () => {
            if (fertig) return;
            fertig = true;
            if (s.partnerRaus()) ruhig(n.entferne(raum));
            stopp();
        };
        return s;
    }

    function countdown(n, code, rolle, daten, partnerName) {
        const s = sitzung(n, code, rolle, daten, partnerName);
        feld().innerHTML = '<h3>Duo-Flug mit ' + esc(partnerName) + '</h3><div style="font-family:monospace; font-size:0.85em; color:#aaa;">' + esc(daten.modell) + '</div>'
            + '<div id="duo-zahl" style="font-size:72px; font-weight:bold; color:#fff; margin:30px 0;"></div>';
        const zahl = document.getElementById('duo-zahl');
        (function tick() {
            if (!zahl.isConnected) { s.sende({ tot: true, p: 0 }); s.beenden(); return; }
            const rest = s.startLokal - performance.now();
            if (rest <= 0) { window.startMinigame(s.modell, s); return; }
            zahl.textContent = Math.min(3, Math.ceil(rest / 1000));
            setTimeout(tick, Math.min(rest, 100));
        })();
    }

    // ---------- Eingehende Einladungen (auf allen Spielseiten) ----------
    function hinweis(n, code, e) {
        const h = document.createElement('div');
        h.className = 'duo-hinweis top-level'; // ohne top-level blendet style.css ihn aus
        h.dataset.code = code;
        h.style.cssText = 'position:fixed; left:10px; right:10px; bottom:12px; z-index:200000; max-width:420px; margin:0 auto; display:flex; align-items:center; gap:8px; box-sizing:border-box; padding:10px 12px; background:rgba(12,8,22,0.97); border:1px solid #a855f7; border-radius:10px; box-shadow:0 0 16px rgba(168,85,247,0.7); color:#e9d5ff; font-family:monospace; font-size:13px; text-align:left;';
        const text = document.createElement('div');
        text.style.cssText = 'flex:1; min-width:0; line-height:1.4;';
        text.innerHTML = '👥 <b>' + esc(e.von) + '</b> lädt dich zum Duo-Flug ein<br><span style="opacity:0.7;">' + esc(e.modell) + '</span>';
        const knopf = (beschriftung, farbe, klick) => {
            const k = document.createElement('button');
            k.type = 'button';
            k.textContent = beschriftung;
            k.style.cssText = 'flex:none; width:auto; margin:0; padding:9px 10px; font:bold 12px monospace; border-radius:6px; border:1px solid #a855f7; cursor:pointer; ' + farbe;
            k.onclick = klick;
            return k;
        };
        h.appendChild(text);
        h.appendChild(knopf('ANNEHMEN', 'background:#a855f7; color:#fff;', () => {
            h.remove();
            if (kannFliegen()) return tritt(n, code, e.von);
            try { sessionStorage.setItem('duo_annahme', JSON.stringify({ code: code, von: e.von, t: Date.now() })); } catch (x) { /* dann eben neu einladen */ }
            window.location.href = 'index.html';
        }));
        h.appendChild(knopf('✕', 'background:transparent; color:#e9d5ff;', () => {
            h.remove();
            ruhig(n.setze('fluege/' + code + '/antwort', 'nein'));
            ruhig(n.entferne('einladungen/' + n.uid() + '/' + code));
        }));
        document.body.appendChild(h);
        setTimeout(() => h.remove(), Math.max(1000, FRIST - (n.jetzt() - e.t)));
    }

    const gesehen = new Set();
    async function pruefe(n, code, e) {
        if (!e || !e.von || n.jetzt() - e.t > FRIST) return ruhig(n.entferne('einladungen/' + n.uid() + '/' + code));
        // Der Absendername muss wirklich zu dem Konto gehören, das die Einladung geschrieben hat,
        // und der Absender ein eigener Komm-Link-Kontakt sein.
        const [p, blockiert, kreis] = await Promise.all([profil(e.von), blockiertListe(), kontakte()]);
        if (!p || p.ownerUid !== e.vonUid || blockiert.has(e.von) || !kreis.has(e.von)) return;
        hinweis(n, code, e);
    }

    async function starte() {
        const n = await netz();
        n.hoere('einladungen/' + n.uid(), alle => {
            Object.entries(alle || {}).forEach(([code, e]) => {
                if (gesehen.has(code)) return;
                gesehen.add(code);
                pruefe(n, code, e).catch(x => console.warn('Einladung nicht geprüft:', x));
            });
            // Zurückgezogene Einladungen verschwinden auch unten.
            document.querySelectorAll('.duo-hinweis').forEach(h => { if (!(alle && alle[h.dataset.code])) h.remove(); });
        });
        // Auf einer anderen Seite angenommen: hier weitermachen.
        let offen = null;
        try { offen = JSON.parse(sessionStorage.getItem('duo_annahme')); sessionStorage.removeItem('duo_annahme'); } catch (e) { /* nichts offen */ }
        if (offen && kannFliegen() && Date.now() - offen.t < 30000) {
            for (let i = 0; i < 40 && window.fortschrittFehlt && window.fortschrittFehlt(); i++) await new Promise(r => setTimeout(r, 250));
            tritt(n, offen.code, offen.von);
        }
    }

    (function warteAufAnmeldung() {
        if (!window.db || !window.getDoc || !window.agentName || !window.auth || !window.auth.currentUser) return setTimeout(warteAufAnmeldung, 1500);
        starte().catch(e => console.warn('Duo-Flug nicht verfügbar:', e));
    })();
})();

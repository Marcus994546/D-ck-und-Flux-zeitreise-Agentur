// ============================================================
// DUAL-MISSION: lokaler GPS-Koop zwischen zwei Spielern.
// Ersetzt "Galaktische Mission" im Missions-Menü. Zwei Wege, eine Einladung zu starten
// (direkt per Namenssuche, oder automatisch an den nächstgelegenen Spieler), eine gemeinsame
// Anomalie an einem echten, öffentlichen Ort. Beide Spieler sehen sich gegenseitig live auf der
// Karte. "Radar starten" ist erst möglich, wenn BEIDE nah genug am Ziel sind. Die eigentliche
// Extraktion läuft über dasselbe AR-Kamera-System wie bei normalen Missionen (siehe app.js,
// startArMission/completeExtraction) - beide Spieler müssen dafür gleichzeitig den
// Extrahieren-Button halten; rutscht einer weg oder lässt vorzeitig los, bricht der Versuch für
// beide ab und muss neu zentriert werden.
// ============================================================

(function() {
    const SCAN_RADIUS_M = 25;
    const ONLINE_MS = 120000;
    let dualMissionCheckInterval = null;
    let currentDualMissionId = null;

    function haversineDM(lat1, lng1, lat2, lng2) {
        const R = 6371000;
        const dLat = (lat2 - lat1) * Math.PI / 180;
        const dLng = (lng2 - lng1) * Math.PI / 180;
        const a = Math.sin(dLat/2) ** 2 + Math.cos(lat1*Math.PI/180) * Math.cos(lat2*Math.PI/180) * Math.sin(dLng/2) ** 2;
        return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    }

    // --- Menü öffnen ---
    // Frischer GPS-Ping direkt vom Gerät - wird SOFORT beim Öffnen des Dual-Mission-Menüs
    // angefordert (nicht erst später), damit er bereit ist, sobald der Spieler eine Option
    // wählt. Ersetzt die vorherige Abhängigkeit vom serverseitig gespeicherten lat/lon (das nur
    // beim Login per IP-Ortung gesetzt wird und oft fehlt oder veraltet ist).
    let frischerStandort = null;
    function holeFrischenStandort() {
        if (!navigator.geolocation) return;
        navigator.geolocation.getCurrentPosition((pos) => {
            frischerStandort = { lat: pos.coords.latitude, lon: pos.coords.longitude };
        }, () => {}, { enableHighAccuracy: true, maximumAge: 30000, timeout: 10000 });
    }

    window.openDualMissionMenu = function() {
        holeFrischenStandort();
        const modal = document.getElementById('dual-mission-start-modal');
        const inhalt = document.getElementById('dual-mission-start-inhalt');
        if (!modal || !inhalt) return;
        const wahl = (wert, text, aktiv) =>
            '<label style="display:flex; gap:10px; align-items:center; padding:6px 0; cursor:pointer;">' +
                '<input type="radio" name="dual-ziel-art" value="' + wert + '"' + (aktiv ? ' checked' : '') + ' style="width:18px; height:18px; margin:0; flex:none; accent-color:#b0f;">' +
                '<span>' + text + '</span>' +
            '</label>';
        inhalt.innerHTML =
            '<div style="text-align:left; color:#e0c0ff; font-size:0.85em; margin-bottom:12px;">' +
                '<div style="color:#b0f; margin-bottom:4px;">Wo soll die Anomalie sein?</div>' +
                wahl('oeffentlich', 'Öffentlicher Ort', true) +
                wahl('naehe', 'In der Nähe (800 m bis 1,2 km)', false) +
            '</div>' +
            '<div style="display:flex; gap:5px; margin-bottom:10px;">' +
                '<input type="text" id="dual-mission-such-name" placeholder="Spielername..." style="flex-grow:1; background:#000; border:1px solid #b0f; color:#e0c0ff; padding:8px; font-family:inherit;">' +
                '<button class="modell-btn" style="border-color:#b0f; color:#b0f;" onclick="window.dualMissionEinladenDirekt()">EINLADEN</button>' +
            '</div>' +
            '<button class="modell-btn" style="width:100%; border-color:#b0f; color:#b0f;" onclick="window.dualMissionZufaellig()">🎲 ZUFÄLLIGEN SPIELER IN DER NÄHE FINDEN</button>' +
            '<div id="dual-mission-start-status" style="font-size:0.75em; color:#aaa; margin-top:10px;"></div>';
        modal.style.display = 'flex';
    };

    function gewaehlteZielArt() {
        const feld = document.querySelector('input[name="dual-ziel-art"]:checked');
        return feld ? feld.value : 'oeffentlich';
    }

    // "In der Nähe" braucht den echten GPS-Standort: der aus der IP geschätzte kann um viele
    // Kilometer danebenliegen.
    function wartAufGps() {
        if (frischerStandort) return Promise.resolve(true);
        return new Promise(resolve => {
            if (!navigator.geolocation) return resolve(false);
            navigator.geolocation.getCurrentPosition((pos) => {
                frischerStandort = { lat: pos.coords.latitude, lon: pos.coords.longitude };
                resolve(true);
            }, () => resolve(false), { enableHighAccuracy: true, maximumAge: 30000, timeout: 10000 });
        });
    }

    const KEIN_GPS = 'Für "In der Nähe" wird dein GPS-Standort gebraucht - bitte Zugriff erlauben und erneut versuchen.';

    // --- Einladung: direkt per Namenssuche ---
    window.dualMissionEinladenDirekt = async function() {
        const input = document.getElementById('dual-mission-such-name');
        const status = document.getElementById('dual-mission-start-status');
        const name = input ? input.value.trim() : '';
        if (!name) return;
        const zielSlug = window.agentSlug(name);
        const mySlug = window.agentSlug(window.agentName);
        if (zielSlug === mySlug) { status.innerText = 'Du kannst nicht dich selbst einladen.'; return; }
        status.innerText = 'Suche Agent...';
        try {
            const snap = await window.getDoc(window.doc(window.db, "agenten", zielSlug));
            if (!snap.exists()) { status.innerText = 'Kein Agent mit diesem Namen gefunden.'; return; }
            const zielArt = gewaehlteZielArt();
            if (zielArt === 'naehe' && !(await wartAufGps())) { status.innerText = KEIN_GPS; return; }
            const gesendet = await erstelleDualMissionEinladung(zielSlug, 'direkt', zielArt, frischerStandort ? frischerStandort.lat : undefined, frischerStandort ? frischerStandort.lon : undefined);
            status.innerText = gesendet ? 'Einladung an ' + name + ' gesendet.' : 'Einladung fehlgeschlagen.';
        } catch (e) {
            console.error(e);
            status.innerText = 'Einladung fehlgeschlagen.';
        }
    };

    // --- Einladung: zufälligen, nächstgelegenen Spieler finden ---
    // Für die EIGENE Position wird jetzt der frische GPS-Ping genutzt (siehe oben), nicht mehr
    // das ggf. fehlende serverseitige lat/lon. Für ANDERE Spieler bleibt nur deren zuletzt
    // bekannter Näherungsstandort verfügbar, da keine kontinuierliche Live-GPS-Verfolgung aller
    // Spieler mitgeführt wird.
    window.dualMissionZufaellig = async function() {
        const status = document.getElementById('dual-mission-start-status');
        status.innerText = 'Suche nächstgelegenen Agenten...';
        const mySlug = window.agentSlug(window.agentName);
        try {
            const zielArt = gewaehlteZielArt();
            if (zielArt === 'naehe' && !(await wartAufGps())) { status.innerText = KEIN_GPS; return; }
            let meinLat, meinLon;
            if (frischerStandort) {
                meinLat = frischerStandort.lat; meinLon = frischerStandort.lon;
            } else {
                // Frischer Ping noch nicht eingetroffen - kurz nachfragen, dann auf den
                // serverseitigen Näherungsstandort als letzten Ausweg zurückfallen.
                await new Promise(r => setTimeout(r, 1500));
                if (frischerStandort) { meinLat = frischerStandort.lat; meinLon = frischerStandort.lon; }
                else {
                    const mySnap = await window.getDoc(window.doc(window.db, "agenten", mySlug));
                    const myData = mySnap.exists() ? mySnap.data() : {};
                    meinLat = myData.lat; meinLon = myData.lon;
                }
            }
            if (meinLat === undefined || meinLat === null || meinLon === undefined || meinLon === null) {
                status.innerText = 'Standort konnte nicht ermittelt werden - bitte GPS-Zugriff erlauben und erneut versuchen.';
                return;
            }
            // Nur Spieler, die gerade online sind (gleiche 2-Minuten-Grenze wie im Sektor-Radar).
            // Admins bleiben wie im Radar außen vor.
            const onlineSeit = Date.now() - ONLINE_MS;
            const allSnap = await window.getDocs(window.query(window.collection(window.db, "agenten"), window.where('last_ping', '>', onlineSeit)));
            const blockierte = await window.ladeBlockierte();
            const kandidaten = [];
            allSnap.forEach(d => {
                if (d.id === mySlug || blockierte.has(d.id)) return;
                const data = d.data();
                if (data.isAdmin || !(data.last_ping > onlineSeit)) return;
                // Ohne bekannten Standort nur dann nehmen, wenn sonst niemand da ist.
                const dist = (data.lat || data.lon) ? haversineDM(meinLat, meinLon, data.lat, data.lon) : Infinity;
                kandidaten.push({ slug: d.id, dist });
            });
            if (!kandidaten.length) { status.innerText = 'Gerade ist kein anderer Agent online.'; return; }
            // Zuerst die Nächsten. (Zwei unbekannte Entfernungen gelten als gleich.)
            kandidaten.sort((a, b) => a.dist === b.dist ? 0 : a.dist - b.dist);
            const gesendet = await erstelleDualMissionEinladung(kandidaten.slice(0, 5).map(k => k.slug), 'zufaellig', zielArt, meinLat, meinLon);
            const besteDist = gesendet ? kandidaten.find(k => k.slug === gesendet).dist : Infinity;
            status.innerText = gesendet ? 'Anfrage an nächstgelegenen Agenten gesendet' + (besteDist === Infinity ? '.' : ' (ca. ' + Math.round(besteDist/1000) + ' km entfernt).') : 'Einladung fehlgeschlagen.';
        } catch (e) {
            console.error(e);
            status.innerText = 'Suche fehlgeschlagen.';
        }
    };

    // "ziele" ist eine Agenten-ID oder eine Liste: gefragt wird der Reihe nach, bis eine Einladung
    // durchgeht. Liefert die eingeladene ID oder false.
    async function erstelleDualMissionEinladung(ziele, typ, zielArt, meinLatOverride, meinLonOverride) {
        const mySlug = window.agentSlug(window.agentName);
        let vonLat = meinLatOverride, vonLon = meinLonOverride;
        if (vonLat === undefined || vonLat === null) {
            if (frischerStandort) { vonLat = frischerStandort.lat; vonLon = frischerStandort.lon; }
            else {
                const mySnap = await window.getDoc(window.doc(window.db, "agenten", mySlug));
                const myData = mySnap.exists() ? mySnap.data() : {};
                vonLat = myData.lat; vonLon = myData.lon;
            }
        }
        if (typeof vonLat !== 'number' || typeof vonLon !== 'number') {
            window.zeigeInfo('Standort konnte nicht ermittelt werden - bitte GPS-Zugriff erlauben.');
            return false;
        }
        // Der Treffpunkt wird schon hier auf dem Gerät des Einladenden gesucht. So landet nur
        // er in der Datenbank, nicht der Standort, von dem aus eingeladen wurde.
        const status = document.getElementById('dual-mission-start-status');
        if (status) status.innerText = 'Suche Treffpunkt...';
        const ziel = zielArt === 'naehe'
            ? await sucheZielort(vonLat, vonLon, 800, 1200, 'primary|secondary|tertiary|unclassified|residential|living_street|pedestrian|service|track')
            : await sucheZielort(vonLat, vonLon, 0, 5000, 'primary|secondary|tertiary|unclassified|residential|living_street|pedestrian|service');
        if (!ziel) {
            window.zeigeInfo(zielArt === 'naehe'
                ? 'Kein öffentlicher Weg zwischen 800 m und 1,2 km gefunden. Bitte später erneut versuchen.'
                : 'Konnte keinen geeigneten öffentlichen Zielort finden. Bitte später erneut versuchen.');
            return false;
        }
        // WICHTIG: Läuft jetzt über eine Cloud Function statt eines direkten Client-Schreibvorgangs
        // - nicht aus Sicherheitsgründen, sondern weil nur eine Cloud Function (Admin-SDK) dem
        // eingeladenen Spieler tatsächlich eine Push-Benachrichtigung schicken kann.
        const liste = [].concat(ziele);
        for (let i = 0; i < liste.length; i++) {
            const zielSlug = liste[i];
            try {
                await window.callFunction('dualMissionEinladen', {
                    zielSlug, typ, zielArt,
                    zielLat: ziel.lat,
                    zielLng: ziel.lng
                });
                if (typeof window.logEreignis === 'function') window.logEreignis('Dual-Mission gestartet (Einladung an ' + zielSlug + ').');
                return zielSlug;
            } catch (e) {
                console.error('Dual-Mission-Einladung fehlgeschlagen:', e);
                const nichtErreichbar = e && e.code === 'functions/permission-denied';
                if (nichtErreichbar && i < liste.length - 1) continue;
                if (typeof window.zeigeInfo === 'function') window.zeigeInfo('Einladung konnte nicht gesendet werden: ' + (e && e.message ? e.message : 'unbekannter Fehler'));
                return false;
            }
        }
        return false;
    }

    // --- Eingehende Einladungen prüfen (Polling, alle 15s, solange eingeloggt) ---
    let letzteAngezeigteId = null;

    // Angenommene Missionen, die älter sind, gelten als verfallen.
    const MAX_ALTER_MS = 24 * 3600000;
    // Unbeantwortete Einladungen verfallen nach einer Stunde.
    const EINLADUNG_MAX_MS = 3600000;
    function einladungAbgelaufen(a) {
        return !!a.createdAt && Date.now() - a.createdAt > EINLADUNG_MAX_MS;
    }
    // "abgelehnt", weil die Datenbankregeln dem Eingeladenen nur annehmen oder ablehnen erlauben.
    function verfalleEinladung(missionId) {
        return window.setDoc(window.doc(window.db, "dual_missionen", missionId), { status: 'abgelehnt' }, { merge: true })
            .catch(e => console.error(e));
    }
    const ABGEBROCHEN_KEY = 'flux_dual_abgebrochen';
    function abgebrocheneIds() {
        try { return JSON.parse(localStorage.getItem(ABGEBROCHEN_KEY)) || []; } catch (e) { return []; }
    }
    // Zusätzlich lokal merken: auch wenn das Speichern fehlschlägt, darf sich eine abgebrochene
    // Mission nicht wieder öffnen.
    function setzeStatusAbgebrochen(missionId) {
        const liste = abgebrocheneIds();
        if (!liste.includes(missionId)) {
            liste.push(missionId);
            localStorage.setItem(ABGEBROCHEN_KEY, JSON.stringify(liste.slice(-30)));
        }
        return window.setDoc(window.doc(window.db, "dual_missionen", missionId), { status: 'abgebrochen', pos: {} }, { merge: true })
            .catch(e => console.error(e));
    }

    // Läuft gerade irgendeine Mission sichtbar auf dem Bildschirm?
    function missionLaeuft() {
        return ['gps-mission-overlay', 'radar-arrival-popup', 'ar-mission-overlay', 'mission-return-anim'].some(id => {
            const el = document.getElementById(id);
            return el && getComputedStyle(el).display !== 'none';
        });
    }

    // Nach einem Neuladen an eine angenommene, noch gültige Mission wieder anknüpfen.
    async function nimmLaufendeMissionAuf(mySlug) {
        const frage = feld => window.getDocs(window.query(window.collection(window.db, "dual_missionen"), window.where(feld, '==', mySlug), window.where('status', '==', 'angenommen')));
        const [alsEmpfaenger, alsEinlader] = await Promise.all([frage('an'), frage('von')]);
        const laufende = [...alsEmpfaenger.docs, ...alsEinlader.docs]
            .map(d => ({ id: d.id, data: d.data() }))
            .filter(m => !abgebrocheneIds().includes(m.id))
            .sort((x, y) => (y.data.createdAt || 0) - (x.data.createdAt || 0));
        for (const m of laufende) {
            if (m.data.createdAt && Date.now() - m.data.createdAt > MAX_ALTER_MS) { setzeStatusAbgebrochen(m.id); continue; }
            if (!currentDualMissionId && !missionLaeuft()) starteDualMissionNavigation(m.id, m.data);
            return;
        }
    }

    function pruefeEingehendeDualMissionen() {
        if (!window.db || !window.agentName || currentDualMissionId || missionLaeuft()) return;
        const mySlug = window.agentSlug(window.agentName);
        window.getDocs(window.query(window.collection(window.db, "dual_missionen"), window.where('an', '==', mySlug), window.where('status', '==', 'offen')))
            .then(snap => {
                const gueltige = [];
                snap.docs.forEach(d => {
                    if (einladungAbgelaufen(d.data())) verfalleEinladung(d.id);
                    else gueltige.push(d);
                });
                const modal = document.getElementById('dual-mission-invite-modal');
                if (!gueltige.length) {
                    // Eine noch offen stehende Anfrage wieder schließen, wenn sie inzwischen verfallen ist.
                    if (modal && letzteAngezeigteId && modal.dataset.missionId === letzteAngezeigteId) modal.style.display = 'none';
                    letzteAngezeigteId = null;
                    return;
                }
                gueltige.sort((x, y) => (y.data().createdAt || 0) - (x.data().createdAt || 0));
                const d = gueltige[0];
                if (d.id === letzteAngezeigteId) return;
                letzteAngezeigteId = d.id;
                const a = d.data();
                const text = ((a.typ === 'direkt')
                    ? 'Direkte Einladung von ' + a.von
                    : 'Zufällige Anfrage aus deiner Nähe')
                    + (a.zielArt === 'naehe' ? '\nTreffpunkt: in der Nähe (800 m bis 1,2 km)' : '\nTreffpunkt: öffentlicher Ort');
                const textEl = document.getElementById('dual-mission-invite-text');
                if (modal && textEl) {
                    textEl.innerText = text;
                    modal.dataset.missionId = d.id;
                    modal.style.display = 'flex';
                }
            }).catch(() => {});
        // Auch aktive (angenommene) eigene Missionen prüfen, um nach einem Reload wieder
        // anzuknüpfen.
        nimmLaufendeMissionAuf(mySlug).catch(() => {});
    }
    dualMissionCheckInterval = setInterval(pruefeEingehendeDualMissionen, 15000);

    window.dualMissionAntworten = async function(angenommen) {
        const modal = document.getElementById('dual-mission-invite-modal');
        const missionId = modal ? modal.dataset.missionId : null;
        if (modal) modal.style.display = 'none';
        if (!missionId) return;
        letzteAngezeigteId = null;
        try {
            if (!angenommen) {
                await window.setDoc(window.doc(window.db, "dual_missionen", missionId), { status: 'abgelehnt' }, { merge: true });
                return;
            }
            const ref = window.doc(window.db, "dual_missionen", missionId);
            const snap = await window.getDoc(ref);
            const a = snap.data();
            if (!a || a.status !== 'offen' || einladungAbgelaufen(a)) {
                if (a && a.status === 'offen') await verfalleEinladung(missionId);
                window.zeigeInfo('Diese Einladung ist abgelaufen.');
                return;
            }
            // Den Treffpunkt hat schon der Einladende festgelegt.
            if (typeof a.zielLat !== 'number' || typeof a.zielLng !== 'number') {
                await verfalleEinladung(missionId);
                window.zeigeInfo('Diese Einladung ist veraltet. Bitte lasst euch neu einladen.');
                return;
            }
            await window.setDoc(ref, { status: 'angenommen' }, { merge: true });
            // Öffentlicher Missions-Zähler fürs Profil - für BEIDE Beteiligten, da die Mission
            // erst ab hier (Einladung tatsächlich angenommen) als "gestartet" zählt, nicht schon
            // beim bloßen Versenden der Einladung.
            if (window.increment) {
                window.setDoc(window.doc(window.db, "agenten", a.von), { missionen_dual_gestartet: window.increment(1) }, { merge: true }).catch(e => console.error(e));
                window.setDoc(window.doc(window.db, "agenten", a.an), { missionen_dual_gestartet: window.increment(1) }, { merge: true }).catch(e => console.error(e));
            }
            starteDualMissionNavigation(missionId, a);
        } catch (e) {
            console.error(e);
            window.zeigeInfo('Aktion fehlgeschlagen.');
        }
    };

    // Zufälliger Punkt auf einem öffentlichen Weg, zwischen minM und maxM (Luftlinie) entfernt.
    async function sucheZielort(lat, lng, minM, maxM, wege) {
        if (lat === null || lat === undefined || lng === null || lng === undefined) return null;
        const query = '[out:json][timeout:15];(way["highway"~"^(' + wege + ')$"]["access"!~"^(private|no)$"](around:' + maxM + ',' + lat + ',' + lng + '););out geom;';
        try {
            const response = await fetch('https://overpass-api.de/api/interpreter', { method: 'POST', body: 'data=' + encodeURIComponent(query) });
            const data = await response.json();
            const candidates = [];
            (data.elements || []).forEach(el => {
                if (el.geometry) el.geometry.forEach(node => {
                    const d = haversineDM(lat, lng, node.lat, node.lon);
                    if (d >= minM && d <= maxM) candidates.push({ lat: node.lat, lng: node.lon });
                });
            });
            if (candidates.length > 0) return candidates[Math.floor(Math.random() * candidates.length)];
        } catch (e) {}
        return null;
    }

    // --- Navigation zum gemeinsamen Ziel. Die Ansicht selbst (Karte, Zielpunkt, Kompass,
    // ABBRECHEN) ist dieselbe wie bei normalen Missionen und liegt in app.js; hier werden nur
    // Ziel, Partner-Position und Speicherung verwaltet. ---
    let dualMissionPosWriteInterval = null;
    let dualMissionOtherCheckInterval = null;
    let dualMissionMeineDistanz = Infinity;
    let dualMissionAndereDistanz = Infinity;
    let meinePosition = null;

    function stoppeDualIntervalle() {
        if (dualMissionPosWriteInterval) { clearInterval(dualMissionPosWriteInterval); dualMissionPosWriteInterval = null; }
        if (dualMissionOtherCheckInterval) { clearInterval(dualMissionOtherCheckInterval); dualMissionOtherCheckInterval = null; }
    }

    function starteDualMissionNavigation(missionId, a) {
        if (typeof window.zeigeDualNavigation !== 'function') return;
        stoppeDualIntervalle();
        currentDualMissionId = missionId;
        meinePosition = null;
        dualMissionMeineDistanz = Infinity;
        dualMissionAndereDistanz = Infinity;

        const mySlug = window.agentSlug(window.agentName);
        const andererSlug = (a.von === mySlug) ? a.an : a.von;

        window.zeigeDualNavigation(a.zielLat, a.zielLng, SCAN_RADIUS_M, (lat, lng) => {
            meinePosition = { lat, lng };
            dualMissionMeineDistanz = haversineDM(lat, lng, a.zielLat, a.zielLng);
        });
        window.setzeDualPartner(andererSlug + ': Position noch unbekannt', null);

        const ref = window.doc(window.db, "dual_missionen", missionId);

        // Eigene Position regelmäßig für den anderen Spieler hinterlegen.
        dualMissionPosWriteInterval = setInterval(() => {
            if (meinePosition) {
                window.setDoc(ref, { pos: { [mySlug]: { lat: meinePosition.lat, lng: meinePosition.lng, ts: Date.now() } } }, { merge: true }).catch(() => {});
            }
        }, 4000);

        // Partner-Position und Status (abgebrochen/abgeschlossen) regelmäßig abrufen.
        dualMissionOtherCheckInterval = setInterval(async () => {
            try {
                const snap = await window.getDoc(ref);
                if (currentDualMissionId !== missionId) return;
                const d = snap.data();
                if (!d || d.status === 'abgebrochen') {
                    beendeVonAussen('Der andere Agent hat die Dual-Mission abgebrochen.');
                    return;
                }
                if (d.status === 'abgeschlossen') {
                    // Läuft gerade die eigene Rückreise-Animation, übernimmt diese den Abschluss.
                    const rueck = document.getElementById('mission-return-anim');
                    if (rueck && getComputedStyle(rueck).display !== 'none') return;
                    beendeVonAussen('Dual-Mission abgeschlossen - die Belohnung wurde gutgeschrieben.');
                    if (typeof window.loadProgress === 'function') window.loadProgress().then(() => window.updateUI()).catch(() => {});
                    return;
                }
                const andererPos = (d.pos || {})[andererSlug];
                if (andererPos) {
                    dualMissionAndereDistanz = haversineDM(andererPos.lat, andererPos.lng, a.zielLat, a.zielLng);
                    window.setzeDualPartner(andererSlug + ': ' + Math.round(dualMissionAndereDistanz) + ' m vom Ziel', andererPos);
                }
            } catch (e) {}
        }, 4000);
    }

    function beendeVonAussen(text) {
        stoppeDualIntervalle();
        currentDualMissionId = null;
        window.activeDualMissionId = null;
        if (typeof window.beendeDualNavigation === 'function') window.beendeDualNavigation();
        zeigeKleineInfo(text);
    }

    // ABBRECHEN (Karte, Ankunfts-Fenster oder Kamera): Mission für beide beenden.
    window.dualMissionAbbrechen = function() {
        const missionId = currentDualMissionId || window.activeDualMissionId;
        stoppeDualIntervalle();
        currentDualMissionId = null;
        window.activeDualMissionId = null;
        if (!missionId) return;
        setzeStatusAbgebrochen(missionId);
        if (typeof window.logEreignis === 'function') window.logEreignis('Dual-Mission abgebrochen.');
    };

    // Wird von app.js beim Tippen auf "RADAR STARTEN" gefragt.
    window.dualMissionDarfRadarStarten = function() {
        if (dualMissionMeineDistanz > SCAN_RADIUS_M) {
            zeigeKleineInfo('Du bist noch zu weit von der Anomalie entfernt.');
            return false;
        }
        if (dualMissionAndereDistanz > SCAN_RADIUS_M) {
            zeigeKleineInfo('Zweiter Agent fehlt noch.');
            return false;
        }
        window.activeDualMissionId = currentDualMissionId;
        return true;
    };

    function zeigeKleineInfo(text) {
        const el = document.createElement('div');
        el.className = 'top-level';
        el.style.cssText = 'position:fixed; top:20px; left:50%; transform:translateX(-50%); z-index:99999; background:rgba(30,0,40,0.95); color:#e0c0ff; border:1px solid #b0f; box-shadow:0 0 20px rgba(187,0,255,0.5); padding:12px 20px; border-radius:6px; font-family:monospace; font-size:0.85em; text-align:center; max-width:90vw;';
        el.innerText = text;
        document.body.appendChild(el);
        setTimeout(() => { el.style.transition = 'opacity 1s ease-out'; el.style.opacity = '0'; setTimeout(() => el.remove(), 1000); }, 2500);
    }

    // --- Synchronisierte Extraktion: von app.js aufgerufen, sobald EIN Spieler 3s durchgehalten
    // hat. Beide müssen dies innerhalb eines kurzen Zeitfensters schaffen, sonst muss neu
    // zentriert und erneut gehalten werden. ---
    window.handleDualExtractionAttempt = async function() {
        if (!currentDualMissionId) return;
        const mySlug = window.agentSlug(window.agentName);
        const ref = window.doc(window.db, "dual_missionen", currentDualMissionId);
        const now = Date.now();
        try {
            await window.setDoc(ref, { bereit: { [mySlug]: now } }, { merge: true });
            const snap = await window.getDoc(ref);
            const a = snap.data();
            const andererSlug = (a.von === mySlug) ? a.an : a.von;
            const andererBereit = (a.bereit || {})[andererSlug];
            if (andererBereit && Math.abs(now - andererBereit) < 5000) {
                if (typeof window._arCompleteExtraction === 'function') window._arCompleteExtraction();
            } else {
                const bar = document.getElementById('ar-extract-bar');
                if (bar) bar.style.width = '0%';
                const inst = document.getElementById('ar-instructions');
                if (inst) inst.innerText = 'Warte auf den anderen Agenten - beide müssen gleichzeitig halten!';
            }
        } catch (e) { console.error(e); }
    };

    window.dualMissionMarkNotCharging = function() {
        if (!currentDualMissionId) return;
        const mySlug = window.agentSlug(window.agentName);
        window.setDoc(window.doc(window.db, "dual_missionen", currentDualMissionId), { bereit: { [mySlug]: null } }, { merge: true }).catch(() => {});
    };

    // Nach erfolgreicher, synchronisierter Extraktion (von app.js/completeExtraction aufgerufen).
    window.grantDualMissionReward = async function() {
        if (!currentDualMissionId) return;
        const missionId = currentDualMissionId;
        currentDualMissionId = null;
        stoppeDualIntervalle();
        const mySlug = window.agentSlug(window.agentName);
        try {
            const ref = window.doc(window.db, "dual_missionen", missionId);
            const snap = await window.getDoc(ref);
            const a = snap.data();
            const andererSlug = (a.von === mySlug) ? a.an : a.von;

            // WICHTIG: Beide Belohnungen (eigene UND die des anderen Teilnehmers) werden jetzt
            // ausschließlich serverseitig in einer einzigen atomaren Transaktion vergeben (siehe
            // functions-index.js: dualMissionAbschliessen) - vorher hat der Client direkt in
            // BEIDE Konten geschrieben, was theoretisch über die Konsole manipulierbar war.
            const result = await window.callFunction('dualMissionAbschliessen', { missionId });
            const r = result.data;
            window.playerLevel = (window.playerLevel || 1) + r.levelBonus;
            window.playerCredits = (window.playerCredits || 0) + r.credits;
            window.playerMateriezellen = (window.playerMateriezellen || 0) + r.materiezellen;
            window.updateUI();

            if (typeof window.vibriere === 'function') window.vibriere([60, 40, 60, 40, 120]);

            const el = document.createElement('div');
            el.className = 'top-level';
            el.style.cssText = 'position:fixed; top:20px; left:50%; transform:translateX(-50%); z-index:99999; background:rgba(20,0,25,0.96); color:#e0c0ff; border:1px solid #b0f; box-shadow:0 0 20px rgba(187,0,255,0.5); padding:14px 22px; border-radius:6px; font-family:monospace; font-size:0.85em; text-align:center; max-width:90vw;';
            el.innerHTML = '<div><b>🎉 DUAL-MISSION ABGESCHLOSSEN!</b></div>' +
                '<div style="margin-top:4px;">+' + r.levelBonus + ' Level, +' + r.materiezellen + ' Materiezellen, +' + r.credits.toLocaleString('de-DE') + ' Credits</div>' +
                '<button id="dual-mission-share-btn" style="margin-top:8px; width:100%; background:none; border:1px solid #b0f; color:#b0f; padding:6px; border-radius:4px; cursor:pointer; font-family:monospace;">📤 KARTE ÖFFNEN</button>';
            document.body.appendChild(el);
            const shareBtn = el.querySelector('#dual-mission-share-btn');
            if (shareBtn && typeof window.zeigeShareKarte === 'function') {
                shareBtn.onclick = () => {
                    clearTimeout(fadeTimer);
                    window.zeigeShareKarte({
                        titel: 'DUAL-MISSION ERFOLGREICH',
                        untertitel: 'Gemeinsam mit ' + andererSlug + ' abgeschlossen',
                        icon: '🤝',
                        agentName: window.agentName,
                        belohnungZeilen: [r.credits.toLocaleString('de-DE') + ' Credits', r.materiezellen + ' Materiezellen', '+' + r.levelBonus + ' Level'],
                        lat: a.zielLat || null,
                        lng: a.zielLng || null,
                        dateiname: 'dual-mission-erfolg'
                    });
                    el.remove();
                };
            }
            const fadeTimer = setTimeout(() => {
                el.style.transition = 'opacity 1s ease-out';
                el.style.opacity = '0';
                setTimeout(() => el.remove(), 1000);
            }, 6500);
        } catch (e) {
            console.error(e);
            window.zeigeInfo('Belohnung konnte nicht vollständig gutgeschrieben werden - bitte Support kontaktieren.');
        }
    };
})();

// Online-Status für alle Spielseiten (Terminal, Basis, Netzwerk): Radar-Ping, "zuletzt online"
// und ungefährer Standort aus der IP. Bewusst getrennt von window.saveProgress, damit beim
// reinen Melden der Anwesenheit nie Spielstände (XP, Credits, ...) überschrieben werden.
(function () {
    const PING_MS = 60000;
    const STANDORT_MS = 30 * 60000;
    let letzterPing = 0;
    let letzterSlug = '';
    let standortZeit = 0;

    // 24-STUNDEN-GRENZE: Wer länger wegbleibt, bei dem steht die Basis nach 24 Stunden still. Jede Seite meldet
    // sich unter "gesehenTs" (lastSeenTs schreibt auch das Terminal beim Start). War die Lücke zu groß, wird die
    // Pause unter "pausen" festgehalten; die Basis rechnet sie aus ihren Zeiten heraus (base-app.js).
    const GRENZE_MS = 24 * 3600000;
    let gesehen = 0; // letzte Meldung dieser Seite
    window.pausenAus = function (profil, jetzt) {
        const liste = profil && Array.isArray(profil.pausen) ? profil.pausen : [];
        const zuletzt = profil && profil.gesehenTs;
        return zuletzt && jetzt - zuletzt > GRENZE_MS ? liste.concat({ von: zuletzt + GRENZE_MS, bis: jetzt }) : liste;
    };

    // Liefert null, wenn gerade keine Abfrage fällig ist oder sie fehlschlägt - ein bereits
    // gespeicherter Standort wird dann nicht mit "Unbekannt" überschrieben.
    async function holeStandort() {
        if (Date.now() - standortZeit < STANDORT_MS) return null;
        try {
            const data = await (await fetch('https://ipapi.co/json/')).json();
            if (!data || data.error || !data.latitude) return null;
            standortZeit = Date.now();
            return {
                agentOrigin: `${data.country_name || 'Unbekannt'}, ${data.region || 'Unbekannt'} (${data.city || 'Unbekannt'})`,
                lat: data.latitude,
                lon: data.longitude
            };
        } catch (e) { return null; }
    }

    async function melde() {
        // Nur bei bestätigter Anmeldung und solange die Seite wirklich sichtbar ist.
        if (!window.db || !window.setDoc || !window.agentName || !window.auth || !window.auth.currentUser) return;
        if (document.visibilityState !== 'visible') return;
        const slug = window.agentSlug(window.agentName);
        if (slug !== letzterSlug) { letzterSlug = slug; letzterPing = 0; standortZeit = 0; gesehen = 0; }
        if (Date.now() - letzterPing < PING_MS) return;
        letzterPing = Date.now();

        const ref = window.doc(window.db, 'agenten', slug);
        try {
            const jetzt = Date.now();
            const daten = { last_ping: jetzt, lastSeenTs: jetzt, gesehenTs: jetzt, lastSeen: new Date().toLocaleString('de-DE') };
            // Erste Meldung dieser Seite (oder lange unsichtbar): erst nachsehen, wie lange niemand da war.
            // Klappt das Lesen nicht, wird auch nicht gemeldet - sonst wäre die Pause vergessen.
            if (jetzt - gesehen > GRENZE_MS) {
                const snap = await (window.getDocFromServer || window.getDoc)(ref);
                const profil = snap.exists() ? snap.data() : {};
                const pausen = window.pausenAus(profil, jetzt);
                if (pausen.length !== (profil.pausen || []).length) daten.pausen = pausen.slice(-20);
            }
            await window.setDoc(ref, daten, { merge: true });
            gesehen = jetzt;
            const standort = await holeStandort();
            if (standort) await window.setDoc(ref, standort, { merge: true });
        } catch (e) { console.error('Online-Status konnte nicht gespeichert werden:', e); }
    }

    // Kurzer Takt, damit der erste Ping direkt nach dem Anmelden rausgeht.
    setInterval(melde, 3000);
    document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') { letzterPing = 0; melde(); }
    });
})();

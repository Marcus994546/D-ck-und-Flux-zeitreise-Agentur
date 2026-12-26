// Online-Status für alle Spielseiten (Terminal, Basis, Netzwerk): Radar-Ping, "zuletzt online"
// und ungefährer Standort aus der IP. Bewusst getrennt von window.saveProgress, damit beim
// reinen Melden der Anwesenheit nie Spielstände (XP, Credits, ...) überschrieben werden.
(function () {
    const PING_MS = 60000;
    const STANDORT_MS = 30 * 60000;
    let letzterPing = 0;
    let letzterSlug = '';
    let standortZeit = 0;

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
        if (slug !== letzterSlug) { letzterSlug = slug; letzterPing = 0; standortZeit = 0; }
        if (Date.now() - letzterPing < PING_MS) return;
        letzterPing = Date.now();

        const ref = window.doc(window.db, 'agenten', slug);
        try {
            await window.setDoc(ref, { last_ping: Date.now(), lastSeenTs: Date.now(), lastSeen: new Date().toLocaleString('de-DE') }, { merge: true });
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

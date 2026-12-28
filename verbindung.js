// Anzeige neben dem Zahnrad: Antwortet der Server gerade?
(function () {
    const anzeige = document.getElementById('verbindung');
    if (!anzeige) return;
    let zuletzt = 0, laeuft = false;

    const ZUSTAENDE = {
        online: ['● ONLINE', '#0f8'],
        offline: ['● OFFLINE', '#f44'],
        pruefe: ['● …', '#888']
    };
    function setze(zustand) {
        const [text, farbe] = ZUSTAENDE[zustand];
        anzeige.dataset.zustand = zustand;
        anzeige.textContent = text;
        anzeige.style.color = farbe;
        anzeige.style.borderColor = farbe;
    }

    async function pruefe() {
        if (navigator.onLine === false) { zuletzt = 0; return setze('offline'); }
        if (!window.db || !window.getDocFromServer) {
            // Lädt die Verbindung auch nach 10 Sekunden nicht, ist der Server nicht erreichbar.
            if (performance.now() > 10000) setze('offline');
            return;
        }
        if (laeuft || !window.agentName) return;
        laeuft = true;
        zuletzt = Date.now();
        let erreicht = false;
        try {
            const frage = window.getDocFromServer(window.doc(window.db, 'agenten', window.agentSlug(window.agentName)));
            await Promise.race([frage, new Promise((_, nein) => setTimeout(() => nein(new Error('Zeit abgelaufen')), 8000))]);
            erreicht = true;
        } catch (e) {
            erreicht = !!e && e.code === 'permission-denied'; // auch eine Absage kommt vom Server
        }
        laeuft = false;
        setze(erreicht && navigator.onLine !== false ? 'online' : 'offline');
    }

    // Nur fragen, wenn die Anzeige zu sehen ist: alle 30 Sekunden, ohne Verbindung alle 5.
    setInterval(() => {
        if (document.hidden || !anzeige.offsetParent) return;
        const abstand = anzeige.dataset.zustand === 'online' ? 30000 : 5000;
        if (Date.now() - zuletzt >= abstand) pruefe();
    }, 1000);
    window.addEventListener('offline', () => setze('offline'));
    window.addEventListener('online', () => { setze('pruefe'); pruefe(); });
    document.addEventListener('visibilitychange', () => { if (!document.hidden) zuletzt = 0; });
    setze(navigator.onLine === false ? 'offline' : 'pruefe');
})();

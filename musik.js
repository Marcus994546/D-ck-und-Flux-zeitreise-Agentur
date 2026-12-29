// Hintergrundmusik in Basis und Netzwerk: Ist sie im Terminal an, läuft sie auch hier.
(function () {
    const musik = new Audio();
    musik.preload = 'none';
    musik.src = 'Audio%20%26%20Bild/Hintergrundmusik%20(Terminal%20%26%20Basis).mp3';
    musik.loop = true;
    musik.volume = 0.4;
    window.hintergrundMusik = musik; // das Grammophon in der Offiziers-Suite hält sie kurz an

    // Verlangt der Browser erst eine Berührung, wird bei jeder neu versucht, bis die Musik läuft.
    // (In der Einfangphase, damit auch Knöpfe zählen, die das Antippen für sich behalten.)
    const gesten = ['pointerup', 'touchend', 'click', 'keydown'];
    const starte = () => musik.play()
        .then(() => gesten.forEach(g => document.removeEventListener(g, starte, true)))
        .catch(() => {});

    (function warteAufAgent() {
        if (!window.agentName) return setTimeout(warteAufAgent, 200);
        if (localStorage.getItem('flux_music_' + window.agentName.toLowerCase()) !== 'true') return;
        gesten.forEach(g => document.addEventListener(g, starte, true));
        starte();
    })();
})();

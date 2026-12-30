// DER RÜCKWEG DURCH DEN ZEITSTROM: Wer die Kehrseite über das Kreuz verlässt, fliegt wie am Tor zurück.
// Dabei wechselt die Seite (base.html -> index.html): wurmloch() startet den Flug, die neue Seite führt ihn
// statt des Zeichenregens fort, bis das Terminal steht (wurmlochAus in app.js).
(function () {
    const MERKER = 'flux_wurmloch', MINDESTENS = 1200;
    let film = null, seit = 0;

    function zeige(angekommen) {
        if (film) return;
        const stil = document.createElement('style');
        stil.textContent = `
            #wurmloch { position:fixed; inset:0; z-index:70000; overflow:hidden; transition:opacity 0.6s; }
            #wurmloch > svg { position:absolute; inset:0; width:100%; height:100%; background:radial-gradient(circle, #1f9a55 0, #07532b 14%, #022313 40%, #010a05 82%); }
            #wurmloch:not(.angekommen) { animation:wl-da 0.35s ease-in; }
            @keyframes wl-da { from { opacity:0; } }
            #wurmloch .wl-strich { stroke-width:1.1; fill:none; stroke-linecap:round; transform-origin:0 0; animation:wl-tiefe 1.5s cubic-bezier(0.2,0.6,0.5,1) infinite reverse; }
            @keyframes wl-tiefe { 0% { transform:scale(1.6); opacity:0; } 15% { opacity:1; } 75% { opacity:0.85; } 100% { transform:scale(0.04); opacity:0; } }
            #wurmloch .wl-kern { transform-origin:0 0; animation:wl-kern 1.1s ease-in-out infinite; }
            @keyframes wl-kern { 50% { transform:scale(1.4); } }
            #wurmloch .wl-blitz { position:absolute; left:50%; top:50%; width:20vmax; height:20vmax; margin:-10vmax 0 0 -10vmax; border-radius:50%; background:radial-gradient(circle, #fff 0, #c8ffdd 40%, transparent 70%); opacity:0; transform:scale(0.1); }
            #wurmloch.blitz .wl-blitz { animation:wl-blitz 0.45s ease-in forwards; }
            @keyframes wl-blitz { to { opacity:1; transform:scale(12); } }`;
        let striche = '';
        for (let i = 0; i < 96; i++) striche += '<g transform="rotate(' + Math.round((i * 137.5) % 360) + ')"><path class="wl-strich" d="M' + (26 + (i * 7) % 40) + ' 0h' + (10 + (i * 5) % 22)
            + '" stroke="' + ['#eafff0', '#39ff88', '#12c96a'][i % 3] + '" style="animation-delay:-' + ((i * 0.113) % 1.5).toFixed(2) + 's"/></g>';
        film = document.createElement('div');
        film.id = 'wurmloch';
        film.className = angekommen ? 'top-level angekommen' : 'top-level'; // ohne top-level blendet das Terminal es aus
        film.innerHTML = '<svg viewBox="-50 -50 100 100" preserveAspectRatio="xMidYMid slice">' + striche
            + '<defs><radialGradient id="wl-licht"><stop offset="0" stop-color="#eafff0"/><stop offset="0.3" stop-color="#39ff88"/><stop offset="1" stop-color="#1edc6e" stop-opacity="0"/></radialGradient></defs>'
            + '<circle class="wl-kern" r="11" fill="url(#wl-licht)"/></svg><div class="wl-blitz"></div>';
        film.appendChild(stil);
        document.body.appendChild(film);
        seit = Date.now();
    }

    window.wurmloch = function () {
        zeige(false);
        try { sessionStorage.setItem(MERKER, '1'); } catch (e) {}
    };
    window.wurmlochAus = function () {
        const weg = film;
        if (!weg) return;
        setTimeout(() => {
            weg.classList.add('blitz');
            setTimeout(() => { weg.style.opacity = '0'; setTimeout(() => { weg.remove(); if (film === weg) film = null; }, 650); }, 450);
        }, Math.max(0, MINDESTENS - (Date.now() - seit)));
    };

    let ankunft = false;
    try { ankunft = !!sessionStorage.getItem(MERKER); sessionStorage.removeItem(MERKER); } catch (e) {}
    if (ankunft) { zeige(true); setTimeout(window.wurmlochAus, 8000); } // nie hängen bleiben
    addEventListener('pageshow', e => { if (e.persisted && film) { film.remove(); film = null; } });
})();

// DAS TOR: ganz unten in der Basis, hinter dem letzten Raum (bzw. unter "Neuen Raum bauen").
// Offen erst, wenn jeder Raum voll ausgebaut ist (window.torOffen); dann geht der Starter-Agent hindurch
// auf die Kehrseite (kehrseite.js). renderBunkerView (base-app.js) hängt das Tor an.
(function () {
    const stil = document.createElement('style');
    stil.textContent = `
        .tor-etage .tor-bild { border-color:rgba(90,110,80,0.35); background:#050604; }
        .tor-bild svg { display:block; width:100%; height:100%; }
        .tor-licht { opacity:0; animation:tor-glimmen 11s infinite; }
        @keyframes tor-glimmen { 0%, 62%, 100% { opacity:0; } 66% { opacity:0.55; } 67% { opacity:0.1; } 70% { opacity:0.45; } 76% { opacity:0; } }
        .tor-nacht .tor-licht { animation:tor-wach 5s ease-in-out infinite; }
        @keyframes tor-wach { 0%, 100% { opacity:0.45; } 50% { opacity:0.9; } }
        .tor-schild { color:#8a9a80; letter-spacing:4px; }
        .tor-text { color:#66745f; }
        .tor-offen .tor-bild { border-color:rgba(170,230,120,0.7); box-shadow:0 0 14px rgba(150,220,110,0.35); }
        .tor-offen .tor-licht { opacity:1; animation:tor-wach 3s ease-in-out infinite; }
        .tor-offen .tor-licht path { stroke-width:5; }
        .tor-offen .tor-schild { color:#c7f0a8; letter-spacing:2px; }`;
    document.head.appendChild(stil);

    const BILD = '<svg viewBox="0 0 160 122" preserveAspectRatio="xMidYMid slice">'
        // Mauer
        + '<rect width="160" height="122" fill="#0d0f0b"/>'
        + '<g stroke="#1b1f17" stroke-width="1" fill="none"><path d="M0 20H160M0 42H160M0 64H160M0 86H160M0 108H160"/><path d="M22 0V20M68 0V20M118 0V20M8 20V42M140 20V42M26 42V64M144 42V64M10 64V86M136 64V86M24 86V108M148 86V108"/></g>'
        // Torbogen und Bohlen
        + '<path d="M38 122V48Q80 0 122 48V122Z" fill="#070806" stroke="#343a2a" stroke-width="3"/>'
        + '<path d="M43 122V51Q80 9 117 51V122Z" fill="#1d150e"/>'
        + '<g stroke="#0b0705" stroke-width="1.6"><path d="M55 40V122M68 31V122M93 31V122M106 40V122"/></g>'
        + '<g stroke="#2b1f14" stroke-width="0.8" fill="none"><path d="M49 60q2 14-1 26M61 84q-2 16 1 30M87 44q3 10 0 24M100 72q-3 12 1 22M112 58q2 8-1 16"/></g>'
        // Licht im Spalt
        + '<path d="M80 30V122" stroke="#000" stroke-width="3"/>'
        + '<g class="tor-licht"><path d="M80 52L79.4 76L80.6 96L80 121" stroke="#d8ffb0" stroke-width="1.6" fill="none"/><path d="M80 52V121" stroke="#9fdc7a" stroke-width="7" opacity="0.18"/></g>'
        // Eisenbänder, Nieten, Rost, Ringe
        + '<g fill="#2a2521"><rect x="43" y="58" width="74" height="7"/><rect x="43" y="98" width="74" height="7"/></g>'
        + '<g fill="#5a4a3a"><circle cx="48" cy="61.5" r="1.4"/><circle cx="62" cy="61.5" r="1.4"/><circle cx="98" cy="61.5" r="1.4"/><circle cx="112" cy="61.5" r="1.4"/><circle cx="48" cy="101.5" r="1.4"/><circle cx="62" cy="101.5" r="1.4"/><circle cx="98" cy="101.5" r="1.4"/><circle cx="112" cy="101.5" r="1.4"/></g>'
        + '<g fill="#7a3a14" opacity="0.6"><path d="M50 58h9l-2 6h-5zM100 98h12l-3 7q-2 9-4 1zM71 58h6v5q-2 8-3 0z"/></g>'
        + '<g fill="none" stroke="#6b5540" stroke-width="2"><circle cx="73" cy="80" r="4.5"/><circle cx="87" cy="80" r="4.5"/></g>'
        // Moder, Schimmel, ein morsches Loch, Spinnweben
        + '<g fill="#33502a" opacity="0.7"><path d="M43 122V104q6-3 9 3q7-2 6 6q9 0 8 9zM117 51v17q-7 1-6-7q-8-1-5-8q-4-6 3-8zM96 122q1-9 9-6q3-9 12-4v10z"/></g>'
        + '<g fill="#8fa382" opacity="0.35"><circle cx="50" cy="110" r="2.2"/><circle cx="55" cy="116" r="1.4"/><circle cx="111" cy="55" r="1.8"/><circle cx="107" cy="62" r="1"/><circle cx="103" cy="117" r="2"/><circle cx="66" cy="46" r="1.2"/></g>'
        + '<path d="M106 122l3-13l3 5l3-9l2 17z" fill="#030302"/>'
        + '<g stroke="#7d8578" stroke-width="0.5" fill="none" opacity="0.45"><path d="M38 48L58 30M38 48L66 38M38 48L52 56M38 48L40 26M48 39q3 5 4 8q-3 2-5 6M54 34q5 4 6 7"/></g>'
        + '</svg>';

    let klopfer = 0, naechster = 0;
    const TAG = [
        'Das Tor rührt sich nicht. Das Holz ist feucht und eiskalt.',
        'Kein Bauplan der Agentur verzeichnet diesen Raum.',
        'Es riecht nach Moder. Und nach etwas, das du kennst.',
        'Du klopfst. Nach einer Weile klopft es zurück.'
    ];
    const NACHT = 'Durch den Spalt fällt Licht. Jemand hat es angemacht.';
    const istNacht = () => new Date().getHours() < 4; // 0 bis 4 Uhr: dahinter ist jemand wach

    function antippen() {
        playBeepBase(90, 0.12);
        clearTimeout(klopfer);
        if (istNacht()) return showInfoToast(NACHT);
        const satz = TAG[naechster++ % TAG.length];
        showInfoToast(satz);
        if (satz.startsWith('Du klopfst')) klopfer = setTimeout(() => {
            playBeepBase(60, 0.18);
            setTimeout(() => playBeepBase(60, 0.18), 320);
            if (window.vibriere) window.vibriere([60, 250, 60]);
        }, 2600);
    }

    const starter = () => (gameState.agents || []).find(a => a.isStarter);
    const erhellt = () => !!(gameState.kehrseite && gameState.kehrseite.ende);

    // Das offene Tor: mit gewähltem Starter-Agenten hindurch, sonst hinübersehen.
    function antippenOffen() {
        playBeepBase(140, 0.12);
        const a = starter();
        if (window.selectedAgentId) return window.moveAgentTo(window.selectedAgentId, 'TOR');
        if (erhellt() || (a && a.state === 'drueben')) return window.openKehrseite();
        showInfoToast('Das Tor ist entriegelt. Nur dein Starter-Agent kann hindurch: Tippe ihn an, dann das Tor.');
    }

    window.baueTor = function (stockwerke, etage) {
        const offen = window.torOffen(), a = starter();
        const tor = document.createElement('div');
        tor.className = 'bunker-floor tor-etage' + (offen ? ' tor-offen' : istNacht() ? ' tor-nacht' : '');
        const schild = !offen || !(gameState.kehrseite && gameState.kehrseite.offen) ? '???' : 'KEHRSEITE';
        const lage = !offen ? 'Versiegelt' : erhellt() ? 'Das Licht brennt' : a && a.state === 'drueben' ? 'Antippen: hinüber' : 'Entriegelt';
        tor.innerHTML = '<div class="bunker-floor-inner">'
            + '<div class="bunker-room-preview-wrap tor-bild"' + (offen ? ' id="bunker-room-' + etage + '"' : '') + '>' + BILD + '</div>'
            + '<div class="bunker-floor-sidebar">'
            + '<div class="bunker-floor-label"><b class="tor-schild">' + schild + '</b></div>'
            + '<div class="bunker-floor-info tor-text">' + lage + '</div>'
            + '</div></div>';
        tor.onclick = offen ? antippenOffen : antippen;
        stockwerke.appendChild(tor);
    };
})();

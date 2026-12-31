// Beim ersten Besuch eines Raums zeigt ein Pfeil auf alles, was man dort antippen kann - in der Basis
// und auf der Kehrseite. Was nicht in den Listen steht, bekommt mit Absicht keinen Pfeil.
(function () {
    const BASIS = ['.item-desk', '.item-kartograph', '.item-werkbank', '.item-klappenschrank', '.item-hub-terminal', '.item-hub-chronik',
        '.item-roter-schalter', '.item-zeitachsen-terminal', '.regal-artifact-icon', '.item-temp-inverter', '.item-nullpunkt-cluster',
        '.item-holo-projektor', '.item-risz-scanner', '.item-parabol-antenne',
        '.item-sn-holoprojektor', '.item-sn-biokapsel', '.item-sn-schattenterminal', '.item-sn-rohrpost', '.item-sn-infostand',
        '.item-offiziers-bett', '.item-offiziers-desk', '.holo-globus', '.item-offiziers-bar', '.item-offiziers-bild',
        '.s-fenster', '.s-uhr', '.s-gramo', '.s-katze',
        '.i-kammer', '.i-pult', '.i-chef', '.i-tafel', '.i-ente', '.i-eisen', '.item-supraleiter', '.item-decken-entlader', '.item-impuls-kern',
        '.tor-raum'];
    const KEHR = ['.ks-lifttuer', '.ks-pult', '.ks-werkbank', '.ks-tippbar', '.ks-fund', '.ks-medaille'];

    const SPEICHER = 'pfeile_gesehen';
    let gesehen;
    try { gesehen = new Set(JSON.parse(localStorage.getItem(SPEICHER)) || []); } catch (e) { gesehen = new Set(); }
    const merke = k => {
        gesehen.add(k);
        try { localStorage.setItem(SPEICHER, JSON.stringify([...gesehen])); } catch (e) { /* dann eben nur bis zum Neuladen */ }
    };

    const stil = document.createElement('style');
    stil.textContent = '.pfeil-hinweis{position:absolute;width:22px;height:26px;margin-left:-11px;pointer-events:none;z-index:60;'
        + 'filter:drop-shadow(0 0 5px rgba(255,210,63,0.9));animation:pfeil-wippen 0.9s ease-in-out infinite}'
        + '.pfeil-hinweis svg{display:block;width:100%;height:100%}'
        + '.pfeil-hinweis.von-unten svg{transform:rotate(180deg)}'
        + '@keyframes pfeil-wippen{0%,100%{translate:0 0}50%{translate:0 -6px}}';
    document.head.appendChild(stil);

    const sichtbar = n => !!n && n.getClientRects().length > 0 && getComputedStyle(n).visibility !== 'hidden';
    const antippbar = n => !!n.onclick || n.classList.contains('s-tippbar');

    // Alles Antippbare, das gerade in einer großen Raumansicht zu sehen ist.
    function ziele() {
        const liste = [];
        const kehr = document.getElementById('kehrseite');
        if (sichtbar(kehr)) {
            const szene = kehr.querySelector('.ks-mitte .ks-szene');
            if (szene) KEHR.forEach(wahl => {
                const n = szene.querySelector(wahl);
                if (n && antippbar(n) && sichtbar(n)) liste.push({ n, haus: szene,
                    schluessel: 'k' + wahl + (wahl === '.ks-tippbar' ? ':' + n.getAttribute('aria-label') : '') });
            });
        } else {
            const raum = document.getElementById('room-area');
            if (sichtbar(raum) && (window._roomAreaTargetId || 'room-area') === 'room-area') BASIS.forEach(wahl => {
                const n = Array.from(raum.querySelectorAll(wahl)).find(x => antippbar(x) && sichtbar(x));
                if (n) liste.push({ n, haus: raum, schluessel: 'b' + wahl + ':' + window._offenerRaum });
            });
        }
        return liste;
    }

    const offen = new Map(); // Schlüssel -> {n, pfeil}: die Pfeile dieses Besuchs
    function weg(schluessel) {
        const eintrag = offen.get(schluessel);
        if (!eintrag) return;
        eintrag.pfeil.remove();
        offen.delete(schluessel);
    }
    function takt() {
        const da = new Set();
        ziele().forEach(({ n, haus, schluessel }) => {
            let eintrag = offen.get(schluessel);
            if (!eintrag) {
                if (gesehen.has(schluessel)) return;
                merke(schluessel);
                const pfeil = document.createElement('div');
                pfeil.className = 'pfeil-hinweis';
                pfeil.setAttribute('aria-hidden', 'true');
                pfeil.innerHTML = '<svg viewBox="0 0 22 26"><path d="M7 2h8v11h5L11 24 2 13h5z" fill="#ffd23f" stroke="#3a2c00" stroke-width="1.5" stroke-linejoin="round"/></svg>';
                offen.set(schluessel, eintrag = { pfeil });
            }
            da.add(schluessel);
            eintrag.n = n;
            const pfeil = eintrag.pfeil;
            if (pfeil.parentNode !== haus) {
                if (getComputedStyle(haus).position === 'static') haus.style.position = 'relative';
                haus.appendChild(pfeil);
            }
            const r = n.getBoundingClientRect(), h = haus.getBoundingClientRect(), mass = h.width / haus.offsetWidth || 1;
            const x = (r.left + r.width / 2 - h.left) / mass - haus.clientLeft;
            const oben = (r.top - h.top) / mass - haus.clientTop;
            const unten = oben < 34; // oben unter der Decke ist kein Platz: dann von unten zeigen
            const links = Math.round(x) + 'px', hoch = Math.round(unten ? oben + r.height / mass + 8 : oben - 32) + 'px';
            if (pfeil.style.left !== links) pfeil.style.left = links;
            if (pfeil.style.top !== hoch) pfeil.style.top = hoch;
            pfeil.classList.toggle('von-unten', unten);
        });
        Array.from(offen.keys()).forEach(k => { if (!da.has(k)) weg(k); }); // Raum verlassen: Pfeile sind erledigt
    }
    // Angetippt heißt: verstanden.
    document.addEventListener('click', e => {
        offen.forEach((eintrag, k) => { if (eintrag.n && (eintrag.n === e.target || eintrag.n.contains(e.target))) weg(k); });
    }, true);
    setInterval(takt, 300);
})();

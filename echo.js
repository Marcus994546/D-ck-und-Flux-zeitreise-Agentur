// Läuft nach base-app.js und backnav.js. Stand: gameState.echo = { gefunden: [], ab: Zeitpunkt, ende: Zeitpunkt }
(() => {
const TEXTE = [
 'RHUgaMOkbHRzdCBtaWNoIGbDvHIgZWluZW4gRmVobGVyIGltIEJpbGQu',
 'SWNoIGJpbiBudXIgZWluIHBhYXIgVGFnZSBoaW50ZXIgZGlyLg==',
 'SmVkZW4gV2VnLCBkZW4gZHUgZ2VnYW5nZW4gYmlzdCwgZ2VoZSBpY2ggbm9jaCBlaW5tYWwu',
 'SWNoIGhhYmUgamVkZW4gUmF1bSBnZXNlaGVuLCBkZW4gZHUgZ2ViYXV0IGhhc3Qu',
 'SXJnZW5kd2FubiB3aXJzdCBkdSBhdWZow7ZyZW4genUga29tbWVuLg==',
 'RGFubiBibGVpYmUgaWNoIGhpZXIgdW5kIGxhc3NlIGRhcyBMaWNodCBhbi4=',
 'RGFtaXQgZHUgenVyw7xja2ZpbmRlc3QsIGZhbGxzIGR1IGVzIGRpciBhbmRlcnMgw7xiZXJsZWdzdC4=',
 'U2Now7ZuLCBkYXNzIGR1IGhpbmdlc2VoZW4gaGFzdC4='
];
const lies = s => new TextDecoder().decode(Uint8Array.from(atob(s), c => c.charCodeAt(0)));
const ANZAHL = 7, STD = 3600000, TAG = 24 * STD;
const zufall = (von, bis) => von + Math.random() * (bis - von);

const stil = document.createElement('style');
stil.textContent = `
.echo-gestalt { position:absolute; top:70px; left:6%; width:34px; height:46px; margin:0; padding:0; z-index:35; cursor:pointer;
    display:flex; flex-direction:column; align-items:center; justify-content:flex-end; animation:echo-gang 7s linear forwards; }
.echo-gestalt .echo-bild { display:flex; flex-direction:column; align-items:center; animation:echo-flimmern 0.9s steps(6) infinite; }
.echo-gestalt .bunker-figure { position:relative; bottom:auto; left:auto; }
.echo-gestalt .echo-lvl { font-size:8px; color:#cff; transform:scaleX(-1); white-space:nowrap; margin-bottom:1px; }
.echo-gestalt.weg { pointer-events:none; }
.echo-gestalt.weg .echo-bild { animation:echo-aufloesen 0.7s ease-out forwards; }
@keyframes echo-gang { from { left:6%; } to { left:72%; } }
@keyframes echo-flimmern { 0%,100% { opacity:0.55; transform:translateX(0); } 30% { opacity:0.2; transform:translateX(-1.5px); }
    55% { opacity:0.65; transform:translateX(1px); } 80% { opacity:0.3; transform:translateX(0); } }
@keyframes echo-aufloesen { from { opacity:0.8; transform:scale(1); filter:blur(0); } to { opacity:0; transform:scale(1.7); filter:blur(5px); } }
.echo-splitter { position:fixed; width:9px; height:14px; z-index:9000; pointer-events:none;
    background:linear-gradient(135deg,#fff,#8ef 60%,#48a); clip-path:polygon(50% 0,100% 62%,38% 100%,0 40%); }
.echo-spiegel { position:absolute; right:52px; top:36px; width:42px; height:58px; margin:0; padding:2px; box-sizing:border-box;
    background:#04060a; border:2px solid #6b5a8a; border-radius:45% 45% 3px 3px; box-shadow:0 0 6px rgba(160,200,255,0.25); z-index:3; overflow:hidden; }
.echo-glas { position:relative; width:100%; height:100%; border-radius:45% 45% 1px 1px; overflow:hidden; }
.echo-scherbe { position:absolute; inset:0; background:linear-gradient(135deg,rgba(210,240,255,0.75),rgba(90,140,190,0.45) 55%,rgba(200,230,255,0.6)); }
.echo-schatten { position:absolute; left:50%; bottom:4px; width:10px; height:30px; transform:translateX(-50%); opacity:0.5; }
.echo-schatten::before { content:''; position:absolute; top:0; left:0; width:10px; height:10px; border-radius:50%; background:#05070c; }
.echo-schatten::after { content:''; position:absolute; top:10px; left:1.5px; width:7px; height:20px; border-radius:3px; background:#05070c; }
#echo-fenster { display:none; position:fixed; inset:0; z-index:12000; background:rgba(0,0,0,0.92); align-items:center; justify-content:center; padding:18px; box-sizing:border-box; }
#echo-fenster .echo-blatt { width:100%; max-width:360px; max-height:100%; overflow-y:auto; border:1px solid #6b5a8a; border-radius:6px; background:#05070d;
    padding:20px 16px; box-sizing:border-box; text-align:center; font-family:'Orbitron',monospace; }
#echo-fenster .echo-zeile { font-size:0.74em; line-height:1.6; color:#cfe6ff; margin:0 0 12px; min-height:1.6em; }
#echo-fenster .echo-rauschen { color:#3a4358; letter-spacing:1px; overflow:hidden; white-space:nowrap; }
#echo-fenster .echo-schluss { color:#fff; text-shadow:0 0 8px #8ef; margin-top:22px; animation:echo-erscheinen 2.5s ease-in both; }
#echo-fenster button { flex:none; width:auto; margin:10px auto 0; padding:9px 26px; background:transparent; color:#9ab; border:1px solid #456; border-radius:4px; font-family:inherit; font-size:0.7em; cursor:pointer; }
@keyframes echo-erscheinen { from { opacity:0; } to { opacity:1; } }
`;
document.head.appendChild(stil);

const fenster = document.createElement('div');
fenster.id = 'echo-fenster';
document.body.appendChild(fenster);

function stand() {
    if (!gameState.echo) {
        gameState.echo = { gefunden: [], ab: Date.now() + zufall(1 * STD, 3 * STD), ende: 0 };
        saveGameState();
    }
    if (!Array.isArray(gameState.echo.gefunden)) gameState.echo.gefunden = [];
    return gameState.echo;
}
const komplett = () => !!gameState.echo && (gameState.echo.gefunden || []).length >= ANZAHL;

// --- Die Erscheinung ---
let gast = null;      // { agent, raum, start, el }
let warteBis = 0;

const basisOffen = () => bunkerActive && document.visibilityState === 'visible'
    && document.getElementById('view-aktive-basis').style.display !== 'none';

// Nur ein Stockwerk, das gerade wirklich zu sehen ist (nicht weggescrollt, von nichts verdeckt).
function sichtbaresStockwerk() {
    const frei = bunkerFloorsData.map((r, i) => ({ raum: r.type, el: document.getElementById('bunker-room-' + i) }))
        .filter(({ el }) => {
            if (!el) return false;
            const k = el.parentElement.getBoundingClientRect();
            if (k.top < 0 || k.bottom > window.innerHeight || !k.width) return false;
            const oben = document.elementFromPoint(k.left + k.width / 2, k.top + k.height / 2);
            return !!oben && el.parentElement.contains(oben);
        });
    return frei.length ? frei[Math.floor(Math.random() * frei.length)].raum : null;
}

function baueGestalt(agent) {
    const el = document.createElement('div');
    el.className = 'echo-gestalt' + (agent.isStarter ? ' bunker-agent-starter' : agent.isChef ? ' bunker-agent-chef' : '');
    el.innerHTML = '<div class="echo-bild"><div class="echo-lvl">Lvl ' + (parseInt(agent.level, 10) || 1) + '</div><div class="bunker-figure"></div></div>';
    el.onclick = (ev) => { ev.stopPropagation(); fange(el); };
    return el;
}

function zeige() {
    if (!gast) return;
    if (Date.now() - gast.start > 7000) { if (gast.el) gast.el.remove(); gast = null; return; }
    const vorschau = document.getElementById('bunker-room-' + bunkerFloorIndexForType(gast.raum));
    if (!vorschau || (gast.el && gast.el.parentElement === vorschau.parentElement)) return;
    if (gast.el) gast.el.remove();
    gast.el = baueGestalt(gast.agent);
    gast.el.style.animationDelay = -(Date.now() - gast.start) + 'ms'; // nach einem Neuzeichnen dort weiterlaufen
    vorschau.parentElement.appendChild(gast.el);
}

function fange(el) {
    if (!gast) return;
    const s = stand();
    gast = null;
    let fehlt = Array.from({ length: ANZAHL }, (_, i) => i).filter(i => !s.gefunden.includes(i));
    if (!s.gefunden.length) fehlt = fehlt.filter(i => i > 0 && i < ANZAHL - 1); // zuerst ein Stück aus der Mitte
    if (fehlt.length) s.gefunden.push(fehlt[Math.floor(Math.random() * fehlt.length)]);
    s.ab = Date.now() + zufall(2 * TAG, 4 * TAG);
    saveGameState();
    if (navigator.vibrate) navigator.vibrate(30);

    const k = el.getBoundingClientRect();
    el.classList.add('weg');
    el.style.animationPlayState = 'paused';
    setTimeout(() => el.remove(), 750);
    const splitter = document.createElement('div');
    splitter.className = 'echo-splitter';
    splitter.style.left = (k.left + k.width / 2) + 'px';
    splitter.style.top = (k.top + k.height / 2) + 'px';
    document.body.appendChild(splitter);
    if (splitter.animate) splitter.animate(
        [{ transform: 'translateY(0) rotate(0)', opacity: 1 }, { transform: 'translateY(-' + Math.max(140, k.top) + 'px) rotate(220deg)', opacity: 0 }],
        { duration: 1800, easing: 'ease-in', fill: 'forwards' });
    setTimeout(() => { splitter.remove(); if (bunkerActive) renderBunkerView(); }, 1850);
}

setInterval(() => {
    if (!basisGeladen || !gameState.agentSystemUnlocked || !(gameState.agents || []).length) return;
    const s = stand();
    if (gast) { zeige(); return; }
    if (komplett() || Date.now() < s.ab || !basisOffen()) { warteBis = 0; return; }
    if (!warteBis) { warteBis = Date.now() + zufall(5000, 20000); return; }
    if (Date.now() < warteBis) return;
    const raum = sichtbaresStockwerk();
    if (!raum) return;
    warteBis = 0;
    s.ab = Date.now() + zufall(3 * STD, 8 * STD); // verpasst: später noch einmal
    saveGameState();
    gast = { agent: gameState.agents[Math.floor(Math.random() * gameState.agents.length)], raum, start: Date.now(), el: null };
    zeige();
}, 500);

// --- Der Spiegel ---
// Sieben Scherben, die zusammen das ganze Glas ergeben.
const SCHERBEN = [
    'polygon(0 0,55% 0,42% 30%,0 24%)', 'polygon(55% 0,100% 0,100% 30%,42% 30%)', 'polygon(0 24%,42% 30%,52% 54%,0 58%)',
    'polygon(42% 30%,100% 30%,100% 55%,52% 54%)', 'polygon(0 58%,52% 54%,34% 100%,0 100%)', 'polygon(52% 54%,100% 55%,100% 78%,45% 74%)',
    'polygon(45% 74%,100% 78%,100% 100%,34% 100%)'
];

function haengeSpiegel() {
    const s = gameState.echo;
    const ziel = window._roomAreaTargetId || 'room-area';
    const raum = document.getElementById(ziel);
    if (!raum || !s || !(s.gefunden || []).length) return;
    const el = document.createElement('div');
    el.className = 'fixed-item echo-spiegel';
    el.innerHTML = '<div class="echo-glas">' + s.gefunden.map(i => '<div class="echo-scherbe" style="clip-path:' + SCHERBEN[i] + ';"></div>').join('') +
        (s.ende ? '<div class="echo-schatten"></div>' : '') + '</div>';
    if (ziel === 'room-area') {
        el.style.cursor = 'pointer';
        el.onclick = (ev) => { ev.stopPropagation(); playBeepBase(500, 0.08); window.openEchoSpiegel(); };
    }
    raum.appendChild(el);
}

const moebelLaden = window.reloadFurniture;
window.reloadFurniture = (type) => { moebelLaden(type); if (type === 'ZENTRALE') haengeSpiegel(); };

let rauschen = null;
const stoerung = () => Array.from({ length: 24 }, () => '░▒▓ '[Math.floor(Math.random() * 4)]).join('');

window.openEchoSpiegel = () => {
    const s = stand();
    fenster.innerHTML = '<div class="echo-blatt">' + Array.from({ length: ANZAHL }, (_, i) => s.gefunden.includes(i)
            ? '<p class="echo-zeile">' + lies(TEXTE[i]) + '</p>'
            : '<p class="echo-zeile echo-rauschen">' + stoerung() + '</p>').join('') +
        (s.ende ? '<p class="echo-zeile echo-schluss">' + lies(TEXTE[ANZAHL]) + '</p>' : '') +
        '<button type="button">SCHLIESSEN</button></div>';
    fenster.querySelector('button').onclick = () => window.closeEchoSpiegel();
    fenster.style.display = 'flex';
    clearInterval(rauschen);
    rauschen = setInterval(() => fenster.querySelectorAll('.echo-rauschen').forEach(el => { el.textContent = stoerung(); }), 280);
};

window.closeEchoSpiegel = () => {
    fenster.style.display = 'none';
    clearInterval(rauschen);
    if (komplett() && !gameState.echo.ende) setTimeout(schlussSzene, 700);
};

let szeneLaeuft = false;
function schlussSzene() {
    const raum = document.getElementById('room-area');
    if (szeneLaeuft || !raum || !raum.querySelector('.echo-spiegel')) return;
    szeneLaeuft = true;
    const agent = (gameState.agents || []).find(a => a.isStarter) || { level: 1, isStarter: true };
    const el = baueGestalt(agent);
    el.classList.add('fixed-item');
    el.onclick = null;
    el.style.cssText = 'animation:none; top:auto; bottom:26px; left:12%; transition:left 3.2s linear;';
    raum.appendChild(el);
    void el.offsetWidth;
    el.style.left = 'calc(100% - 90px)';
    setTimeout(() => { el.style.transition = 'bottom 1.6s ease-in, opacity 1.6s ease-in, transform 1.6s ease-in';
        el.style.bottom = '158px'; el.style.opacity = '0'; el.style.transform = 'scale(0.5)'; }, 4700);
    setTimeout(() => {
        szeneLaeuft = false;
        const gesehen = el.isConnected && raum.offsetParent !== null;
        el.remove();
        if (!gesehen) return; // weggegangen: beim nächsten Mal noch einmal
        gameState.echo.ende = Date.now();
        saveGameState();
        if (navigator.vibrate) navigator.vibrate([40, 120, 40]);
        window.reloadFurniture('ZENTRALE');
        window.openEchoSpiegel();
    }, 6600);
}

if (window.registerBackable) window.registerBackable('openEchoSpiegel', 'closeEchoSpiegel');
})();

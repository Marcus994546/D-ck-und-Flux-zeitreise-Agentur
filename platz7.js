// === ZENTRALE: DIE SIEBEN SCHLÖSSER UND PLATZ 7 ===
// Escape-Room-Rätsel ohne jede Anleitung im Spiel. Die Lampe blinkt beim Antippen eine Zufallsfolge
// (kurz = 0, lang = 1), die am Terminal der Server eingegeben wird. Nach sieben Folgen (4 bis 10
// Stellen) steht der Klappenschrank "Platz 7" in der Zentrale. Läuft nach zeitfunk.js.

const P7_SCHLOESSER = 7;
const P7_KURZ_MS = 200, P7_LANG_MS = 750, P7_PAUSE_MS = 350, P7_VORLAUF_MS = 800;
const P7_GRUSS = '011011010';

const P7_ANRUF = [
    'Leitung steht.',
    'Nicht auflegen. Ich habe nur diese eine Minute.',
    'Du hast sieben Schlösser geöffnet, ohne dass dir jemand gesagt hat, wie.',
    'Gut. Genau so jemanden brauche ich.',
    'Du erkennst meine Stimme nicht. Die eigene erkennt man nie.',
    'Hinter allem, was du findest, liegt noch eine Frage. Nicht wann. Die andere.',
    'Ich darf sie dir nicht stellen. Sonst beantwortest du sie zu früh.',
    'Heb dir die Sieben auf.',
    'Wenn hier wieder ein Lämpchen brennt, bist du dran mit Anrufen.',
    '{NAME} … danke.'
];

function p7Stand() {
    const zf = gameState.zeitfunk || (gameState.zeitfunk = {});
    const s = zf.platz7 || (zf.platz7 = {});
    if (typeof s.schloss !== 'number') s.schloss = 0;
    return s;
}
function p7NeueFolge(laenge) {
    let folge;
    do {
        folge = '';
        for (let i = 0; i < laenge; i++) folge += Math.random() < 0.5 ? '0' : '1';
    } while (!folge.includes('0') || !folge.includes('1') || folge === P7_GRUSS);
    return folge;
}

// --- Die Lampe gibt die Folge aus ---
let p7Zeiten = [], p7Ton = null;
function p7LampeStopp() {
    p7Zeiten.forEach(clearTimeout);
    p7Zeiten = [];
    if (p7Ton) { try { p7Ton.close(); } catch (e) { /* schon zu */ } p7Ton = null; }
    zfLampeBelegt = false;
    p7Dunkel(false);
}
function p7Dunkel(dunkel) {
    document.querySelectorAll('#room-area .item-lampe').forEach(el => el.classList.toggle('zf-dunkel', dunkel));
}
function p7Lampe() {
    if (!basisGeladen) return;
    const s = p7Stand();
    if (s.schloss >= P7_SCHLOESSER) { zfLampeAntippen(); return; }
    if (!s.folge) { s.folge = p7NeueFolge(4 + s.schloss); saveGameState(); }
    p7LampeStopp();
    zfLampeBelegt = true;
    p7Dunkel(true);

    let ctx = null, laut = null;
    if (window.klickTonAktiv !== false) {
        try {
            ctx = p7Ton = new (window.AudioContext || window.webkitAudioContext)();
            const ton = ctx.createOscillator();
            laut = ctx.createGain();
            ton.frequency.value = 700; laut.gain.value = 0;
            ton.connect(laut); laut.connect(ctx.destination);
            ton.start();
        } catch (e) { ctx = null; }
    }
    let t = P7_VORLAUF_MS;
    const um = (ms, was) => p7Zeiten.push(setTimeout(was, ms));
    s.folge.split('').forEach(bit => {
        const dauer = bit === '1' ? P7_LANG_MS : P7_KURZ_MS;
        um(t, () => p7Dunkel(false));
        um(t + dauer, () => p7Dunkel(true));
        if (ctx) {
            laut.gain.setValueAtTime(0.05, ctx.currentTime + t / 1000);
            laut.gain.setValueAtTime(0, ctx.currentTime + (t + dauer) / 1000);
        }
        t += dauer + P7_PAUSE_MS;
    });
    um(t + 900, () => p7Dunkel(false));
    um(t + 4000, p7LampeStopp); // erst danach darf wieder das Signal-Blinken übernehmen
}

// --- Das Terminal ---
let p7Eingabe = '', p7Meldung = '', p7Gesperrt = false;
function p7Male() {
    const s = p7Stand();
    document.querySelectorAll('#terminal-lampen span').forEach((el, i) => el.classList.toggle('an', i < s.schloss));
    document.getElementById('terminal-anzeige').textContent = p7Meldung || p7Eingabe;
}
function p7Blitz(klasse, ms, danach) {
    const fenster = document.querySelector('#terminal-overlay .p7-terminal');
    p7Gesperrt = true;
    fenster.classList.add(klasse);
    setTimeout(() => {
        fenster.classList.remove(klasse);
        p7Gesperrt = false;
        p7Meldung = '';
        p7Male();
        if (danach) danach();
    }, ms);
}
function p7Taste(z) {
    if (p7Gesperrt) return;
    if (z === '⌫') { p7Eingabe = p7Eingabe.slice(0, -1); playBeepBase(500, 0.04); }
    else if (z === '⏎') { p7Pruefe(); return; }
    else if (p7Eingabe.length < 10) { p7Eingabe += z; playBeepBase(900 + Number(z) * 60, 0.04); }
    p7Male();
}
function p7Pruefe() {
    const s = p7Stand(), eingabe = p7Eingabe;
    if (!eingabe) return;
    p7Eingabe = '';
    if (s.schloss < P7_SCHLOESSER && eingabe === s.folge) {
        s.schloss++;
        s.folge = '';
        p7LampeStopp();
        saveGameState();
        playBeepBase(140, 0.12);
        setTimeout(() => playBeepBase(90, 0.22), 160);
        if (window.vibriere) window.vibriere([30, 60, 120]);
        p7Male();
        p7Blitz('p7-richtig', 900, s.schloss >= P7_SCHLOESSER ? p7OeffneWand : null);
    } else if (eingabe === P7_GRUSS) {
        p7Meldung = 'BALD';
        p7Male();
        p7Blitz('p7-richtig', 2200);
    } else if (s.schloss >= P7_SCHLOESSER) {
        p7Male();
    } else {
        playBeepBase(110, 0.3);
        p7Male();
        p7Blitz('p7-falsch', 600);
    }
}
function p7OeffneWand() {
    window.closeTerminal();
    [220, 165, 130, 98, 82].forEach((f, i) => setTimeout(() => playBeepBase(f, 0.3), i * 260));
    if (window.vibriere) window.vibriere([200, 100, 200, 100, 400]);
    window.reloadFurniture('ZENTRALE');
    const schrank = document.querySelector('#room-area .item-klappenschrank');
    if (schrank) schrank.classList.add('p7-neu');
    if (typeof window.logEreignis === 'function') window.logEreignis('Hinter der Wand der Zentrale stand ein alter Klappenschrank.');
}
window.openTerminal = function() {
    if (!basisGeladen) return;
    p7Eingabe = ''; p7Meldung = ''; p7Gesperrt = false;
    p7Male();
    document.getElementById('terminal-overlay').style.display = 'flex';
};
window.closeTerminal = function() { document.getElementById('terminal-overlay').style.display = 'none'; };
['1', '2', '3', '4', '5', '6', '7', '8', '9', '⌫', '0', '⏎'].forEach(z => {
    const taste = zfKnopf(z, '', () => p7Taste(z));
    document.getElementById('terminal-tasten').appendChild(taste);
});

// --- Der Klappenschrank ---
let p7Zeilen = [];
function p7ZeigeAnruf(langsam) {
    const box = document.getElementById('platz7-inhalt');
    box.textContent = '';
    p7Zeilen.forEach(clearTimeout);
    p7Zeilen = P7_ANRUF.map((zeile, i) => {
        const zeige = () => {
            box.appendChild(zfEl('div', 'p7-zeile', zeile.replace('{NAME}', currentAgentName)));
            box.scrollTop = box.scrollHeight;
            if (langsam) playBeepBase(520, 0.03);
        };
        if (!langsam) { zeige(); return 0; }
        return setTimeout(zeige, 600 + i * 2400);
    });
}
function p7Einstecken() {
    const s = p7Stand();
    if (!s.anruf) {
        s.anruf = true;
        ensureAgentsInitialized();
        gameState.pendingRewards.platz7 = 1; // Betrag legt die Server-Funktion fest, einmal je Konto
        saveGameState();
        if (typeof window.logEreignis === 'function') window.logEreignis('Anruf an Platz 7 angenommen. Die Belohnung liegt im Sammel-System.');
        p7ZeigeAnruf(true);
        p7Zeilen.push(setTimeout(() => showInfoToast('Eine Belohnung liegt im Sammel-System.'), 600 + P7_ANRUF.length * 2400));
    }
    document.getElementById('platz7-schnur').style.display = 'none';
}
window.openPlatz7 = function() {
    if (!basisGeladen) return;
    const s = p7Stand();
    document.getElementById('platz7-schnur').style.display = s.anruf ? 'none' : 'block';
    document.getElementById('platz7-inhalt').textContent = '';
    if (s.anruf) p7ZeigeAnruf(false);
    document.getElementById('platz7-overlay').style.display = 'flex';
};
window.closePlatz7 = function() {
    p7Zeilen.forEach(clearTimeout);
    p7Zeilen = [];
    document.getElementById('platz7-overlay').style.display = 'none';
};
document.getElementById('platz7-schnur').onclick = p7Einstecken;

function p7Schrank() {
    const room = document.getElementById(window._roomAreaTargetId || 'room-area');
    if (!room || p7Stand().schloss < P7_SCHLOESSER || room.querySelector('.item-klappenschrank')) return;
    const item = zfEl('div', 'fixed-item item-klappenschrank');
    item.innerHTML = '<div class="p7-lampe"></div><div class="p7-buchsen">' + '<i></i>'.repeat(12) + '</div><div class="p7-schild">PLATZ 7</div>';
    if (!window._roomAreaTargetId || window._roomAreaTargetId === 'room-area') {
        item.classList.add('zf-klickbar');
        item.onclick = (ev) => { ev.stopPropagation(); playBeepBase(1200, 0.05); window.openPlatz7(); };
    }
    if (p7Stand().anruf) item.classList.add('p7-still');
    room.appendChild(item);
}

// --- Server und Lampe bekommen ihre neue Aufgabe ---
ZF_MOEBEL.server = ['.item-server', '', () => window.openTerminal()];
ZF_MOEBEL.lampe = ['.item-lampe', '', p7Lampe];

const p7Reload = window.reloadFurniture;
window.reloadFurniture = (type) => {
    p7Reload(type);
    if (type === 'ZENTRALE') p7Schrank();
};

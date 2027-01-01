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
// Ist der Schrank offen, hat jedes Konto seine eigene Folge - weitergeben bringt nichts.
function p7EigeneFolge() {
    if (window.istAdminKonto()) return P7_GRUSS; // die Spielleitung behält ihre
    const s = p7Stand();
    if (!s.eigen) { s.eigen = p7NeueFolge(10); saveGameState(); }
    return s.eigen;
}

// --- Die Lampe gibt die Folge aus ---
let p7Zeiten = [], p7Ton = null;
function p7LampeStopp() {
    p7Zeiten.forEach(clearTimeout);
    p7Zeiten = [];
    if (p7Ton) { p7Ton.ton.stop(); p7Ton.laut.disconnect(); p7Ton = null; }
    zfLampeBelegt = false;
    p7Dunkel(false);
}
function p7Dunkel(dunkel) {
    document.querySelectorAll('#room-area .item-lampe').forEach(el => el.classList.toggle('zf-dunkel', dunkel));
}
function p7Lampe() {
    if (!basisGeladen) return;
    const s = p7Stand();
    const offen = s.schloss >= P7_SCHLOESSER;
    if (!offen && !s.folge) { s.folge = p7NeueFolge(4 + s.schloss); saveGameState(); }
    const folge = offen ? p7EigeneFolge() : s.folge;
    p7LampeStopp();
    zfLampeBelegt = true;
    p7Dunkel(true);

    let ctx = null, laut = null;
    if (window.klickTonAktiv !== false) {
        try {
            ctx = window.holeKlang();
            const ton = ctx.createOscillator();
            laut = ctx.createGain();
            ton.frequency.value = 700; laut.gain.value = 0;
            ton.connect(laut); laut.connect(ctx.destination);
            ton.start();
            p7Ton = { ton, laut };
        } catch (e) { ctx = null; }
    }
    let t = P7_VORLAUF_MS;
    const um = (ms, was) => p7Zeiten.push(setTimeout(was, ms));
    folge.split('').forEach(bit => {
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
    } else if (s.schloss >= P7_SCHLOESSER && eingabe === p7EigeneFolge()) {
        p7Antwort();
    } else if (s.schloss >= P7_SCHLOESSER) {
        p7Male();
    } else {
        playBeepBase(110, 0.3);
        p7Male();
        p7Blitz('p7-falsch', 600);
    }
}
// Die Antwort auf die eigene Folge: die Leitung stört, dann NOCH NICHT JETZT, zuletzt ein grünes BALD.
let p7Stoerung = [];
function p7StoerungStopp() {
    p7Stoerung.forEach(clearTimeout);
    p7Stoerung = [];
    document.querySelector('#terminal-overlay .p7-terminal').classList.remove('p7-richtig', 'p7-stoerung', 'p7-nochnicht');
}
function p7Antwort() {
    const fenster = document.querySelector('#terminal-overlay .p7-terminal');
    const um = (ms, was) => p7Stoerung.push(setTimeout(was, ms));
    const zeige = text => { p7Meldung = text; p7Male(); };
    p7StoerungStopp();
    p7Gesperrt = true;
    fenster.classList.add('p7-stoerung');
    if (window.vibriere) window.vibriere([40, 30, 40, 30, 40, 60, 120]);
    const ZEICHEN = '01#%&/?<>=+*ABCDHNOT';
    for (let i = 0; i < 20; i++) um(i * 70, () => {
        // Zwischen dem Rauschen blitzen Bruchstücke der Antwort durch.
        zeige('NOCH NICHT JETZT'.split('').map((c, k) => Math.random() < i / 28 ? c : (k > 4 && Math.random() < 0.3 ? ' ' : ZEICHEN[Math.floor(Math.random() * ZEICHEN.length)])).join(''));
        if (i % 4 === 0) playBeepBase(90 + Math.random() * 500, 0.04);
    });
    um(1400, () => {
        fenster.classList.replace('p7-stoerung', 'p7-nochnicht');
        zeige('NOCH NICHT JETZT');
        playBeepBase(80, 0.35);
    });
    um(4400, () => {
        fenster.classList.replace('p7-nochnicht', 'p7-richtig');
        zeige('BALD');
        playBeepBase(880, 0.12);
    });
    um(7200, () => {
        p7StoerungStopp();
        p7Gesperrt = false;
        zeige('');
    });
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
window.openTerminal = function(nurStimme) { // nurStimme: über den zweiten Server geöffnet
    if (!basisGeladen) return;
    p7StoerungStopp();
    p7Eingabe = ''; p7Meldung = ''; p7Gesperrt = false;
    p7Male();
    stimmeTerminal(nurStimme);
    document.getElementById('terminal-overlay').style.display = 'flex';
};
window.closeTerminal = function() {
    p7StoerungStopp();
    stimmeAus();
    document.getElementById('terminal-overlay').style.display = 'none';
};
['1', '2', '3', '4', '5', '6', '7', '8', '9', '⌫', '0', '⏎'].forEach(z => {
    const taste = zfKnopf(z, '', () => p7Taste(z));
    taste.disabled = /[2-9]/.test(z); // tote Tasten: tippen lassen sich nur 0 und 1
    document.getElementById('terminal-tasten').appendChild(taste);
});

// --- Der Klappenschrank ---
let p7Zeilen = [];
function p7Schreibe(zeilen, langsam, danach) {
    const box = document.getElementById('platz7-inhalt');
    zeilen.forEach((zeile, i) => {
        const zeige = () => {
            const el = zfEl('div', 'p7-zeile', zeile.replace(/\{NAME\}/g, currentAgentName));
            box.appendChild(el);
            box.scrollTop = box.scrollHeight;
            if (langsam) playBeepBase(520, 0.03);
        };
        if (langsam) p7Zeilen.push(setTimeout(zeige, 600 + i * 2400));
        else zeige();
    });
    if (danach) p7Zeilen.push(setTimeout(danach, langsam ? 600 + zeilen.length * 2400 : 0));
}

// --- Das letzte Rätsel: Buchsenfeld, Morsetaste, Anruf ---
const P7_WOERTER = [7, 6, 7, 7, 3];
const P7_SATZ = 'FBYNATRWRZNAQMHUBREGOYRVORAJVE'; // ROT13, damit man sich beim Lesen nichts verrät
const P7_MORSE = { A: '.-', B: '-...', C: '-.-.', D: '-..', E: '.', F: '..-.', G: '--.', H: '....', I: '..', J: '.---', K: '-.-', L: '.-..', M: '--', N: '-.', O: '---', P: '.--.', Q: '--.-', R: '.-.', S: '...', T: '-', U: '..-', V: '...-', W: '.--', X: '-..-', Y: '-.--', Z: '--..', 0: '-----', 1: '.----', 2: '..---', 3: '...--', 4: '....-', 5: '.....', 6: '-....', 7: '--...', 8: '---..', 9: '----.' };
const P7_STRICH_AB_MS = 300;
const P7_ENDE = [
    '…jemand nimmt ab.',
    '„Hallo? Wer spricht da?“',
    'Du kennst die Stimme nicht.',
    'Du hörst dich sagen: „Leitung steht.“',
    '„Nicht auflegen. Ich habe nur diese eine Minute.“',
    'Und du weißt jedes Wort, das noch kommt.',
    '{NAME} spricht. {NAME} hört zu.',
    'Solange jemand zuhört, bleiben wir.'
];
let p7Platz = -1, p7Band = '', p7Seit = 0, p7Summer = null, p7Sichern = 0, p7Blinker = [];

const p7Rot = t => t.replace(/[A-Z]/g, c => String.fromCharCode((c.charCodeAt(0) - 52) % 26 + 65));
function p7Ziel() { // der eigene Name in Morsezeichen, ohne Pausen
    const name = currentAgentName.toUpperCase().replace(/Ä/g, 'AE').replace(/Ö/g, 'OE').replace(/Ü/g, 'UE').replace(/ß/g, 'SS');
    return name.split('').map(c => P7_MORSE[c] || '').join('') || P7_MORSE.W + P7_MORSE.I + P7_MORSE.R;
}
function p7Merken() {
    clearTimeout(p7Sichern);
    p7Sichern = setTimeout(() => { p7Sichern = 0; saveGameState(); }, 3000);
}

function p7Raetsel() {
    const box = document.getElementById('platz7-raetsel'), s = p7Stand();
    box.textContent = '';
    if (!s.anruf || s.ende) return;
    if (s.offen) { p7Morsepult(box); return; }

    const feld = (s.feld || '').padEnd(30, ' ');
    const tafel = zfEl('div', 'p7-tafel');
    let nr = 0;
    P7_WOERTER.forEach(laenge => {
        const wort = zfEl('div', 'p7-wort');
        for (let i = 0; i < laenge; i++, nr++) {
            const k = nr;
            wort.appendChild(zfKnopf(feld[k].trim(), 'p7-steck' + (k === p7Platz ? ' an' : ''), () => { p7Platz = k === p7Platz ? -1 : k; p7Raetsel(); }));
        }
        tafel.appendChild(wort);
    });
    box.appendChild(tafel);
    if (p7Platz < 0) return;
    const tasten = zfEl('div', 'p7-abc');
    'ABCDEFGHIJKLMNOPQRSTUVWXYZ⌫'.split('').forEach(c => tasten.appendChild(zfKnopf(c, '', () => p7Stecke(c))));
    box.appendChild(tasten);
    tasten.scrollIntoView({ block: 'nearest' });
}
function p7Stecke(c) {
    const s = p7Stand(), feld = (s.feld || '').padEnd(30, ' ').split('');
    if (s.offen || p7Platz < 0) return;
    if (c === '⌫') {
        if (feld[p7Platz] === ' ' && p7Platz > 0) p7Platz--;
        feld[p7Platz] = ' ';
        playBeepBase(500, 0.04);
    } else {
        feld[p7Platz] = c;
        if (p7Platz < 29) p7Platz++;
        playBeepBase(900, 0.04);
    }
    s.feld = feld.join('');
    if (s.feld === p7Rot(P7_SATZ)) { p7Oeffnen(); return; }
    p7Merken();
    p7Raetsel();
}
function p7Oeffnen() {
    const s = p7Stand();
    s.offen = true;
    p7Platz = -1; p7Band = '';
    saveGameState();
    [140, 180, 240].forEach((f, i) => setTimeout(() => playBeepBase(f, 0.15), i * 220));
    if (window.vibriere) window.vibriere([60, 80, 60, 80, 200]);
    if (typeof window.logEreignis === 'function') window.logEreignis('An Platz 7 brennt wieder ein Lämpchen.');
    p7SchrankNeu();
    p7Raetsel();
    p7Zeilen.push(setTimeout(p7Frage, 1200));
}

function p7FrageStopp() {
    p7Blinker.forEach(clearTimeout);
    p7Blinker = [];
    p7Summton(false);
}
function p7Summton(an) {
    if (p7Summer) { p7Summer.ton.stop(); p7Summer.laut.disconnect(); p7Summer = null; }
    if (!an || window.klickTonAktiv === false) return;
    try {
        const ctx = window.holeKlang(), ton = ctx.createOscillator(), laut = ctx.createGain();
        ton.frequency.value = 700; laut.gain.value = 0.05;
        ton.connect(laut); laut.connect(ctx.destination);
        ton.start();
        p7Summer = { ton, laut };
    } catch (e) { /* ohne Ton geht es auch */ }
}
function p7Frage() { // das Lämpchen stellt seine Frage
    const lampe = document.querySelector('#platz7-raetsel .p7-frage');
    if (!lampe) return;
    p7FrageStopp();
    let t = 300;
    'WER'.split('').forEach(buchstabe => {
        P7_MORSE[buchstabe].split('').forEach(zeichen => {
            const dauer = zeichen === '-' ? P7_LANG_MS : P7_KURZ_MS;
            p7Blinker.push(setTimeout(() => { lampe.classList.add('an'); p7Summton(true); }, t));
            p7Blinker.push(setTimeout(() => { lampe.classList.remove('an'); p7Summton(false); }, t + dauer));
            t += dauer + P7_PAUSE_MS;
        });
        t += 800;
    });
}
function p7Morsepult(box) {
    const lampe = zfKnopf('', 'p7-frage', p7Frage);
    const band = zfEl('div', 'p7-band', p7Band.slice(-24));
    const taste = zfKnopf('', 'p7-morsetaste', null);
    taste.oncontextmenu = ev => ev.preventDefault();
    taste.onpointerdown = ev => {
        ev.preventDefault();
        p7FrageStopp();
        lampe.classList.remove('an');
        try { taste.setPointerCapture(ev.pointerId); } catch (e) { /* ältere Geräte */ }
        p7Seit = performance.now();
        p7Summton(true);
    };
    taste.onpointerup = () => {
        if (!p7Seit) return;
        const dauer = performance.now() - p7Seit;
        p7Seit = 0;
        p7Summton(false);
        p7Band = (p7Band + (dauer < P7_STRICH_AB_MS ? '.' : '-')).slice(-200);
        band.textContent = p7Band.slice(-24);
        if (p7Band.endsWith(p7Ziel())) p7Anrufen();
    };
    taste.onpointercancel = () => { p7Seit = 0; p7Summton(false); };
    box.append(lampe, band, taste);
}
function p7Anrufen() {
    const s = p7Stand();
    if (s.ende) return;
    s.ende = true;
    p7Band = '';
    ensureAgentsInitialized();
    gameState.pendingRewards.platz7Ende = 1; // Betrag legt die Server-Funktion fest, einmal je Konto
    saveGameState();
    if (window.vibriere) window.vibriere([200, 150, 200]);
    if (typeof window.logEreignis === 'function') window.logEreignis('Du hast den Anruf an Platz 7 selbst geführt.');
    p7SchrankNeu();
    p7Raetsel();
    document.getElementById('platz7-inhalt').textContent = '';
    p7Schreibe(P7_ENDE, true, () => showInfoToast('Eine Belohnung liegt im Sammel-System.'));
}
function p7Einstecken(sofort) { // sofort: die eigene Stimme liest vor (stimme.js)
    const s = p7Stand();
    if (!s.anruf) {
        s.anruf = true;
        ensureAgentsInitialized();
        gameState.pendingRewards.platz7 = 1; // Betrag legt die Server-Funktion fest, einmal je Konto
        saveGameState();
        if (typeof window.logEreignis === 'function') window.logEreignis('Anruf an Platz 7 angenommen. Die Belohnung liegt im Sammel-System.');
        if (sofort) p7Schreibe(P7_ANRUF, false);
        else p7Schreibe(P7_ANRUF, true, () => { showInfoToast('Eine Belohnung liegt im Sammel-System.'); p7Raetsel(); });
        stimmeMarkiere();
    }
    document.getElementById('platz7-schnur').style.display = 'none';
}
window.openPlatz7 = function() {
    if (!basisGeladen) return;
    const s = p7Stand();
    window.holeKlang(); // noch im Antippen wecken, falls gleich die Stimme kommt
    document.getElementById('platz7-laut').style.display = 'none';
    document.getElementById('platz7-mikro').style.display = 'none';
    document.getElementById('platz7-schnur').style.display = s.anruf ? 'none' : 'block';
    document.getElementById('platz7-inhalt').textContent = '';
    p7Platz = -1;
    if (s.anruf) p7Schreibe(s.ende ? P7_ANRUF.concat('— — —', P7_ENDE) : P7_ANRUF, false);
    stimmeLaden().then(() => { stimmeMarkiere(); stimmeErstesMal(); });
    p7Raetsel();
    document.getElementById('platz7-overlay').style.display = 'flex';
    if (!s.ende) document.getElementById('platz7-inhalt').scrollTop = 0;
    if (s.offen && !s.ende) p7Zeilen.push(setTimeout(p7Frage, 600));
};
window.closePlatz7 = function() {
    p7Zeilen.forEach(clearTimeout);
    p7Zeilen = [];
    p7FrageStopp();
    stimmeStumm();
    p7Seit = 0;
    if (p7Sichern) { clearTimeout(p7Sichern); p7Sichern = 0; saveGameState(); }
    document.getElementById('platz7-overlay').style.display = 'none';
};
document.getElementById('platz7-schnur').onclick = () => p7Einstecken();

function p7LevelVormerken() { // einmalig, auch für Schränke, die schon vorher offen waren
    const s = p7Stand();
    if (!basisGeladen || s.level) return;
    s.level = true;
    ensureAgentsInitialized();
    gameState.pendingRewards.platz7Level = 1;
    saveGameState();
    showInfoToast('Eine Belohnung liegt im Sammel-System.');
}
function p7Schrank() {
    const room = document.getElementById(window._roomAreaTargetId || 'room-area');
    if (!room || p7Stand().schloss < P7_SCHLOESSER) return;
    p7LevelVormerken();
    if (room.querySelector('.item-klappenschrank')) return;
    const item = zfEl('div', 'fixed-item item-klappenschrank');
    item.innerHTML = '<div class="p7-lampe"></div><div class="p7-buchsen">' + '<i></i>'.repeat(12) + '</div><div class="p7-schild">PLATZ 7</div>';
    if (!window._roomAreaTargetId || window._roomAreaTargetId === 'room-area') {
        item.classList.add('zf-klickbar');
        item.onclick = (ev) => { ev.stopPropagation(); playBeepBase(1200, 0.05); window.openPlatz7(); };
    }
    const s = p7Stand();
    if (s.ende) {
        item.classList.add('p7-fertig');
        item.querySelector('.p7-schild').textContent = currentAgentName.toUpperCase();
    } else if (s.anruf && !s.offen) item.classList.add('p7-still');
    room.appendChild(item);
}
function p7SchrankNeu() {
    const alt = document.querySelector('#room-area .item-klappenschrank');
    if (alt) { alt.remove(); p7Schrank(); }
}

// --- Server und Lampe bekommen ihre neue Aufgabe ---
ZF_MOEBEL.server = ['.item-server', '', el => window.openTerminal(el.classList.contains('item-server-stimme'))];
ZF_MOEBEL.lampe = ['.item-lampe', '', p7Lampe];

const p7Reload = window.reloadFurniture;
window.reloadFurniture = (type) => {
    p7Reload(type);
    if (type === 'ZENTRALE') p7Schrank();
};

// Ab und zu glimmt eine der zwölf Buchsen auf, nie zweimal dieselbe hintereinander. Reine Zierde.
let p7Glimmer = 0;
(function p7Glimmen() {
    setTimeout(() => {
        p7Glimmer = (p7Glimmer + 1 + Math.floor(Math.random() * 11)) % 12;
        document.querySelectorAll('.item-klappenschrank .p7-buchsen i:nth-child(' + (p7Glimmer + 1) + ')').forEach(el => {
            el.classList.add('an');
            setTimeout(() => el.classList.remove('an'), 1400);
        });
        p7Glimmen();
    }, 2000 + Math.random() * 2500);
})();

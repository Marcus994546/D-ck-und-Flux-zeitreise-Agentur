// === SERVER-HUB: CODE-KNACKER, CHRONIK-SPEICHER UND DER ROTE SCHALTER ===
// Einmal am Tag fängt das Holo-Terminal eine verschlüsselte Nachricht aus der Zukunft ab. Wer den
// Code knackt, liest den nächsten Teil der Geschichte "Der rote Schalter". Läuft nach base-app.js
// und nutzt dessen Spielstand (gameState.codeknacker, Beute in gameState.pendingRewards.code).

const CK_KAPITEL = [
    { titel: 'Kapitel 1: Die Warnung', bis: 7 },
    { titel: 'Kapitel 2: Die leere Agentur', bis: 15 },
    { titel: 'Kapitel 3: Der Versprecher', bis: 23 },
    { titel: 'Kapitel 4: Der Absender', bis: 30 }
];

const CK_STORY = [
    // Kapitel 1
    'Hier ist Flux, Jahr 2187. Drück den roten Schalter NICHT. Mehr passt nicht in diese Übertragung.',
    'Du hast den Code geknackt. Also steht die Leitung. Ein Paket pro Tag, mehr gibt die Energie hier nicht her.',
    'Du fragst dich, welcher Schalter. Ein roter. Du hast ihn noch nicht. Das ist die gute Nachricht.',
    'Du hast in deiner Basis nachgesehen, ob es den Schalter schon gibt. Stimmt\'s? Lass es. Er findet dich früh genug.',
    'Pass auf deine Leute auf. Manche Räume geben nicht zurück, was man hineinschickt.',
    'Die Zeitrisse bei euch sind kein Zufall. Jeder davon ist eine Stelle, an der jemand von hier aus anklopft.',
    'An dem Tag, an dem der Schalter gedrückt wurde, ist Dück verschwunden.',
    // Kapitel 2
    'Du willst wissen, wie es hier aussieht. Still. Die Lampen brennen noch, niemand hat sie ausgeschaltet.',
    '2187 steht die Agentur noch. Die Aufzüge fahren. Niemand steigt aus.',
    'In den Quartieren sind alle Betten gemacht. Seit Jahren hat keines mehr eine Falte bekommen.',
    'Ich habe überlegt, Dück hinterherzureisen. Aber jemand muss die Leitung halten.',
    'Im Artefakt-Archiv liegt eine verrostete Taschenuhr von 1887. Sie geht noch. Ich weiß nicht, wer sie aufzieht.',
    'Ich habe Dücks Notizen gefunden. Rechnungen, Skizzen, ein Aufzug mit zwei Plätzen und immer wieder "Tunnel IV".',
    'In Dücks Notizen steht auf jeder Seite derselbe Name: {NAME}.',
    'Dück wusste, dass es passieren würde. Auf der letzten Seite steht: "Nicht verhindern." Ich will es trotzdem verhindern.',
    // Kapitel 3
    'Heute reicht die Energie nur für wenig: Du machst das gut. Ich erinnere mich an jeden einzelnen deiner Tage.',
    'Als ich damals in der Oszillations-Kammer stand, habe ich die Leitung zum ersten Mal gehört. Ein Summen, fünfzehn Stunden lang.',
    'Vergiss, was ich gestern geschrieben habe. Die Übertragung war gestört.',
    'Frag mich nicht, woher ich weiß, dass in deinem Aufzug zwei Platz haben. Noch nicht.',
    'Mir rutschen Dinge heraus, die Flux nie gesehen hat. Ich weiß. Gib mir noch ein paar Pakete.',
    'Flux ist Dück vor langer Zeit hinterhergereist. Zurückgekommen ist nur die Funk-Kennung. Die liegt neben mir.',
    'Morgen sage ich dir, wer ich bin. Wenn du danach nicht mehr mitmachst, verstehe ich das.',
    'Ich bin nicht Flux. Unter meinem Namen hättest du mir nicht geglaubt.',
    // Kapitel 4
    'Ich bin Agent #1. Dein erster.',
    'Seit damals bin ich durch jeden Raum gegangen, in den ich durfte. Ich kenne das Geräusch jeder Tür.',
    'Weißt du jetzt, warum ich nie in den Verteiler oder den Kondensator durfte? Einer muss übrig bleiben, um dir zu schreiben.',
    'Ich habe sehr lange Energie gespart, um dir das alles zu schicken. Viel ist nicht mehr da.',
    'Ich habe versucht, Dück zu retten. Jedes Mal, wenn niemand den Schalter gedrückt hat, war am Morgen alles weg. Keine Räume, keine Leute, kein du.',
    'Dück ist nicht einfach verschwunden. Die Taschenuhr. 1887. Tunnel IV. Dort ist Dück angekommen und hat angefangen, alles aufzubauen.',
    'Und jetzt drück ihn. Ohne den Schalter verschwindet Dück nicht, niemand sucht nach Dück, und die Agentur wird nie gegründet. Wir sehen uns 2187.'
];

// Nach dem Ende der Geschichte geht es mit kurzen Funksprüchen weiter.
const CK_NACHKLANG = [
    'Hier ist alles ruhig. Die Aufzüge haben wieder Fahrgäste. Gruß, #1.',
    'Heute hat jemand in den Quartieren ein Bett zerwühlt. Ich habe mich noch nie so gefreut. #1',
    'Die Taschenuhr geht jetzt drei Minuten vor. Ich glaube, Dück lässt grüßen. #1',
    'Kurzer Funkspruch: Bei euch knackt jemand sehr zuverlässig Codes. #1',
    'Flux-Kennung heute kurz aufgeleuchtet. Vielleicht nur ein Echo. Vielleicht nicht. #1',
    'Ich habe die Leitung geputzt. Falls die Nachricht glänzt, liegt es daran. #1'
];

const CK_EPILOG = 'Klick.\n\nIrgendwo im Jahr 1887 klappt jemand eine neue Taschenuhr auf, nimmt einen Bleistift und zeichnet: eine Zentrale, darunter Räume, daneben einen Aufzug mit zwei Plätzen.\n\nGanz unten auf die Seite kommt ein Name: {NAME}.\n\nDie Leitung bleibt offen.\n— Agent #1';

const CK_ZEICHEN = [
    { farbe: '#ffd400', form: '<path d="M13 2 4 14h6l-1 8 9-12h-6z"/>' },
    { farbe: '#00e5ff', form: '<path d="M12 2l8 10-8 10-8-10z"/>' },
    { farbe: '#c060ff', form: '<path d="M12 2c1 6 4 9 10 10-6 1-9 4-10 10-1-6-4-9-10-10 6-1 9-4 10-10z"/>' },
    { farbe: '#00ff88', form: '<path d="M12 2l8.7 5v10L12 22l-8.7-5V7z" fill="none" stroke-width="2.4"/><circle cx="12" cy="12" r="3.6"/>' },
    { farbe: '#ff9030', form: '<path d="M5 2h14l-7 10 7 10H5l7-10z"/>' },
    { farbe: '#ff5080', form: '<circle cx="6.5" cy="17.5" r="4" fill="none" stroke-width="2.4"/><circle cx="17.5" cy="6.5" r="4" fill="none" stroke-width="2.4"/><path d="M9.5 14.5l5-5" stroke-width="2.4"/>' }
];

let ckEingabe = [];

function ckSymbol(i) {
    const z = CK_ZEICHEN[i];
    return '<svg viewBox="0 0 24 24" width="100%" height="100%" fill="' + z.farbe + '" stroke="' + z.farbe + '">' + z.form + '</svg>';
}
function ckLevel() {
    const r = gameState.baseData.find(r => r.type === 'SERVER-HUB');
    return r ? (r.lvl || 1) : 0;
}
function ckWerte(lvl) {
    return { versuche: lvl >= 10 ? 7 : lvl >= 5 ? 6 : 5, credits: 100 + 100 * lvl, mz: lvl >= 5 ? 1 : 0, cz: lvl >= 10 ? 1 : 0 };
}
function ckText(lvl) {
    const w = ckWerte(lvl);
    return w.versuche + ' Versuche, ' + w.credits + ' Credits' + (w.mz ? ' + 1 Materiezelle' : '') + (w.cz ? ' + 1 Chronos-Zelle' : '');
}
function ckStand() {
    const s = gameState.codeknacker || (gameState.codeknacker = {});
    if (typeof s.geloest !== 'number') s.geloest = 0;
    if (!Array.isArray(s.versuche)) s.versuche = [];
    return s;
}
function ckNachricht(nr) { // nr ab 0
    const text = nr < CK_STORY.length ? CK_STORY[nr] : CK_NACHKLANG[(nr - CK_STORY.length) % CK_NACHKLANG.length];
    return text.replace(/\{NAME\}/g, currentAgentName);
}
function ckHatNeue() {
    const s = ckStand();
    return s.tag !== rissHeute() || s.status === 'offen';
}
// Legt einmal pro Tag (deutsche Zeit) einen neuen Code an.
function ckNeuerTag() {
    const s = ckStand();
    if (s.tag === rissHeute() && s.code) return;
    const zeichen = [0, 1, 2, 3, 4, 5];
    let code = '';
    for (let i = 0; i < 4; i++) code += zeichen.splice(Math.floor(Math.random() * zeichen.length), 1)[0];
    s.tag = rissHeute();
    s.code = code;
    s.versuche = [];
    s.status = 'offen';
    saveGameState();
}
function ckBewerte(code, tipp) {
    let treffer = 0, fast = 0;
    for (let i = 0; i < 4; i++) {
        if (tipp[i] === code[i]) treffer++;
        else if (code.includes(tipp[i])) fast++;
    }
    return { treffer, fast };
}

function ckEl(tag, klasse, text) {
    const el = document.createElement(tag);
    if (klasse) el.className = klasse;
    if (text !== undefined) el.textContent = text;
    return el;
}
function ckReihe(zeichen) {
    const reihe = ckEl('div', 'ck-reihe');
    for (let i = 0; i < 4; i++) {
        const feld = ckEl('span', 'ck-feld');
        if (zeichen[i] !== undefined) feld.innerHTML = ckSymbol(Number(zeichen[i]));
        reihe.appendChild(feld);
    }
    return reihe;
}
function ckKnopf(text, klasse, klick) {
    const b = ckEl('button', klasse, text);
    b.type = 'button';
    b.onclick = klick;
    return b;
}

// --- Holo-Terminal: der Code-Knacker ---
function renderCodeKnacker() {
    const box = document.getElementById('code-inhalt');
    const s = ckStand(), w = ckWerte(ckLevel() || 1);
    const nr = s.status === 'geknackt' ? s.geloest - 1 : s.geloest;
    box.textContent = '';
    box.appendChild(ckEl('div', 'ck-kopf', (nr < CK_STORY.length ? 'Nachricht ' + (nr + 1) + ' von ' + CK_STORY.length : 'Funkspruch') + ' · aus dem Jahr 2187'));

    const text = ckEl('div', 'ck-text' + (s.status === 'geknackt' ? ' ck-klar' : ''),
        s.status === 'geknackt' ? ckNachricht(nr) : ckNachricht(nr).replace(/[^\s]/g, (c, i) => '▓▒░▒'[(i * 7 + 3) % 4]));
    box.appendChild(text);

    s.versuche.forEach(v => {
        const zeile = ckEl('div', 'ck-versuch');
        zeile.appendChild(ckReihe(v.z));
        zeile.appendChild(ckEl('span', 'ck-wertung', 'Treffer ' + v.t + ' · fast ' + v.f));
        box.appendChild(zeile);
    });

    if (s.status === 'geknackt') {
        box.appendChild(ckEl('div', 'ck-info ck-gut', 'Geknackt! Die Belohnung liegt im Sammel-System. Morgen kommt die nächste Nachricht.'));
        return;
    }
    if (s.status === 'verloren') {
        const loesung = ckEl('div', 'ck-versuch');
        loesung.appendChild(ckReihe(s.code));
        loesung.appendChild(ckEl('span', 'ck-wertung', 'war der Code'));
        box.appendChild(loesung);
        box.appendChild(ckEl('div', 'ck-info ck-schlecht', 'Signal verloren. Morgen kommt dieselbe Nachricht mit neuem Code.'));
        return;
    }

    const rest = w.versuche - s.versuche.length;
    box.appendChild(ckEl('div', 'ck-info', 'Treffer = richtiges Zeichen am richtigen Platz. Fast = richtiges Zeichen, falscher Platz. Kein Zeichen kommt doppelt vor. Noch ' + rest + (rest === 1 ? ' Versuch.' : ' Versuche.')));
    const eingabe = ckReihe(ckEingabe);
    eingabe.classList.add('ck-eingabe');
    box.appendChild(eingabe);

    const tasten = ckEl('div', 'ck-tasten');
    CK_ZEICHEN.forEach((z, i) => {
        const taste = ckKnopf('', 'ck-taste', () => {
            if (ckEingabe.length >= 4 || ckEingabe.includes(i)) return;
            ckEingabe.push(i);
            playBeepBase(900 + i * 80, 0.04);
            renderCodeKnacker();
        });
        taste.innerHTML = ckSymbol(i);
        taste.disabled = ckEingabe.includes(i);
        tasten.appendChild(taste);
    });
    box.appendChild(tasten);

    const aktionen = ckEl('div', 'ck-aktionen');
    aktionen.appendChild(ckKnopf('⌫ ZURÜCK', 'btn-back', () => { ckEingabe.pop(); renderCodeKnacker(); }));
    const pruefen = ckKnopf('PRÜFEN', 'btn-back ck-pruefen', pruefeCode);
    pruefen.disabled = ckEingabe.length < 4;
    aktionen.appendChild(pruefen);
    box.appendChild(aktionen);
}

function pruefeCode() {
    const s = ckStand(), tagVorher = s.tag;
    ckNeuerTag(); // falls inzwischen Mitternacht war: neuer Code, Eingabe verwerfen
    if (s.tag !== tagVorher) ckEingabe = [];
    if (s.status !== 'offen' || ckEingabe.length < 4) { renderCodeKnacker(); return; }
    const tipp = ckEingabe.join('');
    const { treffer, fast } = ckBewerte(s.code, tipp);
    s.versuche.push({ z: tipp, t: treffer, f: fast });
    ckEingabe = [];
    const w = ckWerte(ckLevel() || 1);
    if (treffer === 4) {
        s.status = 'geknackt';
        s.geloest++;
        ensureAgentsInitialized();
        const beute = gameState.pendingRewards.code;
        beute.credits += w.credits;
        beute.materiezellen += w.mz;
        beute.chronoszellen += w.cz;
        playBeepBase(1600, 0.15);
        if (typeof window.logEreignis === 'function') window.logEreignis('Code geknackt: Nachricht ' + s.geloest + ' entschlüsselt, +' + w.credits + ' Credits (liegt im Sammel-System).');
    } else if (s.versuche.length >= w.versuche) {
        s.status = 'verloren';
        playBeepBase(300, 0.2);
    }
    saveGameState();
    renderCodeKnacker();
    ckMarkiere();
    if (s.status === 'geknackt' && s.geloest === CK_STORY.length) showInfoToast('Im Server-Hub ist ein roter Schalter aufgetaucht.');
    if (s.status === 'geknackt') ckZeigeSchalter();
}

window.openCodeKnacker = function() {
    if (!basisGeladen) return;
    ckNeuerTag();
    ckEingabe = [];
    renderCodeKnacker();
    document.getElementById('code-overlay').style.display = 'flex';
};
window.closeCodeKnacker = function() { document.getElementById('code-overlay').style.display = 'none'; };

// --- Chronik-Speicher: alle freigeschalteten Nachrichten nachlesen ---
window.openChronik = function() {
    if (!basisGeladen) return;
    const box = document.getElementById('chronik-inhalt'), s = ckStand();
    box.textContent = '';
    let von = 0;
    CK_KAPITEL.forEach(k => {
        // Die Überschrift eines Kapitels erscheint erst, wenn man es erreicht hat.
        box.appendChild(ckEl('div', 'ck-kapitel', s.geloest > von ? k.titel : 'Kapitel ' + (CK_KAPITEL.indexOf(k) + 1) + ': ???'));
        for (let i = von; i < k.bis; i++) {
            const offen = i < s.geloest;
            box.appendChild(ckEl('div', 'ck-eintrag' + (offen ? '' : ' ck-zu'), (i + 1) + '. ' + (offen ? ckNachricht(i) : '▓▓▓ verschlüsselt')));
        }
        von = k.bis;
    });
    if (s.schalter) {
        box.appendChild(ckEl('div', 'ck-kapitel', 'Epilog'));
        box.appendChild(ckEl('div', 'ck-eintrag', CK_EPILOG.replace('{NAME}', currentAgentName)));
    }
    document.getElementById('chronik-overlay').style.display = 'flex';
};
window.closeChronik = function() { document.getElementById('chronik-overlay').style.display = 'none'; };

// --- Der rote Schalter: erscheint nach der letzten Nachricht ---
function renderSchalter() {
    const box = document.getElementById('schalter-inhalt'), s = ckStand();
    box.textContent = '';
    if (s.schalter) {
        box.appendChild(ckEl('div', 'ck-text ck-klar', CK_EPILOG.replace('{NAME}', currentAgentName)));
        return;
    }
    box.appendChild(ckEl('div', 'ck-text ck-klar', '"Und jetzt drück ihn."'));
    box.appendChild(ckKnopf('', 'ck-grosser-schalter', () => {
        if (s.schalter) return;
        s.schalter = true;
        ensureAgentsInitialized();
        gameState.pendingRewards.finale = 1; // Betrag legt die Server-Funktion fest, einmal je Konto
        saveGameState();
        playBeepBase(200, 0.6);
        if (typeof window.logEreignis === 'function') window.logEreignis('Der rote Schalter wurde gedrückt. Die Abschlussbelohnung liegt im Sammel-System.');
        renderSchalter();
        showInfoToast('Abschlussbelohnung liegt im Sammel-System.');
    }));
}
window.openSchalter = function() {
    if (!basisGeladen) return;
    renderSchalter();
    document.getElementById('schalter-overlay').style.display = 'flex';
};
window.closeSchalter = function() { document.getElementById('schalter-overlay').style.display = 'none'; };

// --- Geräte im Raum ---
const CK_DETAIL = () => !window._roomAreaTargetId || window._roomAreaTargetId === 'room-area';
function ckKlickbar(item, titel, aktion) {
    if (!CK_DETAIL()) return;
    item.style.cursor = 'pointer';
    item.title = titel;
    item.onclick = (ev) => { ev.stopPropagation(); playBeepBase(1200, 0.05); aktion(); };
}
// Blinkendes Briefsymbol am Terminal, solange die Nachricht des Tages offen ist.
function ckMarkiere() {
    const neu = ckHatNeue();
    document.querySelectorAll('.item-hub-terminal').forEach(el => el.classList.toggle('ck-neu', neu));
}
function ckZeigeSchalter() {
    const room = document.getElementById(window._roomAreaTargetId || 'room-area');
    if (!room || ckStand().geloest < CK_STORY.length || room.querySelector('.item-roter-schalter')) return;
    if (CK_DETAIL() && document.getElementById('room-title-detail').innerText !== 'SERVER-HUB') return;
    const item = ckEl('div', 'fixed-item item-roter-schalter');
    item.innerHTML = '<div class="rsw-knopf"></div><div class="rsw-kasten"></div>';
    ckKlickbar(item, 'Der rote Schalter', window.openSchalter);
    room.appendChild(item);
}

if (inventory.hub_chronik === undefined) inventory.hub_chronik = 0;

const ckSpawn = window.spawnFurniture;
window.spawnFurniture = (type, count) => {
    ckSpawn(type, count);
    const room = document.getElementById(window._roomAreaTargetId || 'room-area');
    if (!room) return;
    if (type === 'hub_terminal') {
        const terminal = room.querySelector('.item-hub-terminal');
        if (!terminal) return;
        terminal.classList.toggle('ck-neu', ckHatNeue());
        ckKlickbar(terminal, 'Code-Knacker', window.openCodeKnacker);
        const holo = terminal.querySelector('.terminal-holo-display');
        if (holo && CK_DETAIL()) holo.style.pointerEvents = 'auto';
    } else if (type === 'hub_chronik') {
        const item = ckEl('div', 'fixed-item item-hub-chronik');
        item.innerHTML = '<div class="chr-kristall"></div><div class="chr-scheibe"></div><div class="chr-scheibe"></div><div class="chr-sockel"></div>';
        ckKlickbar(item, 'Chronik-Speicher', window.openChronik);
        room.appendChild(item);
    }
};

const ckReload = window.reloadFurniture;
window.reloadFurniture = (type) => {
    ckReload(type);
    if (type !== 'SERVER-HUB') return;
    if (inventory.hub_chronik > 0) window.spawnFurniture('hub_chronik', 1);
    ckZeigeSchalter();
};

// Die Kauf-Funktion für die übrigen Server-Hub-Geräte ändert nur die Anzeige, deshalb bucht der
// Chronik-Speicher hier selbst ab.
const ckKauf = window.buyFurniture;
window.buyFurniture = (type, cost) => {
    if (type !== 'hub_chronik') return ckKauf(type, cost);
    if ((parseInt(inventory.hub_chronik) || 0) >= 1) return;
    if (!basisGeladen || gameState.credits < cost) { showCustomAlert('System: Credits unzureichend.'); return; }
    gameState.credits -= cost;
    inventory.hub_chronik = 1;
    updateUI();
    saveGameState();
    window.updateAusbauButtons();
    window.spawnFurniture('hub_chronik', 1);
};

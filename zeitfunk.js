// === ZENTRALE: ZEITFUNK ===
// Bedient wird er über die Möbel der Zentrale: Smart-Schreibtisch = Empfänger, Server = Funkbuch
// (je Server ein Speicherplatz mehr), Holo-Kartograph = Funkbuch nach Herkunftsjahr geordnet,
// Neon-Deckenpanel = blinkt, wenn etwas wartet. Läuft nach base-app.js und nutzt dessen
// Spielstand (gameState.zeitfunk, Beute in gameState.pendingRewards.funk).

const ZF_ABSTAND_MS = 4 * 3600000;
const ZF_START_SIGNALE = 3;
const ZF_REIHE_MULT = 37, ZF_REIHE_START = 34; // Reihenfolge des Eintreffens (teilerfremd zur Anzahl)

// [Herkunftsjahr, Absender, Text] - nach Jahr geordnet. Reihenfolge und Anfänge NICHT ändern.
const ZF_SIGNALE = [
    [-11800, 'Unbekannt', 'Das Feuer ist fast aus. Jemand hat uns gesagt, wir sollen trotzdem weiterzählen.'],
    [-2560, 'Ein Steinmetz', 'Unter dem dritten Stein liegt nichts. Noch nicht.'],
    [-1300, 'Tempelschreiber', 'Wer diese Zeichen liest, möge sie nicht laut aussprechen.'],
    [-480, 'Ein Bote', 'Am Morgen waren Spuren im Sand. Sie führten nur in eine Richtung: zurück.'],
    [-44, 'Unbekannt', 'Ruhig bleiben. Der Apparat summt nur, wenn jemand zuhört.'],
    [79, 'Ein Händler', 'Staub überall. Sag deinen Leuten, sie sollen früher aufbrechen.'],
    [410, 'Die Vermittlung', 'Teilnehmer nicht erreichbar. Bitte versuchen Sie es vor Ihrem letzten Anruf noch einmal.'],
    [802, 'Ein Türmer', 'Sieben Glocken haben geschlagen. Im Turm hängen sechs.'],
    [1066, 'Ein Chronist', 'Chronist hier. Ich habe das Ende der Schlacht aufgeschrieben, bevor sie begann. Verzeiht.'],
    [1350, 'Ein Mönch', 'Hört ihr das auch? Das Kloster ist abgebrannt, aber die Kerzen brennen weiter.'],
    [1492, 'Schiffslogbuch', 'Osten ist heute dort, wo gestern Westen war. Der Kompass lacht mich aus.'],
    [1600, 'Ein Schmied', 'Niemand hat die Klinge geschliffen. Sie ist trotzdem schärfer als gestern.'],
    [1715, 'Schiffslogbuch', 'Ebbe. Wir haben eine Münze gefunden, auf der das Jahr noch nicht stimmt.'],
    [1740, 'Ein Bauer', 'Im Himmel stand eine zweite Sonne. Ein Mann darunter hat gewinkt.'],
    [1790, 'Ein Nachtwächter', 'Notiere: Die Standuhr schlägt dreizehnmal, sobald du wegsiehst.'],
    [1843, 'Eine Mathematikerin', 'Meine Rechenmaschine druckt eine Zeile, die ich nie eingegeben habe. Sie grüßt jemanden namens {NAME}.'],
    [1863, 'Ein Erfinder', 'Auf meinem Dampfautomaten klebt ein Zettel in meiner Handschrift: Nicht erschrecken.'],
    [1876, 'Die Vermittlung', 'Leitung steht. Ich höre Sie schlecht. Oder sehr früh.'],
    [1889, 'Ein Uhrmacher', 'Heute lief ein Zahnrad rückwärts, und zum ersten Mal ging alles auf.'],
    [1903, 'Eine Reporterin', 'Ich habe Menschen fliegen sehen. Der Junge neben mir sagte: schon wieder.'],
    [1912, 'Ein Funker', 'Eisberg voraus, sagt der Empfänger. Wir sind in der Wüste.'],
    [1921, 'Ein Medium', 'Ruf nicht zurück. Die Feder schreibt sonst weiter und hört nicht mehr auf.'],
    [1928, 'Eine Nachbarin', 'Der Fahrstuhl in unserem Haus hält in einem Stockwerk, das wir nicht haben.'],
    [1937, 'Ein Kind', 'Unser Radio sendet die Nachrichten von morgen. Sonntags schalten wir es aus.'],
    [1945, 'Unbekannt', 'Haltet die Lampe an. Wer im Dunkeln wartet, verliert das Zählen.'],
    [1958, 'Eine Maschine', 'Anfrage: Wie lang ist ein Augenblick, wenn man ihn zweimal erlebt?'],
    [1969, 'Eine Stimme von oben', 'Schöne Aussicht hier. Man sieht, dass eure Zeitlinie eine Delle hat.'],
    [1977, 'Tonband', 'Tonband läuft. Falls ich mich wiederhole, hat es funktioniert.'],
    [1984, 'Ein Hausmeister', 'Es hat dreimal geklopft. Die Tür führt in den Aufzugschacht.'],
    [1991, 'Unbekannt', 'Speichern nicht vergessen. Das ist wichtiger, als du jetzt glaubst.'],
    [1999, 'Ein Kind', 'Neujahr, Mitternacht. Alle Uhren sind stehen geblieben, außer deiner.'],
    [2004, 'Unbekannt', 'Unter deinem Bett ist nichts. Unter der Basis schon.'],
    [2011, 'Die Vermittlung', 'Rauschen nicht wegdrehen. Darin sitzt die zweite Stimme.'],
    [2019, 'Unbekannt', 'Nimm die Treppe. Nein, Unsinn, ihr habt gar keine.'],
    [2026, 'Unbekannt', 'Ob du gerade im Bett liegst? Ich wette, ja.'],
    [2033, 'Automatik', 'Code angenommen. Absender: Empfänger.'],
    [2041, 'Bergungstrupp', 'Heute haben wir die alte Zentrale gefunden. Auf dem Schreibtisch stand noch eine warme Tasse.'],
    [2055, 'Nachtschicht', 'Nachtschicht hier. Ein Raum, den wir nie gebaut haben, zieht Strom.'],
    [2071, 'Eine Astronautin', 'In meinem Visier spiegelt sich jemand, der hinter mir stehen müsste. Dieser Flug hat nie stattgefunden.'],
    [2088, 'Uhrendienst', 'Chronometer vier geht nach. Genau um die Zeit, die du für dieses Signal gebraucht hast.'],
    [2101, 'Niemand', 'Hier spricht niemand. Bitte nicht antworten.'],
    [2140, 'Werksfunk', 'Tausend Tage ohne Vorfall. Gezählt wird rückwärts.'],
    [2186, 'Eine müde Stimme', 'Gute Nachricht: Das Licht brennt noch. Schlechte: Wir wissen nicht, wer es anlässt.'],
    [2214, 'Expedition Zwilling', 'Eine Kompassnadel zeigt auf dich, seit du diese Zeile liest.'],
    [2240, 'Bordärztin', 'Trink Wasser. Zeitreisende vergessen das immer.'],
    [2280, 'Ein Verlobter', 'Am Ring zählt es weiter. Frag bitte nicht, worauf.'],
    [2340, 'Trümmerfeld', 'Neue Schallplatte gefunden. Die Stimme klingt wie deine, nur müder.'],
    [2390, 'Laborprotokoll', 'Schwarm bleibt ruhig, solange niemand seinen Namen sagt. Also sag ihn nicht. Du kennst ihn.'],
    [2455, 'Notsignal', 'Unser Notruf läuft seit Jahrzehnten. Schön, dass endlich jemand abnimmt.'],
    [2500, 'Kurierdienst', 'Code Violett: Die Visitenkarte, die wir gefunden haben, trägt deine Handschrift.'],
    [2530, 'Unbekannt', 'Haut, Metall, Erinnerung. Das Amulett unterscheidet nicht mehr.'],
    [2610, 'Festkomitee', 'Die Sonne, die wir feiern, stirbt erst noch. Wir wollten früh gratulieren.'],
    [2690, 'Observatorium', 'Ein Lichtstrahl ist bei uns angekommen, den du noch gar nicht angemacht hast.'],
    [2760, 'Orchester', 'Noten liegen vor, Instrumente fehlen. Summ du.'],
    [2777, 'Laborwarnung', 'Achtung, der Korridor hat sich wieder gefaltet. Wer links reingeht, kommt gestern raus.'],
    [2900, 'Rechenzentrum', 'Nach allem, was wir berechnet haben, gibt es genau eine Person, die das zusammensetzen kann.'],
    [3042, 'Kolonieschiff', 'Falls die Sterne auf eurer Karte nicht passen: Sie passen später.'],
    [3500, 'Archiv', 'Archiv an Archiv: Letzter Eintrag erhalten. Der erste fehlt noch.'],
    [4000, 'Die Vermittlung', 'Nur noch wenig Strom. Lies uns nicht in der Reihenfolge, in der wir ankommen.'],
    [10000, 'Unbekannt', 'Gleich ist es so weit. Oder es war schon.']
];

function zfStand() {
    const s = gameState.zeitfunk || (gameState.zeitfunk = {});
    if (typeof s.bereit !== 'number') s.bereit = ZF_START_SIGNALE;
    if (typeof s.seit !== 'number') s.seit = Date.now();
    if (typeof s.anzahl !== 'number') s.anzahl = 0;
    return s;
}
function zfSpeicher() { return 3 + Math.min(2, inventory.server || 0); }
function zfAuffuellen() {
    const s = zfStand(), max = zfSpeicher(), jetzt = Date.now();
    while (s.bereit < max && jetzt - s.seit >= ZF_ABSTAND_MS) { s.bereit++; s.seit += ZF_ABSTAND_MS; }
    if (s.bereit >= max) s.seit = jetzt; // voller Speicher: die Wartezeit beginnt erst beim Empfang
    return s;
}
function zfEmpfaenger() { return (inventory.desk || 0) > 0; }
function zfWartet() { return basisGeladen && zfEmpfaenger() && zfStand().bereit > 0; }
function zfRestText() {
    const min = Math.max(1, Math.ceil((zfStand().seit + ZF_ABSTAND_MS - Date.now()) / 60000));
    return min >= 60 ? Math.floor(min / 60) + ' Std. ' + (min % 60) + ' Min.' : min + ' Min.';
}
function zfSignal(nr) { // nr = wievieltes Signal (ab 0); nach dem letzten kommen Echos
    const n = ZF_SIGNALE.length;
    const [jahr, absender, text] = ZF_SIGNALE[(nr * ZF_REIHE_MULT + ZF_REIHE_START) % n];
    return { jahr, absender, text: text.replace('{NAME}', currentAgentName), echo: nr >= n };
}
function zfJahr(jahr) {
    if (jahr === 10000) return 'Jahr unbekannt';
    return jahr < 0 ? Math.abs(jahr).toLocaleString('de-DE') + ' v. Chr.' : 'Jahr ' + jahr;
}

function zfEl(tag, klasse, text) {
    const el = document.createElement(tag);
    if (klasse) el.className = klasse;
    if (text !== undefined) el.textContent = text;
    return el;
}
function zfKnopf(text, klasse, klick) {
    const b = zfEl('button', klasse, text);
    b.type = 'button';
    b.onclick = klick;
    return b;
}

// --- Ton: Rauschen, das leiser wird, je besser die Welle passt ---
let zfTon = null;
function zfTonStart() {
    zfTonStopp();
    if (window.klickTonAktiv === false) return;
    try {
        const ctx = new (window.AudioContext || window.webkitAudioContext)();
        const puffer = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
        const daten = puffer.getChannelData(0);
        for (let i = 0; i < daten.length; i++) daten[i] = Math.random() * 2 - 1;
        const rauschen = ctx.createBufferSource(), leiseRauschen = ctx.createGain();
        rauschen.buffer = puffer; rauschen.loop = true;
        rauschen.connect(leiseRauschen); leiseRauschen.connect(ctx.destination);
        const pfeifen = ctx.createOscillator(), leisePfeifen = ctx.createGain();
        pfeifen.frequency.value = 440; leisePfeifen.gain.value = 0;
        pfeifen.connect(leisePfeifen); leisePfeifen.connect(ctx.destination);
        leiseRauschen.gain.value = 0.03;
        rauschen.start(); pfeifen.start();
        zfTon = { ctx, leiseRauschen, leisePfeifen, pfeifen };
    } catch (e) { zfTon = null; }
}
function zfTonStelle(guete, frequenz) {
    if (!zfTon) return;
    zfTon.leiseRauschen.gain.value = 0.004 + (1 - guete) * 0.035;
    zfTon.leisePfeifen.gain.value = guete * guete * 0.02;
    zfTon.pfeifen.frequency.value = 220 + frequenz * 90;
}
function zfTonStopp() {
    if (!zfTon) return;
    try { zfTon.ctx.close(); } catch (e) { /* schon zu */ }
    zfTon = null;
}

// --- Empfänger ---
let zfLauf = 0, zfSperre = null;
function zfAbbrechen() {
    cancelAnimationFrame(zfLauf);
    clearTimeout(zfSperre);
    zfSperre = null;
    zfTonStopp();
}
function zfKopf(box) {
    const s = zfStand();
    box.appendChild(zfEl('div', 'ck-kopf', 'Signale im Speicher: ' + s.bereit + ' von ' + zfSpeicher() +
        (s.bereit < zfSpeicher() ? ' · nächstes in ' + zfRestText() : '')));
}
function zfBuchKnopf() { return zfKnopf('📖 FUNKBUCH', 'btn-back', () => window.openFunkbuch()); }

function renderZeitfunk() {
    zfAbbrechen();
    const box = document.getElementById('zeitfunk-inhalt'), s = zfAuffuellen();
    box.textContent = '';
    zfKopf(box);
    if (s.bereit < 1) {
        box.appendChild(zfEl('div', 'ck-info', 'Nur Rauschen. Gerade ruft niemand an.'));
        box.appendChild(zfBuchKnopf());
        return;
    }
    const signal = zfSignal(s.anzahl);
    const bild = zfEl('canvas', 'zf-bild');
    bild.width = 600; bild.height = 200;
    box.appendChild(bild);

    let zielF, zielP;
    do {
        zielF = (15 + Math.floor(Math.random() * 31)) / 10;
        zielP = Math.floor(Math.random() * 72) * 5;
    } while (Math.abs(zielF - 3) < 0.6 && Math.abs(zielP - 180) < 60);

    const regler = (name, min, max, schritt, wert) => {
        const zeile = zfEl('label', 'zf-regler');
        zeile.appendChild(zfEl('span', '', name));
        const r = document.createElement('input');
        r.type = 'range'; r.min = min; r.max = max; r.step = schritt; r.value = wert;
        zeile.appendChild(r);
        box.appendChild(zeile);
        return r;
    };
    const rf = regler('Frequenz', 1, 5, 0.1, 3), rp = regler('Phase', 0, 355, 5, 180);
    const balken = zfEl('div', 'zf-balken'), fuellung = zfEl('div');
    balken.appendChild(fuellung);
    box.appendChild(balken);
    const text = zfEl('div', 'ck-text zf-text');
    box.appendChild(text);
    box.appendChild(zfBuchKnopf());

    const abweichung = () => {
        const f = Math.abs(Number(rf.value) - zielF);
        let p = Math.abs(Number(rp.value) - zielP) % 360;
        if (p > 180) p = 360 - p;
        return { f, p };
    };
    const passt = () => { const a = abweichung(); return a.f < 0.15 && a.p <= 15; };
    const guete = () => { const a = abweichung(); return passt() ? 1 : Math.max(0, 1 - Math.min(1, a.f / 1.2) * 0.6 - (a.p / 180) * 0.4); };
    const stelle = () => {
        const g = guete();
        fuellung.style.width = Math.round(g * 100) + '%';
        // Je schlechter der Empfang, desto mehr Buchstaben gehen im Rauschen unter.
        const lesbar = passt() ? 1 : g * g * 0.7;
        text.textContent = signal.text.replace(/[^\s]/g, (c, i) => ((i * 37) % 101) / 101 < lesbar ? c : '▓▒░▒'[(i * 7 + 3) % 4]);
        zfTonStelle(g, Number(rf.value));
        if (passt()) {
            if (!zfSperre) zfSperre = setTimeout(zfEmpfange, 700);
        } else if (zfSperre) {
            clearTimeout(zfSperre);
            zfSperre = null;
        }
    };
    const start = () => { if (!zfTon) zfTonStart(); stelle(); };
    rf.oninput = start; rp.oninput = start;

    const c = bild.getContext('2d');
    const welle = (f, p, farbe, breite, zittern) => {
        c.strokeStyle = farbe; c.lineWidth = breite; c.beginPath();
        for (let x = 0; x <= bild.width; x += 6) {
            const y = 100 + Math.sin((x / bild.width) * f * Math.PI * 2 + p * Math.PI / 180) * 70 + (Math.random() - 0.5) * zittern;
            if (x === 0) c.moveTo(x, y); else c.lineTo(x, y);
        }
        c.stroke();
    };
    const male = () => {
        if (!bild.isConnected || document.getElementById('zeitfunk-overlay').style.display === 'none') return;
        c.clearRect(0, 0, bild.width, bild.height);
        welle(zielF, zielP, 'rgba(192,96,255,0.75)', 9, 14);
        welle(Number(rf.value), Number(rp.value), '#0ff', 3, (1 - guete()) * 10);
        zfLauf = requestAnimationFrame(male);
    };
    stelle();
    male();
}

function zfEmpfange() {
    const s = zfAuffuellen();
    if (s.bereit < 1) return;
    zfAbbrechen();
    const signal = zfSignal(s.anzahl);
    const credits = 50 + Math.floor(Math.random() * 101);
    const mz = Math.random() < 0.1 ? 1 : 0;
    s.bereit--;
    s.anzahl++;
    ensureAgentsInitialized();
    const beute = gameState.pendingRewards.funk;
    beute.credits += credits;
    beute.materiezellen += mz;
    saveGameState();
    playBeepBase(1600, 0.12);
    if (window.vibriere) window.vibriere([40, 40, 80]);

    const box = document.getElementById('zeitfunk-inhalt');
    box.textContent = '';
    zfKopf(box);
    box.appendChild(zfEl('div', 'zf-herkunft', (signal.echo ? 'Echo · ' : '') + zfJahr(signal.jahr) + ' · ' + signal.absender));
    box.appendChild(zfEl('div', 'ck-text ck-klar', signal.text));
    box.appendChild(zfEl('div', 'ck-info ck-gut', '+' + credits + ' Credits' + (mz ? ' + 1 Materiezelle' : '') + ' → Sammel-System'));
    if (s.bereit > 0) box.appendChild(zfKnopf('NÄCHSTES SIGNAL', 'btn-back', renderZeitfunk));
    box.appendChild(zfBuchKnopf());
    zfMarkiere();
}

window.openZeitfunk = function() {
    if (!basisGeladen) return;
    if (!zfEmpfaenger()) { showInfoToast('Ohne Smart-Schreibtisch kommt hier nichts an.'); return; }
    document.getElementById('zeitfunk-overlay').style.display = 'flex';
    renderZeitfunk();
};
window.closeZeitfunk = function() {
    zfAbbrechen();
    document.getElementById('zeitfunk-overlay').style.display = 'none';
};

// --- Funkbuch ---
window.openFunkbuch = function(nachHerkunft) {
    if (!basisGeladen) return;
    zfTonStopp();
    const box = document.getElementById('funkbuch-inhalt'), s = zfStand();
    box.textContent = '';
    const eintraege = [];
    for (let i = 0; i < Math.min(s.anzahl, ZF_SIGNALE.length); i++) eintraege.push(Object.assign({ nr: i + 1 }, zfSignal(i)));
    const karte = (inventory.kartograph || 0) > 0;
    box.appendChild(zfEl('div', 'ck-kopf', eintraege.length + ' von ' + ZF_SIGNALE.length + ' Signalen'));
    if (karte && eintraege.length > 1) {
        box.appendChild(zfKnopf(nachHerkunft ? '🕓 NACH EMPFANG ORDNEN' : '🌐 NACH HERKUNFT ORDNEN', 'btn-back', () => (window.openFunkbuch_roh || window.openFunkbuch)(!nachHerkunft)));
    }
    if (!eintraege.length) box.appendChild(zfEl('div', 'ck-info', 'Noch nichts empfangen.'));
    if (nachHerkunft && karte) eintraege.sort((a, b) => a.jahr - b.jahr);
    eintraege.forEach(e => {
        const zeile = zfEl('div', 'ck-eintrag zf-eintrag');
        zeile.appendChild(zfEl('div', 'zf-herkunft', zfJahr(e.jahr) + ' · ' + e.absender));
        zeile.appendChild(zfEl('div', '', e.text));
        box.appendChild(zeile);
    });
    document.getElementById('funkbuch-overlay').style.display = 'flex';
};
window.closeFunkbuch = function() { document.getElementById('funkbuch-overlay').style.display = 'none'; };

// --- Neon-Deckenpanel: blinkt, solange etwas wartet. Nicht zufällig. ---
const ZF_TAKT_MS = 220;
const ZF_BLINK = ['.--', '.-', '-.', '-.'].map(z => z.split('').map(t => t === '.' ? '1' : '111').join('0')).join('000') + '0000000';
let zfTakt = 0, zfVorfuehrung = false;
setInterval(() => {
    const an = zfVorfuehrung || zfWartet();
    if (an) zfTakt = (zfTakt + 1) % ZF_BLINK.length;
    document.querySelectorAll('.item-lampe').forEach(el => el.classList.toggle('zf-dunkel', an && ZF_BLINK[zfTakt] === '0'));
    if (zfVorfuehrung && zfTakt === ZF_BLINK.length - 1) zfVorfuehrung = false;
}, ZF_TAKT_MS);
function zfLampeAntippen() {
    zfTakt = ZF_BLINK.length - 1; // von vorn beginnen
    zfVorfuehrung = true;
    if (window.klickTonAktiv === false) return;
    try {
        const ctx = new (window.AudioContext || window.webkitAudioContext)();
        const ton = ctx.createOscillator(), laut = ctx.createGain();
        ton.frequency.value = 700; laut.gain.value = 0;
        ton.connect(laut); laut.connect(ctx.destination);
        ZF_BLINK.split('').forEach((b, i) => laut.gain.setValueAtTime(b === '1' ? 0.05 : 0, ctx.currentTime + i * ZF_TAKT_MS / 1000));
        const ende = ZF_BLINK.length * ZF_TAKT_MS / 1000;
        ton.start(); ton.stop(ctx.currentTime + ende);
        ton.onended = () => ctx.close();
    } catch (e) { /* ohne Ton geht es auch */ }
}

// --- Antenne auf der Zentrale und Hinweiszeile in der Basis-Übersicht ---
function zfMarkiere() {
    if (!basisGeladen) return;
    zfAuffuellen();
    const wartet = zfWartet();
    document.querySelectorAll('.item-desk').forEach(el => el.classList.toggle('zf-wartet', wartet));

    const idx = gameState.baseData.some(r => r.type === 'ZENTRALE') ? 0 : -1; // ZENTRALE ist immer oben
    const raum = idx === 0 ? document.getElementById('bunker-room-0') : null;
    if (!raum) return;
    const etage = raum.closest('.bunker-floor');
    let antenne = etage.querySelector('.zf-antenne');
    if (zfEmpfaenger() && !antenne) {
        antenne = zfKnopf('📡', 'zf-antenne', ev => { ev.stopPropagation(); playBeepBase(1200, 0.05); window.openZeitfunk(); });
        antenne.title = 'Zeitfunk';
        raum.parentElement.appendChild(antenne);
    }
    if (antenne) antenne.classList.toggle('zf-wartet', wartet);

    const seite = etage.querySelector('.bunker-floor-sidebar');
    let info = seite.querySelector('.zf-info');
    if (!info) { info = zfEl('div', 'bunker-floor-info zf-info'); seite.appendChild(info); }
    const bereit = zfStand().bereit;
    const neu = !zfEmpfaenger() ? '📡 Zeitfunk: Tisch fehlt'
        : bereit > 0 ? '📡 ' + bereit + (bereit === 1 ? ' Signal wartet' : ' Signale warten')
        : '📡 Nächstes Signal in ' + zfRestText();
    if (info.textContent !== neu) info.textContent = neu;
}
setInterval(zfMarkiere, 1000);

// --- Möbel der Zentrale bedienbar machen ---
const ZF_MOEBEL = {
    desk: ['.item-desk', 'Zeitfunk empfangen', () => window.openZeitfunk()],
    server: ['.item-server', 'Funkbuch', () => window.openFunkbuch()],
    kartograph: ['.item-kartograph', 'Herkunft der Signale', () => window.openFunkbuch(true)],
    lampe: ['.item-lampe', 'Deckenpanel', zfLampeAntippen]
};
const zfSpawn = window.spawnFurniture;
window.spawnFurniture = (type, count) => {
    zfSpawn(type, count);
    const moebel = ZF_MOEBEL[type];
    if (!moebel || (window._roomAreaTargetId && window._roomAreaTargetId !== 'room-area')) return; // Vorschau bleibt still
    const [auswahl, titel, aktion] = moebel;
    document.querySelectorAll('#room-area ' + auswahl).forEach(el => {
        el.classList.add('zf-klickbar');
        el.title = titel;
        el.onclick = (ev) => { ev.stopPropagation(); playBeepBase(1200, 0.05); aktion(); };
    });
};

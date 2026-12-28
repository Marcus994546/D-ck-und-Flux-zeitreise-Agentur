// === ZENTRALE: ZEITFUNK ===
// Bedient wird er über die Möbel der Zentrale: Smart-Schreibtisch = Empfänger, Server = Funkbuch
// (je Server ein Speicherplatz mehr), Holo-Kartograph = Funkbuch nach Herkunftsjahr geordnet,
// Neon-Deckenpanel = blinkt, wenn etwas wartet. Läuft nach base-app.js und nutzt dessen
// Spielstand (gameState.zeitfunk, Beute in gameState.pendingRewards.funk).

const ZF_ABSTAND_MS = 4 * 3600000;
const ZF_START_SIGNALE = 3;
const ZF_FASSUNG = 2; // Erhöhen setzt Zähler und Funkbuch aller Spieler zurück
// Die Funksprüche selbst stehen in zeitfunk-texte.js und treffen in fester Reihenfolge ein.

function zfStand() {
    const s = gameState.zeitfunk || (gameState.zeitfunk = {});
    if (s.fassung !== ZF_FASSUNG) Object.assign(s, { fassung: ZF_FASSUNG, bereit: ZF_START_SIGNALE, seit: Date.now(), anzahl: 0 });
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
function zfSignal(nr) { // nr = wievieltes Signal (ab 0); nach dem letzten beginnt es als Echo von vorn
    const n = ZF_TEXT.length, i = nr % n;
    const [stimme, text] = ZF_TEXT[i];
    const teil = Math.floor(i / 30);
    const [absender, jahre] = ZF_STIMMEN[stimme];
    return { nr: i + 1, teil, jahr: jahre[teil], absender, text: text.replace('{NAME}', currentAgentName), echo: nr >= n };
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
        const ctx = window.holeKlang();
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
        zfTon = { rauschen, leiseRauschen, leisePfeifen, pfeifen };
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
    zfTon.rauschen.stop(); zfTon.pfeifen.stop();
    zfTon.leiseRauschen.disconnect(); zfTon.leisePfeifen.disconnect();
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
    box.appendChild(zfEl('div', 'zf-herkunft', (signal.echo ? 'Echo · ' : '') + 'Nr. ' + signal.nr + ' · ' + zfJahr(signal.jahr) + ' · ' + signal.absender));
    box.appendChild(zfEl('div', 'ck-text ck-klar', signal.text));
    box.appendChild(zfEl('div', 'ck-info ck-gut', '+' + credits + ' Credits' + (mz ? ' + 1 Materiezelle' : '') + ' → Sammel-System'));
    if (s.bereit > 0) box.appendChild(zfKnopf('NÄCHSTES SIGNAL', 'btn-back', renderZeitfunk));
    box.appendChild(zfBuchKnopf());
    zfMarkiere();
    if (window.stimmeNachklang) window.stimmeNachklang();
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
    for (let i = 0; i < Math.min(s.anzahl, ZF_TEXT.length); i++) eintraege.push(zfSignal(i));
    const karte = (inventory.kartograph || 0) > 0;
    box.appendChild(zfEl('div', 'ck-kopf', eintraege.length + ' von ' + ZF_TEXT.length + ' Signalen'));
    if (karte && eintraege.length > 1) {
        box.appendChild(zfKnopf(nachHerkunft ? '🕓 NACH EMPFANG ORDNEN' : '🌐 NACH HERKUNFT ORDNEN', 'btn-back', () => (window.openFunkbuch_roh || window.openFunkbuch)(!nachHerkunft)));
    }
    if (!eintraege.length) box.appendChild(zfEl('div', 'ck-info', 'Noch nichts empfangen.'));
    if (nachHerkunft && karte) eintraege.sort((a, b) => a.jahr - b.jahr);
    let teil = -1;
    eintraege.forEach(e => {
        if (!(nachHerkunft && karte) && e.teil !== teil) {
            teil = e.teil;
            box.appendChild(zfEl('div', 'ck-kapitel', 'Teil ' + (teil + 1) + ': ' + ZF_TEILE[teil]));
        }
        const zeile = zfEl('div', 'ck-eintrag zf-eintrag');
        zeile.appendChild(zfEl('div', 'zf-herkunft', 'Nr. ' + e.nr + ' · ' + zfJahr(e.jahr) + ' · ' + e.absender));
        zeile.appendChild(zfEl('div', '', e.text));
        box.appendChild(zeile);
    });
    document.getElementById('funkbuch-overlay').style.display = 'flex';
    box.scrollTop = nachHerkunft ? 0 : box.scrollHeight; // beim Empfang steht das Neueste unten
};
window.closeFunkbuch = function() { document.getElementById('funkbuch-overlay').style.display = 'none'; };

// --- Neon-Deckenpanel: blinkt, solange etwas wartet. Nicht zufällig. ---
const ZF_TAKT_MS = 220;
const ZF_BLINK = ['.--', '.-', '-.', '-.'].map(z => z.split('').map(t => t === '.' ? '1' : '111').join('0')).join('000') + '0000000';
let zfTakt = 0, zfVorfuehrung = false, zfLampeBelegt = false;
setInterval(() => {
    if (zfLampeBelegt) return; // platz7.js benutzt die Lampe gerade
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
        const ctx = window.holeKlang();
        const ton = ctx.createOscillator(), laut = ctx.createGain();
        ton.frequency.value = 700; laut.gain.value = 0;
        ton.connect(laut); laut.connect(ctx.destination);
        ZF_BLINK.split('').forEach((b, i) => laut.gain.setValueAtTime(b === '1' ? 0.05 : 0, ctx.currentTime + i * ZF_TAKT_MS / 1000));
        const ende = ZF_BLINK.length * ZF_TAKT_MS / 1000;
        ton.start(); ton.stop(ctx.currentTime + ende);
        ton.onended = () => laut.disconnect();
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

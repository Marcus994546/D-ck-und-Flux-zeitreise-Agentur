// === DIE EIGENE STIMME AN PLATZ 7 ===
// Der zweite Server öffnet den Abgleich direkt. Gibt es nur einen Server, steht unter dessen Tastenfeld,
// solange nicht alles aufgenommen ist, ein getarnter Hinweis ("Leitung nicht abgeglichen"). Wer ihm folgt, spricht jedes Wort des Anrufs einmal ein, bunt
// durcheinander; am Klappenschrank setzt das Spiel daraus die ganze Übertragung zusammen. Die
// Aufnahmen bleiben NUR auf diesem Gerät (IndexedDB) und werden nie übertragen. Läuft nach platz7.js.

// Jedes Wort aus P7_ANRUF genau einmal, in fester, verwürfelter Reihenfolge.
const STIMME_WOERTER = [
    'dass', 'Anrufen', 'jemanden', 'allem', 'mit', 'erkennt', 'Lämpchen', 'liegt',
    'wieder', 'du', 'steht', 'meine', 'erkennst', 'brauche', 'eigene', 'früh',
    'jemand', 'so', 'wie', 'eine', 'Minute', 'hat', 'auf', 'was',
    'beantwortest', 'dir', 'darf', 'gut', 'man', 'ohne', 'Frage', 'heb',
    '{NAME}', 'die', 'bist', 'nicht', 'noch', 'danke', 'habe', 'wenn',
    'wann', 'genau', 'sieben', 'andere', 'ein', 'brennt', 'auflegen', 'stellen',
    'nur', 'Stimme', 'diese', 'hier', 'ich', 'zu', 'nie', 'hast',
    'dran', 'sie', 'hinter', 'gesagt', 'sonst', 'geöffnet', 'Schlösser', 'findest',
    'Leitung'
];
const STIMME_MIN_PEGEL = 0.03;

let stimmeClips = null;                     // { wort: Blob }, sobald aufgenommen
let stimmeStrom = null, stimmeRec = null, stimmeSitzung = 0, stimmeNr = 0;
let stimmeSpur = null;                      // läuft gerade die Wiedergabe?
const stimmeFehlt = () => STIMME_WOERTER.findIndex(w => !(stimmeClips && stimmeClips[w.toLowerCase()]));
const stimmeAnzahl = () => STIMME_WOERTER.filter(w => stimmeClips && stimmeClips[w.toLowerCase()]).length;
const stimmeKomplett = () => stimmeFehlt() < 0;
const stimmeTokens = zeile => zeile.match(/(\{NAME\}|[A-Za-zÄÖÜäöüß]+)[^A-Za-zÄÖÜäöüß{]*/g) || [];

function stimmeDb(modus, aktion) {
    return new Promise((ok, fehler) => {
        const auf = indexedDB.open('flux-stimme', 1);
        auf.onupgradeneeded = () => auf.result.createObjectStore('stimmen');
        auf.onerror = () => fehler(auf.error);
        auf.onsuccess = () => {
            const db = auf.result, tx = db.transaction('stimmen', modus);
            const anfrage = aktion(tx.objectStore('stimmen'));
            tx.oncomplete = () => { db.close(); ok(anfrage.result); };
            tx.onabort = () => { db.close(); fehler(tx.error); };
        };
    });
}
const stimmeSchluessel = () => window.agentSlug(currentAgentName);
// Jedes Wort liegt einzeln unter "agent|wort", so kostet jedes Speichern gleich wenig.
const stimmeBereich = () => IDBKeyRange.bound(stimmeSchluessel() + '|', stimmeSchluessel() + '|\uffff');
async function stimmeLaden() {
    try {
        const alt = await stimmeDb('readonly', s => s.get(stimmeSchluessel())); // erste Fassung: alles in einem Eintrag
        const einzeln = await stimmeDb('readonly', s => s.getAll(stimmeBereich()));
        stimmeClips = Object.assign({}, alt, ...einzeln.map(e => ({ [e.wort]: e.blob })));
    } catch (e) {
        console.error('Stimme laden:', e);
        stimmeClips = null;
    }
}
const stimmeGeht = () => !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia && window.MediaRecorder && window.indexedDB);

// Schneidet die Stille vorn und hinten ab. null = da war nichts zu hören.
function stimmeSchnitt(puffer) {
    const daten = puffer.getChannelData(0), block = Math.round(puffer.sampleRate * 0.01);
    const pegel = [];
    for (let i = 0; i < daten.length; i += block) {
        let max = 0;
        for (let j = i; j < Math.min(i + block, daten.length); j++) max = Math.max(max, Math.abs(daten[j]));
        pegel.push(max);
    }
    const spitze = Math.max(0, ...pegel);
    if (spitze < STIMME_MIN_PEGEL) return null;
    const laut = p => p > spitze * 0.1;
    const erster = pegel.findIndex(laut), letzter = pegel.length - 1 - [...pegel].reverse().findIndex(laut);
    const start = Math.max(0, erster * 0.01 - 0.03);
    return { start, dauer: Math.min(puffer.duration, (letzter + 1) * 0.01 + 0.06) - start, spitze };
}
async function stimmeEntpacken(blob) {
    return window.holeKlang().decodeAudioData(await blob.arrayBuffer());
}

// --- Aufnahme im Terminal ---
function stimmeAus() { // Mikrofon sicher freigeben
    stimmeSitzung++;
    if (stimmeRec && stimmeRec.state !== 'inactive') { stimmeRec.onstop = null; stimmeRec.stop(); }
    stimmeRec = null;
    if (stimmeStrom) stimmeStrom.getTracks().forEach(t => t.stop());
    stimmeStrom = null;
}
function stimmeAnsicht(abgleich) {
    document.getElementById('p7-abgleich').style.display = abgleich ? 'block' : 'none';
    ['#terminal-lampen', '.p7-zeileneingabe', '#terminal-tasten'].forEach(s => {
        document.querySelector('#terminal-overlay ' + s).style.display = abgleich ? 'none' : '';
    });
    if (abgleich) document.getElementById('p7-wartung').style.display = 'none';
}
let stimmeDirekt = false; // über den zweiten Server geöffnet: dort gibt es nur den Abgleich
function stimmeTerminal(direkt) { // beim Öffnen des Terminals
    stimmeAus();
    stimmeDirekt = !!direkt;
    const hinweis = document.getElementById('p7-wartung');
    hinweis.style.display = 'none';
    if (stimmeDirekt) return stimmeAbgleichOeffnen();
    stimmeAnsicht(false);
    if (inventory.server >= 2) return; // der Abgleich hat dann seinen eigenen Server
    stimmeLaden().then(() => { if (!stimmeKomplett() && stimmeGeht()) hinweis.style.display = 'block'; });
}
function stimmeAbgleichOeffnen() {
    stimmeAnsicht(true);
    stimmeBox('LEITUNGSABGLEICH · FERNAMT NORD');
    const sitzung = stimmeSitzung;
    if (!stimmeGeht()) return stimmeHinweis('Auf diesem Gerät ist keine Aufnahme möglich.');
    stimmeLaden().then(() => {
        if (sitzung !== stimmeSitzung) return;
        if (!stimmeKomplett()) return stimmeAnleitung();
        stimmeAkte();
    });
}
// Sind alle Wörter aufgenommen, erzählt ein Aktenvermerk, wozu der Abgleich nötig war.
function stimmeAkte() {
    stimmeAnsicht(true);
    const box = stimmeBox('FERNAMT NORD · AKTENVERMERK');
    ['Im Herbst 2391 rief ein Unbekannter an, gab sich als Agenturleitung aus und schickte drei Teams ins falsche Jahrhundert. Zwei kamen zurück. Das dritte schickt bis heute Postkarten aus der Bronzezeit.',
     'Seitdem wird auf Leitung 7 nur noch verbunden, wessen Stimme abgeglichen ist.',
     'Deine ist jetzt geprüft, ' + currentAgentName + '. Die Probe bleibt auf diesem Gerät. Sicher ist sicher.']
        .forEach(z => box.appendChild(zfEl('p', 'p7-akte', z)));
    box.appendChild(zfKnopf('ZURÜCK', 'p7-breit p7-leise', stimmeZurueck));
}
function stimmeHinweis(text) {
    const box = document.getElementById('p7-abgleich');
    box.appendChild(zfEl('p', 'p7-klein', text));
    box.appendChild(zfKnopf('ZURÜCK', 'p7-breit p7-leise', stimmeZurueck));
}
function stimmeZurueck() {
    if (stimmeDirekt) window.closeTerminal();
    else stimmeTerminal();
}
function stimmeBox(titel) {
    const box = document.getElementById('p7-abgleich');
    box.textContent = '';
    box.appendChild(zfEl('div', 'p7-titel', titel));
    return box;
}
function stimmeAnleitung(meldung) {
    stimmeAus();
    stimmeAnsicht(true);
    const box = stimmeBox('LEITUNGSABGLEICH · FERNAMT NORD');
    const liste = zfEl('ol', 'p7-anleitung');
    const offen = STIMME_WOERTER.length - stimmeAnzahl();
    ['Such dir einen ruhigen Ort.',
     'Halte den Knopf gedrückt, sprich das angezeigte Wort, dann lass los.',
     'Sprich ruhig und immer gleich laut. Es sind ' + offen + ' Wörter, etwa ' + Math.max(1, Math.round(offen / 17)) + ' Min.',
     'Du kannst jederzeit aufhören. Alles Aufgenommene bleibt.'].forEach(z => liste.appendChild(zfEl('li', '', z)));
    box.appendChild(liste);
    box.appendChild(zfEl('p', 'p7-klein', 'Das Mikrofon wird nur dafür benutzt. Die Aufnahmen bleiben auf diesem Gerät und können im Spiel wieder abgespielt werden.'));
    if (meldung) box.appendChild(zfEl('p', 'p7-meldung', meldung));
    box.appendChild(zfKnopf('MIKROFON FREIGEBEN', 'p7-breit', stimmeStarten));
    box.appendChild(zfKnopf('ZURÜCK', 'p7-breit p7-leise', stimmeZurueck));
}
async function stimmeStarten() {
    stimmeAus();
    const sitzung = stimmeSitzung;
    try {
        const strom = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } });
        if (sitzung !== stimmeSitzung) { strom.getTracks().forEach(t => t.stop()); return; }
        stimmeStrom = strom;
        await stimmeLaden();
        if (sitzung !== stimmeSitzung) return;
        stimmeNr = stimmeFehlt();
        if (stimmeNr < 0) return stimmeFertig();
        stimmeSchritt();
    } catch (e) {
        console.error('Mikrofon:', e);
        if (sitzung === stimmeSitzung) stimmeAnleitung('Kein Zugriff aufs Mikrofon. Erlaube es der App bzw. der Seite in den Einstellungen und versuch es noch einmal.');
    }
}
function stimmeSchritt(meldung) {
    const box = stimmeBox('AUFGENOMMEN ' + stimmeAnzahl() + ' / ' + STIMME_WOERTER.length);
    const wort = STIMME_WOERTER[stimmeNr];
    box.appendChild(zfEl('div', 'p7-wortgross', wort === '{NAME}' ? currentAgentName : wort));
    const taste = zfKnopf('HALTEN UND SPRECHEN', 'p7-halten', null);
    let gedrueckt = 0;
    taste.oncontextmenu = ev => ev.preventDefault();
    taste.onpointerdown = ev => {
        ev.preventDefault();
        if (stimmeRec || !stimmeStrom) return;
        try { taste.setPointerCapture(ev.pointerId); } catch (e) { /* ältere Geräte */ }
        gedrueckt = performance.now();
        const teile = [], sitzung = stimmeSitzung, rec = stimmeRec = new MediaRecorder(stimmeStrom);
        let zuKurz = false;
        rec.ondataavailable = e => teile.push(e.data);
        rec.onstop = async () => {
            const blob = new Blob(teile, { type: rec.mimeType });
            let gehoert = false;
            try { gehoert = !!stimmeSchnitt(await stimmeEntpacken(blob)); } catch (e) { console.error('Aufnahme:', e); }
            if (sitzung !== stimmeSitzung) return;
            stimmeRec = null;
            if (zuKurz) return stimmeSchritt('Länger gedrückt halten.');
            if (!gehoert) return stimmeSchritt('Nichts gehört. Noch einmal, etwas lauter.');
            const schluessel = wort.toLowerCase();
            try {
                await stimmeDb('readwrite', s => s.put({ wort: schluessel, blob }, stimmeSchluessel() + '|' + schluessel)); // sofort, damit nichts verloren geht
            } catch (e) {
                console.error('Stimme speichern:', e);
                if (sitzung === stimmeSitzung) stimmeSchritt('Speichern hat nicht geklappt. Noch einmal.');
                return;
            }
            stimmeClips = Object.assign({}, stimmeClips, { [schluessel]: blob });
            if (sitzung !== stimmeSitzung) return;
            stimmeNr = stimmeFehlt();
            if (stimmeNr < 0) stimmeFertig();
            else stimmeSchritt();
        };
        rec.markiereKurz = () => { zuKurz = true; };
        rec.start();
        taste.classList.add('an');
    };
    taste.onpointerup = taste.onpointercancel = () => {
        const rec = stimmeRec;
        if (!gedrueckt || !rec) return;
        if (performance.now() - gedrueckt < 350) rec.markiereKurz();
        gedrueckt = 0;
        taste.classList.remove('an');
        taste.classList.add('wartet'); // bis das nächste Wort erscheint
        setTimeout(() => { if (rec.state !== 'inactive') rec.stop(); }, 250); // Wortende nicht abschneiden
    };
    box.appendChild(taste);
    box.appendChild(zfEl('p', 'p7-meldung', meldung || ''));
    if (stimmeNr > 0) box.appendChild(zfKnopf('◂ WORT DAVOR', 'p7-breit p7-leise', () => { if (!stimmeRec) { stimmeNr--; stimmeSchritt(); } }));
    box.appendChild(zfKnopf('SPÄTER WEITER', 'p7-breit p7-leise', stimmeZurueck));
}
function stimmeFertig() {
    stimmeAus();
    stimmeAkte();
}
document.getElementById('p7-wartung').onclick = () => stimmeAnleitung();

// --- Wiedergabe am Klappenschrank ---
function stimmeStumm() {
    if (!stimmeSpur) return;
    const spur = stimmeSpur;
    stimmeSpur = null;
    spur.uhren.forEach(clearTimeout);
    spur.quellen.forEach(q => { try { q.stop(); } catch (e) { /* schon zu Ende */ } });
    spur.aus.disconnect();
    if (spur.knopf) spur.knopf.classList.remove('laeuft');
    document.querySelectorAll('#platz7-inhalt .p7-zeile').forEach(z => z.classList.remove('spricht', 'p7-wartet'));
    if (spur.danach) spur.danach();
}
// Klang einer alten Leitung: nur die Mitten, leicht verzerrt, darunter Rauschen.
function stimmeLeitung(ctx, spur) {
    const { aus } = spur;
    const tief = ctx.createBiquadFilter(), hoch = ctx.createBiquadFilter(), verzerrt = ctx.createWaveShaper();
    hoch.type = 'highpass'; hoch.frequency.value = 350;
    tief.type = 'lowpass'; tief.frequency.value = 2700;
    verzerrt.curve = Float32Array.from({ length: 256 }, (_, i) => Math.tanh(2.2 * (i / 127.5 - 1)));
    hoch.connect(tief); tief.connect(verzerrt); verzerrt.connect(aus); aus.connect(ctx.destination);
    aus.gain.value = 0.9;

    const rauschen = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate), r = rauschen.getChannelData(0);
    for (let i = 0; i < r.length; i++) r[i] = Math.random() * 2 - 1;
    const geraeusch = (ab, dauer, staerke) => {
        const q = ctx.createBufferSource(), g = ctx.createGain();
        q.buffer = rauschen; q.loop = true; g.gain.value = staerke;
        q.connect(g); g.connect(aus);
        q.start(ab); q.stop(ab + dauer);
        spur.quellen.push(q);
        return q;
    };
    return { hoch, geraeusch };
}

// --- Nachklang (siehe zfEmpfange) ---
const STIMME_NACH = [[51,32],[64,10],[52,38,35,48,50,19,20]];
let stimmeNachUhr = 0;
function stimmeNachklang() {
    clearTimeout(stimmeNachUhr);
    const zf = zfStand();
    if (zf.nachklang || zf.anzahl < ZF_TEXT.length) return;
    stimmeNachUhr = setTimeout(async () => {
        await stimmeLaden();
        const offen = () => document.getElementById('zeitfunk-overlay').style.display === 'flex';
        if (zf.nachklang || !offen() || stimmeSpur || window.klickTonAktiv === false || !stimmeKomplett()) return;
        const ctx = window.holeKlang(), spur = stimmeSpur = { aus: ctx.createGain(), quellen: [], uhren: [] };
        const woerter = [];
        try {
            for (const gruppe of STIMME_NACH) {
                const teile = [];
                for (const i of gruppe) {
                    const puffer = await stimmeEntpacken(stimmeClips[STIMME_WOERTER[i].toLowerCase()]);
                    teile.push({ puffer, schnitt: stimmeSchnitt(puffer) });
                }
                woerter.push(teile);
            }
        } catch (e) {
            console.error('Nachklang:', e);
            stimmeStumm();
            return;
        }
        if (spur !== stimmeSpur) return;
        zf.nachklang = true; // ein einziges Mal
        saveGameState();
        const { hoch, geraeusch } = stimmeLeitung(ctx, spur);
        const beginn = ctx.currentTime + 0.1;
        let t = beginn + 2.2;
        woerter.forEach((teile, nr) => {
            teile.forEach(({ puffer, schnitt }) => {
                if (!schnitt) return;
                const q = ctx.createBufferSource(), g = ctx.createGain();
                q.buffer = puffer; q.playbackRate.value = 0.96;
                g.gain.value = Math.min(8, 0.6 / schnitt.spitze);
                q.connect(g); g.connect(hoch);
                q.start(t, schnitt.start, schnitt.dauer);
                spur.quellen.push(q);
                t += schnitt.dauer / 0.96 + 0.05;
            });
            t += nr === 0 ? 0.9 : 1.6;
        });
        geraeusch(beginn, t - beginn, 0.014).onended = () => { if (spur === stimmeSpur) stimmeStumm(); };
    }, 6000);
}

// aufdecken: Jede Zeile erscheint erst, wenn sie gesprochen wird. Noch einmal tippen hält an.
async function stimmeAbspielen(knopf, aufdecken, danach) {
    if (stimmeSpur) { stimmeStumm(); return; }
    if (!stimmeKomplett()) return;
    const ctx = window.holeKlang(), aus = ctx.createGain(), spur = stimmeSpur = { aus, quellen: [], uhren: [], knopf, danach };
    knopf.classList.add('laeuft');
    const zeilen = [...document.querySelectorAll('#platz7-inhalt .p7-zeile')].slice(0, P7_ANRUF.length); // die ersten sind der Anruf
    if (aufdecken) zeilen.forEach(z => z.classList.add('p7-wartet'));
    const woerter = {};
    try {
        for (const w of STIMME_WOERTER) {
            const puffer = await stimmeEntpacken(stimmeClips[w.toLowerCase()]);
            woerter[w.toLowerCase()] = { puffer, schnitt: stimmeSchnitt(puffer) };
            if (spur !== stimmeSpur) return; // inzwischen angehalten
        }
    } catch (e) {
        console.error('Stimme abspielen:', e);
        stimmeStumm();
        return;
    }

    const { hoch, geraeusch } = stimmeLeitung(ctx, spur);
    const beginn = ctx.currentTime + 0.1, tempo = 0.97;
    let t = beginn + 0.8;
    P7_ANRUF.forEach((zeile, i) => {
        spur.uhren.push(setTimeout(() => {
            zeilen.forEach(z => z.classList.remove('spricht'));
            if (!zeilen[i]) return;
            zeilen[i].classList.remove('p7-wartet');
            zeilen[i].classList.add('spricht');
            zeilen[i].scrollIntoView({ block: 'nearest' });
        }, (t - ctx.currentTime) * 1000));
        stimmeTokens(zeile).forEach(token => {
            const wort = woerter[token.match(/\{NAME\}|[A-Za-zÄÖÜäöüß]+/)[0].toLowerCase()];
            if (!wort || !wort.schnitt) return;
            const q = ctx.createBufferSource(), g = ctx.createGain();
            q.buffer = wort.puffer; q.playbackRate.value = tempo;
            g.gain.value = Math.min(8, 0.6 / wort.schnitt.spitze);
            q.connect(g); g.connect(hoch);
            q.start(t, wort.schnitt.start, wort.schnitt.dauer);
            spur.quellen.push(q);
            t += wort.schnitt.dauer / tempo;
            if (Math.random() < 0.3) geraeusch(t, 0.015 + Math.random() * 0.02, 0.05); // Knacken in der Leitung
            t += /[.?!…]/.test(token) ? 0.45 : /,/.test(token) ? 0.2 : 0.03;
        });
        t += 0.35;
    });
    geraeusch(beginn, t - beginn + 0.3, 0.012).onended = () => { if (spur === stimmeSpur) stimmeStumm(); };
}

// Beim allerersten Antippen des Schranks mit fertiger Aufnahme spricht die Stimme von selbst,
// vorher die Bitte, lauter zu drehen.
function stimmeErstesMal() {
    const s = p7Stand();
    if (document.getElementById('platz7-overlay').style.display !== 'flex' || s.stimmeGehoert || !stimmeKomplett()) return;
    p7FrageStopp();
    p7Zeilen.forEach(clearTimeout);
    p7Zeilen = [];
    document.getElementById('platz7-laut').style.display = 'flex';
}
function stimmeErsteWiedergabe() {
    document.getElementById('platz7-laut').style.display = 'none';
    const s = p7Stand();
    if (s.stimmeGehoert || !stimmeKomplett()) return;
    window.holeKlang();
    let danach = null;
    if (!s.anruf) { // die Schnur steckt sich selbst ein
        p7Einstecken(true);
        danach = () => { showInfoToast('Eine Belohnung liegt im Sammel-System.'); p7Raetsel(); };
    }
    s.stimmeGehoert = true;
    saveGameState();
    stimmeMarkiere();
    stimmeAbspielen(document.getElementById('platz7-mikro'), true, danach);
}

// Zeigt das Mikrofon im Fensterkopf (wenn alles aufgenommen ist) und den Löschknopf.
function stimmeMarkiere() {
    document.getElementById('platz7-mikro').style.display = stimmeKomplett() && p7Stand().anruf ? 'block' : 'none';
    const weg = document.getElementById('platz7-stimme-weg');
    weg.style.display = stimmeAnzahl() && p7Stand().anruf ? 'block' : 'none';
    weg.textContent = 'Aufgenommene Stimme löschen';
    delete weg.dataset.sicher;
}
document.getElementById('platz7-stimme-weg').onclick = async function() {
    if (!this.dataset.sicher) {
        this.dataset.sicher = '1';
        this.textContent = 'Wirklich löschen? Noch einmal tippen.';
        return;
    }
    stimmeStumm();
    try {
        await stimmeDb('readwrite', s => s.delete(stimmeSchluessel()));
        await stimmeDb('readwrite', s => s.delete(stimmeBereich()));
    } catch (e) { console.error('Stimme löschen:', e); }
    stimmeClips = null;
    p7Stand().stimmeGehoert = false; // nach neuer Aufnahme wieder von selbst
    saveGameState();
    stimmeMarkiere();
};

document.getElementById('platz7-laut-ok').onclick = stimmeErsteWiedergabe;
document.getElementById('platz7-mikro').onclick = function() { stimmeAbspielen(this); };

document.addEventListener('visibilitychange', () => {
    if (!document.hidden) return;
    stimmeStumm();
    if (stimmeStrom) stimmeAnleitung();
});

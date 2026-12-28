// === DIE EIGENE STIMME AN PLATZ 7 ===
// Unter dem Terminal der Server steht, solange es keine Aufnahme gibt, ein getarnter Hinweis
// ("Leitung nicht abgeglichen"). Wer ihm folgt, spricht einzelne Wörter ein; am Klappenschrank
// setzt das Spiel daraus einen Satz zusammen. Die Aufnahmen bleiben NUR auf diesem Gerät
// (IndexedDB) und werden nie übertragen. Läuft nach platz7.js.

const STIMME_WOERTER = ['Kupfer', 'nie', 'Freitag', 'meine', 'Leuchtturm', 'erkennt', 'Südwind', 'du', 'Lampe', 'Stimme', 'sieben', 'eigene', 'Protokoll', 'nicht', 'man', 'Leitung', 'erkennst', 'die'];
const STIMME_SATZ = [['du', 'erkennst', 'meine', 'stimme', 'nicht'], ['die', 'eigene', 'erkennt', 'man', 'nie']];
const STIMME_MIN_PEGEL = 0.03;

let stimmeClips = null;                     // { wort: Blob }, sobald aufgenommen
let stimmeStrom = null, stimmeRec = null, stimmeSitzung = 0, stimmeNr = 0, stimmeNeu = {};
let stimmeSpur = null;                      // läuft gerade die Wiedergabe?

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
function stimmeLaden() {
    return stimmeDb('readonly', s => s.get(stimmeSchluessel())).then(c => { stimmeClips = c || null; }).catch(() => { stimmeClips = null; });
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
function stimmeTerminal() { // beim Öffnen des Terminals
    stimmeAus();
    stimmeAnsicht(false);
    const hinweis = document.getElementById('p7-wartung');
    hinweis.style.display = 'none';
    stimmeLaden().then(() => { if (!stimmeClips && stimmeGeht()) hinweis.style.display = 'block'; });
}
function stimmeZurueck() {
    stimmeTerminal();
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
    ['Such dir einen ruhigen Ort.',
     'Halte den Knopf gedrückt, sprich das angezeigte Wort, dann lass los.',
     'Sprich ruhig und deutlich. ' + STIMME_WOERTER.length + ' Wörter, etwa eine Minute.'].forEach(z => liste.appendChild(zfEl('li', '', z)));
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
        stimmeNr = 0;
        stimmeNeu = {};
        stimmeSchritt();
    } catch (e) {
        console.error('Mikrofon:', e);
        if (sitzung === stimmeSitzung) stimmeAnleitung('Kein Zugriff aufs Mikrofon. Erlaube es der App bzw. der Seite in den Einstellungen und versuch es noch einmal.');
    }
}
function stimmeSchritt(meldung) {
    const box = stimmeBox('WORT ' + (stimmeNr + 1) + ' / ' + STIMME_WOERTER.length);
    box.appendChild(zfEl('div', 'p7-wortgross', STIMME_WOERTER[stimmeNr]));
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
            stimmeNeu[STIMME_WOERTER[stimmeNr].toLowerCase()] = blob;
            stimmeNr++;
            if (stimmeNr < STIMME_WOERTER.length) stimmeSchritt();
            else stimmeFertig();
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
        setTimeout(() => { if (rec.state !== 'inactive') rec.stop(); }, 250); // Wortende nicht abschneiden
    };
    box.appendChild(taste);
    box.appendChild(zfEl('p', 'p7-meldung', meldung || ''));
    if (stimmeNr > 0) box.appendChild(zfKnopf('◂ WORT DAVOR', 'p7-breit p7-leise', () => { if (!stimmeRec) { stimmeNr--; stimmeSchritt(); } }));
    box.appendChild(zfKnopf('ABBRECHEN', 'p7-breit p7-leise', stimmeZurueck));
}
async function stimmeFertig() {
    stimmeAus();
    const clips = {};
    STIMME_SATZ.flat().forEach(w => { clips[w] = stimmeNeu[w]; }); // nur die Wörter behalten, die gebraucht werden
    stimmeNeu = {};
    try {
        await stimmeDb('readwrite', s => s.put(clips, stimmeSchluessel()));
        stimmeClips = clips;
    } catch (e) {
        console.error('Stimme speichern:', e);
        stimmeAnleitung('Speichern hat nicht geklappt. Versuch es noch einmal.');
        return;
    }
    stimmeBox('LEITUNG ABGEGLICHEN.');
    const sitzung = stimmeSitzung;
    setTimeout(() => { if (sitzung === stimmeSitzung) stimmeZurueck(); }, 2200);
}
document.getElementById('p7-wartung').onclick = () => stimmeAnleitung();

// --- Wiedergabe am Klappenschrank ---
function stimmeStumm() {
    if (!stimmeSpur) return;
    const spur = stimmeSpur;
    stimmeSpur = null;
    spur.quellen.forEach(q => { try { q.stop(); } catch (e) { /* schon zu Ende */ } });
    spur.aus.disconnect();
    if (spur.knopf) spur.knopf.classList.remove('laeuft');
}
async function stimmeAbspielen(knopf) {
    if (stimmeSpur || !stimmeClips) return;
    const ctx = window.holeKlang(), aus = ctx.createGain(), spur = stimmeSpur = { aus, quellen: [], knopf };
    knopf.classList.add('laeuft');
    const woerter = {};
    try {
        for (const w of STIMME_SATZ.flat()) if (!woerter[w]) woerter[w] = await stimmeEntpacken(stimmeClips[w]);
    } catch (e) {
        console.error('Stimme abspielen:', e);
        stimmeStumm();
        return;
    }
    if (spur !== stimmeSpur) return; // inzwischen geschlossen

    // Klang einer alten Leitung: nur die Mitten, leicht verzerrt, darunter Rauschen.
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

    const beginn = ctx.currentTime + 0.1, tempo = 0.95;
    let t = beginn + 0.8;
    STIMME_SATZ.forEach(satz => {
        satz.forEach(w => {
            const schnitt = stimmeSchnitt(woerter[w]);
            if (!schnitt) return;
            const q = ctx.createBufferSource(), g = ctx.createGain();
            q.buffer = woerter[w]; q.playbackRate.value = tempo;
            g.gain.value = Math.min(8, 0.6 / schnitt.spitze);
            q.connect(g); g.connect(hoch);
            q.start(t, schnitt.start, schnitt.dauer);
            spur.quellen.push(q);
            t += schnitt.dauer / tempo;
            geraeusch(t, 0.015 + Math.random() * 0.02, 0.07); // Knacken über der Schnittstelle
            t += 0.06;
        });
        t += 0.5;
    });
    geraeusch(beginn, t - beginn + 0.3, 0.012).onended = () => { if (spur === stimmeSpur) stimmeStumm(); };
}

// Setzt das Mikrofon neben den Satz (nur wenn es eine Aufnahme gibt) und den Löschknopf darunter.
function stimmeMarkiere() {
    const zeile = document.querySelector('#platz7-inhalt .p7-zeile[data-stimme]');
    if (zeile && stimmeClips && !zeile.querySelector('.p7-mikro')) {
        const knopf = zfKnopf('🎙️', 'p7-mikro', () => stimmeAbspielen(knopf));
        knopf.setAttribute('aria-label', 'Stimme auf der Leitung');
        zeile.appendChild(knopf);
    }
    const weg = document.getElementById('platz7-stimme-weg');
    weg.style.display = stimmeClips && p7Stand().anruf ? 'block' : 'none';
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
    await stimmeDb('readwrite', s => s.delete(stimmeSchluessel())).catch(e => console.error('Stimme löschen:', e));
    stimmeClips = null;
    document.querySelectorAll('#platz7-inhalt .p7-mikro').forEach(k => k.remove());
    stimmeMarkiere();
};

document.addEventListener('visibilitychange', () => {
    if (!document.hidden) return;
    stimmeStumm();
    if (stimmeStrom) stimmeAnleitung();
});

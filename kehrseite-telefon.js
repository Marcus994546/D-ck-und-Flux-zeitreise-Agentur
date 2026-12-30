// Das alte Telefon an der Wand von Raum 0 (Kehrseite). Selten blinkt sein Lämpchen. Wer abhebt, hört die
// eigene Stimme aus den Aufnahmen von stimme.js, zu neuen Sätzen zusammengesetzt. Die Aufnahmen bleiben auf
// dem Gerät, neu aufgenommen wird hier nichts. Ton gibt es nur, wenn man das Telefon antippt.
(function () {
    const SAETZE = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob('WyJEYW5rZSwgZGFzcyBkdSB3aWVkZXIgZHJhbiBiaXN0LiIsIntOQU1FfSwgaGludGVyIGRpciBzdGVodCBqZW1hbmQuIE5pY2h0IGF1ZmxlZ2VuLiIsIkR1IGVya2VubnN0IGRpZSBTdGltbWUgbmljaHQ/IEd1dC4iLCJEdSBiaXN0IGZyw7xoLiBTb25zdCBiaXN0IGR1IG5pZSBzbyBmcsO8aC4iLCJIaWVyIGJyZW5udCBub2NoIGVpbiBMw6RtcGNoZW4uIEdlbmF1IGVpbmUgTGVpdHVuZy4iLCJEaWUgU2NobMO2c3NlciBoYXQgamVtYW5kIGdlw7ZmZm5ldC4gSWNoIG5pY2h0LiIsIkljaCBicmF1Y2hlIG51ciBub2NoIGVpbmUgTWludXRlLiBHZW5hdSBlaW5lLiIsIkljaCBoYWJlIGRpciBub2NoIG5pY2h0IGdlc2FndCwgd2FzIGhpbnRlciBhbGxlbSBzdGVodC4iLCJ7TkFNRX0sIHNpZSBoYXQgd2llZGVyIHdhcyBnZXNhZ3QuIE5pY2h0IGd1dC4iLCJEdSBiZWFudHdvcnRlc3QgZGllIEZyYWdlIG5pZSwge05BTUV9LiIsIkF1ZiBkaWUgYW5kZXJlIExlaXR1bmcgZGFyZiBudXIgaWNoLiIsIntOQU1FfSwgZHUgZmluZGVzdCBzaWUgbm9jaC4gTmljaHQgc28gZnLDvGguIiwiSWNoIGhhYmUgZGllIGVpZ2VuZSBTdGltbWUgd2llZGVyLiBEYW5rZS4iXQ=='), c => c.charCodeAt(0))));
    const PROBE = 'Die Leitung steht. Gut.'; // für den Testknopf, damit die anderen Sätze unbekannt bleiben
    const CHANCE = 1 / 3; // je Tag: höchstens ein Anruf, im Schnitt an jedem dritten Tag

    window.baueTelefon = function (K) {
        let abgehoben = false, zeile = '', sitzung = 0;
        const fach = () => {
            const s = K.stand();
            if (!s.telefon || typeof s.telefon !== 'object') s.telefon = { tag: '', klingelt: false, probe: false, n: 0 };
            return s.telefon;
        };
        // Einmal am Tag wird gewürfelt. Ein Anruf wartet, bis jemand abhebt.
        function klingelt() {
            const t = fach(), heute = new Date().toDateString();
            if (t.tag !== heute) {
                t.tag = heute;
                if (!t.klingelt && Math.random() < CHANCE) t.klingelt = true;
                K.spaeterSichern();
            }
            return !!(t.klingelt || t.probe);
        }

        // Gezeichnet in das Bild von Raum 0 (340 x 250), an der Wand rechts neben der Tür.
        function bild() {
            const heil = K.anzahl('telefon') > 0, licht = K.anzahl('lampe') > 0;
            const blinkt = heil && klingelt() && !abgehoben;
            const takt = werte => '<animate attributeName="opacity" values="' + werte + '" keyTimes="0;0.08;0.16;0.24;0.32;1" dur="2.4s" repeatCount="indefinite"/>';
            const hoerer = '<path d="M0 0q-5 1-5 6v10q0 5 5 6l2-4q-2-1-2-3v-8q0-2 2-3z" fill="#3a4034" stroke="#8a9660" stroke-opacity="0.6" stroke-width="0.8"/>';
            // Kaputt oder abgehoben baumelt der Hörer an der Schnur. Ohne Lampe sieht man es nur schwach.
            return '<g class="ks-telefon' + (heil ? '' : ' ks-tot') + '" opacity="' + (licht ? 1 : 0.6) + '"><g transform="translate(218 68)">'
                + '<rect x="0" y="0" width="20" height="32" rx="3" fill="#1d2119" stroke="#5a6048" stroke-width="1.2"/>'
                + '<circle cx="10" cy="19" r="6" fill="#0d100b" stroke="#8a9660" stroke-opacity="0.7"/><circle cx="10" cy="19" r="3.4" fill="none" stroke="#8a9660" stroke-width="1.4" stroke-dasharray="1.2 1.8"/>'
                + '<path d="M5 28h10" stroke="#5fd0c0" stroke-opacity="0.5"/>'
                + (blinkt ? '<circle cx="10" cy="6" r="7" fill="#ffb03a" opacity="0">' + takt('0;0.35;0;0.35;0;0') + '</circle>'
                    + '<circle cx="10" cy="6" r="2.4" fill="#ffc85a" opacity="0.2">' + takt('0.2;1;0.2;1;0.2;0.2') + '</circle>'
                    : '<circle cx="10" cy="6" r="2.4" fill="#4a3a18"/>')
                + (heil ? '' : '<path d="M14 1l-4 9 5 4-6 8" fill="none" stroke="#070805" stroke-width="1.2"/><path d="M6 0q-2-9 6-13" fill="none" stroke="#5a6048" stroke-width="1"/><path d="M11 -15l3 1m-2 3l3-1" stroke="#c07a3a" stroke-width="1"/>')
                + (abgehoben || !heil
                    ? '<path d="M2 24q-10 8-6 18t-3 16" fill="none" stroke="#5a6048" stroke-width="1.1"/><g transform="translate(-7 54) rotate(14)">' + hoerer + '</g>'
                    : '<path d="M-1 25q-8 6-3 11t7-4" fill="none" stroke="#5a6048" stroke-width="1.1"/><g transform="translate(-1 6)">' + hoerer + '</g>')
                + '</g><rect x="206" y="60" width="40" height="52" fill="transparent"/></g>';
        }

        function stumm() { // Auflegen ohne neu zu zeichnen
            sitzung++;
            abgehoben = false;
            zeile = '';
            if (stimmeSpur && stimmeSpur.telefon) { stimmeSpur.danach = null; stimmeStumm(); }
        }
        function aufgelegt() {
            abgehoben = false;
            K.auffrischen();
        }

        // Besetztzeichen in eine laufende Leitung legen.
        function tuten(ctx, spur, ziel, ab) {
            for (let i = 0; i < 3; i++) {
                const o = ctx.createOscillator(), g = ctx.createGain();
                o.frequency.value = 425;
                g.gain.value = 0.12;
                o.connect(g); g.connect(ziel);
                o.start(ab + i * 0.8); o.stop(ab + i * 0.8 + 0.4);
                spur.quellen.push(o);
            }
            return ab + 2.4;
        }

        async function abheben() {
            if (!K.anzahl('telefon')) return K.melde('Die Leitung ist tot. Reparieren kannst du es im Ausbaumenü.');
            if (abgehoben) { stumm(); K.auffrischen(); return; }
            if (stimmeSpur) stimmeStumm();
            const ton = window.klickTonAktiv !== false, ctx = ton ? window.holeKlang() : null; // noch im Antippen wecken
            const t = fach(), probe = !!t.probe, anruf = probe || !!t.klingelt, meine = ++sitzung;
            const satz = probe ? PROBE : SAETZE[(t.n || 0) % SAETZE.length];
            let teile = [];
            if (anruf) {
                await stimmeLaden();
                if (meine !== sitzung) return;
                teile = stimmeTokens(satz).map(w => ({ wort: w.match(/\{NAME\}|[A-Za-zÄÖÜäöüß]+/)[0].toLowerCase(), pause: /[.?!]/.test(w) ? 0.7 : /,/.test(w) ? 0.35 : 0.06 }));
            }
            const eigene = anruf && teile.every(x => stimmeClips && stimmeClips[x.wort]);
            if (eigene && !ton) return K.melde('Dein Ton ist aus. Das Lämpchen blinkt weiter.');
            try {
                for (const x of eigene ? teile : []) {
                    x.puffer = await stimmeEntpacken(stimmeClips[x.wort]);
                    x.schnitt = stimmeSchnitt(x.puffer);
                }
            } catch (e) {
                console.error('Telefon:', e);
                return K.melde('Die Leitung knackt nur. Versuch es noch einmal.');
            }
            if (meine !== sitzung) return;

            abgehoben = true;
            zeile = anruf && !eigene ? satz.replace(/\{NAME\}/g, currentAgentName) : '';
            if (anruf) {
                if (probe) t.probe = false;
                else { t.klingelt = false; t.n = (t.n || 0) + 1; }
                K.sichern();
            }
            K.auffrischen();
            if (!ton) { setTimeout(() => { if (meine === sitzung) aufgelegt(); }, 1800); return; }

            const spur = stimmeSpur = { aus: ctx.createGain(), quellen: [], uhren: [], telefon: true, danach: aufgelegt };
            const { hoch, geraeusch } = stimmeLeitung(ctx, spur);
            const beginn = ctx.currentTime + 0.1;
            let ende = beginn;
            if (anruf) {
                ende += eigene ? 1.6 : 3;
                if (eigene) teile.forEach(({ puffer, schnitt, pause }) => {
                    if (!schnitt) return;
                    const q = ctx.createBufferSource(), g = ctx.createGain();
                    q.buffer = puffer;
                    q.playbackRate.value = 0.96;
                    g.gain.value = Math.min(8, 0.6 / schnitt.spitze);
                    q.connect(g); g.connect(hoch);
                    q.start(ende, schnitt.start, schnitt.dauer);
                    spur.quellen.push(q);
                    ende += schnitt.dauer / 0.96 + pause;
                });
                ende += 0.8;
            }
            const schluss = tuten(ctx, spur, hoch, ende);
            geraeusch(beginn, schluss - beginn, 0.014).onended = () => { if (spur === stimmeSpur) stimmeStumm(); };
        }

        return {
            bild, abheben, stumm,
            zeile: () => zeile,
            testen: () => { stumm(); fach().probe = true; K.sichern(); }
        };
    };
})();

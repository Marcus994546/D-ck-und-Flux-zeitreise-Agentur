// Der Abschluss im alten Terminal: Kopplung zum Turm, das Uhrwerk, das Register und der letzte Name.
// modell0.js ruft window.altFinale(werkzeuge) auf und fragt hier an den passenden Stellen.
window.altFinale = function (w) {
    const { T, stand, api, male, knopf, zurueckKnopf, blatt, text, esc, brumm, merke, $ } = w;
    const F = T.finale;
    const ort = () => $('content-body');
    const melde = (satz, farbe) => { const m = ort().querySelector('[data-meldung]'); if (m) { m.innerHTML = text(satz); m.style.color = farbe || ''; } };
    const meldung = '<div data-meldung style="min-height:3.6em; margin:12px 0; text-align:center; line-height:1.5;"></div>';

    // ---------- Flux-Kopplung: zur richtigen Zeit am Turm ankommen ----------
    let ankunft = 23 * 60;
    const uhrzeit = m => String(Math.floor(m / 60) % 24).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');
    function kopplung() {
        const schritt = (d, name) => '<button type="button" class="modell-btn" data-schritt="' + d + '" style="flex:1; width:auto; margin:0; padding:9px 0;">' + name + '</button>';
        male('<h3>Flux-Kopplung</h3><p style="margin:0 0 8px;">' + text(F.kopplung.ziel) + '<br>' + text(F.kopplung.frage) + '</p>'
            + '<div data-zeit style="font-size:2.4em; letter-spacing:6px; margin:10px 0 12px; text-shadow:var(--glow);">' + uhrzeit(ankunft) + '</div>'
            + '<div style="display:flex; gap:6px; margin-bottom:4px;">' + schritt(-10, '-10') + schritt(-1, '-1') + schritt(1, '+1') + schritt(10, '+10') + '</div>'
            + '<button type="button" class="modell-btn" data-koppeln>KOPPELN</button>' + meldung + zurueckKnopf());
        ort().querySelectorAll('[data-schritt]').forEach(k => k.onclick = () => {
            brumm(12);
            ankunft = (ankunft + Number(k.dataset.schritt) + 1440) % 1440;
            ort().querySelector('[data-zeit]').textContent = uhrzeit(ankunft);
            melde('');
        });
        ort().querySelector('[data-koppeln]').onclick = () => {
            if (ankunft === 23 * 60 + 35 || ankunft === 23 * 60 + 34) {
                if (!stand.oben) merke('oben');
                return turm();
            }
            brumm(200);
            melde(ankunft > 23 * 60 + 35 || ankunft < 12 * 60 ? F.kopplung.spaet : F.kopplung.frueh, '#d6c290');
        };
    }

    // ---------- Das Uhrwerk ----------
    function zahnrad(cx, cy, r, zaehne) {
        let d = '';
        for (let i = 0; i < zaehne; i++) {
            const a = i / zaehne * Math.PI * 2, s = Math.PI * 2 / zaehne;
            [[a, r], [a + s * 0.18, r + 6], [a + s * 0.5, r + 6], [a + s * 0.68, r]].forEach(([winkel, radius], j) => {
                d += (i === 0 && j === 0 ? 'M' : 'L') + (cx + Math.cos(winkel) * radius).toFixed(1) + ' ' + (cy + Math.sin(winkel) * radius).toFixed(1);
            });
        }
        let speichen = '';
        for (let i = 0; i < 4; i++) {
            const a = i * Math.PI / 2;
            speichen += 'M' + (cx + Math.cos(a) * r * 0.22).toFixed(1) + ' ' + (cy + Math.sin(a) * r * 0.22).toFixed(1) + 'L' + (cx + Math.cos(a) * r * 0.78).toFixed(1) + ' ' + (cy + Math.sin(a) * r * 0.78).toFixed(1);
        }
        return '<path class="kranz" d="' + d + 'Z"/><circle cx="' + cx + '" cy="' + cy + '" r="' + (r * 0.78).toFixed(1) + '"/><circle cx="' + cx + '" cy="' + cy + '" r="' + (r * 0.22).toFixed(1) + '"/><path d="' + speichen + '"/>';
    }
    // x, y, Halbmesser, Zähne, Laufrichtung, Art ('fremd' läuft nur um 23:47, 'schlag' hält dann an)
    const RAEDER = [[78, 82, 50, 24, '', ''], [166, 52, 28, 14, 'gegen', ''], [232, 104, 40, 20, '', 'schlag'], [160, 140, 26, 12, 'gegen', 'fremd'], [82, 182, 32, 16, '', '']];
    const FREMD = RAEDER.findIndex(r => r[5] === 'fremd');

    function turm() {
        let gewaehlt = null, gewicht = false, pendel = false;
        male(blatt('TURMSTUBE', '<div style="text-align:center;"><div data-zeit style="font-size:1.5em; letter-spacing:4px;">23:46:54</div></div>'
            + '<svg class="werk" viewBox="0 0 290 230">' + RAEDER.map((r, i) => '<g data-rad="' + i + '"><g class="rad ' + r[4] + ' ' + r[5] + '">' + zahnrad(r[0], r[1], r[2], r[3]) + '</g><circle class="griff" cx="' + r[0] + '" cy="' + r[1] + '" r="' + (r[2] + 7) + '"/></g>').join('') + '</svg>'
            + '<div style="display:flex; flex-direction:column; gap:8px;" data-hebel>'
            + ['GEWICHT AUSHÄNGEN', 'PENDEL ANHALTEN', 'RAD ZIEHEN'].map((n, i) => '<button type="button" class="modell-btn" data-hebel-nr="' + i + '" style="margin:0; padding:9px 0;">' + n + '</button>').join('') + '</div>'
            + meldung + zurueckKnopf()), true);
        melde(F.stube);
        const werk = ort().querySelector('.werk'), zeit = ort().querySelector('[data-zeit]'), hebel = ort().querySelector('[data-hebel]');
        const start = Date.now();
        w.takt(() => {
            if (pendel) return;
            const t = (Date.now() - start) % 11000, um47 = t >= 6000;
            zeit.textContent = um47 ? '23:47:00' : '23:46:' + (54 + Math.floor(t / 1000));
            zeit.style.color = um47 ? '#d6c290' : '';
            werk.classList.toggle('um47', um47);
        }, 200);

        const nochmal = satz => { brumm([200, 80, 200]); turm(); melde(satz, '#c08a72'); ort().querySelector('[data-meldung]').scrollIntoView({ block: 'center' }); };
        werk.querySelectorAll('[data-rad]').forEach(g => g.onclick = () => {
            brumm(15);
            gewaehlt = Number(g.dataset.rad);
            werk.querySelectorAll('[data-rad]').forEach(x => x.classList.toggle('gewaehlt', x === g));
        });
        hebel.querySelectorAll('[data-hebel-nr]').forEach(k => k.onclick = () => {
            const nr = Number(k.dataset.hebelNr);
            brumm(30);
            if (nr === 0) { gewicht = true; k.disabled = true; k.style.opacity = 0.4; return melde(F.gewicht); }
            if (nr === 1) {
                if (!gewicht) return nochmal(F.falsch);
                pendel = true; k.disabled = true; k.style.opacity = 0.4;
                werk.classList.add('steht');
                return melde(F.pendel);
            }
            if (gewaehlt === null) return melde(F.keinRad);
            if (!pendel) return nochmal(F.falsch);
            if (gewaehlt !== FREMD) return nochmal(F.falschesRad);
            entscheidung();
        });
    }

    function entscheidung() {
        male('<div style="text-align:center; margin-top:5vh;"><p style="font-size:1.25em; line-height:1.6;">' + text(F.wahl) + '</p>'
            + '<button type="button" class="modell-btn" data-halt>RAD HERAUSNEHMEN</button>'
            + '<button type="button" class="modell-btn" data-lauf>LAUFEN LASSEN</button>' + meldung + zurueckKnopf() + '</div>', true);
        ort().querySelector('[data-halt]').onclick = () => { merke('rad'); register(); };
        ort().querySelector('[data-lauf]').onclick = () => { brumm([120, 100, 120, 100, 400]); melde(F.laufen, '#c08a72'); };
    }

    // ---------- Das Register ----------
    const gewaehlt = new Set();
    function register() {
        male(blatt('EINWOHNERREGISTER', '<div style="line-height:1.5;">' + text(F.register) + '</div>'
            + '<div style="display:flex; flex-wrap:wrap; gap:8px; margin:14px 0 4px;">' + F.namen.map(n => '<button type="button" class="namenszug' + (gewaehlt.has(n) ? ' an' : '') + '" data-name="' + esc(n) + '">' + esc(n) + '</button>').join('') + '</div>'
            + '<button type="button" class="modell-btn" data-eintragen>EINTRAGEN</button>' + meldung + zurueckKnopf()), true);
        ort().querySelectorAll('[data-name]').forEach(k => k.onclick = () => {
            brumm(12);
            const n = k.dataset.name;
            if (!gewaehlt.delete(n)) gewaehlt.add(n);
            k.classList.toggle('an', gewaehlt.has(n));
            melde('');
        });
        ort().querySelector('[data-eintragen]').onclick = () => {
            const richtig = F.namen.filter(n => !F.nicht.includes(n));
            let fehler = '';
            if (gewaehlt.has('Lotte')) fehler = F.lotte;
            else if ([...gewaehlt].some(n => F.nicht.includes(n))) fehler = F.zuviel;
            else if (!richtig.every(n => gewaehlt.has(n))) fehler = F.zuwenig;
            if (fehler) { brumm(200); melde(fehler, '#c08a72'); return ort().querySelector('[data-meldung]').scrollIntoView({ block: 'center' }); }
            merke('namen');
            letzterName();
        };
    }
    function letzterName() {
        male('<div style="text-align:center; margin-top:8vh; font-size:1.05em; line-height:1.7;">' + text(F.letzter) + '</div>', true);
    }

    // ---------- Die Rückkehr ----------
    function rueckkehr() {
        male('<div data-zeilen style="text-align:center; margin-top:4vh; line-height:1.7;"></div>', true);
        const feld = ort().querySelector('[data-zeilen]');
        let nr = 0;
        brumm([90, 260, 90, 260, 90, 260, 90, 260, 90, 260, 90, 260, 90, 260, 90, 260, 90, 260, 90, 260, 90, 260, 90]);
        const zeige = () => {
            if (nr < F.rueckkehr.length) {
                feld.insertAdjacentHTML('beforeend', '<p class="erscheint">' + text(F.rueckkehr[nr++]) + '</p>');
                $('anzeige').scrollTop = 1e6;
                return;
            }
            if (ort().querySelector('[data-weiter]')) return;
            feld.insertAdjacentHTML('beforeend', '<button type="button" class="modell-btn erscheint" data-weiter>WEITER</button>');
            ort().querySelector('[data-weiter]').onclick = abschluss;
            $('anzeige').scrollTop = 1e6;
        };
        zeige();
        w.takt(zeige, 2600);
    }
    function blattBild(b) {
        return '<div class="papier"><div>' + esc(b.kopf) + '</div>' + w.bild(b.bild) + '<div>' + esc(b.satz) + '</div><div class="kind">' + esc(b.zeichen) + '</div></div>';
    }
    function abschluss() {
        male('<div style="text-align:center;">' + blattBild(F.alle) + blattBild(F.abschied)
            + '<div style="margin:22px 0 10px; letter-spacing:4px;">' + esc(F.schluss) + '</div>'
            + '<div class="eintrag" style="text-align:center; color:#d6c290;">' + text(F.belohnung) + '</div>' + zurueckKnopf() + '</div>', true);
    }

    return {
        kopplung,
        // Mission "Der Turm": führt immer dorthin, wo man gerade steht.
        turmMission() {
            if (stand.ende) return abschluss();
            if (stand.namen) return letzterName();
            if (stand.rad) return register();
            if (stand.oben) return turm();
            const m = ort().querySelector('[data-meldung]');
            if (m) m.innerHTML = text(F.tuer);
        },
        befehl(cmd) {
            if (cmd !== F.name || !stand.gefunden) return false;
            if (stand.ende) { abschluss(); return true; }
            if (!stand.namen) { male('<p style="padding-top:12px;">' + text(F.nochNicht) + '</p>', true); return true; }
            merke('ende');
            api.belohnung();
            document.body.classList.add('heil');
            w.uhrGeht();
            rueckkehr();
            return true;
        }
    };
};

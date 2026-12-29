// ============================================================
// OFFIZIERS-SUITE: antippbare Möbel, Fenster, Wanduhr, Grammophon und Katze.
// Reine Atmosphäre - es gibt hier nichts zu verdienen. Die Texte liegen verpackt in T,
// damit niemand beim Blick in die Datei über eine Auflösung stolpert.
// ============================================================
(function () {
    const RAUM = 'OSZILLATIONS-KAMMER';
    const T = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob('eyJzZWx0c2FtIjpbIkhldXRlIE5hY2h0IGhhdCBtaWNoIG5pY2h0IGRpZSBVaHIgZ2V3ZWNrdCwgc29uZGVybiBkaWUgU3RpbGxlIGRhbmFjaC4gQWxzIGljaCBkYXMgTGljaHQgYW5tYWNoZW4gd29sbHRlLCB3YXIgbWlyLCBhbHMgaMOkdHRlIHNpY2ggYW4gZGVyIFdhbmQgZXR3YXMgenVyw7xja2dlc2Nob2Jlbi4iLCJJbSBEdW5rZWxuIGzDpGNoZWx0IHNpZSBhbmRlcnMuIEljaCBoYWJlIGxhbmdlIGhpbmdlc2VoZW4uIERhbm4gaGFiZSBpY2ggc2llIGFuZ2VmYXNzdCDigJMgdW5kIGRlbiBSYWhtZW4gc29mb3J0IGxvc2dlbGFzc2VuLiIsIkRhaGludGVyIHdpbGwgZXR3YXMgZWluIEphaHIgaMO2cmVuLiBOaWNodCBtZWluZXMuIElocmVzOiBkYXMgSmFociwgaW4gZGVtIGlociBMw6RjaGVsbiBiZWdhbm4uIiwiRGllIEthdHplIHNhw58gdm9yIGRlbSBGZW5zdGVyIHVuZCBoYXQgZXR3YXMgbWl0IGRlbiBBdWdlbiB2ZXJmb2xndCwgZGFzIGbDvHIgbWljaCBuaWNodCBkYSB3YXIuIiwiSWNoIGhhYmUgaW0gTG9nYnVjaCBlaW5lIFNlaXRlIGdlZnVuZGVuLCBkaWUgaW4gbWVpbmVyIEhhbmRzY2hyaWZ0IGdlc2NocmllYmVuIGlzdC4gU2llIGlzdCB2b20gbsOkY2hzdGVuIERpZW5zdGFnLiIsIlVtIGRyZWkgVWhyIHN0YW5kIGplbWFuZCBkcmF1w59lbi4gRHJhdcOfZW4gZ2lidCBlcyBuaWNodHMsIHdvcmF1ZiBtYW4gc3RlaGVuIGthbm4uIiwiRGllIFN0aW1tZ2FiZWwgaW0gQXJjaGl2IGhhdCBnZWtsdW5nZW4uIEt1cnogZGFuYWNoIGhhYmUgaWNoIHNpZSBhbmdlc2NobGFnZW4uIiwiV2VyIGhhdCBtZWluIEdsYXMgYXVzZ2V0cnVua2VuPyBEaWUgS2F0emUgYmVzdHJlaXRldCBhbGxlcy4iXSwiYnJpZWYiOiJXZXIgYXVjaCBpbW1lciBkdSBiaXN0OlxuXG5EdSBoYXN0IG5hY2hnZXNlaGVuLiBEYXMgdHVuIGRpZSB3ZW5pZ3N0ZW4sIHNpZSBzZWhlbiBudXIgZGFzIEzDpGNoZWxuLlxuXG5JY2ggaGFiZSBpbiBkaWVzZW0gWmltbWVyIGzDpG5nZXIgZ2V3b2hudCwgYWxzIGRpZSBBa3RlbiBiZWhhdXB0ZW4uIERpZSBLYXR6ZSB3YXIgc2Nob24gZGEsIGFscyBpY2gga2FtLiBTaWUgd2lyZCBub2NoIGRhIHNlaW4sIHdlbm4gZHUgZ2Voc3QuXG5cbkRpZSBQbGF0dGUgZ2Vow7ZydCBqZXR6dCBkaXIuIFNwaWVsIHNpZSBuaWNodCB6dSBvZnQuIE1hbmNoZSBMaWVkZXIgbWVya2VuIHNpY2gsIHdlciB6dWjDtnJ0LlxuXG7igJQgZGVyIEFnZW50IHZvciBkaXIiLCJ0cmlua3NwcnVlY2hlIjpbIkF1ZiBhbGxlLCBkaWUgbm9jaCBuaWNodCBnZWJvcmVuIHNpbmQuIiwiQXVmIGdlc3Rlcm4uIEVzIGtvbW10IGJlc3RpbW10IHdpZWRlci4iLCJBdWYgZGVuIEF1Znp1ZywgZGVyIGltbWVyIHDDvG5rdGxpY2ggaXN0LiBGYXN0IGltbWVyLiIsIkF1ZiBkaWUgS2F0emUuIFdlbSBhdWNoIGltbWVyIHNpZSBnZWjDtnJ0LiIsIkF1ZiA3OSBuYWNoIENocmlzdHVzLiBOaWUgd2llZGVyLiIsIkF1ZiBkaWUgWnVrdW5mdCDigJMgaWNoIHdhciBkYSwgc2llIGlzdCBnYW56IGluIE9yZG51bmcuIiwiQXVmIGRlbiwgZGVyIGRpZXNlcyBHbGFzIHZvciBtaXIgYmVudXR6dCBoYXQuIiwiQXVmIGVpbiBsYW5nZXMgTGViZW4uIE1laHJlcmUsIHdlbm4gbsO2dGlnLiIsIlByb3N0LiBVbmQga2VpbiBXb3J0IGRhdm9uIGltIEJlcmljaHQuIiwiQXVmIGRhcyBKYWhyLCBkYXMgZXMgbmllIGdhYi4iXSwibGFlY2hlbG4iOlsiU2llIGzDpGNoZWx0LiIsIlNpZSBsw6RjaGVsdCBub2NoIGltbWVyLiIsIkhhdCBzaWUgZ2VyYWRlIGdlYmxpbnplbHQ/IiwiSWhyIEJsaWNrIGZvbGd0IGRpci4iLCJEZXIgUmFobWVuIGlzdCBzdGF1YmZyZWkuIFdlciBwdXR6dCBkZW4/IiwiU2llIHdlacOfIGV0d2FzLiJdLCJmZW5zdGVyVGFnIjpbIkRyYXXDn2VuIHppZWh0IGRhcyAxNC4gSmFocmh1bmRlcnQgdm9yYmVpLiIsIkVpbiBTY2h3YXJtIExpY2h0cHVua3RlIHRyZWlidCB2b3LDvGJlci4gVmllbGxlaWNodCBKYWhyZXN6YWhsZW4uIiwiRsO8ciBlaW5lbiBNb21lbnQgd2FyIGRhIGVpbmUgU3RhZHQuIEpldHp0IG5pY2h0IG1laHIuIiwiRGllIFN0csO2bXVuZyBpc3QgaGV1dGUgcnVoaWcuIl0sImZlbnN0ZXJOYWNodCI6WyJOYWNodHMgZmxpZcOfdCBkaWUgWmVpdCBsYW5nc2FtZXIuIFNhZ3QgbWFuLiIsIkRhIGRyYXXDn2VuIGlzdCBlcyBzZWhyIGR1bmtlbCB1bmQgc2VociB3ZWl0LiIsIkVpbiBMaWNodCBhbnR3b3J0ZXQgZGVpbmVtIExpY2h0LiIsIklyZ2VuZHdvIGRvcnQgZHLDvGJlbiBpc3QgZXMgZ2VyYWRlIE1pdHRhZy4iXSwiZHJlaSI6WyJEdSBzaWVoc3QgaGluLiBFcyBzaWVodCB6dXLDvGNrLiBEYW5uIGlzdCBlcyB3ZWcuIiwiRGllIFNjaGVpYmUgaXN0IHZvbiBhdcOfZW4gYmVzY2hsYWdlbi4iXSwia2F0emUiOlsiRGllIEthdHplIHNjaG51cnJ0LiIsIkRpZSBLYXR6ZSDDtmZmbmV0IGVpbiBBdWdlIHVuZCBzY2hsaWXDn3QgZXMgd2llZGVyLiIsIkRpZSBLYXR6ZSB0dXQgc28sIGFscyB3w6Ryc3QgZHUgbmljaHQgZGEuIiwiTWlhdS4gSXJnZW5kd2llIGtsYW5nIGRhcyB3aWUgZWluZSBVaHJ6ZWl0LiIsIkRpZSBLYXR6ZSBzdHJlY2t0IHNpY2ggZHVyY2ggZHJlaSBKYWhyaHVuZGVydGUuIl0sImthdHplV2VnIjoiRGllIEthdHplIGlzdCBnZXJhZGUgbmljaHQgZGEuIEtlaW5lciB3ZWnDnywgd2FubiBzaWUgaXN0LiJ9'), c => c.charCodeAt(0))));
    const ORTE = {
        'Verrostete Taschenuhr, 19. Jhd.': 'Bergwerksschacht, Tunnel IV', 'Quantenverschränkter Kompass': 'Interstellare Expedition',
        'Holo-Sternenkarten-Fragment': 'Archiv eines Kolonieschiffs', 'Pergament mit unlesbarer Zukunftsschrift': 'Versiegelter Tresor',
        'Antigravitations-Münze': 'Schwebender Stadtstaat', 'Fossilierter Datenkristall': 'Untergegangene Zivilisation',
        'Römische Legionärs-Plakette': 'Pompeji', 'Nano-Schwarm-Kokon (inaktiv)': 'Terraforming-Projekt',
        'Flüssigmetall-Amulett': 'Post-menschliche Kultur', 'Ägyptisches Kanopen-Fragment': 'Ägypten, Neues Reich',
        'Photonen-Fächer': 'Sonnenfest', 'Verkohltes Logbuch eines Zeitschiffs': 'Wrack eines Zeitschiffs',
        'Kristallisierte Sternennebel-Probe': 'Sternennebel', 'Viktorianische Zahnradbrosche': 'Uhrmacher-Gilde',
        'Selbstschreibende Feder': 'Séance-Salon', 'Miniatur-Wurmloch-Generator (deaktiviert)': 'Unfall-Labor',
        'Samurai-Klingenscherbe': 'Schmiede bei Sonnenfinsternis', 'Bio-lumineszentes Insekt in Bernstein': 'Urzeitwald',
        'Verzerrtes Echo-Modul': 'Funkstrecke eines verschollenen Schiffs', 'Steinzeitliches Feuerstein-Werkzeug': 'Höhle mit Felsmalereien',
        'Gravitations-Linsen-Splitter': 'Observatorium', 'Schallplatte einer unbekannten Zivilisation': 'Trümmerfeld',
        'Dampfbetriebene Taschenmechanik': 'Werkstatt ohne Patentamt', 'Versteinerter Blitzschlag': 'Ort der zweiten Sonne',
        'Terraforming-Samenkapsel': 'Terraforming-Station', 'Piraten-Dublone mit Zeitstempel': 'Piratenversteck',
        'Mittelalterliches Wachssiegel': 'Abgebranntes Kloster', 'Plasma-Kompressions-Kugel': 'Fusionsversuch',
        'Unübersetzte Alien-Schriftrolle': 'Verlassenes Raumschiff', 'Fragment eines gefallenen Satelliten': 'Orbit'
    };
    const MOEBEL = ['offiziers_bett', 'offiziers_desk', 'offiziers_bar', 'offiziers_bild'];
    const zufall = (liste) => liste[Math.floor(Math.random() * liste.length)];
    const sagen = (text) => { if (window.showInfoToast) window.showInfoToast(text); };
    const eingerichtet = () => MOEBEL.every(k => (parseInt(inventory[k]) || 0) > 0);
    const starter = () => gameState.agents.find(a => a.isStarter);
    const agentName = (a) => (a && a.name) || 'Dein Agent';
    const grosserRaum = () => (window._roomAreaTargetId || 'room-area') === 'room-area' ? document.getElementById('room-area') : null;
    const suite = () => {
        if (!gameState.suite || typeof gameState.suite !== 'object') gameState.suite = {};
        return gameState.suite;
    };
    const speichere = () => { if (typeof saveGameState === 'function') saveGameState(); };
    let nacht = false;

    // --- Ton: alles selbst erzeugt und nur nach Antippen, nie bei ausgeschaltetem Ton ---
    function ton(freq, start, dauer, art, laut, merke) {
        const ac = window.holeKlang(), o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + start;
        o.type = art; o.frequency.setValueAtTime(freq, t);
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(laut, t + 0.02);
        g.gain.exponentialRampToValueAtTime(0.0001, t + dauer);
        o.connect(g); g.connect(ac.destination);
        o.start(t); o.stop(t + dauer + 0.05);
        o.onended = () => g.disconnect();
        if (merke) merke.push(o);
    }
    const tonAn = () => window.klickTonAktiv !== false;
    function klang(liste) { if (!tonAn()) return; try { liste.forEach(n => ton(...n)); } catch (e) {} }

    // Grammophon: vier eigene kleine Stücke als Notenfolgen (Halbtöne ab A4, Länge in Schlägen).
    const STUECKE = [
        { name: 'Walzer für gestern', takt: 0.34, noten: [[0,2],[4,1],[7,2],[4,1],[9,2],[7,1],[4,3],[2,2],[5,1],[9,2],[5,1],[7,2],[4,1],[0,3]] },
        { name: 'Abend im Orbit', takt: 0.42, noten: [[-5,2],[2,2],[5,1],[4,1],[2,2],[-3,2],[4,2],[7,1],[5,1],[4,2],[-5,2],[0,4]] },
        { name: 'Der kleine Uhrmacher', takt: 0.22, noten: [[7,1],[12,1],[7,1],[12,1],[9,1],[14,1],[9,1],[14,1],[11,1],[16,1],[14,1],[11,1],[12,2],[7,2],[0,3]] }
    ];
    const GEHEIM = { name: 'Platte ohne Etikett', takt: 0.5, noten: [[-12,3],[-11,1],[-5,2],[-6,2],[0,3],[-1,1],[-5,2],[-12,4],[1,2],[0,6]] };
    let spielt = null, plattenNr = 0;
    function grammophonAus() {
        if (!spielt) return;
        clearTimeout(spielt.ende);
        spielt.oszis.forEach(o => { try { o.stop(); } catch (e) {} });
        spielt = null;
        document.querySelectorAll('.s-gramo').forEach(g => g.classList.remove('laeuft'));
    }
    function grammophon() {
        if (spielt) { grammophonAus(); return; }
        if (!tonAn()) { sagen('Der Ton ist in den Einstellungen ausgeschaltet.'); return; }
        const platten = suite().safe ? STUECKE.concat(GEHEIM) : STUECKE;
        const stueck = platten[plattenNr++ % platten.length];
        const oszis = [];
        let t = 0.05;
        try {
            stueck.noten.forEach(([halb, laenge]) => {
                const dauer = laenge * stueck.takt, f = 440 * Math.pow(2, halb / 12);
                ton(f, t, dauer * 1.1, 'triangle', 0.09, oszis);
                ton(f / 2, t, dauer * 0.9, 'sine', 0.05, oszis);
                t += dauer;
            });
        } catch (e) { return; }
        spielt = { oszis, ende: setTimeout(grammophonAus, t * 1000 + 300) };
        document.querySelectorAll('.s-gramo').forEach(g => g.classList.add('laeuft'));
        sagen('♪ ' + stueck.name);
    }

    // --- Aufklappfenster (eigene Anzeige, ohne Browser-Dialoge) ---
    function kasten() {
        let k = document.getElementById('suite-popup');
        if (k) return k;
        k = document.createElement('div');
        k.id = 'suite-popup';
        k.innerHTML = '<div class="suite-karte"><div class="suite-titel"></div><div class="suite-inhalt"></div><button type="button" class="suite-zu">SCHLIESSEN</button></div>';
        document.body.appendChild(k);
        k.addEventListener('click', (e) => { if (e.target === k) window.suiteFensterZu(); });
        k.querySelector('.suite-zu').onclick = () => window.suiteFensterZu();
        return k;
    }
    window.suiteFensterAuf = (titel, inhalt) => {
        const k = kasten();
        k.querySelector('.suite-titel').textContent = titel;
        k.classList.toggle('holo', inhalt.classList.contains('suite-reisen')); // die Zeitreisen kommen als Hologramm
        const ziel = k.querySelector('.suite-inhalt');
        ziel.innerHTML = '';
        ziel.appendChild(inhalt);
        k.style.display = 'flex';
    };
    window.suiteFensterZu = () => {
        const k = document.getElementById('suite-popup');
        if (k) k.style.display = 'none';
        document.querySelectorAll('.item-offiziers-bild.offen').forEach(b => b.classList.remove('offen'));
    };
    if (window.registerBackable) window.registerBackable('suiteFensterAuf', 'suiteFensterZu');
    // Liegt das Fenster schon offen, wird nur der Inhalt getauscht - sonst bräuchte die Zurück-Taste zwei Drücker.
    const zeige = (titel, inhalt) => (kasten().style.display === 'flex' && window.suiteFensterAuf_roh || window.suiteFensterAuf)(titel, inhalt);
    const el = (klasse, text) => { const d = document.createElement('div'); d.className = klasse; if (text !== undefined) d.textContent = text; return d; };

    // --- Logbuch ---
    // Beim Aufschlagen schreibt der Agent einen neuen Eintrag, wenn seit dem letzten genug Zeit
    // vergangen ist oder sich etwas getan hat. Jeder dritte ist etwas seltsam.
    function neuerStand() {
        return {
            art: (gameState.collectedArtifacts || []).length,
            spur: (gameState.artefaktSpuren || []).length,
            raum: (gameState.baseData || []).length,
            agent: (gameState.agents || []).length
        };
    }
    function schreibeEintrag() {
        const s = suite(), buch = Array.isArray(s.buch) ? s.buch : [], alt = s.stand, neu = neuerStand();
        const letzter = buch[buch.length - 1];
        const geaendert = alt && ['art', 'spur', 'raum', 'agent'].some(k => neu[k] > alt[k]);
        if (letzter && !geaendert && Date.now() - letzter.ts < 4 * 3600000) return;
        const kurz = (name) => String(name).replace(/^\S+\s/, '');
        let text;
        const nr = (s.anzahl || 0) + 1;
        if (!letzter) text = 'Neues Quartier bezogen. Das Bett ist besser als erwartet. Die Katze war schon da.';
        else if (nr % 3 === 0 && !s.safe) { const i = s.hinweis || 0; text = T.seltsam[i % 3]; s.hinweis = i + 1; }
        else if (nr % 3 === 0) { const i = s.seltsam || 3; text = T.seltsam[i]; s.seltsam = i + 1 < T.seltsam.length ? i + 1 : 3; }
        else if (alt && neu.art > alt.art) text = 'Ein neues Stück im Archiv: „' + kurz(gameState.collectedArtifacts[neu.art - 1]) + '“. Ich habe es zweimal gezählt, um sicherzugehen.';
        else if (alt && neu.spur > alt.spur) text = 'Die Geschichte von „' + kurz(gameState.artefaktSpuren[neu.spur - 1]) + '“ gelesen. Manches hätte ich lieber nicht gewusst.';
        else if (alt && neu.raum > alt.raum) text = 'Die Basis ist gewachsen. ' + neu.raum + ' Räume inzwischen. Ich verlaufe mich trotzdem nur im Aufzug.';
        else if (alt && neu.agent > alt.agent) text = 'Ein neues Gesicht in der Agentur. Ich habe nicht verraten, wo das gute Glas steht.';
        else {
            const sammlung = gameState.collectedArtifacts || [];
            const allgemein = [
                'Ruhiger Dienst. Ich habe dem Globus beim Drehen zugesehen.',
                'Die Katze lag auf meinen Unterlagen. Die Unterlagen haben verloren.',
                'Lange geschlafen. In welchem Jahrhundert, weiß ich nicht.',
                'Das Grammophon eiert. Ich finde, es gehört so.',
                neu.art ? neu.art + ' Artefakte liegen unten. Nachts hört man sie fast.' : 'Das Archiv ist noch leer. Das lässt sich ändern.'
            ];
            if (sammlung.length) allgemein.push('Ich denke noch an „' + kurz(zufall(sammlung)) + '“. Wem das wohl gefehlt hat?');
            text = zufall(allgemein);
        }
        s.anzahl = nr;
        s.buch = buch.concat({ ts: Date.now(), text }).slice(-30);
        s.stand = neu;
        speichere();
    }
    function logbuch() {
        schreibeEintrag();
        const inhalt = el('suite-buch');
        (suite().buch || []).slice().reverse().forEach(e => {
            const zeile = el('suite-eintrag');
            zeile.appendChild(el('suite-datum', new Date(e.ts).toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit' }) + ' · ' + new Date(e.ts).toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' })));
            zeile.appendChild(el('suite-text', e.text));
            inhalt.appendChild(zeile);
        });
        zeige('LOGBUCH · ' + agentName(starter()), inhalt);
    }

    // --- Holo-Globus: wo und wann du schon warst ---
    function jahrWert(j) {
        const zahl = parseFloat(String(j).replace(/\./g, '').match(/\d+/));
        if (isNaN(zahl)) return 1e12;
        if (/Mio/.test(j)) return -zahl * 1e6;
        return /v\. Chr/.test(j) ? -zahl : zahl;
    }
    function globus(knoten) {
        knoten.classList.add('schnell');
        setTimeout(() => knoten.classList.remove('schnell'), 2500);
        klang([[520, 0, 0.3, 'sine', 0.05], [780, 0.12, 0.35, 'sine', 0.05]]);
        const reisen = (gameState.collectedArtifacts || []).map(name => {
            const a = typeof findArtefaktByName === 'function' && findArtefaktByName(name);
            const kurz = String(name).replace(/^\S+\s/, '');
            return a && { jahr: a.year, ort: ORTE[kurz] || 'Koordinaten unbekannt', name: kurz };
        }).filter(Boolean).sort((a, b) => jahrWert(a.jahr) - jahrWert(b.jahr));
        const inhalt = el('suite-reisen');
        if (!reisen.length) inhalt.appendChild(el('suite-text', 'Noch keine Ziele verzeichnet. Bring ein Artefakt mit, dann leuchtet hier der erste Punkt.'));
        reisen.forEach(r => {
            const zeile = el('suite-reise');
            zeile.appendChild(el('suite-jahr', r.jahr));
            const rechts = el('suite-ort', r.ort);
            rechts.appendChild(el('suite-fund', r.name));
            zeile.appendChild(rechts);
            inhalt.appendChild(zeile);
        });
        zeige('DEINE ZEITREISEN · ' + reisen.length, inhalt);
    }

    // --- Gemälde und Safe ---
    function brief() {
        const inhalt = el('suite-brief', T.brief);
        zeige('IM SAFE', inhalt);
    }
    function safe() {
        const inhalt = el('suite-safe');
        const ziffern = [0, 0, 0, 0];
        const reihe = el('suite-raeder');
        ziffern.forEach((_, i) => {
            const rad = el('suite-rad');
            const zahl = el('suite-zahl', '0');
            const dreh = (d) => {
                ziffern[i] = (ziffern[i] + d + 10) % 10;
                zahl.textContent = ziffern[i];
                klang([[1200, 0, 0.04, 'square', 0.03]]);
            };
            [['▲', 1], [null, 0], ['▼', -1]].forEach(([zeichen, d]) => {
                if (!d) { rad.appendChild(zahl); return; }
                const b = document.createElement('button');
                b.type = 'button'; b.textContent = zeichen; b.onclick = () => dreh(d);
                rad.appendChild(b);
            });
            reihe.appendChild(rad);
        });
        const meldung = el('suite-meldung', 'Vier Räder. Kein Schild.');
        const griff = document.createElement('button');
        griff.type = 'button'; griff.className = 'suite-griff'; griff.textContent = 'GRIFF ZIEHEN';
        griff.onclick = () => {
            // Nur als Prüfzahl hinterlegt, nicht im Klartext.
            const wert = Number(ziffern.join(''));
            if ((wert * 7919) % 100003 !== 1900) {
                meldung.textContent = 'Es rührt sich nichts.';
                klang([[160, 0, 0.25, 'sawtooth', 0.04]]);
                return;
            }
            suite().safe = true; speichere();
            klang([[392, 0, 0.2, 'triangle', 0.08], [523, 0.18, 0.2, 'triangle', 0.08], [784, 0.36, 0.6, 'triangle', 0.08]]);
            brief();
        };
        inhalt.append(reihe, griff, meldung);
        zeige('HINTER DEM BILD', inhalt);
    }
    function gemaelde(knoten) {
        if (suite().safe) { knoten.classList.add('offen'); setTimeout(brief, 450); return; }
        if (!nacht) { sagen(zufall(T.laecheln)); return; }
        knoten.classList.add('offen');
        klang([[110, 0, 0.5, 'sawtooth', 0.04]]);
        setTimeout(safe, 600);
    }

    // --- Bett: Licht aus, der Agent legt sich hin ---
    function zeichneNacht(raum) {
        raum.querySelectorAll('.s-nacht, .s-schlaefer').forEach(e => e.remove());
        const bild = raum.querySelector('.item-offiziers-bild');
        if (bild && !nacht) bild.classList.remove('offen');
        if (!nacht) return;
        raum.appendChild(el('fixed-item s-nacht'));
        const a = starter(), bett = raum.querySelector('.item-offiziers-bett');
        if (bett && a && (a.state === 'idle' || (a.state === 'working' && a.location === RAUM))) {
            const s = el('s-schlaefer');
            s.innerHTML = '<i></i><b>z</b><b>z</b><b>z</b>';
            bett.appendChild(s);
        }
    }
    function bett() {
        const raum = grosserRaum();
        if (!raum) return;
        nacht = !nacht;
        zeichneNacht(raum);
        klang([[nacht ? 330 : 440, 0, 0.15, 'sine', 0.06]]);
        const a = starter();
        if (!nacht) sagen('Licht an.');
        else sagen(raum.querySelector('.s-schlaefer') ? agentName(a) + ' legt sich hin. Licht aus.' : agentName(a) + ' ist gerade unterwegs. Licht aus.');
    }

    // --- Vitrine ---
    function vitrine(knoten) {
        knoten.classList.remove('einschenken'); void knoten.offsetWidth; knoten.classList.add('einschenken');
        klang([[1760, 0, 0.35, 'sine', 0.05], [2350, 0.09, 0.4, 'sine', 0.04]]);
        sagen('„' + zufall(T.trinksprueche) + '“');
    }

    // --- Wanduhr ---
    function stelleUhr() {
        const d = new Date();
        const s = (d.getHours() % 12) * 30 + d.getMinutes() / 2, m = d.getMinutes() * 6;
        document.querySelectorAll('.s-uhr').forEach(u => {
            u.querySelector('.z-std').style.transform = 'rotate(' + s + 'deg)';
            u.querySelector('.z-min').style.transform = 'rotate(' + m + 'deg)';
        });
        document.querySelectorAll('.s-fenster').forEach(f => {
            f.classList.toggle('nachts', d.getHours() >= 20 || d.getHours() < 6);
            f.classList.toggle('drei', d.getHours() === 3);
        });
    }
    setInterval(stelleUhr, 10000);
    function uhr() {
        const d = new Date(), schlaege = d.getHours() % 12 || 12;
        const zeit = d.toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' });
        const liste = [];
        for (let i = 0; i < schlaege; i++) liste.push([196, i * 0.75, 1.2, 'sine', 0.09], [392, i * 0.75, 0.6, 'sine', 0.03]);
        klang(liste);
        if (d.getHours() === 0) sagen(zeit + ' Uhr. Die Uhr schlägt dreizehnmal. Du hast mitgezählt.');
        else if (d.getHours() === 3) sagen(zeit + ' Uhr. Das Pendel bleibt kurz stehen.');
        else if (d.getMinutes() === 0) sagen('Punkt ' + zeit + ' Uhr. Die Katze hebt den Kopf.');
        else sagen('Es ist ' + zeit + ' Uhr. Jedenfalls hier.');
    }

    // --- Katze: wechselt alle 20 Minuten den Platz und ist manchmal weg ---
    const PLAETZE = ['bett', 'tisch', 'boden', 'fenster', 'boden', 'weg'];
    const katzenPlatz = () => PLAETZE[(Math.floor(Date.now() / 1200000) * 7 + 3) % 11 % PLAETZE.length];
    function fenster() {
        const d = new Date().getHours();
        if (katzenPlatz() === 'weg' && Math.random() < 0.3) sagen(T.katzeWeg);
        else sagen(zufall(d === 3 ? T.drei : (d >= 20 || d < 6 ? T.fensterNacht : T.fensterTag)));
    }
    function katze() {
        klang(Array.from({ length: 14 }, (_, i) => [52 + (i % 2) * 6, i * 0.07, 0.07, 'sawtooth', 0.06]));
        sagen(zufall(T.katze));
    }

    // --- Aufbau im Raum ---
    function neu(raum, klasse, html) {
        const d = el('fixed-item ' + klasse);
        d.innerHTML = html || '';
        raum.appendChild(d);
        return d;
    }
    function zusaetze(raum) {
        if (!eingerichtet() || raum.querySelector('.s-fenster')) return;
        neu(raum, 's-fenster', '<span class="f-strom"><svg viewBox="-25 -29 50 56" preserveAspectRatio="xMidYMid slice"><g class="st-weit" fill="none" stroke-linecap="round"><path d="M1.5 0.0 L3.0 0.9 L4.0 2.7 L4.0 5.1 L2.9 7.6 L0.6 9.8 L-2.7 11.2 L-6.7 11.3 L-11.0 9.9 L-15.0 6.9 L-18.0 2.4 L-19.5 -3.4 L-19.2 -9.8 L-16.6 -16.2 L-11.8 -21.8 L-5.2 -26.0 L2.9 -28.0 L11.8 -27.4 L20.5 -24.0 L28.0 -17.7 L33.6 -9.0 L36.5 1.4 L36.0 12.7 L31.9 23.8 L24.4 33.6" stroke="#2fb8ff" stroke-width="6" opacity="0.35"/><path d="M0.5 1.4 L0.0 3.2 L-1.4 4.6 L-3.6 5.4 L-6.3 5.1 L-9.1 3.6 L-11.5 0.9 L-12.8 -2.9 L-12.8 -7.4 L-11.2 -12.1 L-7.8 -16.4 L-2.8 -19.6 L3.4 -21.2 L10.2 -20.8 L17.1 -18.0 L23.1 -12.9 L27.6 -5.9 L29.7 2.7 L29.1 12.1 L25.5 21.2 L19.0 29.2 L9.9 35.1 L-1.0 38.2 L-12.8 37.7 L-24.4 33.6" stroke="#2fb8ff" stroke-width="6" opacity="0.35"/><path d="M-1.2 0.9 L-3.0 1.0 L-4.8 0.1 L-6.3 -1.8 L-6.8 -4.4 L-6.3 -7.6 L-4.4 -10.6 L-1.2 -13.1 L3.1 -14.5 L8.1 -14.4 L13.2 -12.5 L17.8 -8.8 L21.2 -3.4 L22.9 3.3 L22.4 10.7 L19.5 18.0 L14.1 24.4 L6.6 29.1 L-2.5 31.4 L-12.3 30.8 L-21.9 27.1 L-30.3 20.3 L-36.6 10.8 L-39.8 -0.5 L-39.5 -12.8" stroke="#2fb8ff" stroke-width="6" opacity="0.35"/><path d="M-1.2 -0.9 L-1.9 -2.5 L-1.6 -4.6 L-0.3 -6.5 L2.1 -7.9 L5.2 -8.3 L8.7 -7.5 L12.1 -5.2 L14.8 -1.6 L16.2 3.2 L16.0 8.7 L13.8 14.2 L9.8 19.2 L3.9 22.8 L-3.2 24.6 L-11.1 24.1 L-18.8 20.9 L-25.6 15.3 L-30.6 7.4 L-33.1 -2.2 L-32.5 -12.5 L-28.7 -22.6 L-21.6 -31.5 L-11.8 -38.0 L-0.0 -41.5" stroke="#2fb8ff" stroke-width="6" opacity="0.35"/><path d="M0.5 -1.4 L1.8 -2.6 L3.8 -2.9 L6.1 -2.2 L8.2 -0.4 L9.5 2.4 L9.8 6.0 L8.7 9.9 L6.0 13.6 L1.9 16.4 L-3.3 17.9 L-9.2 17.6 L-15.2 15.2 L-20.5 10.8 L-24.4 4.5 L-26.3 -3.1 L-25.7 -11.5 L-22.4 -19.7 L-16.5 -26.9 L-8.2 -32.1 L1.8 -34.8 L12.6 -34.2 L23.2 -30.3 L32.5 -23.0 L39.5 -12.8" stroke="#2fb8ff" stroke-width="6" opacity="0.35"/><path d="M1.2 0.8 L2.0 2.5 L1.7 4.5 L0.4 6.5 L-1.9 7.9 L-5.0 8.5 L-8.5 7.7 L-11.9 5.5 L-14.7 2.0 L-16.3 -2.8 L-16.2 -8.2 L-14.2 -13.8 L-10.3 -18.9 L-4.6 -22.7 L2.5 -24.7 L10.4 -24.4 L18.2 -21.5 L25.2 -16.0 L30.4 -8.2 L33.1 1.2 L32.9 11.6 L29.3 21.8 L22.5 30.8 L12.9 37.7 L1.2 41.5" stroke="#b45cff" stroke-width="4" opacity="0.55"/><path d="M-0.4 1.4 L-1.8 2.6 L-3.7 3.0 L-6.0 2.4 L-8.1 0.7 L-9.6 -2.1 L-10.0 -5.7 L-9.0 -9.6 L-6.4 -13.4 L-2.4 -16.3 L2.8 -17.9 L8.7 -17.8 L14.8 -15.6 L20.2 -11.4 L24.3 -5.2 L26.4 2.4 L26.0 10.7 L23.0 19.0 L17.2 26.4 L9.1 31.9 L-0.8 34.8 L-11.7 34.6 L-22.4 30.9 L-31.9 23.9 L-39.1 13.9" stroke="#b45cff" stroke-width="4" opacity="0.55"/><path d="M-1.5 0.0 L-3.0 -0.9 L-4.1 -2.6 L-4.2 -5.0 L-3.1 -7.5 L-0.9 -9.8 L2.4 -11.3 L6.4 -11.5 L10.7 -10.2 L14.8 -7.3 L17.9 -2.9 L19.6 2.8 L19.4 9.2 L17.0 15.7 L12.5 21.5 L5.9 25.8 L-2.1 28.1 L-11.0 27.7 L-19.8 24.5 L-27.5 18.5 L-33.4 10.0 L-36.5 -0.4 L-36.3 -11.7 L-32.6 -22.9 L-25.3 -32.9" stroke="#b45cff" stroke-width="4" opacity="0.55"/><path d="M-0.5 -1.4 L-0.1 -3.2 L1.2 -4.7 L3.5 -5.5 L6.2 -5.3 L9.0 -3.9 L11.4 -1.2 L12.9 2.5 L13.1 7.0 L11.5 11.8 L8.3 16.2 L3.4 19.5 L-2.8 21.3 L-9.7 21.1 L-16.6 18.5 L-22.7 13.6 L-27.4 6.6 L-29.8 -1.9 L-29.4 -11.2 L-26.1 -20.5 L-19.8 -28.7 L-10.9 -34.8 L-0.1 -38.2 L11.7 -38.1 L23.4 -34.3" stroke="#b45cff" stroke-width="4" opacity="0.55"/><path d="M1.2 -0.9 L3.0 -1.1 L4.8 -0.3 L6.3 1.6 L7.0 4.3 L6.5 7.4 L4.7 10.5 L1.6 13.1 L-2.7 14.6 L-7.7 14.6 L-12.8 12.9 L-17.5 9.3 L-21.1 4.0 L-23.0 -2.7 L-22.7 -10.1 L-20.0 -17.4 L-14.8 -24.0 L-7.4 -28.9 L1.6 -31.5 L11.4 -31.1 L21.1 -27.7 L29.8 -21.1 L36.3 -11.9 L39.8 -0.6 L39.8 11.7" stroke="#b45cff" stroke-width="4" opacity="0.55"/></g><g class="st-nah" fill="none" stroke-linecap="round"><path d="M1.5 0.4 L2.7 1.7 L3.2 3.6 L2.6 5.9 L0.9 8.1 L-1.8 9.7 L-5.4 10.2 L-9.3 9.3 L-13.1 6.9 L-16.2 3.0 L-18.0 -2.2 L-18.1 -8.1 L-16.1 -14.2 L-12.1 -19.8 L-6.1 -24.1 L1.4 -26.5 L9.8 -26.4 L18.2 -23.6 L25.7 -18.1 L31.6 -10.2 L34.8 -0.4 L35.0 10.4 L31.7 21.2 L25.0 31.0 L15.3 38.6" stroke="#9ff6ff" stroke-width="1.2" opacity="0.9"/><path d="M0.1 1.5 L-0.7 3.1 L-2.5 4.2 L-4.8 4.3 L-7.4 3.4 L-9.8 1.3 L-11.3 -2.0 L-11.7 -6.0 L-10.6 -10.4 L-7.9 -14.5 L-3.5 -17.8 L2.1 -19.7 L8.5 -19.7 L15.1 -17.6 L21.0 -13.2 L25.6 -6.8 L28.1 1.1 L28.1 10.0 L25.2 18.9 L19.5 26.9 L11.2 33.0 L0.9 36.5 L-10.4 36.7 L-21.7 33.4 L-31.9 26.5" stroke="#9ff6ff" stroke-width="1.2" opacity="0.9"/><path d="M-1.4 0.6 L-3.2 0.2 L-4.7 -1.1 L-5.6 -3.3 L-5.5 -6.0 L-4.2 -8.9 L-1.6 -11.4 L2.1 -13.0 L6.6 -13.3 L11.4 -12.0 L15.9 -8.9 L19.4 -4.1 L21.4 2.0 L21.4 8.9 L19.1 15.9 L14.4 22.2 L7.6 27.1 L-0.8 29.8 L-10.2 29.8 L-19.5 26.8 L-27.9 20.8 L-34.4 12.1 L-38.1 1.4 L-38.5 -10.4 L-35.1 -22.2" stroke="#9ff6ff" stroke-width="1.2" opacity="0.9"/><path d="M-1.0 -1.2 L-1.2 -2.9 L-0.4 -4.8 L1.4 -6.4 L4.0 -7.1 L7.1 -6.8 L10.3 -5.1 L13.0 -2.0 L14.7 2.1 L14.9 7.1 L13.3 12.3 L9.9 17.2 L4.7 21.0 L-1.8 23.1 L-9.2 23.1 L-16.7 20.6 L-23.4 15.6 L-28.6 8.4 L-31.5 -0.5 L-31.5 -10.3 L-28.4 -20.1 L-22.2 -29.0 L-13.2 -35.8 L-2.0 -39.8 L10.3 -40.2" stroke="#9ff6ff" stroke-width="1.2" opacity="0.9"/><path d="M0.8 -1.3 L2.4 -2.1 L4.4 -1.9 L6.5 -0.7 L8.0 1.6 L8.6 4.7 L8.0 8.2 L6.0 11.7 L2.5 14.6 L-2.2 16.4 L-7.6 16.5 L-13.3 14.7 L-18.5 11.0 L-22.5 5.4 L-24.8 -1.7 L-24.7 -9.5 L-22.1 -17.5 L-16.9 -24.6 L-9.3 -30.1 L0.0 -33.2 L10.4 -33.3 L20.7 -30.1 L30.0 -23.6 L37.2 -14.2 L41.4 -2.7" stroke="#9ff6ff" stroke-width="1.2" opacity="0.9"/></g><g class="st-blasen" fill="#dffcff"><circle class="blase b1" cx="22.0" cy="32.8" r="2.2"/><circle class="blase b2" cx="26.2" cy="13.5" r="1.6"/><circle class="blase b3" cx="-32.9" cy="13.3" r="1.3"/><circle class="blase b4" cx="-5.1" cy="22.9" r="1.8"/><circle class="blase b5" cx="41.1" cy="-5.8" r="1.4"/><circle class="blase b6" cx="21.3" cy="-17.4" r="1.1"/></g></svg><b class="st-kern"></b></span><span class="f-gestalt"></span><span class="f-kreuz"></span><span class="f-sims"></span>');
        neu(raum, 's-uhr', '<span class="u-kopf"><span class="u-blatt"><i class="z-std"></i><i class="z-min"></i></span></span><span class="u-leib"><span class="u-pendel"></span></span><span class="u-fuss"></span>');
        neu(raum, 's-gramo', '<svg viewBox="0 0 46 60" width="46" height="60"><path d="M12 49 L9 59 M38 49 L41 59" stroke="#3b2113" stroke-width="3" fill="none"/><rect x="7" y="46" width="36" height="3.5" rx="1" fill="#5a361f"/><rect x="10" y="36" width="31" height="10" rx="1.5" fill="#6d4326" stroke="#1c0d06"/><path d="M11 39 H40" stroke="#d9a441" stroke-width="0.8"/><path d="M41 41 H45 V45" stroke="#c9992f" stroke-width="1.4" fill="none"/><circle cx="45" cy="45.5" r="1.6" fill="#f1d48a"/><ellipse cx="25" cy="35.5" rx="14" ry="3.8" fill="#0d0d0d" stroke="#555" stroke-width="0.8"/><ellipse class="g-rille" cx="25" cy="35.5" rx="9.5" ry="2.5" fill="none" stroke="#777" stroke-width="0.7"/><ellipse cx="25" cy="35.5" rx="3.6" ry="1.2" fill="#b3271f"/><path d="M36 35 C41 28 39 20 29 20.5" stroke="#c9992f" stroke-width="3.6" fill="none" stroke-linecap="round"/><path d="M30 18.5 C23 17 17 10 13 1.5 L6 23.5 C14 21.5 22 21.5 30 23 Z" fill="#c9992f" stroke="#6b4a10" stroke-width="0.8"/><path d="M29 20 L13 5 M29 21.5 L9 19" stroke="#f6dd9a" stroke-width="0.8" fill="none"/><ellipse cx="9.5" cy="12.5" rx="6.2" ry="11.6" transform="rotate(18 9.5 12.5)" fill="#e8bd55" stroke="#fbe7a6" stroke-width="1.4"/><ellipse cx="10" cy="12.7" rx="3.6" ry="7.6" transform="rotate(18 10 12.7)" fill="#7a5410"/><ellipse cx="11" cy="13" rx="1.6" ry="3.4" transform="rotate(18 11 13)" fill="#2a1a03"/></svg><span class="g-note n1">♪</span><span class="g-note n2">♫</span>');
        const platz = katzenPlatz();
        if (platz !== 'weg') {
            neu(raum, 's-katze auf-' + platz, '<svg viewBox="0 0 30 24" width="28" height="22"><path class="k-schwanz" d="M22 20 Q30 19 27 11" fill="none" stroke="#c9884a" stroke-width="3" stroke-linecap="round"/><ellipse cx="17" cy="17" rx="9" ry="6.5" fill="#d99a55"/><circle cx="9" cy="11" r="6" fill="#e0a562"/><path d="M4 8 L4.5 1.5 L9 6 Z M10 6 L14.5 2 L14.5 9 Z" fill="#c9884a"/><path d="M19 11 q1 4 -1 7 M23 13 q1 3 -1 6" stroke="#b0723a" stroke-width="1.4" fill="none"/><circle cx="6.8" cy="10.5" r="1.1" fill="#153b12"/><circle cx="11.2" cy="10.5" r="1.1" fill="#153b12"/><path d="M8.2 13 L9.8 13 L9 14 Z" fill="#7a3b3b"/></svg>');
        }
        stelleUhr();
    }
    function antippbar(raum, auswahl, tat) {
        const k = raum.querySelector(auswahl);
        if (!k || k.dataset.tippbar) return;
        k.dataset.tippbar = '1';
        k.classList.add('s-tippbar');
        k.addEventListener('click', (e) => { e.stopPropagation(); if (window.vibriere) window.vibriere(15); tat(k); });
    }
    function beleben() {
        const raum = grosserRaum();
        if (!raum) return;
        antippbar(raum, '.item-offiziers-bett', bett);
        antippbar(raum, '.item-offiziers-desk', logbuch);
        antippbar(raum, '.holo-globus', globus);
        antippbar(raum, '.item-offiziers-bar', vitrine);
        antippbar(raum, '.item-offiziers-bild', gemaelde);
        antippbar(raum, '.s-fenster', fenster);
        antippbar(raum, '.s-uhr', uhr);
        antippbar(raum, '.s-gramo', grammophon);
        antippbar(raum, '.s-katze', katze);
    }
    function nachbauen() {
        const raum = document.getElementById(window._roomAreaTargetId || 'room-area');
        if (!raum || !raum.querySelector('[class*="item-offiziers-"]')) return;
        zusaetze(raum);
        beleben();
    }

    const altesAufstellen = window.reloadFurniture;
    window.reloadFurniture = (typ) => {
        altesAufstellen(typ);
        if (typ !== RAUM) return;
        nachbauen();
        const raum = grosserRaum();
        if (raum) zeichneNacht(raum);
    };
    const altesSpawnen = window.spawnFurniture;
    window.spawnFurniture = (typ, anzahl) => {
        altesSpawnen(typ, anzahl);
        if (MOEBEL.includes(typ)) nachbauen();
    };
    const altesSchliessen = window.closeRoom;
    window.closeRoom = function (...args) {
        grammophonAus();
        nacht = false;
        return altesSchliessen.apply(this, args);
    };
    document.addEventListener('visibilitychange', () => { if (document.hidden) grammophonAus(); });

    // Falls der Bunker schon gezeichnet ist, die Vorschau der Suite einmal nachziehen.
    document.querySelectorAll('[id^="bunker-room-"]').forEach(raum => {
        if (raum.querySelector('[class*="item-offiziers-"]')) { const alt = window._roomAreaTargetId; window._roomAreaTargetId = raum.id; nachbauen(); window._roomAreaTargetId = alt; }
    });
})();

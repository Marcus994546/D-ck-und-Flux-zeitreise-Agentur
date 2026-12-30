// ============================================================
// OFFIZIERS-SUITE: antippbare Möbel, Fenster, Wanduhr, Grammophon und Katze.
// Reine Atmosphäre - es gibt hier nichts zu verdienen. Die Texte liegen verpackt in T,
// damit niemand beim Blick in die Datei über eine Auflösung stolpert.
// ============================================================
(function () {
    const RAUM = 'OSZILLATIONS-KAMMER';
    const T = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob('eyJzZWx0c2FtIjpbIkhldXRlIE5hY2h0IGJpbiBpY2ggdm9uIGRlciBTdGlsbGUgYXVmZ2V3YWNodC4gQWxzIGljaCBkYXMgTGljaHQgYW5tYWNoZW4gd29sbHRlLCB3YXIgbWlyLCBhbHMgaMOkdHRlIHNpY2ggYW4gZGVyIFdhbmQgZXR3YXMgenVyw7xja2dlc2Nob2Jlbi4iLCJJbSBEdW5rZWxuIGzDpGNoZWx0IHNpZSBhbmRlcnMuIEljaCBoYWJlIGxhbmdlIGhpbmdlc2VoZW4uIERhbm4gaGFiZSBpY2ggc2llIGFuZ2VmYXNzdCDigJMgdW5kIGRlbiBSYWhtZW4gc29mb3J0IGxvc2dlbGFzc2VuLiIsIkRhaGludGVyIHdpbGwgZXR3YXMgZWluIEphaHIgaMO2cmVuLiBOaWNodCBtZWluZXMuIElocmVzOiBkYXMgSmFociwgaW4gZGVtIGlociBMw6RjaGVsbiBiZWdhbm4uIiwiRGllIEthdHplIHNhw58gdm9yIGRlbSBGZW5zdGVyIHVuZCBoYXQgZXR3YXMgbWl0IGRlbiBBdWdlbiB2ZXJmb2xndCwgZGFzIGbDvHIgbWljaCBuaWNodCBkYSB3YXIuIiwiSWNoIGhhYmUgaW0gTG9nYnVjaCBlaW5lIFNlaXRlIGdlZnVuZGVuLCBkaWUgaW4gbWVpbmVyIEhhbmRzY2hyaWZ0IGdlc2NocmllYmVuIGlzdC4gU2llIGlzdCB2b20gbsOkY2hzdGVuIERpZW5zdGFnLiIsIlVtIGRyZWkgVWhyIHN0YW5kIGplbWFuZCBkcmF1w59lbi4gRHJhdcOfZW4gZ2lidCBlcyBuaWNodHMsIHdvcmF1ZiBtYW4gc3RlaGVuIGthbm4uIiwiRGllIFN0aW1tZ2FiZWwgaW0gQXJjaGl2IGhhdCBnZWtsdW5nZW4uIEt1cnogZGFuYWNoIGhhYmUgaWNoIHNpZSBhbmdlc2NobGFnZW4uIiwiV2VyIGhhdCBtZWluIEdsYXMgYXVzZ2V0cnVua2VuPyBEaWUgS2F0emUgYmVzdHJlaXRldCBhbGxlcy4iXSwiYnJpZWYiOiJXZXIgYXVjaCBpbW1lciBkdSBiaXN0OlxuXG5EdSBoYXN0IG5hY2hnZXNlaGVuLiBEYXMgdHVuIGRpZSB3ZW5pZ3N0ZW4sIHNpZSBzZWhlbiBudXIgZGFzIEzDpGNoZWxuLlxuXG5JY2ggaGFiZSBpbiBkaWVzZW0gWmltbWVyIGzDpG5nZXIgZ2V3b2hudCwgYWxzIGRpZSBBa3RlbiBiZWhhdXB0ZW4uIERpZSBLYXR6ZSB3YXIgc2Nob24gZGEsIGFscyBpY2gga2FtLiBTaWUgd2lyZCBub2NoIGRhIHNlaW4sIHdlbm4gZHUgZ2Voc3QuXG5cbkRpZSBQbGF0dGUgZ2Vow7ZydCBqZXR6dCBkaXIuIFNwaWVsIHNpZSBuaWNodCB6dSBvZnQuIE1hbmNoZSBMaWVkZXIgbWVya2VuIHNpY2gsIHdlciB6dWjDtnJ0LlxuXG7igJQgZGVyIEFnZW50IHZvciBkaXIiLCJ0cmlua3NwcnVlY2hlIjpbIkF1ZiBhbGxlLCBkaWUgbm9jaCBuaWNodCBnZWJvcmVuIHNpbmQuIiwiQXVmIGdlc3Rlcm4uIEVzIGtvbW10IGJlc3RpbW10IHdpZWRlci4iLCJBdWYgZGVuIEF1Znp1ZywgZGVyIGltbWVyIHDDvG5rdGxpY2ggaXN0LiBGYXN0IGltbWVyLiIsIkF1ZiBkaWUgS2F0emUuIFdlbSBhdWNoIGltbWVyIHNpZSBnZWjDtnJ0LiIsIkF1ZiA3OSBuYWNoIENocmlzdHVzLiBOaWUgd2llZGVyLiIsIkF1ZiBkaWUgWnVrdW5mdCDigJMgaWNoIHdhciBkYSwgc2llIGlzdCBnYW56IGluIE9yZG51bmcuIiwiQXVmIGRlbiwgZGVyIGRpZXNlcyBHbGFzIHZvciBtaXIgYmVudXR6dCBoYXQuIiwiQXVmIGVpbiBsYW5nZXMgTGViZW4uIE1laHJlcmUsIHdlbm4gbsO2dGlnLiIsIlByb3N0LiBVbmQga2VpbiBXb3J0IGRhdm9uIGltIEJlcmljaHQuIiwiQXVmIGRhcyBKYWhyLCBkYXMgZXMgbmllIGdhYi4iXSwibGFlY2hlbG4iOlsiU2llIGzDpGNoZWx0LiIsIlNpZSBsw6RjaGVsdCBub2NoIGltbWVyLiIsIkhhdCBzaWUgZ2VyYWRlIGdlYmxpbnplbHQ/IiwiSWhyIEJsaWNrIGZvbGd0IGRpci4iLCJEZXIgUmFobWVuIGlzdCBzdGF1YmZyZWkuIFdlciBwdXR6dCBkZW4/IiwiU2llIHdlacOfIGV0d2FzLiJdLCJmZW5zdGVyVGFnIjpbIkRyYXXDn2VuIHppZWh0IGRhcyAxNC4gSmFocmh1bmRlcnQgdm9yYmVpLiIsIkVpbiBTY2h3YXJtIExpY2h0cHVua3RlIHRyZWlidCB2b3LDvGJlci4gVmllbGxlaWNodCBKYWhyZXN6YWhsZW4uIiwiRsO8ciBlaW5lbiBNb21lbnQgd2FyIGRhIGVpbmUgU3RhZHQuIEpldHp0IG5pY2h0IG1laHIuIiwiRGllIFN0csO2bXVuZyBpc3QgaGV1dGUgcnVoaWcuIl0sImZlbnN0ZXJOYWNodCI6WyJOYWNodHMgZmxpZcOfdCBkaWUgWmVpdCBsYW5nc2FtZXIuIFNhZ3QgbWFuLiIsIkRhIGRyYXXDn2VuIGlzdCBlcyBzZWhyIGR1bmtlbCB1bmQgc2VociB3ZWl0LiIsIkVpbiBMaWNodCBhbnR3b3J0ZXQgZGVpbmVtIExpY2h0LiIsIklyZ2VuZHdvIGRvcnQgZHLDvGJlbiBpc3QgZXMgZ2VyYWRlIE1pdHRhZy4iXSwiZHJlaSI6WyJEdSBzaWVoc3QgaGluLiBFcyBzaWVodCB6dXLDvGNrLiBEYW5uIGlzdCBlcyB3ZWcuIiwiRGllIFNjaGVpYmUgaXN0IHZvbiBhdcOfZW4gYmVzY2hsYWdlbi4iXSwia2F0emUiOlsiRGllIEthdHplIHNjaG51cnJ0LiIsIkRpZSBLYXR6ZSDDtmZmbmV0IGVpbiBBdWdlIHVuZCBzY2hsaWXDn3QgZXMgd2llZGVyLiIsIkRpZSBLYXR6ZSB0dXQgc28sIGFscyB3w6Ryc3QgZHUgbmljaHQgZGEuIiwiTWlhdS4gSXJnZW5kd2llIGtsYW5nIGRhcyB3aWUgZWluZSBVaHJ6ZWl0LiIsIkRpZSBLYXR6ZSBzdHJlY2t0IHNpY2ggZHVyY2ggZHJlaSBKYWhyaHVuZGVydGUuIl0sImthdHplV2VnIjoiRGllIEthdHplIGlzdCBnZXJhZGUgbmljaHQgZGEuIEtlaW5lciB3ZWnDnywgd2FubiBzaWUgaXN0LiJ9'), c => c.charCodeAt(0))));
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
    const MOEBEL = ['offiziers_bett', 'offiziers_desk', 'offiziers_bar', 'offiziers_bild', 'offiziers_fenster', 'offiziers_uhr', 'offiziers_gramo'];
    const zufall = (liste) => liste[Math.floor(Math.random() * liste.length)];
    const sagen = (text) => { if (window.showInfoToast) window.showInfoToast(text); };
    const hat = (k) => (parseInt(inventory[k]) || 0) > 0;
    const eingerichtet = () => MOEBEL.every(hat); // erst dann zieht die Katze ein
    // Sätze über Dinge, die es noch nicht gibt, bleiben ungesagt.
    const passt = (text) => (!/Katze/.test(text) || eingerichtet()) && (!/Fenster|Draußen|draußen/.test(text) || hat('offiziers_fenster'))
        && (!/Grammophon/.test(text) || hat('offiziers_gramo')) && (!/geschlafen/.test(text) || hat('offiziers_bett'));
    const starter = () => window.kraftAgent(); // Starter-Agent, sonst der Chef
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

    // Grammophon: eigene kleine Stücke als Notenfolgen (Halbtöne ab A4, Länge in Schlägen).
    // Jedes Antippen legt eine Platte auf, der Reihe nach; welche als Nächstes kommt, merkt sich das Gerät.
    const STUECKE = [
        { name: 'Walzer für gestern', takt: 0.34, noten: [[0,2],[4,1],[7,2],[4,1],[9,2],[7,1],[4,3],[2,2],[5,1],[9,2],[5,1],[7,2],[4,1],[0,3]] },
        { name: 'Abend im Orbit', takt: 0.42, noten: [[-5,2],[2,2],[5,1],[4,1],[2,2],[-3,2],[4,2],[7,1],[5,1],[4,2],[-5,2],[0,4]] },
        { name: 'Der kleine Uhrmacher', takt: 0.22, noten: [[7,1],[12,1],[7,1],[12,1],[9,1],[14,1],[9,1],[14,1],[11,1],[16,1],[14,1],[11,1],[12,2],[7,2],[0,3]] },
        { name: 'Regen über Pompeji', takt: 0.4, noten: [[7,2],[3,1],[5,1],[7,2],[12,2],[10,1],[8,1],[7,3],[5,1],[3,2],[5,1],[2,1],[0,4]] },
        { name: 'Tee um fünf', takt: 0.28, noten: [[3,1],[7,1],[10,2],[12,1],[10,1],[7,2],[8,1],[7,1],[5,2],[10,1],[8,1],[7,1],[5,1],[3,3],[5,1],[7,1],[8,2],[5,1],[7,1],[3,4]] },
        { name: 'Sternenkutsche', takt: 0.3, noten: [[-2,2],[2,1],[5,2],[7,1],[5,2],[2,1],[3,2],[7,1],[5,2],[2,1],[0,2],[2,1],[5,2],[9,1],[10,3],[5,2],[2,1],[-2,3]] },
        { name: 'Nachtschicht', takt: 0.36, noten: [[-7,2],[-4,1],[-2,1],[-1,1],[0,2],[3,1],[0,2],[-2,1],[-4,2],[-7,1],[-4,1],[-2,1],[0,1],[-2,1],[-7,4]] },
        { name: 'Polka im Aufzug', takt: 0.18, noten: [[-4,1],[0,1],[3,1],[0,1],[5,1],[3,1],[0,2],[1,1],[5,1],[8,1],[5,1],[7,1],[3,1],[0,2],[-4,1],[0,1],[3,1],[0,1],[5,1],[3,1],[0,2],[3,1],[5,1],[7,1],[8,1],[3,2],[-4,3]] },
        { name: 'Die Katze träumt', takt: 0.5, art: 'sine', noten: [[2,2],[4,1],[2,1],[-1,2],[-5,2],[-3,1],[-1,1],[2,2],[4,2],[7,3],[4,1],[2,4]] },
        { name: 'Marsch der Offiziere', takt: 0.25, noten: [[3,2],[3,1],[3,1],[7,2],[10,2],[8,1],[7,1],[5,1],[7,1],[3,2],[-2,2],[3,1],[5,1],[7,2],[8,1],[7,1],[5,2],[10,2],[3,4]] },
        { name: 'Mondfahrt 2071', takt: 0.24, noten: [[0,1],[4,1],[7,1],[11,1],[12,2],[11,1],[7,1],[-3,1],[0,1],[4,1],[7,1],[9,2],[7,1],[4,1],[-7,1],[-3,1],[0,1],[5,1],[4,2],[-1,2],[0,4]] },
        { name: 'Abschied von gestern', takt: 0.38, noten: [[-5,2],[-2,1],[3,2],[2,1],[0,2],[-2,1],[-5,3],[-4,2],[0,1],[3,2],[5,1],[2,3],[-2,3],[-5,4]] }
    ];
    const GEHEIM = { name: 'Platte ohne Etikett', takt: 0.5, noten: [[-12,3],[-11,1],[-5,2],[-6,2],[0,3],[-1,1],[-5,2],[-12,4],[1,2],[0,6]] };
    let spielt = null;
    function grammophonAus() {
        if (!spielt) return;
        clearTimeout(spielt.ende);
        spielt.oszis.forEach(o => { try { o.stop(); } catch (e) {} });
        if (spielt.musik) spielt.musik.play().catch(() => {});
        spielt = null;
        document.querySelectorAll('.s-gramo').forEach(g => g.classList.remove('laeuft'));
        tanzEnde();
    }
    function grammophon() {
        if (spielt) { grammophonAus(); return; }
        if (!tonAn()) { sagen('Der Ton ist in den Einstellungen ausgeschaltet.'); return; }
        // Solange das Grammophon läuft, macht die Hintergrundmusik Pause.
        const hintergrund = window.hintergrundMusik;
        const musik = hintergrund && !hintergrund.paused ? hintergrund : null;
        if (musik) musik.pause();
        spielt = { oszis: [], ende: null, musik };
        document.querySelectorAll('.s-gramo').forEach(g => g.classList.add('laeuft'));
        legeAuf();
    }
    function legeAuf() {
        const platten = suite().safe ? STUECKE.concat(GEHEIM) : STUECKE;
        const nr = (parseInt(localStorage.getItem('flux_suite_platte'), 10) || 0) % platten.length;
        localStorage.setItem('flux_suite_platte', nr + 1);
        const stueck = platten[nr];
        const oszis = [];
        let t = 0.05;
        try {
            stueck.noten.forEach(([halb, laenge]) => {
                const dauer = laenge * stueck.takt, f = 440 * Math.pow(2, halb / 12);
                ton(f, t, dauer * 1.1, stueck.art || 'triangle', 0.09, oszis);
                ton(f / 2, t, dauer * 0.9, 'sine', 0.05, oszis);
                t += dauer;
            });
        } catch (e) { grammophonAus(); return; }
        spielt.oszis = oszis;
        spielt.ende = setTimeout(grammophonAus, t * 1000 + 300); // eine Platte je Antippen
        sagen('♪ ' + stueck.name);
        tanzen(stueck.takt);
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
        if (!letzter) text = 'Neues Quartier bezogen. Noch riecht alles nach frischem Holz.';
        else if (nr % 3 === 0 && !s.safe) { const i = s.hinweis || 0; text = T.seltsam[i % 3]; s.hinweis = i + 1; }
        else if (nr % 3 === 0 && T.seltsam.slice(3).some(passt)) { const rest = T.seltsam.slice(3).filter(passt); text = rest[(s.seltsam || 0) % rest.length]; s.seltsam = (s.seltsam || 0) + 1; }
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
            text = zufall(allgemein.filter(passt));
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
        sagen('„' + zufall(T.trinksprueche.filter(passt)) + '“');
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
        if (eingerichtet() && katzenPlatz() === 'weg' && Math.random() < 0.3) sagen(T.katzeWeg);
        else sagen(zufall(d === 3 ? T.drei : (d >= 20 || d < 6 ? T.fensterNacht : T.fensterTag)));
    }
    function katze() {
        klang(Array.from({ length: 14 }, (_, i) => [52 + (i % 2) * 6, i * 0.07, 0.07, 'sawtooth', 0.06]));
        sagen(zufall(T.katze));
    }

    // --- Aufbau im Raum ---
    const KATZENBILD = '<svg viewBox="0 0 30 24" width="28" height="22"><path class="k-schwanz" d="M22 20 Q30 19 27 11" fill="none" stroke="#c9884a" stroke-width="3" stroke-linecap="round"/><ellipse cx="17" cy="17" rx="9" ry="6.5" fill="#d99a55"/><circle cx="9" cy="11" r="6" fill="#e0a562"/><path d="M4 8 L4.5 1.5 L9 6 Z M10 6 L14.5 2 L14.5 9 Z" fill="#c9884a"/><path d="M19 11 q1 4 -1 7 M23 13 q1 3 -1 6" stroke="#b0723a" stroke-width="1.4" fill="none"/><circle cx="6.8" cy="10.5" r="1.1" fill="#153b12"/><circle cx="11.2" cy="10.5" r="1.1" fill="#153b12"/><path d="M8.2 13 L9.8 13 L9 14 Z" fill="#7a3b3b"/></svg>';

    // Läuft Musik, tanzt die Katze im Takt. War sie gerade weg, lockt die Musik sie her.
    function tanzen(takt) {
        const raum = grosserRaum();
        if (!raum || !raum.querySelector('.s-gramo')) return;
        let k = raum.querySelector('.s-katze');
        if (!k) {
            if (!eingerichtet()) return;
            k = neu(raum, 's-katze auf-boden gast', KATZENBILD);
            antippbar(raum, '.s-katze', katze);
        }
        k.style.setProperty('--takt', (takt < 0.25 ? takt * 4 : takt * 2) + 's');
        k.classList.add('tanzt');
    }
    function tanzEnde() {
        document.querySelectorAll('.s-katze.tanzt').forEach(k => k.classList.contains('gast') ? k.remove() : k.classList.remove('tanzt'));
    }
    function neu(raum, klasse, html) {
        const d = el('fixed-item ' + klasse);
        d.innerHTML = html || '';
        raum.appendChild(d);
        return d;
    }
    function zusaetze(raum) {
        if (hat('offiziers_fenster') && !raum.querySelector('.s-fenster')) neu(raum, 's-fenster', '<span class="f-strom"><svg viewBox="-25 -29 50 56" preserveAspectRatio="xMidYMid slice" fill="none" stroke-linecap="round"><g transform="rotate(0)"><path class="strich" d="M24 0h13" stroke="#eafff0" style="animation-delay:0.00s"/></g><g transform="rotate(138)"><path class="strich" d="M31 0h18" stroke="#39ff88" style="animation-delay:-1.66s"/></g><g transform="rotate(275)"><path class="strich" d="M27 0h13" stroke="#12c96a" style="animation-delay:-0.10s"/></g><g transform="rotate(53)"><path class="strich" d="M34 0h18" stroke="#39ff88" style="animation-delay:-1.00s"/></g><g transform="rotate(190)"><path class="strich" d="M30 0h13" stroke="#12c96a" style="animation-delay:-0.67s"/></g><g transform="rotate(328)"><path class="strich" d="M26 0h18" stroke="#eafff0" style="animation-delay:-0.82s"/></g><g transform="rotate(105)"><path class="strich" d="M33 0h13" stroke="#12c96a" style="animation-delay:-1.13s"/></g><g transform="rotate(243)"><path class="strich" d="M29 0h18" stroke="#39ff88" style="animation-delay:-0.30s"/></g><g transform="rotate(20)"><path class="strich" d="M25 0h13" stroke="#12c96a" style="animation-delay:-1.21s"/></g><g transform="rotate(158)"><path class="strich" d="M32 0h18" stroke="#39ff88" style="animation-delay:-0.83s"/></g><g transform="rotate(295)"><path class="strich" d="M28 0h13" stroke="#eafff0" style="animation-delay:-0.05s"/></g><g transform="rotate(73)"><path class="strich" d="M24 0h18" stroke="#39ff88" style="animation-delay:-0.32s"/></g><g transform="rotate(210)"><path class="strich" d="M31 0h13" stroke="#12c96a" style="animation-delay:-1.48s"/></g><g transform="rotate(348)"><path class="strich" d="M27 0h18" stroke="#39ff88" style="animation-delay:-0.01s"/></g><g transform="rotate(125)"><path class="strich" d="M34 0h13" stroke="#12c96a" style="animation-delay:-0.33s"/></g><g transform="rotate(263)"><path class="strich" d="M30 0h18" stroke="#eafff0" style="animation-delay:-0.80s"/></g><g transform="rotate(40)"><path class="strich" d="M26 0h13" stroke="#12c96a" style="animation-delay:-1.67s"/></g><g transform="rotate(178)"><path class="strich" d="M33 0h18" stroke="#39ff88" style="animation-delay:-0.78s"/></g><g transform="rotate(315)"><path class="strich" d="M29 0h13" stroke="#12c96a" style="animation-delay:-1.16s"/></g><g transform="rotate(93)"><path class="strich" d="M25 0h18" stroke="#39ff88" style="animation-delay:-0.58s"/></g><g transform="rotate(230)"><path class="strich" d="M32 0h13" stroke="#eafff0" style="animation-delay:-1.37s"/></g><g transform="rotate(8)"><path class="strich" d="M28 0h18" stroke="#39ff88" style="animation-delay:-1.00s"/></g><g transform="rotate(145)"><path class="strich" d="M24 0h13" stroke="#12c96a" style="animation-delay:-1.19s"/></g><g transform="rotate(283)"><path class="strich" d="M31 0h18" stroke="#39ff88" style="animation-delay:-1.05s"/></g><g transform="rotate(60)"><path class="strich" d="M27 0h13" stroke="#12c96a" style="animation-delay:-1.56s"/></g><g transform="rotate(198)"><path class="strich" d="M34 0h18" stroke="#eafff0" style="animation-delay:-1.21s"/></g><g transform="rotate(335)"><path class="strich" d="M30 0h13" stroke="#12c96a" style="animation-delay:-0.91s"/></g><g transform="rotate(113)"><path class="strich" d="M26 0h18" stroke="#39ff88" style="animation-delay:-1.80s"/></g><g transform="rotate(250)"><path class="strich" d="M33 0h13" stroke="#12c96a" style="animation-delay:-1.51s"/></g><g transform="rotate(28)"><path class="strich" d="M29 0h18" stroke="#39ff88" style="animation-delay:-1.04s"/></g></svg><b class="st-kern"></b></span><span class="f-gestalt"></span><span class="f-kreuz"></span><span class="f-sims"></span>');
        if (hat('offiziers_uhr') && !raum.querySelector('.s-uhr')) neu(raum, 's-uhr', '<span class="u-kopf"><span class="u-blatt"><i class="z-std"></i><i class="z-min"></i></span></span><span class="u-leib"><span class="u-pendel"></span></span><span class="u-fuss"></span>');
        if (hat('offiziers_gramo') && !raum.querySelector('.s-gramo')) neu(raum, 's-gramo', '<svg viewBox="0 0 46 60" width="46" height="60"><path d="M12 49 L9 59 M38 49 L41 59" stroke="#3b2113" stroke-width="3" fill="none"/><rect x="7" y="46" width="36" height="3.5" rx="1" fill="#5a361f"/><rect x="10" y="36" width="31" height="10" rx="1.5" fill="#6d4326" stroke="#1c0d06"/><path d="M11 39 H40" stroke="#d9a441" stroke-width="0.8"/><path d="M41 41 H45 V45" stroke="#c9992f" stroke-width="1.4" fill="none"/><circle cx="45" cy="45.5" r="1.6" fill="#f1d48a"/><ellipse cx="25" cy="35.5" rx="14" ry="3.8" fill="#0d0d0d" stroke="#555" stroke-width="0.8"/><ellipse class="g-rille" cx="25" cy="35.5" rx="9.5" ry="2.5" fill="none" stroke="#777" stroke-width="0.7"/><ellipse cx="25" cy="35.5" rx="3.6" ry="1.2" fill="#b3271f"/><path d="M36 35 C41 28 39 20 29 20.5" stroke="#c9992f" stroke-width="3.6" fill="none" stroke-linecap="round"/><path d="M30 18.5 C23 17 17 10 13 1.5 L6 23.5 C14 21.5 22 21.5 30 23 Z" fill="#c9992f" stroke="#6b4a10" stroke-width="0.8"/><path d="M29 20 L13 5 M29 21.5 L9 19" stroke="#f6dd9a" stroke-width="0.8" fill="none"/><ellipse cx="9.5" cy="12.5" rx="6.2" ry="11.6" transform="rotate(18 9.5 12.5)" fill="#e8bd55" stroke="#fbe7a6" stroke-width="1.4"/><ellipse cx="10" cy="12.7" rx="3.6" ry="7.6" transform="rotate(18 10 12.7)" fill="#7a5410"/><ellipse cx="11" cy="13" rx="1.6" ry="3.4" transform="rotate(18 11 13)" fill="#2a1a03"/></svg><span class="g-note n1">♪</span><span class="g-note n2">♫</span>');
        const platz = katzenPlatz();
        if (eingerichtet() && platz !== 'weg' && !raum.querySelector('.s-katze')) {
            neu(raum, 's-katze auf-' + platz, KATZENBILD);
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
        if (!raum) return;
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

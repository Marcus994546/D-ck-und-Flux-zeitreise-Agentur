// ============================================================
// IMPULS-KONDENSATOR: Sichtfenster-Kammer, Schaltpult mit Sprechverbindung, Lebenszeichen, Gefallenen-Tafel,
// Test-Ente und Hufeisen. Alles nur Anschauung: Die Überlebenschance (70 %) steht in base-app.js und wird
// weiterhin erst am Ende des Zyklus ausgewürfelt (tickAgents in base-app.js).
// ============================================================
(function () {
    const RAUM = 'IMPULS-KONDENSATOR';
    const NEUE = ['impuls_kammer', 'impuls_pult', 'impuls_monitor', 'impuls_tafel', 'impuls_ente', 'impuls_eisen'];
    const ALLE = NEUE.concat('impuls_kern', 'supraleiter', 'decken_entlader');
    const zufall = (liste) => liste[Math.floor(Math.random() * liste.length)];
    const sagen = (text) => { if (window.showInfoToast) window.showInfoToast(text); };
    const hat = (k) => (parseInt(inventory[k]) || 0) > 0;
    const el = (klasse, text) => { const d = document.createElement('div'); d.className = klasse; if (text !== undefined) d.textContent = text; return d; };
    const name = (a) => (a && a.name) || (a && a.isStarter ? 'Starter-Agent' : 'Agent');
    const starter = () => window.kraftAgent(); // Starter-Agent, sonst der Chef
    const drin = () => (gameState.agents || []).filter(a => a.state === 'working' && a.location === RAUM)
        .sort((a, b) => rest(a) - rest(b));
    const rest = (a) => a.taskStartTs + a.taskDurationMs - Date.now();
    const anteil = (a) => Math.max(0, Math.min(1, 1 - rest(a) / a.taskDurationMs));
    const grosserRaum = () => (window._roomAreaTargetId || 'room-area') === 'room-area' ? document.getElementById('room-area') : null;
    const raumOffen = () => window._offenerRaum === RAUM && !document.hidden
        && document.getElementById('interior-screen').style.display === 'flex';

    // Strichliste der Basis. Frühere Verluste stehen schon im Friedhof und werden nachgetragen.
    function daten() {
        if (!gameState.impuls || typeof gameState.impuls !== 'object') gameState.impuls = {};
        const s = gameState.impuls;
        if (!Array.isArray(s.gefallen)) s.gefallen = [];
        (gameState.deadAgents || []).filter(d => d.diedIn === RAUM).forEach(d => {
            if (!s.gefallen.some(g => g.id === d.id && Math.abs(g.ts - d.diedAt) < 60000)) {
                s.gefallen.push({ id: d.id, name: name(d), level: d.level, ts: d.diedAt });
            }
        });
        return s;
    }

    // Nur wer noch im Friedhof liegt, ist geblieben. Wiederbelebte stehen nicht mehr auf der Tafel.
    const geblieben = () => daten().gefallen.filter(g => (gameState.deadAgents || []).some(d => d.id === g.id));

    // --- Ton: kurz, selbst erzeugt, nie bei ausgeschaltetem Ton ---
    function klang(liste) {
        if (window.klickTonAktiv === false) return;
        try {
            const ac = window.holeKlang();
            liste.forEach(([freq, start, dauer, art, laut]) => {
                const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + start;
                o.type = art; o.frequency.setValueAtTime(freq, t);
                g.gain.setValueAtTime(0.0001, t);
                g.gain.exponentialRampToValueAtTime(laut, t + 0.02);
                g.gain.exponentialRampToValueAtTime(0.0001, t + dauer);
                o.connect(g); g.connect(ac.destination);
                o.start(t); o.stop(t + dauer + 0.05);
                o.onended = () => g.disconnect();
            });
        } catch (e) {}
    }

    // --- Bilder ---
    const figur = (rand, stern) => '<svg viewBox="0 0 20 46" width="20" height="46"><circle cx="10" cy="8" r="6.5" fill="#101a2c" stroke="' + rand + '" stroke-width="1.3"/>'
        + '<rect x="6.5" y="5.5" width="7" height="3.6" rx="1.6" fill="' + rand + '" opacity="0.85"/>'
        + '<path d="M5 16 Q10 13.5 15 16 L16 31 L4 31 Z" fill="#14213a" stroke="' + rand + '" stroke-width="1.2"/>'
        + '<path d="M5 17 L1.5 29 M15 17 L18.5 29 M7.5 31 L6.5 44 M12.5 31 L13.5 44" stroke="' + rand + '" stroke-width="2.2" fill="none" stroke-linecap="round"/>'
        + (stern ? '<text x="10" y="25.5" font-size="8" text-anchor="middle" fill="#ffd45c">★</text>' : '') + '</svg>';
    const ENTE = '<svg viewBox="0 0 26 22" width="26" height="22"><path class="e-leib" d="M4 12 Q2 8 6 9 Q9 11 12 11 Q11 3 17 3 Q22 3 22 8 Q22 11 20 12 Q23 20 13 20 Q5 20 4 12 Z" fill="#ffd23c"/><path class="e-schnabel" d="M21.5 7 L26 8.5 L21.5 10 Z" fill="#ff8a1c"/><circle cx="18" cy="6.8" r="1.1" fill="#111"/><path d="M9 14 Q13 17 17 14" stroke="#d9a400" stroke-width="1.2" fill="none"/></svg>';
    const EISEN = '<svg viewBox="0 0 22 22" width="22" height="22"><path d="M5 19 C1 10 3 2.5 11 2.5 C19 2.5 21 10 17 19" fill="none" stroke="#9aa3b0" stroke-width="4" stroke-linecap="round"/><circle cx="11" cy="2.6" r="1.6" fill="#d9a441"/><g fill="#2a2f38"><circle cx="4.6" cy="15" r="0.8"/><circle cx="4" cy="10" r="0.8"/><circle cx="7" cy="4.8" r="0.8"/><circle cx="15" cy="4.8" r="0.8"/><circle cx="18" cy="10" r="0.8"/><circle cx="17.4" cy="15" r="0.8"/></g></svg>';
    const BLITZE = '<svg class="ik-blitze" viewBox="0 0 56 96" preserveAspectRatio="none" fill="none" stroke="#bff6ff" stroke-width="1.3" stroke-linejoin="round">'
        + '<path d="M8 0 L16 22 L7 34 L18 56 L10 70"/><path d="M48 4 L38 24 L47 40 L36 62 L44 82"/><path d="M28 0 L22 14 L33 26 L26 40"/>'
        + '<path d="M2 60 L16 66 L9 78 L22 96"/><path d="M54 50 L40 56 L50 70 L34 96"/></svg>';
    const SCHREIBER = '<svg viewBox="0 0 120 24" preserveAspectRatio="none" fill="none" stroke-width="1.4"><path d="M0 14 H10 L14 11 L17 14 H22 L25 19 L29 2 L33 20 L36 14 H46 L50 10 L54 14 H60 H70 L74 11 L77 14 H82 L85 19 L89 2 L93 20 L96 14 H106 L110 10 L114 14 H120"/></svg>';

    // --- Aufbau ---
    function neu(raum, klasse, html) {
        const d = el('fixed-item ' + klasse);
        d.innerHTML = html || '';
        raum.appendChild(d);
        return d;
    }
    const PLAETZE = [[25, 33], [68, 50], [37, 54], [62, 22], [19, 52], [75, 30], [33, 20], [55, 58]];
    function zeichneSchatten(raum) {
        const liste = geblieben().slice(-PLAETZE.length);
        if (raum.querySelectorAll('.i-schatten').length === liste.length) return;
        raum.querySelectorAll('.i-schatten').forEach(s => s.remove());
        liste.forEach((g, i) => {
            const s = neu(raum, 'i-schatten', '<svg viewBox="0 0 20 46" width="17" height="39"><circle cx="10" cy="8" r="6.5"/><path d="M5 16 Q10 13 15 16 L19 29 L15 30 L14 44 L11 44 L10 33 L9 44 L6 44 L5 30 L1 29 Z"/></svg>');
            s.style.left = PLAETZE[i][0] + '%';
            s.style.top = PLAETZE[i][1] + '%';
            s.dataset.wer = g.name + ', ' + new Date(g.ts).toLocaleDateString('de-DE');
            antippbar(s, () => sagen('Ein Brandschatten. ' + s.dataset.wer + '.'));
        });
    }
    function zusaetze(raum) {
        const da = (k) => raum.querySelector('.i-' + k);
        if (hat('impuls_kammer') && !da('kammer')) neu(raum, 'i-kammer', '<span class="ik-deckel"></span><span class="ik-glas">' + BLITZE
            + '<span class="ik-figuren"></span><span class="ik-marke"></span><span class="ik-rauch"></span></span><span class="ik-sockel"></span>');
        if (hat('impuls_pult') && !da('pult')) {
            neu(raum, 'i-pult', '<span class="ip-platte"><i></i><i></i><i></i></span><span class="ip-notaus"><b></b></span><span class="ip-fuss"></span>');
            neu(raum, 'i-chef', figur('#ffd45c', true));
        }
        if (hat('impuls_monitor') && !da('monitor')) neu(raum, 'i-monitor', '<span class="im-linie">' + SCHREIBER + SCHREIBER + '</span><span class="im-puls"></span><span class="im-zeit"></span>');
        if (hat('impuls_tafel') && !da('tafel')) neu(raum, 'i-tafel', '<b>GEDENKEN</b><i></i><span></span>');
        if (hat('impuls_eisen') && !da('eisen')) neu(raum, 'i-eisen', EISEN);
        if (hat('impuls_ente') && !da('ente')) neu(raum, 'i-ente' + (localStorage.getItem('flux_ente_kokel') ? ' kokel' : ''), ENTE);
    }

    // Nur auf der Kehrseite: Im reparierten Raum schlägt ein Herz, obwohl niemand in der Kammer ist, mal langsam, mal schnell.
    const PULSE = [[58, 6], [66, 4], [118, 5], [144, 4], [88, 5], [48, 7], [103, 4], [134, 3]]; // [Schläge je Minute, Sekunden]
    function geisterPuls(monitor) {
        const jetzt = Date.now() / 1000;
        let t = jetzt % PULSE.reduce((summe, x) => summe + x[1], 0);
        const puls = PULSE.find(x => (t -= x[1]) < 0)[0];
        // Nur das Tempo ändern, dann springt die Linie beim Wechsel nicht.
        const lauf = monitor.querySelector('.im-linie').getAnimations()[0];
        if (lauf) lauf.playbackRate = 1.6 / (1.7 - (puls - 72) / 96 * 1.25);
        monitor.querySelector('.im-puls').textContent = '♥ ' + (puls + Math.floor(jetzt) % 4);
    }
    setInterval(() => { if (!document.hidden) document.querySelectorAll('#kehrseite .i-monitor.geist').forEach(geisterPuls); }, 500);

    // --- Stand anzeigen (läuft jede halbe Sekunde, solange der Raum offen ist) ---
    let finale = null;
    const gezaehlt = new Set(), angestossen = new Set();
    function aktualisiere(raum) {
        zeichneSchatten(raum);
        const leute = drin(), erster = leute[0], s = daten();
        const kammer = raum.querySelector('.i-kammer');
        if (kammer && !finale) {
            const figuren = kammer.querySelector('.ik-figuren'), ids = leute.slice(0, 2).map(a => a.id).join();
            if (figuren.dataset.ids !== ids) {
                figuren.dataset.ids = ids;
                figuren.innerHTML = leute.slice(0, 2).map(() => figur('#4dd0ff')).join('');
            }
            kammer.classList.toggle('besetzt', !!erster);
            const stufe = erster ? Math.min(3, Math.floor(anteil(erster) * 4)) : -1;
            kammer.dataset.stufe = stufe;
            const marke = kammer.querySelector('.ik-marke');
            const zeigen = !erster && !!s.letzter;
            marke.style.display = zeigen ? 'block' : 'none';
        }
        const monitor = raum.querySelector('.i-monitor');
        if (monitor) {
            const p = erster ? anteil(erster) : 0;
            monitor.classList.toggle('flach', !erster);
            monitor.classList.toggle('rot', p > 0.75);
            monitor.style.setProperty('--takt', (1.7 - p * 1.25).toFixed(2) + 's');
            const sek = erster ? Math.max(0, Math.ceil(rest(erster) / 1000)) : 0;
            monitor.querySelector('.im-puls').textContent = erster ? '♥ ' + Math.round(72 + p * 96 + (Math.floor(Date.now() / 1000) % 5)) : '♥ --';
            monitor.querySelector('.im-zeit').textContent = erster ? Math.floor(sek / 60) + ':' + String(sek % 60).padStart(2, '0') : 'LEER';
        }
        const tafel = raum.querySelector('.i-tafel span');
        if (tafel) tafel.textContent = '✝ ' + geblieben().length;
        const chef = raum.querySelector('.i-chef'), a = starter();
        if (chef) chef.style.display = a && a.state === 'idle' ? 'block' : 'none';
    }

    // Die letzten zehn Sekunden groß herunterzählen, bei null sofort auswerten lassen.
    function countdown(raum) {
        const erster = drin()[0];
        let zahl = raum.querySelector('.i-countdown');
        const sek = erster ? Math.ceil(rest(erster) / 1000) : 99;
        if (!erster || sek > 10 || finale) { if (zahl) zahl.remove(); }
        else if (sek > 0) {
            if (!zahl) zahl = neu(raum, 'i-countdown');
            if (zahl.textContent !== String(sek)) {
                zahl.textContent = sek;
                klang([[sek <= 3 ? 880 : 520, 0, 0.12, 'square', 0.04]]);
            }
        }
        const schluessel = erster && erster.id + ':' + erster.taskStartTs;
        if (erster && rest(erster) <= 0 && !angestossen.has(schluessel) && typeof tickAgents === 'function') {
            angestossen.add(schluessel);
            tickAgents();
        }
    }

    setInterval(() => {
        if (!raumOffen()) return;
        const raum = grosserRaum();
        if (!raum) return;
        countdown(raum);
        aktualisiere(raum);
    }, 500);

    // --- Finale ---
    const wartend = [];
    function spieleFinale() {
        if (finale || !wartend.length) return;
        const { ueberlebt, weiter } = wartend.shift();
        const raum = raumOffen() && grosserRaum();
        const kammer = raum && raum.querySelector('.i-kammer');
        if (!kammer) { weiter(); spieleFinale(); return; }
        finale = true;
        const zahl = raum.querySelector('.i-countdown');
        if (zahl) zahl.remove();
        const figuren = kammer.querySelector('.ik-figuren');
        figuren.dataset.ids = '';
        if (!figuren.firstChild) figuren.innerHTML = figur('#4dd0ff');
        while (figuren.children.length > 1) figuren.lastChild.remove();
        kammer.querySelector('.ik-marke').style.display = 'none';
        const blitz = neu(raum, 'i-blitzlicht');
        klang([[60, 0, 0.9, 'sawtooth', 0.12], [1400, 0, 0.25, 'square', 0.04]]);
        if (window.vibriere) window.vibriere(200);
        setTimeout(() => {
            blitz.remove();
            kammer.classList.remove('besetzt');
            kammer.classList.add(ueberlebt ? 'heil' : 'aus');
            if (ueberlebt) klang([[523, 0.9, 0.2, 'triangle', 0.08], [784, 1.1, 0.5, 'triangle', 0.08]]);
            else {
                figuren.innerHTML = '';
                kammer.querySelector('.ik-marke').style.display = 'block';
                klang([[196, 0.6, 1.2, 'sine', 0.08], [147, 1.3, 1.6, 'sine', 0.08]]);
            }
        }, 900);
        setTimeout(() => {
            kammer.classList.remove('heil', 'aus');
            figuren.innerHTML = '';
            finale = null;
            weiter();
            spieleFinale();
        }, 4600);
    }
    // Ruft tickAgents auf, sobald ein Zyklus ausgewertet ist. "weiter" zeigt die übliche Meldung.
    window.impulsErgebnis = (agent, ueberlebt, weiter) => {
        try {
            const s = daten();
            if (ueberlebt) { s.ueberlebt = (s.ueberlebt || 0) + 1; s.letzter = null; }
            else {
                s.letzter = { name: name(agent) };
                const schon = s.gefallen.some(g => g.id === agent.id && Date.now() - g.ts < 60000);
                if (!schon) s.gefallen.push({ id: agent.id, name: name(agent), level: agent.level, ts: Date.now() });
                s.gefallen = s.gefallen.slice(-60);
            }
        } catch (e) {}
        wartend.push({ ueberlebt, weiter });
        spieleFinale();
    };

    // --- Antippen ---
    function antippbar(k, tat) {
        if (!k || k.dataset.tippbar) return;
        k.dataset.tippbar = '1';
        k.classList.add('s-tippbar');
        k.addEventListener('click', (e) => { e.stopPropagation(); if (window.vibriere) window.vibriere(15); tat(k); });
    }
    const wackle = (k, klasse, ms) => { k.classList.remove(klasse); void k.offsetWidth; k.classList.add(klasse); setTimeout(() => k.classList.remove(klasse), ms); };

    function kammerTipp() {
        const a = drin()[0];
        const s = daten();
        if (a) sagen(name(a) + ' klopft von innen gegen die Scheibe.');
        else if (s.letzter && geblieben().some(g => g.name === s.letzter.name)) sagen('Eine Dienstmarke: ' + s.letzter.name + '.');
        else sagen('Die Kammer ist leer. Es riecht noch nach Ozon.');
    }
    function sprechen(k) {
        const a = drin()[0];
        wackle(k, 'spricht', 1200);
        klang([[2200, 0, 0.08, 'square', 0.02], [180, 0.08, 0.25, 'sawtooth', 0.03]]);
        if (!a) { sagen(zufall(['Rauschen. Niemand da drin.', 'Die Leitung ist offen. Die Kammer ist leer.'])); return; }
        const p = anteil(a);
        const satz = p < 0.3 ? zufall(['Ist eng hier.', 'Riecht nach Ozon.', 'Die Tür ist wirklich zu, ja?', 'Sag mir nicht, wie lange noch.'])
            : p < 0.65 ? zufall(['Mir stehen die Haare zu Berge. Alle.', 'Ich zähle Blitze. Bei dreihundert habe ich aufgehört.', 'Es summt jetzt in den Zähnen.', 'Wenn ich rauskomme, will ich Urlaub.'])
            : p < 0.9 ? zufall(['Hörst du mich? Es wird sehr hell.', 'Alles gut. krrz Glaube ich.', 'Meine Uhr läuft krrz rückwärts.'])
            : zufall(['krrrrzzzzz', '… krrz … noch da … krrz …', '▒▒▒ … ▒▒▒']);
        sagen(name(a) + ': „' + satz + '“');
    }
    function notaus(k) {
        wackle(k, 'gedrueckt', 400);
        klang([[140, 0, 0.18, 'square', 0.05]]);
        sagen(drin().length ? 'Verriegelt. Einmal drin, bleibt man drin.' : 'Es gibt nichts abzuschalten. Gedrückt hast du trotzdem.');
    }
    function chefTipp() {
        const besetzt = drin().length;
        sagen(name(starter()) + ': „' + zufall(besetzt
            ? ['Komm schon. Komm schon.', 'Ich darf da nicht rein. Steht im Protokoll.', 'Ich schaue erst wieder hin, wenn es aufhört.']
            : ['Leer ist mir die Kammer am liebsten.', 'Ich passe auf das Pult auf.', 'Wer als Nächstes? Nicht mich ansehen.']) + '“');
    }
    // Die Namen stehen graviert auf einer goldenen Tafel (Aussehen in base-style.css).
    function tafel() {
        const s = daten(), namen = geblieben(), inhalt = el('i-namen');
        inhalt.appendChild(el('i-bilanz', 'Überstanden: ' + (s.ueberlebt || 0) + ' · Geblieben: ' + namen.length));
        if (!namen.length) inhalt.appendChild(el('i-leer', 'Noch kein Name. Möge es so bleiben.'));
        namen.slice().reverse().forEach(g => {
            const zeile = el('i-eintrag');
            zeile.appendChild(el('i-name', g.name));
            zeile.appendChild(el('i-wann', 'Level ' + g.level + ' · ' + new Date(g.ts).toLocaleDateString('de-DE')));
            inhalt.appendChild(zeile);
        });
        window.suiteFensterAuf('IN GEDENKEN', inhalt);
    }
    let entePlatscht = false;
    function ente(k) {
        const raum = grosserRaum(), kammer = raum && raum.querySelector('.i-kammer');
        klang([[900, 0, 0.09, 'square', 0.04], [650, 0.1, 0.12, 'square', 0.04]]);
        if (!kammer) { sagen('Die Ente schaut erwartungsvoll. Es fehlt noch die Kammer.'); return; }
        if (drin().length || finale) { sagen('Die Ente muss warten. Die Kammer ist besetzt.'); return; }
        if (entePlatscht) return;
        entePlatscht = true;
        k.classList.remove('kokel');
        k.classList.add('unterwegs');
        kammer.classList.add('probe');
        setTimeout(() => {
            entePlatscht = false;
            const verbrannt = Math.random() < 0.35;
            kammer.classList.remove('probe');
            k.classList.remove('unterwegs');
            k.classList.toggle('kokel', verbrannt);
            if (verbrannt) localStorage.setItem('flux_ente_kokel', '1'); else localStorage.removeItem('flux_ente_kokel');
            if (raumOffen()) sagen(verbrannt ? 'Die Ente kommt angekokelt zurück. Sie sagt nichts dazu.' : zufall(['Die Ente ist unversehrt. Das beweist gar nichts.', 'Die Ente kommt zurück. Etwas wärmer als vorher.']));
        }, 2000);
    }
    function frost(k) {
        const wolke = el('i-frost'); wolke.innerHTML = '<i></i><i></i><i></i>';
        k.appendChild(wolke);
        klang([[3200, 0, 0.5, 'sawtooth', 0.012], [2600, 0.05, 0.5, 'sawtooth', 0.012]]);
        setTimeout(() => wolke.remove(), 1400);
    }
    function entladung() {
        const raum = grosserRaum();
        if (!raum) return;
        const blitz = neu(raum, 'i-schlag', '<svg viewBox="0 0 100 100" preserveAspectRatio="none" fill="none" stroke="#dffcff" stroke-width="1.2"><path d="M50 4 L44 22 L55 34 L41 52 L52 66 L46 98"/><path d="M55 34 L68 46 L64 60 L78 82"/><path d="M41 52 L28 60 L32 74 L18 92"/></svg>');
        klang([[90, 0, 0.35, 'sawtooth', 0.09], [2000, 0, 0.1, 'square', 0.03]]);
        setTimeout(() => blitz.remove(), 450);
    }
    function summen(k) {
        wackle(k, 'i-stoss', 900);
        klang([[55, 0, 1.1, 'sawtooth', 0.08], [110, 0.2, 0.9, 'sine', 0.06]]);
        sagen('Der Pulsgenerator brummt. Besser nicht anfassen.');
    }

    function beleben() {
        const raum = grosserRaum();
        if (!raum) return;
        const an = (auswahl, tat) => raum.querySelectorAll(auswahl).forEach(k => antippbar(k, tat));
        an('.i-kammer', kammerTipp);
        an('.i-pult', sprechen); // der Not-Aus fängt sein Antippen selbst ab
        an('.ip-notaus', notaus);
        an('.i-chef', chefTipp);
        an('.i-tafel', tafel);
        an('.i-ente', ente);
        an('.i-eisen', () => sagen(zufall(['Hufeisen. Laut Messprotokoll ohne jede Wirkung.', 'Jemand hat es trotzdem poliert.', 'Die Chance bleibt 70 zu 30. Nachgerechnet.'])));
        an('.item-supraleiter', frost);
        an('.item-decken-entlader', entladung);
        an('.item-impuls-kern', summen);
    }
    function nachbauen() {
        const raum = document.getElementById(window._roomAreaTargetId || 'room-area');
        if (!raum) return;
        zusaetze(raum);
        aktualisiere(raum);
        beleben();
    }

    const altesAufstellen = window.reloadFurniture;
    window.reloadFurniture = (typ) => {
        altesAufstellen(typ);
        if (typ === RAUM) nachbauen();
    };
    const altesSpawnen = window.spawnFurniture;
    window.spawnFurniture = (typ, anzahl) => {
        altesSpawnen(typ, anzahl);
        if (ALLE.includes(typ)) nachbauen();
    };

    // Falls der Bunker schon gezeichnet ist, die Vorschau einmal nachziehen.
    document.querySelectorAll('[id^="bunker-room-"]').forEach(raum => {
        if (raum.querySelector('[class*="item-impuls-"], .item-supraleiter, .item-decken-entlader')) {
            const alt = window._roomAreaTargetId; window._roomAreaTargetId = raum.id; nachbauen(); window._roomAreaTargetId = alt;
        }
    });
})();

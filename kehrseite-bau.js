// DIE KEHRSEITE, WIEDERAUFBAU: Jeder Raum wird in drei Schritten wieder heil: Schutt räumen (ein Agent arbeitet),
// Strom legen (Leitungen drehen), reparieren (flicken oder neu aufbauen). Fertige Räume bringen drüben einen Vorteil und
// sind die Voraussetzung dafür, dass der Starter-Agent sie erforschen und die Akte weiterschreiben kann. Wird von kehrseite.js eingebunden (window.kehrseiteBau).
window.kehrseiteBau = function (K) {
    const { el, knopf, stand, sichern, melde, zeige, hoch, zurUebersicht, anzahl, eingerichtet, raeume, anzeigeName, moebliere, moebelStuecke, WAENDE, zahlText, ton, surren } = K;
    const STD = 3600000;
    const DAUER = { schutt: 4 * STD, flick: 3 * STD, truemmer: 3 * STD, forge: 8 * STD, ruhe: STD, forschen: STD, schacht: STD, antrieb: 3 * STD, kabine: 3 * STD };
    // Aufzug: erst untersucht ihn der Starter-Agent, dann wird in zwei Schritten repariert.
    const LIFT = { antrieb: { bm: 60, ez: 4, fz: 0 }, kabine: { bm: 80, ez: 4, fz: 2 } };
    const SUCH_STROM = 3; // wer Material sucht, fährt die ganze Zeit Aufzug
    const TAUSCH_BM = 60;
    const NACHSCHUB_BM = 100, NACHSCHUB_CREDITS = 2000; // Funk-Relais: eine Kiste am Tag aus der Basis
    const tempo = () => window.zeitFaktor ? window.zeitFaktor() : 1; // Admin-Testzeiten
    const zufall = n => Math.floor(Math.random() * n);
    const heute = () => new Date().toLocaleDateString('sv-SE');

    const NUTZEN = {
        z: 'Alle fertigen Aufträge auf einmal abholen.', f: 'Erzeugt alle zwei Stunden eine Energiezelle.', tr: 'Der Strombalken fasst 30 statt 20.',
        h: 'Alle 20 Minuten ein Strom statt alle 30.', a: 'Stellt alle Beweisstücke in den Regalen aus.', p: 'Macht blasse Nachträge in der Akte lesbar.',
        u: 'Mehr XP für die Arbeit hier drüben.', q: 'Ein Agent mehr darf herüber.', d: 'Schutt räumen geht 25 % schneller.', k: 'Zwei Agenten mehr dürfen herüber.',
        r: 'Manchmal doppelte Ausbeute.', s: 'Untersuchungen dauern nur halb so lang.', w: 'Funkt einmal am Tag Nachschub aus deiner Basis herüber.',
        sc: 'Deine Agenten finden öfter etwas.', an: 'Die Funde sind größer.', t: 'Reparaturen sind 20 % billiger.', ki: 'Flicken geht 25 % schneller.',
        m: 'Aus Schutt wird die Hälfte mehr Baumaterial.', g: 'Tauscht Baumaterial gegen Flux-Zellen.', th: 'Liefert alle zwei Stunden etwas Baumaterial.',
        i: 'Einmal am Tag den Strombalken voll laden.', fg: 'Lange Einsätze, die Flux-Zellen bringen.', ky: 'Bringt einen Roboter, der sich ohne Strom zwischen den Räumen teleportiert.',
        km: 'Dreht beim Stromlegen ein Stück richtig.', n: 'Liefert jede Stunde Baumaterial.', o: 'Wer sich hier ausruht, braucht für den nächsten Auftrag nur halb so lang.'
    };

    // ---------- Spielstand (Felder werden nie gelöscht, nur geleert: gespeichert wird mit merge) ----------
    function bauStand() {
        const s = stand();
        if (!s.bau || typeof s.bau !== 'object') s.bau = {};
        if (!s.passiv || typeof s.passiv !== 'object') s.passiv = {};
        ['aufgebaut', 'jobs', 'mannschaft', 'funde', 'ausgeruht'].forEach(k => { if (!Array.isArray(s[k])) s[k] = []; });
        ['bm', 'ez', 'fz', 'post', 'berichte'].forEach(k => { if (typeof s[k] !== 'number') s[k] = 0; });
        if (!s.lift || typeof s.lift !== 'object') s.lift = { stufe: 0 };
        return s;
    }
    const leer = () => ({ schutt: 0, strom: 0, flick: 0, neu: [], brett: null });
    function baustelle(id) {
        const s = bauStand();
        if (!s.bau[id]) s.bau[id] = leer();
        if (!Array.isArray(s.bau[id].neu)) s.bau[id].neu = [];
        return s.bau[id];
    }
    const fertig = id => bauStand().aufgebaut.includes(id);

    // ---------- Mannschaft ----------
    const starter = () => K.starter();
    const nameVon = a => a === 'robot' ? 'Reparaturroboter' : a.name || (a.isStarter ? 'Nummer Eins' : 'Agent ' + (gameState.agents.indexOf(a) + 1));
    const agentMit = id => (gameState.agents || []).find(a => a.id === id);
    const helfer = () => bauStand().mannschaft.map(m => agentMit(m.id)).filter(a => a && a.state === 'drueben' && !a.isStarter);
    const mannschaft = () => (K.mitBegleiter() ? [starter()] : []).concat(helfer());
    const beschaeftigt = id => bauStand().jobs.some(j => j.a === id);
    const frei = () => mannschaft().filter(a => !beschaeftigt(a.id));
    const plaetze = () => anzahl('feldbett') + (fertig('q') ? 1 : 0) + (fertig('k') ? 2 : 0);
    const daheimFrei = () => (gameState.agents || []).filter(a => !a.isStarter && !a.isChef && a.state === 'idle' && !a.spurArtefakt);

    function herueber(a) {
        if (!K.agentHier('r0') || helfer().length >= plaetze() || a.state !== 'idle') return;
        const s = bauStand();
        s.mannschaft = s.mannschaft.filter(m => m.id !== a.id).concat({ id: a.id, von: a.location || 'ZENTRALE' });
        Object.assign(a, { state: 'drueben', location: 'TOR', targetRoom: null, taskStartTs: null, taskDurationMs: null });
        sichern();
        ton(660, 0.14);
        K.auffrischen();
        melde(nameVon(a) + ' ist herübergekommen.');
    }
    function zurueck(a) {
        if (!K.agentHier('r0') || beschaeftigt(a.id) || a.state !== 'drueben') return;
        const s = bauStand(), eintrag = s.mannschaft.find(m => m.id === a.id);
        Object.assign(a, { state: 'idle', location: (eintrag && eintrag.von) || 'ZENTRALE' });
        s.mannschaft = s.mannschaft.filter(m => m.id !== a.id);
        sichern();
        K.auffrischen();
        melde(nameVon(a) + ' ist zurück in der Basis.');
    }

    // Aus der Basis dem Tor zugewiesen: Auch so kommt ein Helfer herüber, solange Platz ist.
    const unterwegsZumTor = () => (gameState.agents || []).filter(a => !a.isStarter && (a.state === 'waiting_in_quartiere' ? a.targetRoom === 'TOR' : a.state === 'idle' && a.location === 'TOR')).length;
    window.kehrseiteHelfer = {
        sperre(a) {
            if (!stand().entriegelt) return 'Das Tor ist noch verriegelt.';
            if (a.isChef) return 'Der Chef bleibt in der Basis.';
            if (!plaetze()) return 'Drüben ist noch kein Platz. Stell zuerst in Raum 0 ein Feldbett auf.';
            if (helfer().length + unterwegsZumTor() >= plaetze()) return 'Drüben sind alle Plätze belegt. Jedes Feldbett in Raum 0 bringt einen.';
            return '';
        },
        vormerken(a, von) {
            const s = bauStand();
            s.mannschaft = s.mannschaft.filter(m => m.id !== a.id).concat({ id: a.id, von: !von || von === 'TOR' ? 'ZENTRALE' : von });
        },
        platzFrei: () => helfer().length < plaetze(),
        // Am Tor angekommen: hindurch. Ist inzwischen kein Platz mehr, wartet der Agent davor.
        durchsTor(a) {
            if (a.isStarter || a.location !== 'TOR' || a.state !== 'idle' || helfer().length >= plaetze()) return false;
            if (!bauStand().mannschaft.some(m => m.id === a.id)) this.vormerken(a, 'ZENTRALE');
            a.state = 'drueben';
            return true;
        }
    };

    // ---------- Aufträge ----------
    const jobsIn = (raum, art) => bauStand().jobs.filter(j => j.r === raum && j.t === art);
    const reif = j => Date.now() >= j.e;
    const reifeJobs = () => bauStand().jobs.filter(reif);
    const restText = ms => {
        const min = Math.max(1, Math.ceil(ms / 60000));
        return min < 60 ? min + ' Min.' : Math.floor(min / 60) + ':' + String(min % 60).padStart(2, '0') + ' Std.';
    };
    function dauer(art) {
        const schneller = (art === 'schutt' || art === 'truemmer') ? fertig('d') : art === 'flick' && fertig('ki');
        return DAUER[art] * (schneller ? 0.75 : (art === 'forschen' || art === 'schacht') && fertig('s') ? 0.5 : 1) * tempo();
    }
    // Helfer oder Roboter, der schon in diesem Raum ist: Er lässt sich auch ohne den Starter-Agent anweisen.
    const schonDa = (a, raum) => a === 'robot' ? roboOrt() === raum : !a.isStarter && platzVon(a.id) === raum;
    const inRaum0 = a => !K.helferFahrt(a.id) && (a.isStarter ? bauStand().platz : platzVon(a.id)) === 'r0';
    function starte(art, raum, wer, bm) {
        const s = bauStand(), robot = wer === 'robot', id = robot ? 'robot' : wer.id;
        if ((art !== 'truemmer' && !K.agentHier(raum) && !schonDa(wer, raum)) || beschaeftigt(id) || (art !== 'truemmer' && !robot && K.helferFahrt(id))) return;
        if (art === 'truemmer' && wer.isStarter && K.reist()) return melde(nameVon(wer) + ' ist noch unterwegs.');
        if (art === 'truemmer' && !robot && !inRaum0(wer)) return melde(nameVon(wer) + ' ist nicht in Raum 0.');
        if (art !== 'truemmer' && jobsIn(raum, art).length) return;
        if (bm && s.bm < bm) return melde('Dafür reicht das Baumaterial nicht.');
        const zellen = LIFT[art];
        if (zellen && (s.ez < zellen.ez || s.fz < zellen.fz)) return melde('Dafür reichen die Zellen nicht.');
        if (art === 'truemmer' && !robot && !K.verbrauche(SUCH_STROM)) return; // der Roboter teleportiert sich umsonst
        // Ein Helfer, der erst hingehen muss, kostet Strom wie eine Fahrt. Der Starter-Agent steht schon dort.
        if (!robot && !wer.isStarter && raum !== 'r0' && platzVon(id) !== raum && !K.verbrauche(K.fahrtStrom)) return;
        const von = robot ? roboOrt() : platzVon(id);
        neuerAuftrag(id, raum, art, bm);
        if (zellen) { s.ez -= zellen.ez; s.fz -= zellen.fz; K.holoZu(); } // Aufzug-Fenster nicht offen liegen lassen
        ton(520, 0.12);
        if (robot) { // der Roboter fährt nie: er ist einfach da
            const ziel = art === 'truemmer' ? irgendEinRaum() : raum, wechsel = ziel !== von;
            bauStand().roboter = { ort: ziel };
            if (wechsel) beame(); else K.auffrischen();
            melde(nameVon(wer) + (art === 'truemmer' ? ' durchsucht die Räume.' : ' ist an der Arbeit.'));
        } else if (art === 'truemmer') { // zum Suchen geht es durch die Räume
            K.schickeSuchen(wer);
            K.auffrischen();
            melde(nameVon(wer) + ' durchsucht die Räume.');
        } else if (!wer.isStarter && raum !== von) { // der Helfer fährt sichtbar mit dem Aufzug hin
            K.helferFahren(id, von, raum);
            K.auffrischen();
            melde(nameVon(wer) + ' fährt los.');
        } else {
            K.auffrischen();
            melde(nameVon(wer) + ' ist an der Arbeit.');
        }
        sichern(); // erst jetzt, damit auch das Stockwerk des Aufzugs mit drin ist
    }

    // Wo ein Helfer steht, wenn er nichts zu tun hat (ohne Eintrag: in Raum 0).
    const eintrag = id => bauStand().mannschaft.find(m => m.id === id);
    const platzVon = id => (eintrag(id) && eintrag(id).platz) || 'r0';
    function neuerAuftrag(id, raum, art, bm) {
        const s = bauStand(), m = eintrag(id);
        s.bm -= bm || 0;
        const wach = art !== 'ruhe' && s.ausgeruht.includes(id); // ausgeruht: dieser Auftrag geht doppelt so schnell
        if (wach) s.ausgeruht = s.ausgeruht.filter(x => x !== id);
        s.jobs = s.jobs.concat(Object.assign({ a: id, r: raum, t: art, s: Date.now(), e: Math.round(Date.now() + dauer(art) * (wach ? 0.5 : 1)) }, bm ? { bm } : {}, wach ? { wach: true } : {}));
        if (m) m.platz = art === 'truemmer' ? 'r0' : raum;
    }
    // Was in einem Raum auf einen Helfer wartet.
    function wartetArbeit(ort, id) {
        const raum = raeume().find(r => r.id === ort);
        if (!raum) return '';
        const b = baustelle(ort), laeuft = art => jobsIn(ort, art).length;
        if (!fertig(ort)) {
            if (!b.schutt) return laeuft('schutt') ? '' : 'schutt';
            return b.strom && !b.flick && plan(raum).flickbar.length && !laeuft('flick') ? 'flick' : '';
        }
        if (ort === 'o') return !laeuft('ruhe') && !bauStand().ausgeruht.includes(id) ? 'ruhe' : '';
        return ort === 'fg' && !laeuft('forge') ? 'forge' : '';
    }
    const TUT = { schutt: 'Räumt Schutt', flick: 'Repariert', forge: 'In der Time Forge', truemmer: 'Sucht Material', ruhe: 'Ruht sich aus', forschen: 'Forscht', schacht: 'Untersucht den Aufzug', antrieb: 'Repariert den Aufzug', kabine: 'Repariert den Aufzug' };
    // Schon einmal losgelegt: Dann bleibt Gebautes sichtbar, auch wenn Raum 0 gerade nicht vollständig ist (neues Telefon).
    const begonnen = () => eingerichtet() || bauStand().aufgebaut.length > 0 || Object.keys(bauStand().bau).length > 0;
    const auftragVon = id => bauStand().jobs.find(x => x.a === id);
    function tat(id) { // fürs Agentenprofil: was, wo, wie lange noch
        const j = auftragVon(id);
        if (!j) return '';
        return (TUT[j.t] || 'Arbeitet') + (j.t === 'truemmer' ? '' : ' · ' + raumName(j.r)) + (reif(j) ? ' · fertig, noch abholen' : ' · noch ' + restText(j.e - Date.now()));
    }
    function taetigkeit(id) {
        const j = bauStand().jobs.find(x => x.a === id);
        return j ? (reif(j) ? 'Erst abholen' : TUT[j.t] || 'Arbeitet gerade') : '';
    }
    // In der Übersicht angetippt und einem Raum zugewiesen: hinfahren und dort warten. Begonnen wird erst im Raum.
    function zuweisen(id, ort) {
        const a = helfer().find(x => x.id === id), m = eintrag(id);
        const abbruch = suchtNoch(id);
        if (!a || !m || (beschaeftigt(id) && !abbruch)) return false;
        if (ort === 'tor') { melde('Zurück in deine Basis schickst du Helfer in Raum 0, bei „Mannschaft“.'); return false; }
        if (ort !== 'r0' && !eingerichtet()) { melde('Erst muss Raum 0 stehen.'); return false; }
        K.weicheAus();
        const von = abbruch ? K.wanderOrt(id, false) : platzVon(id);
        if (ort !== von && ort !== 'r0' && !K.verbrauche(K.fahrtStrom)) return false;
        if (abbruch) { sucheAbbrechen(id); K.vergissOrt(id); }
        m.platz = ort;
        if (ort !== von) K.helferFahren(id, von, ort); // den Ton macht schon der Tipp aufs Stockwerk
        else K.auffrischen();
        sichern();
        melde(nameVon(a) + (ort === von ? ' ist schon da.' : ' geht hin.') + (wartetArbeit(ort, id) ? ' Den Auftrag startest du im Raum.' : '') + (abbruch ? ' Die Suche ist abgebrochen.' : ''));
        return true;
    }

    function ausbeute(art) {
        if (art === 'forge') return { fz: 1 + zufall(5) }; // eine bis fünf, jede Zahl gleich wahrscheinlich
        if (art === 'flick' || art === 'ruhe' || art === 'forschen' || art === 'schacht' || LIFT[art]) return {};
        let bm = art === 'schutt' ? 36 + zufall(9) : 22 + zufall(7);
        let ez = art === 'schutt' ? 1 + (Math.random() < 0.5 ? 1 : 0) : (Math.random() < 0.4 ? 1 : 0);
        let fz = art === 'schutt' && Math.random() < 0.08 ? 1 : 0;
        if (fertig('m')) bm = Math.round(bm * 1.5);
        if (fertig('an')) { bm += 8; ez += Math.random() < 0.5 ? 1 : 0; }
        if (fertig('r') && Math.random() < 0.15) { bm *= 2; ez *= 2; fz *= 2; }
        return { bm, ez, fz };
    }
    const fundListe = () => (window.KEHRSEITE && window.KEHRSEITE.funde) || [];
    const offeneFunde = () => fundListe().filter(f => !bauStand().funde.includes(f.id));
    function nimmFunde(anzahlNeu) {
        const s = bauStand(), neu = [];
        for (let offen = offeneFunde(); neu.length < anzahlNeu && offen.length; offen = offeneFunde()) {
            const f = offen[zufall(offen.length)];
            s.funde = s.funde.concat(f.id);
            neu.push(f);
        }
        return neu;
    }
    // Wer alle Räume aufbaut, findet garantiert alles: Sobald die restlichen Schuttberge nicht mehr reichen
    // (höchstens ein sicheres Stück je Raum), liegt in jedem davon etwas.
    function findet(art, raum) {
        const s = bauStand(), mehr = fertig('sc');
        const chance = art === 'schutt' ? (mehr ? 0.75 : 0.5) : art === 'truemmer' ? (mehr ? 0.3 : 0.2) : 0;
        let menge = Math.random() < chance ? 1 : 0;
        if (art === 'schutt') {
            const rest = raeume().filter(r => r.id !== raum && !fertig(r.id) && !(s.bau[r.id] || {}).schutt).length;
            menge = Math.max(menge, offeneFunde().length - rest);
        }
        return nimmFunde(menge);
    }
    const beuteText = b => [b.bm && b.bm + ' Baumaterial', b.ez && b.ez + (b.ez === 1 ? ' Energiezelle' : ' Energiezellen'), b.fz && b.fz + (b.fz === 1 ? ' Flux-Zelle' : ' Flux-Zellen')].filter(Boolean).join(', ');
    function xp(menge) {
        if (typeof window.grantPlayerXP !== 'function') return;
        Promise.resolve(window.grantPlayerXP(Math.round(menge * (fertig('u') ? 1.5 : 1)))).catch(e => console.warn('Kehrseite: XP', e));
    }
    const spurHinweis = ids => naechster() && ids.includes(naechster().raum) ? '\n\n' + wer() + ' möchte diesen Raum untersuchen.' : '';
    // ---------- Der Reparaturroboter aus der Kybernetik-Station ----------
    // Er zählt nicht zur Mannschaft, braucht kein Bett, keinen Aufzug und keinen Strom: Er teleportiert sich.
    const roboOrt = () => { const s = bauStand(), j = s.jobs.find(x => x.a === 'robot'); return (s.roboter && s.roboter.ort) || (j && j.r) || 'ky'; };
    const irgendEinRaum = () => { // wie die Agenten: nur dort, wo gerade keiner ist
        const belegt = K.belegt('robot'), r = raeume().filter(x => x.id !== roboOrt() && !belegt.has(x.id));
        return r.length ? r[Math.floor(Math.random() * r.length)].id : roboOrt();
    };
    let gebeamt = 0;
    const roboBild = () => '<span class="ks-robo' + (Date.now() - gebeamt < 700 ? ' ks-an' : '') + '" role="button" aria-label="Reparaturroboter">'
        + '<svg viewBox="0 0 18 24"><path d="M9 5V1.5" stroke="#8a9a92" stroke-width="1"/><circle class="ks-blink" cx="9" cy="1.5" r="1.3" fill="#ffb03a"/>'
        + '<rect x="3" y="5" width="12" height="8" rx="3" fill="#2c3a36" stroke="#5fd0c0" stroke-width="0.8"/><rect x="5.5" y="7.6" width="7" height="2.6" rx="1.3" fill="#8fe8dc"/>'
        + '<rect x="5" y="13.6" width="8" height="6.4" rx="1.5" fill="#222b28" stroke="#5fd0c0" stroke-width="0.6"/><circle cx="9" cy="16.6" r="1.1" fill="#5fd0c0"/>'
        + '<path d="M4.6 14.6L2 18M13.4 14.6L16 18" stroke="#6d7f77" stroke-width="1.4" stroke-linecap="round"/>'
        + '<rect x="4" y="20.4" width="10" height="3.2" rx="1.6" fill="#11160f" stroke="#6d7f77" stroke-width="0.7"/></svg></span>';
    // Teleport: hier in einem Lichtstreifen verschwinden, am Ziel wieder auftauchen. Der Stand ist vorher schon geändert.
    function beame(still) { // still: er springt von selbst, weil er sucht
        const alte = document.querySelectorAll('#kehrseite .ks-robo');
        alte.forEach(n => { n.classList.remove('ks-an'); n.classList.add('ks-weg'); });
        if (!still) ton(1500, 0.08);
        setTimeout(() => { gebeamt = Date.now(); if (!still) ton(950, 0.1); K.auffrischen(); }, alte.length ? 380 : 0);
    }
    function roboterMenue(zuweisen) {
        ton(1200, 0.05);
        K.holo('REPARATURROBOTER', box => {
            const j = auftragVon('robot'), suchend = suchtNoch('robot');
            box.appendChild(absatz(!j ? 'Bereit. Er steht in: ' + raumName(roboOrt()) + '.' : reif(j) ? 'Fertig.'
                : (j.t === 'truemmer' ? 'Sucht Material.' : 'Arbeitet in: ' + raumName(j.r) + '.') + ' Noch ' + restText(j.e - Date.now())));
            box.appendChild(absatz('Er teleportiert sich, das kostet keinen Strom.'));
            if (!j || suchend) box.appendChild(knopf('ZUWEISEN' + (suchend ? ' (Suche abbrechen)' : ''), 'warm', () => { K.holoZu(); zuweisen(); }));
        });
    }
    // Wie bei den Helfern: nur hinschicken, begonnen wird im Raum.
    function roboterSchicken(ort) {
        const j = auftragVon('robot'), abbruch = suchtNoch('robot');
        if (!fertig('ky') || (j && !abbruch)) return;
        if (ort === 'tor') return melde('Durch das Tor kommt der Roboter nicht.');
        const wechsel = ort !== roboOrt();
        if (!wechsel && !abbruch) return melde('Der Roboter ist schon da.');
        if (abbruch) sucheAbbrechen('robot');
        bauStand().roboter = { ort };
        sichern();
        if (wechsel) beame(); else K.auffrischen();
        const arbeit = wartetArbeit(ort, 'robot');
        melde('Reparaturroboter ist da.' + (arbeit && arbeit !== 'ruhe' ? ' Den Auftrag startest du im Raum.' : '') + (abbruch ? ' Die Suche ist abgebrochen.' : ''));
    }
    // Sucht er Material, springt er in der Übersicht ab und zu in einen anderen Raum.
    function roboterStreift() {
        if (!suchtNoch('robot')) return false;
        bauStand().roboter = { ort: irgendEinRaum() };
        beame(true);
        return true;
    }
    function roboterIn(szene, ort) {
        if (!fertig('ky') || roboOrt() !== ort) return;
        szene.insertAdjacentHTML('beforeend', roboBild());
        szene.querySelector(':scope > .ks-robo').onclick = e => { e.stopPropagation(); roboterMenue(() => { K.roboterVormerken(); K.hoch(); }); };
    }

    // ---------- Die Akte: Berichte und Theorien des Starter-Agenten ----------
    const geschichte = () => window.KEHRSEITE || {};
    const berichte = () => geschichte().berichte || [];
    const theorien = () => geschichte().theorien || [];
    const naechster = () => berichte()[bauStand().berichte + 1] || null; // Bericht 0 liegt von Anfang an in der Akte
    const forschung = () => bauStand().jobs.find(j => j.t === 'forschen');
    const raumName = id => { const r = raeume().find(x => x.id === id); return r ? anzeigeName(r.typ) : 'Raum 0'; };
    const wer = () => nameVon(starter() || {});
    function berichtText(i) {
        const b = berichte()[i], teile = [b.text];
        if (b.nachtrag) teile.push(fertig('p') ? 'Nachtrag (Paradoxon-Filter): ' + b.nachtrag
            : 'Nachtrag: Hier steht noch etwas, zu blass zum Lesen. Mit dem Paradoxon-Filter ginge es.');
        theorien().filter(t => t.bis === i).forEach(t => teile.push('Theorie ' + t.urteil + ': ' + t.satz));
        theorien().filter(t => t.ab === i).forEach(t => teile.push('Neue Theorie: ' + t.satz));
        const weiter = berichte()[i + 1];
        teile.push(weiter ? 'Als Nächstes will ich mir ansehen: ' + raumName(weiter.raum) + '.' : 'Die Akte ist vollständig.');
        return K.text(teile.join('\n\n'));
    }
    const berichtBlatt = i => K.blatt(berichte()[i].titel, berichtText(i));
    const schacht = () => geschichte().aufzug || null;
    const liftStufe = () => bauStand().lift.stufe || 0;
    // Das Beweisstück aus dem Schacht zählt zu den Funden, liegt aber nie im Schutt.
    const alleFunde = () => fundListe().concat(schacht() ? [schacht().fund] : []);
    const meineFunde = () => bauStand().funde.map(id => fundListe().find(f => f.id === id)).concat(schacht() && (liftStufe() || bauStand().schachtBeweis) ? [schacht().fund] : []).filter(Boolean);
    function schachtText() {
        const a = schacht(), ganz = liftStufe() >= 3 && bauStand().berichte >= berichte().length - 1;
        return K.text(a.text + (ganz ? '\n\n' + a.nachtrag : ''));
    }
    // ---------- Der Aufzug: untersuchen und reparieren (die Tür in Raum 0) ----------
    const liftJob = () => bauStand().jobs.find(j => j.t === 'schacht' || LIFT[j.t]);
    function untersucheSchacht() {
        const a = starter();
        if (!a || liftStufe() || liftJob() || beschaeftigt(a.id) || !K.agentHier('r0') || !eingerichtet()) return;
        neuerAuftrag(a.id, 'r0', 'schacht', 0);
        ton(520, 0.12);
        sichern();
        K.holoZu(); // das Fenster soll nicht offen liegen bleiben, bis er fertig ist
        K.auffrischen();
        melde(wer() + ' ist im Schacht.');
    }
    function aufzugFuellen(box) {
        heimkehr();
        const s = bauStand(), stufe = liftStufe();
        box.appendChild(absatz(['Er fährt, aber er klingt nicht gut. Nur einer passt hinein.', 'Untersucht. Der Antrieb ist getrennt.',
            'Der Antrieb läuft wieder. Es fehlt noch die Kabine.', 'Repariert. Zwei passen gleichzeitig hinein, und er fährt 10 % schneller.'][stufe]));
        box.appendChild(lager());
        const schritt = (nr, name) => karte(nr + ' · ' + name + (stufe >= nr ? ' ✓' : ''));
        const k1 = schritt(1, 'SCHACHT UNTERSUCHEN');
        if (!eingerichtet()) k1.appendChild(absatz('Erst muss Raum 0 stehen.'));
        else if (!stufe) {
            const j = liftJob(), a = starter();
            if (j) k1.appendChild(absatz('⏳ ' + wer() + ' ist im Schacht. Noch ' + restText(j.e - Date.now())));
            else {
                k1.appendChild(absatz('Nur dein Starter-Agent. Dauert ' + restText(dauer('schacht'))));
                k1.appendChild(!K.agentHier('r0') ? sperrKnopf('Dein Starter-Agent muss hier sein')
                    : beschaeftigt(a.id) ? sperrKnopf(wer() + ' ist noch beschäftigt')
                    : knopf('SCHACHT UNTERSUCHEN', 'warm', untersucheSchacht));
            }
        } else if (schacht()) k1.appendChild(knopf('BERICHT LESEN: ' + schacht().titel, '', () => K.blatt(schacht().titel, schachtText())));
        box.appendChild(k1);
        [['antrieb', 2, 'ANTRIEB REPARIEREN'], ['kabine', 3, 'KABINE ERNEUERN']].forEach(([art, nr, name]) => {
            const k = schritt(nr, name), preis = LIFT[art];
            if (stufe < nr) {
                if (stufe < nr - 1) k.appendChild(absatz('Erst Schritt ' + (nr - 1) + '.'));
                else {
                    k.appendChild(absatz(preisText(preis).replace(' Flux-Zelle', ' Flux-Zellen') + ' · ' + restText(dauer(art))));
                    if (!jobsIn('r0', art).length && (s.ez < preis.ez || s.fz < preis.fz)) k.appendChild(sperrKnopf('Dafür reichen die Zellen nicht'));
                    else auftrag(k, art, 'r0', 'reparieren lassen', preis.bm);
                }
            }
            box.appendChild(k);
        });
        naechstesAuffrischen();
    }

    // Passt ein Beweisstück zu einer Theorie, die schon in der Akte steht, wird das dazugeschrieben.
    function beweisText(f) {
        const t = theorien().find(x => x.id === f.theorie && x.ab <= bauStand().berichte);
        return K.text(f.text) + (t ? '\n\n' + (f.dafuer ? 'Spricht für' : 'Spricht gegen') + ' die Theorie: ' + t.satz : '');
    }
    function forsche(id) {
        const a = starter(), n = naechster();
        if (!a || !n || n.raum !== id || forschung() || beschaeftigt(a.id) || !K.agentHier(id) || (id !== 'r0' && !fertig(id))) return;
        neuerAuftrag(a.id, id, 'forschen', 0);
        ton(520, 0.12);
        sichern();
        K.auffrischen();
    }
    // Die Karte im Raum: untersuchen lassen, was noch fehlt, und lesen, was schon in der Akte steht.
    function spurKarte(box, raum) {
        const n = naechster(), hier = n && n.raum === raum.id;
        const fertige = berichte().map((b, i) => ({ b, i })).filter(x => x.i && x.i <= bauStand().berichte && x.b.raum === raum.id);
        if (!hier && !fertige.length) return;
        const k = karte(hier ? 'NÄCHSTE SPUR' : 'UNTERSUCHT ✓');
        if (hier) {
            const j = forschung(), a = starter();
            if (j) k.appendChild(absatz('⏳ ' + wer() + ' forscht. Noch ' + restText(j.e - Date.now())));
            else {
                k.appendChild(absatz(wer() + ' will sich hier genauer umsehen. Dauert ' + restText(dauer('forschen'))));
                k.appendChild(!K.agentHier(raum.id) ? sperrKnopf('Dein Starter-Agent muss hier sein')
                    : beschaeftigt(a.id) ? sperrKnopf(wer() + ' ist noch beschäftigt')
                    : knopf('RAUM UNTERSUCHEN', 'warm', () => forsche(raum.id)));
            }
        }
        fertige.forEach(x => k.appendChild(knopf('BERICHT LESEN: ' + x.b.titel, '', () => berichtBlatt(x.i))));
        box.appendChild(k);
    }
    // Der Holo-Projektor: oben die Spur, dann die Theorien, dann alle Berichte (der neueste zuerst).
    function akteAnsicht(box) {
        K.neuZeichnenIst(() => zeige(akteAnsicht));
        if (heimkehr()) return;
        const s = bauStand(), n = naechster(), j = forschung();
        const spur = karte('FORSCHUNGSAKTE', absatz('Berichte: ' + Math.min(s.berichte + 1, berichte().length) + ' / ' + berichte().length));
        spur.appendChild(absatz(!n ? 'Die Akte ist vollständig.' : j ? '⏳ ' + wer() + ' forscht. Noch ' + restText(j.e - Date.now())
            : 'Nächste Spur: ' + raumName(n.raum) + (fertig(n.raum) ? '. Schick ' + wer() + ' dorthin und lass den Raum untersuchen.' : '. Dafür muss der Raum erst wieder stehen.')));
        box.appendChild(spur);
        const offen = theorien().filter(t => t.ab <= s.berichte);
        if (offen.length) {
            const k = karte('THEORIEN');
            offen.slice().sort((a, b) => (a.bis <= s.berichte) - (b.bis <= s.berichte) || b.ab - a.ab).forEach(t => {
                const klar = t.bis <= s.berichte, zeile = el('div', 'ks-theorie ks-' + (klar ? t.urteil === 'bestätigt' ? 'ja' : 'nein' : 'offen'));
                zeile.append(el('b', '', klar ? t.urteil.toUpperCase() : 'OFFEN'), el('p', '', K.text(t.satz)));
                if (klar) zeile.appendChild(el('p', 'ks-grund', K.text(t.grund)));
                const beweise = meineFunde().filter(f => f.theorie === t.id);
                if (beweise.length) zeile.appendChild(el('p', 'ks-grund', 'Beweisstücke: ' + beweise.map(f => f.titel).join(', ')));
                k.appendChild(zeile);
            });
            box.appendChild(k);
        }
        for (let i = Math.min(s.berichte, berichte().length - 1); i >= 0; i--) {
            const k = el('details', 'ks-karte ks-holo ks-bericht');
            k.open = i === s.berichte;
            k.append(el('summary', '', (i ? 'Bericht ' + i + ' · ' : '') + berichte()[i].titel), el('p', '', berichtText(i)));
            box.appendChild(k);
        }
        if (liftStufe() && schacht()) {
            const k = el('details', 'ks-karte ks-holo ks-bericht');
            k.append(el('summary', '', 'Nebenakte · ' + schacht().titel), el('p', '', schachtText()), el('p', '', 'Beweisstück: ' + schacht().fund.titel + '\n' + beweisText(schacht().fund)));
            box.appendChild(k);
        }
        box.appendChild(knopf('◂ ZURÜCK', 'leise', () => zeige(K.raumNull)));
    }

    const vonHelfer = j => { const wer = agentMit(j.a); return j.a === 'robot' || (!!wer && !wer.isStarter); };
    const darfAbholen = j => j.t === 'truemmer' || j.t === 'forschen' || j.t === 'schacht' || vonHelfer(j) || K.agentHier(j.r);
    // Helfer bringen ihren fertigen Auftrag selbst mit: verbucht wird er, sobald jemand hinsieht.
    function heimkehr() {
        if (verlassen()) return true;
        const da = reifeJobs().filter(j => vonHelfer(j) || j.t === 'forschen' || j.t === 'schacht'); // auch Berichte kommen von selbst
        da.forEach(j => { if (j.t !== 'truemmer' && vonHelfer(j)) K.merkeOrt(j.a, j.r); });
        if (da.length) hole(da, true);
        return da.length > 0;
    }
    // Der Starter-Agent kann nur an einer Stelle sein: Geht er woanders hin, bricht sein Auftrag im alten Raum ab,
    // Material und Zellen kommen zurück. Ein fertiger Auftrag geht nicht verloren, er wird verbucht.
    const auftragAnderswo = ort => {
        const a = starter();
        return a && bauStand().jobs.find(j => j.a === a.id && j.t !== 'truemmer' && j.r !== ort);
    };
    const brichtAb = ort => { const j = auftragAnderswo(ort); return !!j && !reif(j); };
    function verlassen() { // true: es wurde verbucht und neu gezeichnet
        const s = bauStand(), j = auftragAnderswo(s.platz);
        if (!j) return false;
        if (reif(j)) { hole([j], true); return true; }
        s.jobs = s.jobs.filter(x => x !== j);
        const zellen = LIFT[j.t];
        // Ältere Aufträge haben den Preis noch nicht bei sich, dann wird er nachgeschlagen.
        const material = j.bm || (j.t === 'flick' ? flickPreis(plan(raeume().find(r => r.id === j.r))) : (zellen && zellen.bm) || 0);
        s.bm += material;
        if (zellen) { s.ez += zellen.ez; s.fz += zellen.fz; }
        if (j.wach) s.ausgeruht = s.ausgeruht.filter(x => x !== j.a).concat(j.a); // ausgeruht war er ja noch
        sichern();
        melde(nameVon(starter()) + ' hat den Auftrag abgebrochen.' + (material || zellen ? ' Das Material ist zurück im Lager.' : ''));
        return false;
    }
    // Holt fertige Aufträge ab. Gemeldet wird alles zusammen, ein Fundstück bekommt ein eigenes Blatt.
    function hole(jobs, leise) { // leise: von selbst verbucht, dann öffnet sich kein Blatt
        const s = bauStand(), summe = { bm: 0, ez: 0, fz: 0 }, funde = [], raeumeGeflickt = [];
        let geholt = 0, punkte = 0, neuerBericht = 0, lift = 0;
        jobs.filter(reif).forEach(j => {
            if (!s.jobs.includes(j)) return;
            s.jobs = s.jobs.filter(x => x !== j);
            const wer = agentMit(j.a);
            if (wer && !wer.isStarter && eintrag(j.a)) eintrag(j.a).platz = 'r0';
            if (wer && (j.t === 'truemmer' || !wer.isStarter)) K.sucheVorbei(wer); // falls noch oben: heim zu Raum 0
            const b = ausbeute(j.t);
            ['bm', 'ez', 'fz'].forEach(k => { s[k] += b[k] || 0; summe[k] += b[k] || 0; });
            funde.push(...findet(j.t, j.r));
            if (j.t === 'schutt') baustelle(j.r).schutt = 1;
            if (j.t === 'flick') { baustelle(j.r).flick = 1; raeumeGeflickt.push(j.r); }
            if (j.t === 'ruhe') s.ausgeruht = s.ausgeruht.filter(x => x !== j.a).concat(j.a);
            if (j.a === 'robot') { s.roboter = { ort: 'ky' }; gebeamt = Date.now(); } // fertig: zurück in seine Station
            if (j.t === 'forschen' && naechster() && naechster().raum === j.r) neuerBericht = ++s.berichte;
            const stufe = { schacht: 1, antrieb: 2, kabine: 3 }[j.t];
            if (stufe > liftStufe()) { s.lift = { stufe }; lift = stufe; }
            punkte += j.t === 'forge' || j.t === 'forschen' || j.t === 'schacht' ? 5 : j.t === 'truemmer' ? 1 : j.t === 'ruhe' ? 0 : 2;
            geholt++;
        });
        if (!geholt) return;
        if (neuerBericht && neuerBericht === berichte().length - 1) s.abschlussTag = Date.now(); // der Tag, an dem man es geschafft hat
        const fertige = raeumeGeflickt.map(id => raeume().find(r => r.id === id)).filter(r => r && pruefeFertig(r));
        sichern();
        if (punkte) xp(punkte);
        if (!leise) { // von selbst verbucht bleibt es still
            [520, 780].forEach((f, n) => setTimeout(() => ton(f, 0.12), n * 120));
            surren(60);
        }
        K.auffrischen();
        const zeigen = (kurz, titel, inhalt, bild) => leise ? K.notiz(kurz, titel, inhalt, bild) : K.blatt(titel, inhalt, bild);
        if (neuerBericht) zeigen(wer() + ' hat einen neuen Bericht', berichte()[neuerBericht].titel, berichtText(neuerBericht));
        if (lift === 1 && schacht()) zeigen(wer() + ' war im Aufzugschacht', schacht().titel, schachtText() + '\n\nGefunden: ' + schacht().fund.titel + '\n' + beweisText(schacht().fund), fundBild(schacht().fund.id));
        if (lift === 2) zeigen('Der Aufzugantrieb läuft wieder', 'Aufzug', 'Der Antrieb läuft wieder. Es fehlt noch die Kabine.');
        if (lift === 3) zeigen('Der Aufzug ist repariert', 'Aufzug', 'Der Aufzug ist wieder ganz. Ab jetzt passen zwei gleichzeitig hinein, und er fährt 10 % schneller.');
        if (fertige.length) zeigen(fertige.map(r => anzeigeName(r.typ)).join(', ') + (fertige.length === 1 ? ' steht wieder' : ' stehen wieder'),
            'Raum wiederaufgebaut', fertige.map(r => anzeigeName(r.typ) + ' steht wieder. ' + NUTZEN[r.id]).join('\n\n') + spurHinweis(fertige.map(r => r.id))
            + funde.map(f => '\n\nGefunden: ' + f.titel + '\n' + beweisText(f)).join(''));
        else if (funde.length) zeigen('Neues Beweisstück: ' + funde[0].titel, 'Gefunden: ' + funde[0].titel, beweisText(funde[0]) + funde.slice(1).map(f => '\n\nAußerdem gefunden: ' + f.titel + '\n' + beweisText(f)).join('')
            + (beuteText(summe) ? '\n\nDazu: ' + beuteText(summe) : ''), fundBild(funde[0].id));
        else if (!neuerBericht && !lift) melde(beuteText(summe) ? 'Erhalten: ' + beuteText(summe) : jobs.some(j => j.t === 'ruhe') ? 'Gut ausgeruht. Der nächste Auftrag geht doppelt so schnell.' : 'Erledigt.');
    }

    // ---------- Räume, die von selbst liefern ----------
    function passives() {
        const s = bauStand(), jetzt = Date.now();
        let neu = false;
        [['f', 'ez', 1, 2 * STD, 12], ['th', 'bm', 5, 2 * STD, 12], ['n', 'bm', 10, STD, 24]].forEach(([id, feld, menge, takt, deckel]) => {
            if (!fertig(id)) return;
            const t = takt * tempo(), seit = s.passiv[id] || jetzt, n = Math.floor((jetzt - seit) / t);
            if (!s.passiv[id]) s.passiv[id] = jetzt;
            if (n > 0) { s[feld] += menge * Math.min(n, deckel); s.passiv[id] = n > deckel ? jetzt : seit + n * t; neu = true; }
        });
        if (neu) sichern();
    }

    // ---------- Die Möbel eines Raums ----------
    // Der Raum wird unsichtbar eingerichtet, um die eigenen Möbel zu zählen und zu vermessen.
    let inventurNr = 0;
    function inventur(typ, mit) {
        const box = el('div', 'room-box ks-raum ks-inventur');
        box.id = 'ks-inventur-' + (++inventurNr);
        box.innerHTML = WAENDE;
        document.getElementById('kehrseite').appendChild(box);
        try {
            moebliere(box, typ);
            return mit(moebelStuecke(box));
        } finally { box.remove(); }
    }
    const plaene = {};
    function plan(raum) {
        if (plaene[raum.id]) return plaene[raum.id];
        return plaene[raum.id] = inventur(raum.typ, dinge => {
            const n = dinge.length, flickbar = [];
            for (let i = 0; i < n; i++) if (K.zahl(raum.typ, i * 7 + 3) % 2 === 0) flickbar.push(i);
            if (n > 1 && !flickbar.length) flickbar.push(0);
            if (n > 1 && flickbar.length === n) flickbar.pop();
            const kaputt = [...Array(n).keys()].filter(i => !flickbar.includes(i));
            const flaeche = i => dinge[i].offsetWidth * dinge[i].offsetHeight;
            // In gut eingerichteten Räumen ist ein Stück besonders teuer. Die beiden Flux-Quellen bleiben davon frei.
            const teuer = n >= 4 && raum.id !== 'fg' && raum.id !== 'g' && kaputt.length ? kaputt.reduce((a, b) => flaeche(b) > flaeche(a) ? b : a) : -1;
            return { n, flickbar, kaputt, teuer };
        });
    }
    const rabatt = () => fertig('t') ? 0.8 : 1;
    const flickPreis = p => Math.round(10 * p.flickbar.length * rabatt());
    const neuPreis = (raum, p, i) => i === p.teuer ? { bm: Math.round(45 * rabatt()), ez: 2, fz: 1 } : { bm: Math.round(28 * rabatt()), ez: raum.id === 'f' ? 0 : 1, fz: 0 };
    const preisText = k => [k.bm + ' Baumaterial', k.ez && k.ez + (k.ez === 1 ? ' Energiezelle' : ' Energiezellen'), k.fz && k.fz + ' Flux-Zelle'].filter(Boolean).join(' · ');

    function heile(raum) {
        const b = baustelle(raum.id), p = plan(raum), heil = new Set(b.neu);
        if (b.flick) p.flickbar.forEach(i => heil.add(i));
        return heil;
    }
    // Für die Bilder: was an diesem Raum schon erledigt ist. Sobald Strom liegt, sieht man, was neu gekauft werden muss.
    function zustand(raum) {
        const s = bauStand(), b = s.bau[raum.id];
        if (fertig(raum.id)) return { schutt: true, strom: true, fertig: true };
        if (!b) return null;
        const heil = (b.flick || (b.neu || []).length) ? heile(raum) : new Set();
        const kaputt = b.strom ? new Set(plan(raum).kaputt.filter(i => !heil.has(i))) : null;
        return { schutt: !!b.schutt, strom: !!b.strom, fertig: false, heil, kaputt };
    }
    function pruefeFertig(raum) {
        const b = baustelle(raum.id), s = bauStand();
        if (fertig(raum.id) || !b.schutt || !b.strom) return false;
        const p = plan(raum);
        if ((p.flickbar.length && !b.flick) || !p.kaputt.every(i => b.neu.includes(i))) return false;
        s.aufgebaut = s.aufgebaut.concat(raum.id);
        s.passiv[raum.id] = Date.now();
        xp(10);
        if (typeof window.logEreignis === 'function') window.logEreignis('Kehrseite: ' + anzeigeName(raum.typ) + ' ist wiederaufgebaut.');
        // Sicherheitsnetz für ältere Spielstände: Mit dem letzten Raum landet alles Übrige im Archiv.
        if (raeume().every(r => fertig(r.id)) && nimmFunde(Infinity).length) melde('Die letzten Beweisstücke liegen jetzt im Artefakt-Archiv.');
        return true;
    }
    function feiere(raum) {
        [392, 523, 659, 784].forEach((f, n) => setTimeout(() => ton(f, 0.18), n * 130));
        surren([60, 60, 60, 60, 160]);
        K.blatt('Raum wiederaufgebaut', anzeigeName(raum.typ) + ' steht wieder.\n\n' + NUTZEN[raum.id] + spurHinweis([raum.id]));
    }
    function kaufeNeu(raum, i) {
        const s = bauStand(), b = baustelle(raum.id), p = plan(raum), k = neuPreis(raum, p, i);
        if (!K.agentHier(raum.id) || !b.strom || b.neu.includes(i) || s.bm < k.bm || s.ez < k.ez || s.fz < k.fz) return;
        s.bm -= k.bm; s.ez -= k.ez; s.fz -= k.fz;
        b.neu = b.neu.concat(i);
        const geschafft = pruefeFertig(raum);
        sichern();
        ton(880, 0.14);
        K.auffrischen();
        if (geschafft) feiere(raum);
    }

    // ---------- Ein Möbelstück als kleines Bild ----------
    function mini(ding, breit, hoch_) {
        const rahmen = el('span', 'ks-mini'), k = Math.min(1.2, (breit - 8) / (ding.offsetWidth || 40), (hoch_ - 8) / (ding.offsetHeight || 20));
        const kopie = ding.cloneNode(true);
        kopie.removeAttribute('id');
        kopie.querySelectorAll('[id]').forEach(n => n.removeAttribute('id'));
        kopie.classList.remove('ks-kaputt', 'ks-heil');
        kopie.style.transform = 'translate(-50%, -50%) scale(' + k + ')';
        rahmen.style.width = breit + 'px';
        rahmen.style.height = hoch_ + 'px';
        rahmen.appendChild(kopie);
        return rahmen;
    }
    // Die Lampe des Raums, sonst sein größtes Stück.
    function lampenBild(raum) {
        return inventur(raum.typ, dinge => {
            const lampe = dinge.find(d => /lampe|s-gramo/.test(d.className)) || dinge.slice().sort((a, b) => b.offsetWidth * b.offsetHeight - a.offsetWidth * a.offsetHeight)[0];
            return lampe ? mini(lampe, 56, 56) : el('span', 'ks-mini ks-ersatz', '●');
        });
    }

    const FUND_BILD = {
        a1: '<path d="M6 18L18 6" stroke="#e8c860" stroke-width="3.4" stroke-linecap="round" fill="none"/><path d="M4 16l4 4M16 4l4 4" stroke="#c9bd92" stroke-width="2.2" stroke-linecap="round" fill="none"/><path d="M8.5 11.5l4 4M11.5 8.5l4 4" stroke="#8fa08a" stroke-width="2"/>',
        v1: '<path d="M9 2h6v5H9zM9 17h6v5H9z" fill="#5a4a32"/><circle cx="12" cy="12" r="7" fill="#d8d2ba" stroke="#e8c860" stroke-width="1.6"/><path d="M12 12V7.5M12 12h4" stroke="#222" stroke-width="1.2"/><path d="M8 9l5 4-1 4" stroke="#777" stroke-width="0.6" fill="none"/>',
        v2: '<path d="M3 13h18v7H3z" fill="#4a6a58"/><path d="M3 15.5h18M3 18h18" stroke="#6f957c" stroke-width="0.8"/><rect x="5" y="8" width="11" height="5" rx="2.5" fill="#d8ddd6"/>',
        v3: '<rect x="2" y="4" width="20" height="16" fill="#454a3c"/><path d="M5 8v8M7.5 8v8M10 8v8M12.5 8v8M4 14l10-4M16 8v8M18.5 8v8" stroke="#e8f4e8" stroke-width="1.1"/>',
        v4: '<rect x="3" y="5" width="18" height="14" rx="2" fill="#4a5040" stroke="#8a9660"/><rect x="5" y="8" width="14" height="6" fill="#0d100b"/><path d="M6.5 9.5h2v3h-2zM10 9.5h2v3h-2zM13.5 9.5h2v3h-2zM17 9.5h.8v3H17z" fill="#ffc85a"/><circle cx="7" cy="16.5" r="1" fill="#0f8"/>',
        v5: '<path d="M7 3h10v3H7zM7 18h10v3H7z" fill="#8a9660"/><path d="M9 6h6v12H9z" fill="#2c3128"/><path d="M8 8l8 1.5M8 11l8 1.5M8 14l8 1.5" stroke="#d98a3a" stroke-width="1.6"/>',
        v6: '<path d="M2 9l2-1 2 1 14-1 2 2-1 2 1 3-16 1-2-1-2 1z" fill="#c9b47a"/><path d="M5 11.5q2-1.5 3 0t3 0 3 0 3 0M6 14q2-1 3 0t4 0" stroke="#333" stroke-width="0.7" fill="none"/>',
        v7: '<path d="M2 20q4-7 10-7t10 7z" fill="#b8912e"/><path d="M7 13q0-9 5-9t5 9q-5 4-10 0z" fill="#e8c860"/><path d="M9 9h2M13 9h2M10 12.5q2 1.2 4 0" stroke="#5a4310" stroke-width="1" fill="none"/>',
        v8: '<rect x="2" y="3" width="20" height="18" fill="#6a6048"/><g fill="#2c2a1e"><ellipse cx="8" cy="9" rx="2.3" ry="3.6" transform="rotate(-12 8 9)"/><ellipse cx="8.8" cy="14.5" rx="1.5" ry="1.7"/><ellipse cx="16" cy="13" rx="2.3" ry="3.6" transform="rotate(12 16 13)"/><ellipse cx="15.2" cy="18" rx="1.5" ry="1.6"/></g>',
        v9: '<path d="M5 3h11l3 3v15H5z" fill="#d8d2ba"/><path d="M7 7h8M7 10h10M7 12.5h6M7 15h9" stroke="#444" stroke-width="0.8"/><ellipse cx="13" cy="18" rx="4.5" ry="2" fill="none" stroke="#a33" stroke-width="0.9"/>',
        v10: '<path d="M3 9q4-3 9-1t9-1q1 5 0 10q-4 3-9 1t-9 1q-1-5 0-10z" fill="#e4e6de"/><ellipse cx="12" cy="12.5" rx="5" ry="2.5" fill="#c4c8bc"/>',
        v11: '<path d="M4 3h6v12l3 2v4H4z" fill="#5a4a32"/><path d="M14 3h6v12l2 2v4h-9v-6h1z" fill="#6a5638"/><path d="M4 19.5h9M13 19.5h9" stroke="#2c2418" stroke-width="1.6"/><path d="M5 6h4M15 6h4" stroke="#8fe8dc" stroke-width="0.8"/>',
        v12: '<path d="M3 11h18v10H3z" fill="#3a5a78"/><path d="M3 11l2-4h14l2 4" fill="#5a86a8"/><rect x="7" y="13" width="10" height="6" rx="1" fill="#d8b890"/><path d="M7 15q2.5 2 5 0t5 0" stroke="#fff" stroke-width="1.2" fill="none"/><path d="M12 13V9" stroke="#e8f4e8" stroke-width="1.4"/>',
        v13: '<rect x="7" y="2" width="10" height="4" rx="1" fill="#8a7a50"/><path d="M6 6h12v14q0 2-2 2H8q-2 0-2-2z" fill="rgba(160,220,210,0.25)" stroke="#8fe8dc" stroke-width="1"/><g fill="#c9a050"><ellipse cx="9" cy="19" rx="1.6" ry="1.1"/><ellipse cx="13" cy="19.5" rx="1.6" ry="1.1"/><ellipse cx="15" cy="17" rx="1.4" ry="1"/><ellipse cx="11" cy="16.5" rx="1.6" ry="1.1"/></g>',
        v14: '<rect x="2" y="6" width="20" height="13" rx="2" fill="#2c3128" stroke="#8a9660"/><circle cx="8" cy="12" r="3.6" fill="#141711" stroke="#d8d2ba"/><circle cx="16" cy="12" r="3.6" fill="#141711" stroke="#d8d2ba"/><circle cx="8" cy="12" r="1" fill="#d8d2ba"/><circle cx="16" cy="12" r="1" fill="#d8d2ba"/><path d="M8 15.6h8" stroke="#8a5530" stroke-width="1"/>',
        v15: '<path d="M6 3h12v16l-2 2-2-2-2 2-2-2-2 2-2-2z" fill="#d8d2ba"/><path d="M8 7h8M8 10h5M8 13h8M8 16h6" stroke="#444" stroke-width="0.8"/>',
        v16: '<rect x="3" y="7" width="18" height="11" rx="2" fill="#c8ccc0"/><path d="M3 10h18" stroke="#5a7a4a" stroke-width="2"/><path d="M6 13.5h12M8 15.5h8" stroke="#333" stroke-width="1"/><path d="M10 7V4h4v3" stroke="#8a9660" fill="none" stroke-width="1.2"/>',
        v17: '<path d="M3 14h18q-2 7-9 7t-9-7z" fill="#6a7060"/><path d="M5 14q3-4 7-2t7 2z" fill="#9a9a92"/><circle cx="10" cy="13" r="1.2" fill="#ff8a3a"/><circle cx="14" cy="13.5" r="0.8" fill="#ffc85a"/>',
        v18: '<path d="M8 22v-5l-4-5 2-1.5 3 3V5h2v7h1V3h2v9h1V4h2v8h1V7h2v9l-3 3v3z" fill="#9aa498" stroke="#4a5040" stroke-width="0.7"/><g fill="#5fd0c0"><circle cx="10" cy="14" r="0.9"/><circle cx="14" cy="14" r="0.9"/></g>',
        v19: '<path d="M4 4h16v12l-4 4H4z" fill="#e8d86a"/><path d="M16 20v-4h4z" fill="#b8a840"/><path d="M7 9h10M7 12h10M7 15h6" stroke="#333" stroke-width="0.9"/>',
        v20: '<path d="M2 7l18-2 2 2-1 9-18 2-1-3z" fill="#6a5030"/><path d="M4 10l16-1.5M4 14l15-1.5" stroke="#3a2a18" stroke-width="0.6"/><path d="M6 12v-2.5M7.5 12l1-2.5M10 11.5h2v-2M13.5 11.5V9l2 2.5" stroke="#e8d8b0" stroke-width="0.8" fill="none"/>'
    };
    const fundSvg = id => '<svg viewBox="0 0 24 24" aria-hidden="true">' + (FUND_BILD[id] || '<circle cx="12" cy="12" r="6" fill="#e8c860"/>') + '</svg>';
    const fundBild = id => { const b = el('span', 'ks-fundbild'); b.innerHTML = fundSvg(id); return b; };
    // Im wiederaufgebauten Archiv liegen die Fundstücke in den Regalen, Ebene für Ebene.
    function stelleFundeAus(box, klickbar) {
        const funde = meineFunde();
        const regale = [...box.querySelectorAll('.item-regal')], faecher = [];
        for (let ebene = 0; ebene < 5; ebene++) regale.forEach(r => { if (r.children[ebene]) faecher.push(r.children[ebene]); });
        let ablage = null;
        funde.forEach((f, i) => {
            const k = el(klickbar ? 'button' : 'span', 'ks-fund');
            k.innerHTML = fundSvg(f.id);
            if (klickbar) {
                k.type = 'button';
                k.setAttribute('aria-label', f.titel);
                k.onclick = e => { e.stopPropagation(); ton(700, 0.06); K.blatt(f.titel, beweisText(f), fundBild(f.id)); };
            }
            if (faecher[i]) return faecher[i].appendChild(k);
            if (!ablage) box.appendChild(ablage = el('div', 'ks-ablage')); // zu wenige Regale: am Boden
            ablage.appendChild(k);
        });
    }

    // ---------- Stromlegen ----------
    // Jedes Stück ist eine Zahl aus vier Bits: oben 1, rechts 2, unten 4, links 8.
    const WEGE = [[-1, 0, 1, 4], [0, 1, 2, 8], [1, 0, 4, 1], [0, -1, 8, 2]];
    const drehe = v => ((v << 1) | (v >> 3)) & 15;
    const mische = liste => liste.map(x => [Math.random(), x]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
    function pfad(n, r, c, ziel, gesehen) {
        if (r === ziel && c === n - 1) return [[r, c]];
        gesehen.add(r * n + c);
        for (const d of mische(WEGE)) {
            const y = r + d[0], x = c + d[1];
            if (y < 0 || x < 0 || y >= n || x >= n || gesehen.has(y * n + x)) continue;
            const p = pfad(n, y, x, ziel, gesehen);
            if (p) return [[r, c], ...p];
        }
        return null;
    }
    function strombild(br) {
        const n = br.n, an = new Set(), start = br.sr * n;
        if (!(br.m[start] & 8)) return an;
        const offen = [start];
        an.add(start);
        while (offen.length) {
            const i = offen.pop(), r = Math.floor(i / n), c = i % n;
            for (const d of WEGE) {
                const y = r + d[0], x = c + d[1];
                if (y < 0 || x < 0 || y >= n || x >= n) continue;
                const j = y * n + x;
                if (!an.has(j) && (br.m[i] & d[2]) && (br.m[j] & d[3])) { an.add(j); offen.push(j); }
            }
        }
        return an;
    }
    const brennt = (br, an, reihe) => { const i = reihe * br.n + br.n - 1; return an.has(i) && !!(br.m[i] & 2); };
    const geloest = br => { const an = strombild(br); return br.er.every(r => brennt(br, an, r)); };
    // Untere Stockwerke 4x4, mittlere 5x5 mit festgerosteten Stücken, obere 6x6 mit zwei Lampen.
    function neuesBrett(raum) {
        const liste = raeume(), vonUnten = liste.length - 1 - liste.findIndex(r => r.id === raum.id);
        const n = vonUnten < 9 ? 4 : vonUnten < 18 ? 5 : 6;
        for (;;) {
            const sr = zufall(n), er = [zufall(n)];
            const haupt = pfad(n, sr, 0, er[0], new Set());
            const l = Array(n * n).fill(0);
            const bit = (von, nach) => WEGE.find(d => von[0] + d[0] === nach[0] && von[1] + d[1] === nach[1])[2];
            const lege = (p, anfang, ende) => p.forEach((z, k) => {
                const i = z[0] * n + z[1];
                if (k > 0) l[i] |= bit(z, p[k - 1]); else l[i] |= anfang;
                if (k < p.length - 1) l[i] |= bit(z, p[k + 1]); else l[i] |= ende;
            });
            lege(haupt, 8, 2);
            if (n === 6) {
                if (haupt.length < 3) continue;
                const ab = haupt[1 + zufall(haupt.length - 2)], zweite = (er[0] + 1 + zufall(n - 1)) % n;
                const zweig = pfad(n, ab[0], ab[1], zweite, new Set(haupt.map(z => z[0] * n + z[1])));
                if (!zweig || zweig.length < 2) continue;
                er.push(zweite);
                lege(zweig, 0, 2);
            }
            const m = l.map(v => v || [5, 3, 3, 7][zufall(4)]);
            const f = n === 4 ? [] : mische(l.map((v, i) => i).filter(i => l[i] && i !== sr * n)).slice(0, n - 3);
            const br = { n, sr, er, m, l, f, ki: 0 };
            for (let versuch = 0; versuch < 20; versuch++) {
                br.m = m.map((v, i) => { if (f.includes(i)) return v; for (let k = zufall(4); k > 0; k--) v = drehe(v); return v; });
                if (!geloest(br)) return br;
            }
        }
    }
    const GENERATOR = '<svg viewBox="0 0 44 44" aria-hidden="true"><rect x="5" y="12" width="32" height="24" rx="4" fill="#1d2119" stroke="#5a6048"/><path d="M9 12h24" stroke="#ffb03a" stroke-width="2"/>'
        + '<circle cx="17" cy="25" r="7" fill="#0d100b" stroke="#5fd0c0" stroke-opacity="0.6"/><circle cx="17" cy="25" r="4" fill="none" stroke="#ffc85a" stroke-width="1.6" stroke-dasharray="4 3"><animate attributeName="stroke-dashoffset" from="0" to="14" dur="0.9s" repeatCount="indefinite"/></circle>'
        + '<path d="M28 20h6M28 24h6M28 28h6" stroke="#8a9660" stroke-width="1.4"/><path d="M37 24h7" stroke="#e8c860" stroke-width="3"/><path d="M9 36v4M33 36v4" stroke="#5a6048" stroke-width="3"/></svg>';
    function kasten(box, raum) {
        K.neuZeichnenIst(null); // das Brett zeichnet sich selbst, sonst ginge ein Tipp beim Auffrischen verloren
        const b = baustelle(raum.id);
        if (!b.brett) { b.brett = neuesBrett(raum); K.spaeterSichern(); }
        const br = b.brett, n = br.n;
        box.appendChild(el('p', 'ks-satz', 'SICHERUNGSKASTEN — ' + anzeigeName(raum.typ) + '. Dreh die Stücke, bis der Strom vom Generator bis ' + (br.er.length > 1 ? 'zu beiden Lampen' : 'zur Lampe') + ' fließt.'
            + (br.f.length ? ' Verrostete Stücke sitzen fest und stehen schon richtig.' : '')));
        const gitter = el('div', 'ks-leitungen'), stuecke = [], lampen = [];
        gitter.style.gridTemplateColumns = '44px repeat(' + n + ', minmax(0, 1fr)) 56px';
        gitter.style.maxWidth = (100 + n * 62) + 'px';
        const bild = lampenBild(raum);
        bild.setAttribute('aria-label', 'Lampe');
        for (let r = 0; r < n; r++) {
            const links = el('div', 'ks-ende');
            if (r === br.sr) links.innerHTML = GENERATOR;
            gitter.appendChild(links);
            for (let c = 0; c < n; c++) {
                const i = r * n + c, t = el('button', 'ks-stueck' + (br.f.includes(i) ? ' rost' : ''));
                t.type = 'button';
                t.onclick = () => {
                    if (b.strom || !K.agentHier(raum.id)) return;
                    if (br.f.includes(i)) return melde('Festgerostet. Dieses Stück bewegt sich nicht.');
                    br.m[i] = drehe(br.m[i]);
                    ton(300, 0.03);
                    K.spaeterSichern();
                    male();
                    if (geloest(br)) an();
                };
                stuecke.push(t);
                gitter.appendChild(t);
            }
            const rechts = el('div', 'ks-ende');
            if (br.er.includes(r)) {
                const lampe = bild.cloneNode(true);
                rechts.appendChild(lampe);
                lampen.push([r, lampe]);
            }
            gitter.appendChild(rechts);
        }
        box.appendChild(gitter);
        const status = el('p', 'ks-satz');
        status.setAttribute('aria-live', 'polite');
        box.appendChild(status);
        function male() {
            const strom = strombild(br);
            stuecke.forEach((t, i) => {
                const farbe = strom.has(i) ? '#e8c860' : br.f.includes(i) ? '#8a5530' : '#525a42';
                const enden = [[32, 0], [64, 32], [32, 64], [0, 32]];
                let svg = '';
                for (let k = 0; k < 4; k++) if (br.m[i] & (1 << k)) svg += '<line x1="32" y1="32" x2="' + enden[k][0] + '" y2="' + enden[k][1] + '" stroke="' + farbe + '" stroke-width="10"/>';
                t.innerHTML = '<svg viewBox="0 0 64 64" aria-hidden="true">' + svg + '<circle cx="32" cy="32" r="7" fill="' + farbe + '"/></svg>';
                t.setAttribute('aria-label', 'Zeile ' + (Math.floor(i / n) + 1) + ', Feld ' + (i % n + 1) + (strom.has(i) ? ', unter Strom' : ''));
            });
            lampen.forEach(([r, lampe]) => lampe.classList.toggle('an', brennt(br, strom, r)));
            status.textContent = b.strom ? 'Der Strom steht.' : !K.agentHier(raum.id) ? 'Dein Starter-Agent muss hier sein.' : 'Tippe ein Stück an, um es zu drehen.';
        }
        function an() {
            b.strom = 1;
            male();
            b.brett = null;
            const geschafft = pruefeFertig(raum);
            sichern();
            xp(3);
            [262, 392, 523].forEach((f, k) => setTimeout(() => ton(f, 0.2), k * 140));
            surren([80, 60, 80]);
            gitter.classList.add('geschafft');
            status.textContent = 'Der Strom steht. Licht an.';
            K.spaeter(1900, () => { zeige(x => raumAnsicht(x, raum)); if (geschafft) feiere(raum); });
        }
        male();
        if (fertig('km') && !br.ki && !b.strom) {
            const hilfe = knopf('KI-Kern: ein Stück richtig drehen', '', () => {
                const falsch = br.l.map((v, i) => i).filter(i => br.l[i] && br.m[i] !== br.l[i]);
                if (!falsch.length || !K.agentHier(raum.id)) return;
                const i = falsch[zufall(falsch.length)];
                br.m[i] = br.l[i];
                br.ki = 1;
                hilfe.remove();
                K.spaeterSichern();
                male();
                if (geloest(br)) an();
            });
            box.appendChild(hilfe);
        }
        box.appendChild(knopf('◂ ZURÜCK ZUM RAUM', 'leise', () => zeige(x => raumAnsicht(x, raum))));
    }

    // ---------- Bausteine der Ansichten ----------
    function lager() {
        const s = bauStand(), zeile = el('div', 'ks-konto');
        [['Baumaterial', s.bm], ['Energiezellen', s.ez], ['Flux-Zellen', s.fz]].forEach(([name, wert]) => {
            const x = el('span', '', name + ' ');
            x.appendChild(el('b', '', zahlText(wert)));
            zeile.appendChild(x);
        });
        return zeile;
    }
    const karte = (titel, ...inhalt) => { const k = el('div', 'ks-karte ks-angebot'); k.append(el('h4', '', titel), ...inhalt); return k; };
    const absatz = satz => el('p', '', satz);
    const sperrKnopf = satz => { const k = knopf(satz, '', () => {}); k.disabled = true; return k; };
    // Laufende und fertige Aufträge einer Art, dazu die Auswahl, wer losgeschickt wird.
    function auftrag(k, art, raum, beschriftung, preis) {
        const s = bauStand(), laufend = jobsIn(raum, art);
        laufend.forEach(j => {
            const wer = j.a === 'robot' ? 'robot' : agentMit(j.a);
            const name = wer ? nameVon(wer) : 'Ein Agent';
            if (!reif(j)) { k.appendChild(absatz('⏳ ' + name + (art === 'ruhe' ? ' ruht sich aus' : art === 'truemmer' ? ' streift durch die Räume' : ' arbeitet') + '. Noch ' + restText(j.e - Date.now()))); return; }
            k.appendChild(absatz('✓ ' + name + (art === 'ruhe' ? ' ist ausgeruht.' : art === 'truemmer' ? ' hat etwas gefunden.' : ' ist fertig.')));
            const h = darfAbholen(j) ? knopf('ABHOLEN', 'warm', () => hole([j])) : sperrKnopf('Zum Abholen muss dein Starter-Agent hier sein');
            k.appendChild(h);
        });
        if (laufend.length && art !== 'truemmer') return;
        const chefHier = art === 'truemmer' || K.agentHier(raum);
        if (preis && s.bm < preis) { k.appendChild(sperrKnopf('Dafür reicht das Baumaterial nicht')); return; }
        let leute = frei().filter(a => art !== 'ruhe' || !s.ausgeruht.includes(a.id)).concat(art !== 'ruhe' && fertig('ky') && !beschaeftigt('robot') ? ['robot'] : []);
        if (!chefHier) leute = leute.filter(a => schonDa(a, raum)); // ohne ihn geht nur, wer schon hier ist
        if (!leute.length) { k.appendChild(!chefHier ? sperrKnopf('Dein Starter-Agent oder ein Helfer muss hier sein') : absatz(art === 'ruhe' ? 'Gerade muss sich niemand ausruhen.' : 'Alle sind beschäftigt.')); return; }
        if (art !== 'truemmer') leute.sort((a, b) => schonDa(b, raum) - schonDa(a, raum));
        leute.forEach(a => {
            if (art !== 'truemmer' && a !== 'robot' && K.helferFahrt(a.id)) return k.appendChild(sperrKnopf(nameVon(a) + ' ist noch unterwegs'));
            if (art === 'truemmer' && a !== 'robot' && !inRaum0(a)) return k.appendChild(sperrKnopf(nameVon(a) + (K.helferFahrt(a.id) ? ' ist noch unterwegs' : ' ist nicht in Raum 0')));
            const fahrt = a !== 'robot' && !a.isStarter && raum !== 'r0' && !schonDa(a, raum);
            k.appendChild(knopf(nameVon(a) + (art !== 'ruhe' && s.ausgeruht.includes(a.id) ? ' (ausgeruht)' : '') + ' ' + beschriftung + (art === 'truemmer' && a !== 'robot' ? ' (' + SUCH_STROM + ' Strom)' : fahrt ? ' (' + K.fahrtStrom + ' Strom)' : ''), 'warm', () => starte(art, raum, a, preis)));
        });
    }
    function naechstesAuffrischen() {
        const offen = bauStand().jobs.filter(j => !reif(j));
        if (offen.length) K.spaeter(Math.min(30000, Math.min(...offen.map(j => j.e - Date.now())) + 200), () => K.auffrischen());
    }

    // ---------- Ein Raum oben ----------
    function raumAnsicht(box, raum) {
        K.neuZeichnenIst(() => zeige(x => raumAnsicht(x, raum)));
        if (heimkehr()) return;
        passives();
        const ganz = fertig(raum.id), b = baustelle(raum.id);
        box.appendChild(el('p', 'ks-satz', anzeigeName(raum.typ) + ' — ' + (ganz ? 'Er steht wieder.' : raum.satz)));
        const szene = el('div', 'ks-szene'), innen = el('div', 'room-box ks-raum' + (ganz ? ' ks-hell ks-ganz' : b.strom ? ' ks-hell' : ''));
        innen.id = 'ks-gross';
        innen.innerHTML = WAENDE;
        szene.appendChild(innen);
        if (!ganz && !b.strom) szene.insertAdjacentHTML('beforeend', '<div class="ks-dunkel"></div>');
        box.appendChild(szene);
        moebliere(innen, raum.typ, begonnen() ? zustand(raum) : null);
        roboterIn(szene, raum.id);
        box.appendChild(el('p', 'ks-satz ks-nutzen', (ganz ? 'Vorteil: ' : 'Wenn er steht: ') + NUTZEN[raum.id]));
        const geraet = ganz && eingerichtet() && GERAETE[raum.id], ding = geraet && innen.querySelector(geraet.teil);
        if (ding) {
            ding.classList.add('ks-tippbar');
            ding.setAttribute('role', 'button');
            ding.setAttribute('aria-label', geraet.name + ' öffnen');
            ding.setAttribute('tabindex', '0');
            ding.onclick = () => { ton(1200, 0.05); K.holo(geraet.titel, geraet.fuellen); };
            box.appendChild(el('p', 'ks-satz ks-nutzen', geraet.name + ' antippen: ' + geraet.hinweis()));
        }
        if (!eingerichtet()) {
            box.appendChild(el('p', 'ks-satz', begonnen() && !K.anzahl('telefon') ? 'Hier geht es erst weiter, wenn in Raum 0 das Telefon repariert ist.'
                : 'Hier liegt alles in Trümmern. Ohne Raum 0 lässt sich nichts aufbauen.'));
            box.appendChild(knopf('◂ ÜBERSICHT', 'leise', zurUebersicht));
            return;
        }
        if (!K.agentHier(raum.id) && (!K.mitBegleiter() || K.reist())) box.appendChild(K.mitBegleiter() ? K.unterwegs() : el('p', 'ks-satz', 'Dein Starter-Agent ist nicht hier drüben.'));
        box.appendChild(lager());
        if (ganz) { spurKarte(box, raum); extras(box, raum, !!ding); }
        else {
            const n = naechster();
            if (n && n.raum === raum.id) box.appendChild(el('p', 'ks-satz', 'Nächste Spur: Sobald der Raum wieder steht, will ' + wer() + ' ihn untersuchen.'));
            const k1 = karte('1 · SCHUTT RÄUMEN' + (b.schutt ? ' ✓' : ''));
            if (!b.schutt) auftrag(k1, 'schutt', raum.id, 'räumen lassen', 0);
            const k2 = karte('2 · STROM LEGEN' + (b.strom ? ' ✓' : ''));
            if (!b.schutt) k2.appendChild(absatz('Erst muss der Schutt weg.'));
            else if (!b.strom) k2.appendChild(K.agentHier(raum.id) ? knopf('SICHERUNGSKASTEN ÖFFNEN', 'warm', () => zeige(x => kasten(x, raum))) : sperrKnopf('Dein Starter-Agent muss hier sein'));
            const k3 = karte('3 · REPARIEREN');
            if (!b.strom) k3.appendChild(absatz('Erst braucht der Raum Strom.'));
            else reparatur(k3, raum);
            box.append(k1, k2, k3);
        }
        box.appendChild(knopf('◂ ÜBERSICHT', 'leise', zurUebersicht));
        naechstesAuffrischen();
    }
    function reparatur(k, raum) {
        const s = bauStand(), b = baustelle(raum.id), p = plan(raum);
        if (p.flickbar.length) {
            if (b.flick) k.appendChild(absatz('✓ Geflickt: ' + p.flickbar.length + (p.flickbar.length === 1 ? ' Stück' : ' Stücke')));
            else {
                k.appendChild(absatz(p.flickbar.length + (p.flickbar.length === 1 ? ' Stück lässt' : ' Stücke lassen') + ' sich flicken: ' + flickPreis(p) + ' Baumaterial.'));
                auftrag(k, 'flick', raum.id, 'flicken lassen', flickPreis(p));
            }
        }
        const offen = p.kaputt.filter(i => !b.neu.includes(i));
        if (!offen.length) return;
        if (offen.some(i => neuPreis(raum, p, i).fz > s.fz)) k.appendChild(absatz('Flux-Zellen sind selten im Schutt. Sicher gibt es sie aus der Temporal Time Forge und dem Renaissance-Generator.'));
        if (offen.some(i => neuPreis(raum, p, i).ez > s.ez)) k.appendChild(absatz('Energiezellen findet man im Schutt, regelmäßig liefert sie der Flux-Reaktor.'));
        k.appendChild(absatz('Zerstört, muss neu aufgebaut werden:'));
        inventur(raum.typ, dinge => offen.forEach(i => {
            const preis = neuPreis(raum, p, i), zeile = el('div', 'ks-neuzeile'), reicht = s.bm >= preis.bm && s.ez >= preis.ez && s.fz >= preis.fz;
            const kauf = K.agentHier(raum.id) && reicht ? knopf('NEU AUFBAUEN', 'warm', () => kaufeNeu(raum, i))
                : sperrKnopf(reicht ? 'Agent muss hier sein' : 'Reicht noch nicht');
            const rechts = el('span', 'ks-neutext');
            rechts.append(el('span', '', preisText(preis)), kauf);
            if (dinge[i]) zeile.append(mini(dinge[i], 76, 64), rechts);
            k.appendChild(zeile);
        }));
    }
    // Wie in der Basis: In diesen Räumen ist das Möbelstück selbst das Terminal. Fehlt es, steht alles darunter.
    function abholKnopf(box) {
        const bereit = reifeJobs();
        box.appendChild(bereit.length ? knopf('ALLE FERTIGEN ABHOLEN (' + bereit.length + ')', 'warm', () => { K.holoZu(); hole(reifeJobs()); })
            : sperrKnopf('Gerade ist nichts abzuholen'));
    }
    function einsatz(box) {
        box.appendChild(absatz('Dauert lange und bringt eine bis fünf Flux-Zellen.'));
        auftrag(box, 'forge', 'fg', 'losschicken', 0);
    }
    const maxStrom = () => fertig('tr') ? 30 : 20;
    // Der Tausch im Renaissance-Generator
    function tausch(box) {
        const s = bauStand(), da = K.agentHier('g');
        box.appendChild(da && s.bm >= TAUSCH_BM ? knopf(TAUSCH_BM + ' BAUMATERIAL → 1 FLUX-ZELLE', 'warm', () => {
            if (s.bm < TAUSCH_BM) return;
            s.bm -= TAUSCH_BM;
            s.fz++;
            sichern();
            ton(990, 0.2);
            K.auffrischen();
        }) : sperrKnopf(da ? 'Zum Tauschen fehlen ' + (TAUSCH_BM - s.bm) + ' Baumaterial' : 'Dein Starter-Agent muss hier sein'));
    }
    // Die Ladung im Impuls-Kondensator: Kern mit Ringen und Blitzen, der Balken füllt sich Strich für Strich.
    // Gespeichert wird sofort beim Antippen; die Animation merkt sich ihren Beginn und übersteht so ein Neuzeichnen.
    const LADE_AB = 400, LADE_DAUER = 1600, LADE_ENDE = 2600;
    let ladeShow = null; // { von, start }
    function ladung(box) {
        const s = bauStand(), max = maxStrom(), geladen = s.impulsTag === heute();
        const weg = ladeShow ? Date.now() - ladeShow.start : 0, laeuft = !!ladeShow && weg < LADE_ENDE;
        const von = laeuft ? Math.min(ladeShow.von, max) : K.stromJetzt();
        const feld = el('div', 'ks-lade' + (laeuft ? ' laeuft' : von >= max ? ' voll' : ''));
        if (laeuft) feld.style.setProperty('--weg', -weg + 'ms');
        const blitz = d => '<path class="ks-lade-blitz" d="' + d + '"/>';
        feld.innerHTML = '<svg viewBox="0 0 200 130" aria-hidden="true"><circle class="ks-lade-ring" cx="100" cy="65" r="52"/><circle class="ks-lade-ring innen" cx="100" cy="65" r="38"/>'
            + blitz('M8 65l22-10 6 14 14-11 8 7') + blitz('M192 65l-20 11-9-15-13 10-8-6') + blitz('M100 2l-9 17 14 6-10 14 5 9') + blitz('M100 128l10-18-15-5 11-15-6-8')
            + '<circle class="ks-lade-kern" cx="100" cy="65" r="22"/></svg>';
        const balken = el('div', 'ks-lade-balken'), schritt = LADE_DAUER / Math.max(1, max - von);
        for (let i = 0; i < max; i++) {
            const strich = el('i', i < von ? 'an' : laeuft ? 'neu' : '');
            if (strich.className === 'neu') strich.style.animationDelay = Math.round(LADE_AB + (i - von) * schritt - weg) + 'ms';
            balken.appendChild(strich);
        }
        const zahlEl = el('b', 'ks-lade-zahl', von + ' / ' + max);
        feld.append(balken, zahlEl);
        box.appendChild(feld);
        if (laeuft) {
            const zaehle = () => {
                if (!zahlEl.isConnected) return;
                const p = Math.max(0, Math.min(1, (Date.now() - ladeShow.start - LADE_AB) / LADE_DAUER));
                zahlEl.textContent = Math.round(von + (max - von) * p) + ' / ' + max;
                if (p < 1) requestAnimationFrame(zaehle);
            };
            requestAnimationFrame(zaehle);
        }
        box.appendChild(laeuft ? sperrKnopf('Lädt …') : geladen ? sperrKnopf('Heute schon geladen') : !K.agentHier('i') ? sperrKnopf('Dein Starter-Agent muss hier sein')
            : von >= max ? sperrKnopf('Der Strombalken ist schon voll') : knopf('STROMBALKEN VOLL LADEN', 'warm', lade));
    }
    function lade() {
        const s = bauStand();
        if (s.impulsTag === heute() || !K.agentHier('i')) return;
        ladeShow = { von: K.stromJetzt(), start: Date.now() };
        s.impulsTag = heute();
        K.stromVoll();
        sichern();
        K.holoNeu();
        ton(300, 0.1);
        for (let n = 1; n <= 6; n++) setTimeout(() => ton(300 + n * 130, 0.07), n * 260);
        setTimeout(() => { ton(1400, 0.35); surren([60, 40, 120]); K.auffrischen(); }, LADE_ENDE);
        surren([20, 200, 20, 200, 20]);
    }
    // Ausruhen in der Offiziers-Suite
    function ausruhen(box) {
        box.appendChild(absatz('Eine Stunde Pause. Der nächste Auftrag geht danach doppelt so schnell.'));
        auftrag(box, 'ruhe', 'o', 'ausruhen lassen', 0);
    }
    // Das Funkgerät im Funk-Relais: Die Nachricht ist vorgeschrieben, abschicken, Antwort, Kiste. Bezahlt und geliefert wird sofort
    // beim Antippen; danach wird nur noch gezeigt, was ankommt. Ein Neuzeichnen mittendrin setzt an derselben Stelle fort.
    const FUNK_ENDE = 3900;
    let funkStart = 0;
    function funk(box) {
        const s = bauStand(), geliefert = s.funkTag === heute(), weg = Date.now() - funkStart, laeuft = geliefert && weg < FUNK_ENDE;
        const feld = el('div', 'ks-funk' + (laeuft ? ' laeuft' : ''));
        const spaet = (teil, ms) => {
            if (laeuft) { teil.classList.add('ks-spaet'); teil.style.animationDelay = Math.round(ms - weg) + 'ms'; }
            return teil;
        };
        const zeile = (klasse, wer, satz) => { const z = el('div', 'ks-funk-zeile ' + klasse); z.append(el('b', '', wer), el('span', '', satz)); return z; };
        const welle = el('div', 'ks-funk-welle');
        welle.innerHTML = '<svg viewBox="0 0 200 30" preserveAspectRatio="none" aria-hidden="true"><path d="M0 15h18l5-9 7 20 8-24 8 22 6-9h16l5-7 7 15 8-21 9 25 7-12h18l5-8 7 17 8-19 8 16 6-6h19"/></svg>';
        feld.append(welle, zeile('raus', geliefert ? 'HORIZONT · gesendet ✓' : 'HORIZONT · Entwurf', 'Hier Horizont. Unser Baumaterial wird knapp. Wir erbitten eine Kiste Nachschub.'));
        if (geliefert) {
            const kiste = el('div', 'ks-funk-kiste');
            kiste.innerHTML = '<svg viewBox="0 0 48 40" aria-hidden="true"><path d="M4 10h40v26H4z" fill="#6b4f22" stroke="#e8c860" stroke-width="2"/><path d="M4 18h40M14 10v26M34 10v26" stroke="#e8c860" stroke-width="1.5"/><path d="M8 10l4-7h24l4 7" fill="none" stroke="#e8c860" stroke-width="2"/></svg>';
            kiste.appendChild(el('span', '', '+' + NACHSCHUB_BM + ' Baumaterial · −' + K.zahlText(NACHSCHUB_CREDITS) + ' Credits'));
            feld.append(spaet(zeile('rein', 'BASIS', 'Verstanden, Horizont. Die Kiste ist unterwegs.'), 1600), spaet(kiste, 3000));
        }
        box.appendChild(feld);
        const fehlt = NACHSCHUB_CREDITS - (gameState.credits || 0);
        if (!geliefert) box.appendChild(el('p', 'ks-preis', NACHSCHUB_BM + ' Baumaterial für ' + K.zahlText(NACHSCHUB_CREDITS) + ' Credits · einmal am Tag'));
        box.appendChild(laeuft ? sperrKnopf('Funkverbindung steht …') : geliefert ? sperrKnopf('Heute schon geliefert')
            : fehlt > 0 ? sperrKnopf('Dafür fehlen ' + K.zahlText(fehlt) + ' Credits') : knopf('NACHSCHUB ANFORDERN', 'warm', funken));
    }
    function funken() {
        const s = bauStand();
        if (s.funkTag === heute() || (gameState.credits || 0) < NACHSCHUB_CREDITS) return;
        gameState.credits -= NACHSCHUB_CREDITS;
        s.funkTag = heute();
        s.bm += NACHSCHUB_BM;
        funkStart = Date.now();
        sichern();
        if (typeof updateUI === 'function') updateUI();
        K.holoNeu();
        const piep = (ms, hoehe, lang) => setTimeout(() => ton(hoehe, lang), ms);
        [700, 700, 1050].forEach((f, n) => piep(n * 130, f, 0.08)); // senden
        [880, 660, 880].forEach((f, n) => piep(1600 + n * 140, f, 0.08)); // Antwort
        piep(3000, 1200, 0.25); // die Kiste
        setTimeout(() => surren([30, 40, 60]), 3000);
        setTimeout(() => K.auffrischen(), FUNK_ENDE);
        surren(40);
    }
    const GERAETE = {
        w: { teil: '.item-parabol-antenne', name: 'Parabolantenne', titel: 'FUNKGERÄT', fuellen: funk, hinweis: () => bauStand().funkTag === heute() ? 'Heute schon geliefert' : 'Nachschub anfordern' },
        o: { teil: '.item-offiziers-desk', name: 'Schreibtisch', titel: 'AUSRUHEN', fuellen: ausruhen, hinweis: () => {
            const j = jobsIn('o', 'ruhe')[0];
            return !j ? 'Jemanden ausruhen lassen' : reif(j) ? 'Ausgeruht, abholen' : 'Jemand ruht, noch ' + restText(j.e - Date.now());
        } },
        g: { teil: '.item-nullpunkt-cluster', name: 'Nullpunkt-Cluster', titel: 'MATERIAL-TAUSCH', fuellen: box => {
            box.appendChild(absatz(TAUSCH_BM + ' Baumaterial werden zu einer Flux-Zelle.'));
            box.appendChild(el('p', 'ks-preis', 'Baumaterial ' + bauStand().bm + ' · Flux-Zellen ' + bauStand().fz));
            tausch(box);
        }, hinweis: () => 'Material tauschen' },
        i: { teil: '.item-impuls-kern', name: 'Pulsgenerator', titel: 'IMPULS-LADUNG', fuellen: ladung, hinweis: () => bauStand().impulsTag === heute() ? 'Heute schon geladen' : 'Strombalken voll laden' },
        fg: { teil: '.item-holo-projektor', name: 'Holo-Projektor', titel: 'ZEITREISE-TERMINAL', fuellen: einsatz, hinweis: () => {
            const j = jobsIn('fg', 'forge')[0];
            return !j ? 'Einsatz starten' : reif(j) ? 'Einsatz fertig, abholen' : 'Einsatz läuft, noch ' + restText(j.e - Date.now());
        } },
        z: { teil: '.item-desk', name: 'Pult', titel: 'EINSATZPULT', fuellen: abholKnopf, hinweis: () => {
            const n = reifeJobs().length;
            return 'Aufträge einsammeln' + (n ? ' · ' + n + ' fertig' : '');
        } }
    };
    function extras(box, raum, amGeraet) {
        const s = bauStand();
        if (raum.id === 'i' && !amGeraet) ladung(box);
        if (raum.id === 'w' && !amGeraet) {
            const k = karte('NACHSCHUB AUS DER BASIS');
            funk(k);
            box.appendChild(k);
        }
        if (raum.id === 'g' && !amGeraet) tausch(box);
        if (raum.id === 'a') box.appendChild(knopf('BEWEISSTÜCKE ANSEHEN (' + meineFunde().length + ' / ' + alleFunde().length + ')', 'warm', () => zeige(x => funde(x, raum))));
        if (raum.id === 'z' && !amGeraet) abholKnopf(box);
        if (raum.id === 'o' && !amGeraet) {
            const k = karte('AUSRUHEN');
            ausruhen(k);
            box.appendChild(k);
        }
        if (raum.id === 'fg' && !amGeraet) {
            const k = karte('EINSATZ FÜR FLUX-ZELLEN');
            einsatz(k);
            box.appendChild(k);
        }
    }
    function funde(box, raum) {
        K.neuZeichnenIst(() => zeige(x => funde(x, raum)));
        const da = meineFunde();
        if (!da.length) box.appendChild(el('p', 'ks-satz', 'Noch nichts. Deine Agenten bringen manchmal etwas aus dem Schutt mit.'));
        da.forEach(f => {
            const k = el('div', 'ks-karte');
            k.append(fundBild(f.id), el('h4', '', f.titel), el('p', '', beweisText(f)));
            box.appendChild(k);
        });
        box.appendChild(knopf('◂ ZURÜCK', 'leise', () => zeige(x => raumAnsicht(x, raum))));
    }

    // ---------- Die Werkbank in Raum 0: Trümmer holen ----------
    function werkStand() {
        const j = jobsIn('r0', 'truemmer');
        return { fertig: j.filter(reif).length, laeuft: j.filter(x => !reif(x)).length };
    }
    function werkbankAnsicht(box) {
        passives();
        box.appendChild(el('p', 'ks-satz', 'WERKBANK — Aus dem, was in den kaputten Räumen herumliegt, macht sie Baumaterial.'));
        box.appendChild(lager());
        const k = karte('MATERIAL SUCHEN', absatz('Dauert ' + restText(dauer('truemmer')) + ' Danach ist der Agent wieder in Raum 0 und du holst das Gefundene hier ab. Losschicken kannst du nur, wer gerade in Raum 0 ist, und es kostet ' + SUCH_STROM + ' Strom, der Roboter sucht umsonst. Geht so oft du willst, auch mit mehreren zugleich.'));
        auftrag(k, 'truemmer', 'r0', 'losschicken', 0);
        box.appendChild(k);
        naechstesAuffrischen();
    }

    // ---------- Raum 0: Vorräte und Mannschaft ----------
    function nullZusatz(box) {
        if (!begonnen() || heimkehr()) return;
        passives();
        box.appendChild(lager());
        const da = helfer(), m = karte('MANNSCHAFT · ' + da.length + ' / ' + plaetze() + ' HELFER');
        da.forEach(a => {
            const j = bauStand().jobs.find(x => x.a === a.id);
            const raum = j && raeume().find(r => r.id === j.r);
            const zeile = el('div', 'ks-leute');
            zeile.appendChild(el('span', '', nameVon(a) + ' · Lvl ' + (a.level || 1) + (j ? (reif(j) ? ' · fertig' : (j.t === 'ruhe' ? ' · ruht' : j.t === 'truemmer' ? ' · sucht Material' : ' · arbeitet') + (raum ? ' in ' + anzeigeName(raum.typ) : '')) : (bauStand().ausgeruht.includes(a.id) ? ' · ausgeruht' : ' · frei') + (platzVon(a.id) !== 'r0' ? ' in ' + anzeigeName((raeume().find(r => r.id === platzVon(a.id)) || {}).typ) : ''))));
            if (!j) zeile.appendChild(K.agentHier('r0') ? knopf('zurück', 'leise', () => zurueck(a)) : sperrKnopf('zurück'));
            m.appendChild(zeile);
        });
        if (fertig('ky')) {
            const j = auftragVon('robot'), zeile = el('div', 'ks-leute');
            zeile.appendChild(el('span', '', 'Reparaturroboter' + (!j ? ' · frei' : reif(j) ? ' · fertig' : (j.t === 'truemmer' ? ' · sucht Material' : ' · arbeitet in ' + raumName(j.r)) + ', noch ' + restText(j.e - Date.now()))));
            m.appendChild(zeile);
        }
        if (da.length < plaetze()) {
            m.appendChild(absatz('Hol sie hier herüber oder weise sie in deiner Basis dem Tor zu.'));
            const leute = daheimFrei();
            if (!leute.length) m.appendChild(absatz('In deiner Basis hat gerade niemand frei.'));
            else if (!K.agentHier('r0')) m.appendChild(sperrKnopf('Zum Herüberholen muss dein Starter-Agent hier sein'));
            else leute.slice(0, 4).forEach(a => m.appendChild(knopf(nameVon(a) + ' (Lvl ' + (a.level || 1) + ') herüberholen', '', () => herueber(a))));
        }
        box.appendChild(m);
        naechstesAuffrischen();
    }

    // ---------- Übersicht ----------
    function kachel(raum) {
        if (!begonnen()) return { stand: 'In Trümmern', merke: '' };
        const spur = naechster() && naechster().raum === raum.id && !forschung() ? 'Nächste Spur' : '';
        if (fertig(raum.id)) {
            const j = bauStand().jobs.find(x => x.r === raum.id);
            return { stand: 'Steht wieder ✓', merke: j ? (reif(j) ? 'Abholen!' : '⏳ ' + restText(j.e - Date.now())) : spur };
        }
        const b = bauStand().bau[raum.id], j = bauStand().jobs.find(x => x.r === raum.id);
        const stand_ = !b || !b.schutt ? 'In Trümmern' : !b.strom ? 'Schutt geräumt' : 'Strom liegt';
        return { stand: stand_, merke: j ? (reif(j) ? 'Abholen!' : '⏳ ' + restText(j.e - Date.now())) : spur };
    }
    // Die Helfer als kleine Figuren: wo sie arbeiten, und wer frei ist, wartet in Raum 0.
    function helferBild(ort) {
        // Wer gerade im Aufzug ist, steht nirgends; wer noch auf ihn wartet, steht am Start.
        const wo = a => {
            if (K.helferFahrt(a.id)) return '';
            const j = bauStand().jobs.find(x => x.a === a.id);
            if (!j) return platzVon(a.id);
            if (reif(j)) return K.wanderOrt(a.id, true); // fertig: in Raum 0 (oder noch auf dem Heimweg)
            if (j.t === 'truemmer') return K.wanderOrt(a.id, false); // wer Material sucht, stöbert irgendwo
            K.merkeOrt(a.id, j.r);
            return j.r;
        };
        const leute = helfer().filter(a => wo(a) === ort).slice(0, 6);
        return leute.map(a => helferFigur(a.id, ort)).join('') + (fertig('ky') && roboOrt() === ort ? roboBild() : '');
    }
    const helferFigur = (id, ort) => '<span class="ks-helfer" data-wer="' + id + '" style="left:calc(50% + ' + (K.versatz(ort, id) - 7) + 'px)"><span class="bunker-figure"></span></span>';
    const suche = id => bauStand().jobs.find(j => j.a === id && j.t === 'truemmer');
    // Wer beim Suchen woanders hingeschickt wird, bricht ab: kein Material, kein Fundstück.
    const suchtNoch = id => { const j = suche(id); return !!j && !reif(j); };
    function sucheAbbrechen(id) {
        const s = bauStand();
        s.jobs = s.jobs.filter(j => !(j.a === id && j.t === 'truemmer'));
    }
    function uebersichtKopf(box) {
        if (!begonnen()) return;
        passives();
        const s = bauStand();
        box.appendChild(el('p', 'ks-satz', 'Wiederaufgebaut: ' + s.aufgebaut.length + ' / ' + raeume().length));
        box.appendChild(lager());
        const bereit = reifeJobs();
        if (fertig('z') && bereit.length) box.appendChild(knopf('ALLE FERTIGEN ABHOLEN (' + bereit.length + ')', 'warm', () => hole(reifeJobs())));
        naechstesAuffrischen();
    }

    // ---------- Test-Werkzeuge (Admin-Menü) ----------
    const test = {
        jobsFertig() { const s = bauStand(); s.jobs = s.jobs.map(j => Object.assign({}, j, { e: Date.now() })); sichern(); },
        material() { const s = bauStand(); s.bm += 500; s.ez += 50; s.fz += 20; sichern(); },
        beweise() { nimmFunde(Infinity); bauStand().schachtBeweis = true; sichern(); },
        zuruecksetzen() {
            const s = bauStand();
            helfer().forEach(a => { const e = s.mannschaft.find(m => m.id === a.id); Object.assign(a, { state: 'idle', location: (e && e.von) || 'ZENTRALE' }); });
            Object.keys(s.bau).forEach(id => { s.bau[id] = leer(); });
            Object.assign(s, { aufgebaut: [], jobs: [], mannschaft: [], funde: [], schachtBeweis: false, abschlussTag: 0, medailleGezeigt: false, imProtokoll: false, ausgeruht: [], berichte: 0, bm: 0, ez: 0, fz: 0, post: 0, postTag: '', impulsTag: '', funkTag: '', roboter: null, lift: { stufe: 0 } });
            sichern();
        }
    };

    const stil = el('style');
    stil.textContent = `
        #kehrseite .ks-inventur { position:absolute; left:0; top:0; width:340px; height:250px; visibility:hidden; pointer-events:none; }
        #kehrseite .ks-szene .ks-raum > .fixed-item.ks-kaputt { filter:grayscale(1) brightness(0.32) contrast(1.1) !important; }
        #kehrseite .ks-szene .ks-raum > .fixed-item.ks-heil { filter:sepia(0.45) saturate(0.85) brightness(0.98) !important; }
        #kehrseite .ks-klein .ks-raum > .fixed-item.ks-kaputt { filter:grayscale(1) brightness(0.3) !important; }
        #kehrseite .ks-raum.ks-hell .r-back { background:#1c2015; border-color:#3a442a; }
        #kehrseite .ks-raum.ks-hell .r-floor { background:#282313; }
        #kehrseite .ks-raum.ks-hell .r-left, #kehrseite .ks-raum.ks-hell .r-right { background:#14170e; }
        #kehrseite .ks-raum.ks-hell .r-floor-grid { opacity:0.4; }
        #kehrseite .ks-klein .ks-raum.ks-hell { filter:sepia(0.45) saturate(0.85) brightness(1.1); }
        #kehrseite .ks-nutzen { color:#c9bd92; }
        #kehrseite .ks-fund { display:block; flex-shrink:0; width:20px; height:20px; margin:0; padding:0; border:0; background:none; box-shadow:none; }
        #kehrseite button.ks-fund { pointer-events:auto; cursor:pointer; }
        #kehrseite .ks-fund svg, #kehrseite .ks-fundbild svg { display:block; width:100%; height:100%; }
        #kehrseite .ks-fundbild { display:block; flex-shrink:0; width:56px; height:56px; margin:0 auto 8px; }
        #kehrseite .ks-ablage { position:absolute; left:40px; right:8px; bottom:8px; z-index:16; display:flex; flex-wrap:wrap; gap:4px; pointer-events:none; }
        #kehrseite .ks-angebot .ks-knopf + .ks-knopf { margin-top:6px; }
        #kehrseite .ks-neuzeile { display:flex; gap:10px; align-items:center; margin-top:8px; }
        #kehrseite .ks-neutext { flex:1; min-width:0; display:flex; flex-direction:column; gap:5px; font-size:11px; color:#c9bd92; }
        #kehrseite .ks-mini { position:relative; display:inline-block; flex-shrink:0; overflow:hidden; border:1px solid #2a3022; border-radius:4px; background:#090a07; }
        #kehrseite .ks-mini > .fixed-item { position:absolute !important; left:50% !important; top:50% !important; right:auto !important; bottom:auto !important; margin:0 !important; rotate:none !important; translate:none !important; filter:sepia(0.45) saturate(0.85) !important; pointer-events:none; }
        #kehrseite .ks-mini, #kehrseite .ks-mini * { animation:none !important; }
        #kehrseite .ks-mini > .fixed-item.zf-dunkel { opacity:1; }
        #kehrseite .ks-leitungen { display:grid; gap:3px; width:100%; margin:0 auto; align-items:center; }
        #kehrseite .ks-stueck { display:block; box-sizing:border-box; width:100%; aspect-ratio:1; margin:0; padding:0; border:1px solid #2a3022; border-radius:4px; background:#10130c; box-shadow:none; cursor:pointer; -webkit-tap-highlight-color:transparent; }
        #kehrseite .ks-stueck svg { display:block; width:100%; height:100%; }
        #kehrseite .ks-stueck.rost { border-color:#7a3a14; background:#1e140c; }
        #kehrseite .ks-ende { display:flex; align-items:center; justify-content:center; min-width:0; }
        #kehrseite .ks-ende svg { display:block; width:44px; height:44px; }
        #kehrseite .ks-leitungen .ks-mini { filter:grayscale(1) brightness(0.9); transition:filter 0.3s; border-color:#3a422c; }
        #kehrseite .ks-leitungen .ks-mini.an { filter:brightness(1.35); border-color:#e8c860; box-shadow:0 0 14px rgba(232,200,96,0.7); background:radial-gradient(circle at 50% 50%, rgba(255,233,168,0.4), #14120a 75%); }
        #kehrseite .ks-leitungen.geschafft .ks-mini.an { animation:ks-angehen 1.2s steps(1, end) !important; }
        @keyframes ks-angehen { 0% { filter:brightness(0.3); } 20% { filter:brightness(1.35); } 35% { filter:brightness(0.4); } 55% { filter:brightness(1.35); } 100% { filter:brightness(1.35); } }
        #kehrseite .ks-ersatz { display:flex; align-items:center; justify-content:center; width:56px; height:56px; font-size:22px; color:#e8c860; }
        #kehrseite .ks-leute { display:flex; align-items:center; gap:8px; margin-top:6px; font-size:12px; color:#d5dcc4; }
        #kehrseite .ks-leute span { flex:1; min-width:0; }
        #kehrseite .ks-leute .ks-knopf { width:auto; padding:6px 10px; font-size:11px; }
        #kehrseite .ks-helfer { position:absolute; bottom:6px; z-index:20; width:14px; height:34px; }
        #kehrseite .ks-szene .ks-raum > .fixed-item.ks-tippbar, #kehrseite .ks-szene .ks-raum > .fixed-item.ks-tippbar * { pointer-events:auto; cursor:pointer; }
        #kehrseite .ks-lade { display:flex; flex-direction:column; align-items:center; gap:8px; margin:4px 0 8px; }
        #kehrseite .ks-lade svg { display:block; width:200px; max-width:100%; height:auto; overflow:visible; }
        #kehrseite .ks-lade-ring { fill:none; stroke:#2f6f66; stroke-width:3; stroke-dasharray:22 12; transform-origin:100px 65px; animation:ks-drehen 14s linear infinite; }
        #kehrseite .ks-lade-ring.innen { stroke-width:2; stroke-dasharray:8 8; animation-duration:9s; animation-direction:reverse; }
        #kehrseite .ks-lade-kern { fill:#123a35; stroke:#5fd0c0; stroke-width:2; transform-origin:100px 65px; }
        #kehrseite .ks-lade-blitz { fill:none; stroke:#bff8ff; stroke-width:2; stroke-linejoin:round; opacity:0; filter:drop-shadow(0 0 4px #4dd0ff); }
        #kehrseite .ks-lade-balken { display:flex; gap:2px; width:100%; }
        #kehrseite .ks-lade-balken i { flex:1; height:24px; background:#1c2019; border-radius:1px; }
        #kehrseite .ks-lade-balken i.an { background:#e8c860; box-shadow:0 0 5px #e8c860; }
        #kehrseite .ks-lade-balken i.neu { animation:ks-strich 0.35s ease-out forwards; }
        #kehrseite .ks-lade-zahl { font-family:Orbitron, monospace; font-size:15px; letter-spacing:2px; color:#e8c860; }
        #kehrseite .ks-lade.voll .ks-lade-kern { fill:#e8c860; stroke:#fff3c0; filter:drop-shadow(0 0 9px #e8c860); }
        #kehrseite .ks-lade.voll .ks-lade-ring { stroke:#8a7a3a; }
        #kehrseite .ks-lade.laeuft .ks-lade-ring { stroke:#5fd0c0; animation-duration:1.1s; }
        #kehrseite .ks-lade.laeuft .ks-lade-ring.innen { animation-duration:0.7s; }
        #kehrseite .ks-lade.laeuft .ks-lade-blitz { animation:ks-zucken 0.42s steps(1, end) infinite; animation-iteration-count:5; }
        #kehrseite .ks-lade.laeuft .ks-lade-blitz:nth-of-type(2) { animation-delay:0.11s; }
        #kehrseite .ks-lade.laeuft .ks-lade-blitz:nth-of-type(3) { animation-delay:0.23s; }
        #kehrseite .ks-lade.laeuft .ks-lade-blitz:nth-of-type(4) { animation-delay:0.32s; }
        #kehrseite .ks-lade.laeuft .ks-lade-kern { animation:ks-kern-laden 2s ease-in var(--weg) forwards, ks-kern-knall 0.6s ease-out calc(2s + var(--weg)) forwards; }
        @keyframes ks-drehen { to { transform:rotate(360deg); } }
        @keyframes ks-zucken { 0% { opacity:1; } 30% { opacity:0.15; } 55% { opacity:0.9; } 70%, 100% { opacity:0; } }
        @keyframes ks-strich { 0% { background:#fff; box-shadow:0 0 14px #fff3c0; transform:scaleY(1.4); } 100% { background:#e8c860; box-shadow:0 0 5px #e8c860; transform:scaleY(1); } }
        @keyframes ks-kern-laden { from { fill:#123a35; filter:none; transform:scale(0.85); } to { fill:#9fe8dc; filter:drop-shadow(0 0 14px #5fd0c0); transform:scale(1.12); } }
        @keyframes ks-kern-knall { 0% { fill:#fff; filter:drop-shadow(0 0 40px #fff); transform:scale(1.7); } 100% { fill:#e8c860; filter:drop-shadow(0 0 9px #e8c860); transform:scale(1); } }
        #kehrseite .ks-funk { display:flex; flex-direction:column; gap:8px; margin:4px 0 8px; text-align:left; }
        #kehrseite .ks-funk-welle { padding:4px 8px; border:1px solid #2f6f66; border-radius:4px; background:#06100d; }
        #kehrseite .ks-funk-welle svg { display:block; width:100%; height:34px; }
        #kehrseite .ks-funk-welle path { fill:none; stroke:#2f6f66; stroke-width:1.5; vector-effect:non-scaling-stroke; }
        #kehrseite .ks-funk.laeuft .ks-funk-welle path { stroke:#8fe8dc; stroke-dasharray:40 14; animation:ks-funkwelle 0.6s linear infinite; }
        #kehrseite .ks-funk-zeile { max-width:88%; padding:8px 10px; border:1px solid #3a422c; border-radius:6px; background:#10130c; font-size:12px; line-height:1.5; }
        #kehrseite .ks-funk-zeile b { display:block; font-size:10px; letter-spacing:2px; color:#8fe8dc; margin-bottom:2px; }
        #kehrseite .ks-funk-zeile.raus { align-self:flex-start; }
        #kehrseite .ks-funk-zeile.rein { align-self:flex-end; border-color:#e8c860; }
        #kehrseite .ks-funk-zeile.rein b { color:#e8c860; }
        #kehrseite .ks-funk-kiste { display:flex; align-items:center; justify-content:center; gap:10px; font-size:12px; color:#ffe9a8; }
        #kehrseite .ks-funk-kiste svg { width:48px; height:40px; flex-shrink:0; }
        #kehrseite .ks-funk-zeile.ks-spaet { opacity:0; animation:ks-erscheinen 0.35s ease-out forwards; }
        #kehrseite .ks-funk-kiste.ks-spaet { opacity:0; animation:ks-liefern 0.7s ease-in forwards; }
        @keyframes ks-funkwelle { to { stroke-dashoffset:-54; } }
        @keyframes ks-erscheinen { from { opacity:0; transform:translateY(6px); } to { opacity:1; transform:none; } }
        @keyframes ks-liefern { 0% { opacity:0; transform:translateY(-34px); } 55% { opacity:1; transform:translateY(0); } 72% { transform:translateY(-7px); } 100% { opacity:1; transform:none; } }
        #kehrseite .ks-robo { position:absolute; right:14px; bottom:6px; z-index:20; width:18px; height:24px; pointer-events:auto; cursor:pointer; }
        #kehrseite .ks-robo::after { content:''; position:absolute; inset:-20px -8px -8px; }
        #kehrseite .ks-robo svg { display:block; width:100%; height:100%; overflow:visible; }
        #kehrseite .ks-szene > .ks-robo { right:9%; bottom:14px; z-index:25; width:30px; height:40px; }
        #kehrseite .ks-robo .ks-blink { animation:ks-robo-blink 1.4s steps(2, jump-none) infinite; }
        #kehrseite .ks-robo.bunker-agent-figure-selected svg { filter:brightness(1.6) drop-shadow(0 0 5px #8fe8dc); }
        #kehrseite .ks-robo.ks-weg svg { animation:ks-beam-weg 0.38s ease-in forwards; }
        #kehrseite .ks-robo.ks-an svg { animation:ks-beam-an 0.5s ease-out; }
        #kehrseite .ks-robo.ks-weg::before, #kehrseite .ks-robo.ks-an::before { content:''; position:absolute; left:-7px; right:-7px; bottom:-3px; height:8px; border:2px solid #5fd0c0; border-radius:50%; animation:ks-beam-ring 0.5s ease-out forwards; }
        @keyframes ks-robo-blink { 50% { opacity:0.25; } }
        @keyframes ks-beam-weg { 45% { transform:scale(1.3, 0.8); filter:brightness(2.2) drop-shadow(0 0 6px #5fd0c0); } 100% { transform:scale(0.05, 2.3); filter:brightness(3); opacity:0; } }
        @keyframes ks-beam-an { 0% { transform:scale(0.05, 2.3); filter:brightness(3); opacity:0; } 55% { transform:scale(1.3, 0.8); filter:brightness(2.2) drop-shadow(0 0 6px #5fd0c0); opacity:1; } 100% { transform:none; filter:none; } }
        @keyframes ks-beam-ring { 0% { transform:scale(0.3); opacity:1; } 100% { transform:scale(1.5); opacity:0; } }
        #kehrseite .ks-theorie { margin-top:10px; padding:2px 0 2px 10px; border-left:3px solid #e8c860; }
        #kehrseite .ks-theorie b { font-size:10px; letter-spacing:2px; color:#e8c860; }
        #kehrseite .ks-theorie p { margin:3px 0 0; }
        #kehrseite .ks-theorie.ks-ja { border-color:#8fd070; }
        #kehrseite .ks-theorie.ks-ja b { color:#8fd070; }
        #kehrseite .ks-theorie.ks-nein { border-color:#5a5f50; opacity:0.85; }
        #kehrseite .ks-theorie.ks-nein b { color:#9a9f8c; }
        #kehrseite .ks-theorie .ks-grund { font-size:11px; opacity:0.75; }
        #kehrseite .ks-bericht summary { cursor:pointer; font-weight:bold; letter-spacing:1px; }
        #kehrseite .ks-bericht p { white-space:pre-line; }
        #kehrseite .ks-helfer .bunker-figure { position:absolute; left:0; bottom:0; filter:hue-rotate(140deg); }`;
    document.head.appendChild(stil);

    return {
        neuBeginnen() {
            Object.keys(plaene).forEach(k => delete plaene[k]); // inzwischen gekaufte Möbel zählen mit
            if ((gameState.agents || []).filter(a => window.kehrseiteHelfer.durchsTor(a)).length) sichern(); // wer noch vor dem Tor wartet
        },
        aufzugStufe: liftStufe,
        aufzugPlaetze: () => liftStufe() >= 3 ? 2 : 1,
        aufzugFenster: () => K.holo('AUFZUG', aufzugFuellen),
        aufzugFertig: () => { const j = liftJob(); return !!j && reif(j); },
        aufzugHinweis: () => {
            const j = liftJob();
            return j ? (reif(j) ? 'Aufzug: fertig, abholen' : 'Aufzug: noch ' + restText(j.e - Date.now()))
                : liftStufe() >= 3 ? 'Aufzug ansehen' : liftStufe() ? 'Aufzug reparieren' : 'Aufzug untersuchen';
        },
        NUTZEN, tat, verlassen, brichtAb, akteAnsicht, roboterMenue, roboterSchicken, roboterStreift, roboterIn, stelleFundeAus, fertig, beschaeftigt, zustand, kachel, helferBild, helferFigur, suche, suchtNoch, sucheAbbrechen, mannschaft, platzVon, zuweisen, taetigkeit, auftragVon, heimkehr, uebersichtKopf, raumAnsicht, nullZusatz, werkStand, werkbankAnsicht, test,
        maxStrom,
        taktMinuten: () => fertig('h') ? 20 : 30,
        aufgebautZahl: () => bauStand().aufgebaut.length
    };
};

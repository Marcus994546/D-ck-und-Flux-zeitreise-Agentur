// Kapitel "Altes Terminal": Nach der Level-500-Belohnung meldet sich ein zweites, altes Gerät.
// Der Fortschritt steht beim Agenten (agenten/{slug}.altTerminal), die Texte in altes-terminal-texte.js.
(function () {
    const T = () => window.altTexte;
    const testSchluessel = () => 'alt_test_' + String(window.agentName || '').toLowerCase();
    const frei = () => !!window.agentName && ((Array.isArray(window.levelBelohnungen) && window.levelBelohnungen.includes(500))
        || localStorage.getItem(testSchluessel()) === 'true');
    window.altTerminalFrei = frei;

    const heute = () => new Date().toLocaleDateString('sv-SE');
    const profil = () => window.doc(window.db, 'agenten', window.agentSlug(window.agentName));
    const neu = () => ({ wach: false, fertig: 0, tag: '' });
    let stand = neu();

    async function lade() {
        try {
            const s = await window.getDoc(profil());
            stand = Object.assign(neu(), (s.exists() && s.data().altTerminal) || {});
            return true;
        } catch (e) { console.warn('Altes Terminal:', e); return false; } // ohne Stand nichts überschreiben
    }
    function speichere() {
        window.setDoc(profil(), { altTerminal: stand }, { merge: true }).catch(e => console.warn('Altes Terminal:', e));
    }

    const esc = s => String(s).replace(/[&<>"]/g, z => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[z]));
    const mitName = s => s.split('{name}').join(String(window.agentName || '').toUpperCase());
    const brumm = m => { if (navigator.vibrate) navigator.vibrate(m); };

    const stil = document.createElement('style');
    stil.textContent = `
        #alt-terminal { position:fixed; inset:0; z-index:90000; display:none; flex-direction:column; padding:8px; box-sizing:border-box; font-family:'Courier New', monospace;
            background:radial-gradient(circle at 12% 8%, rgba(120,60,20,0.55), transparent 34%), radial-gradient(circle at 92% 70%, rgba(110,55,15,0.5), transparent 30%), linear-gradient(160deg,#3a342a,#241f18 55%,#15120e); }
        #alt-terminal * { box-sizing:border-box; }
        #alt-terminal button { width:auto; margin:0; padding:0; text-transform:none; letter-spacing:normal; box-shadow:none; text-shadow:none; font-family:inherit; cursor:pointer; touch-action:manipulation; }
        #alt-terminal .at-schild { display:flex; justify-content:space-between; color:#8d7f62; font-size:10px; letter-spacing:2px; padding:0 4px 6px; }
        #alt-terminal .at-rohr { position:relative; flex:1; min-height:0; border:10px solid #2b261d; border-radius:22px; background:radial-gradient(ellipse at center,#0d2012 0%,#071109 60%,#020503 100%); box-shadow:inset 0 0 40px #000, 0 0 0 2px #514733; overflow:hidden; }
        #alt-terminal .at-inhalt { position:absolute; inset:0; overflow-y:auto; padding:14px; color:#8fdc8f; text-shadow:0 0 5px rgba(120,255,120,0.55); font-size:14px; line-height:1.55; white-space:pre-wrap; overflow-wrap:anywhere; }
        #alt-terminal .at-zeilen { position:absolute; inset:0; pointer-events:none; background:repeating-linear-gradient(0deg, rgba(0,0,0,0) 0 2px, rgba(0,0,0,0.32) 2px 3px); animation:at-flimmern 5s steps(30) infinite; }
        #alt-terminal .at-schimmel { position:absolute; pointer-events:none; border-radius:50%; background:radial-gradient(circle, rgba(70,95,55,0.75) 0%, rgba(55,75,45,0.4) 45%, transparent 70%); mix-blend-mode:screen; opacity:0.5; }
        #alt-terminal .at-eingabe { color:#b8f5b8; font-size:15px; padding:8px 6px 6px; }
        #alt-terminal .at-eingabe b { animation:at-blinken 1s steps(1) infinite; }
        #alt-terminal .at-reihe { display:flex; gap:3px; margin-top:4px; justify-content:center; }
        #alt-terminal .at-reihe button { flex:1 1 0; min-width:0; height:38px; border-radius:7px; border:1px solid #6d6045; border-bottom-width:4px; background:linear-gradient(#4a4233,#2e281e); color:#d9caa0; font-size:16px; }
        #alt-terminal .at-reihe button:active { border-bottom-width:1px; transform:translateY(3px); }
        #alt-terminal .at-knopf { display:inline-block; margin:6px 6px 0 0; padding:8px 14px; border:1px solid #8fdc8f; border-radius:4px; background:rgba(20,60,25,0.5); color:#b8f5b8; font-size:13px; }
        #alt-terminal .at-knopf:disabled { opacity:0.35; }
        #alt-terminal .at-blech { white-space:normal; border:2px solid #6d6045; border-radius:8px; background:linear-gradient(#3b3428,#262117); color:#d9caa0; text-shadow:none; padding:12px; margin:10px 0; }
        @keyframes at-blinken { 50% { opacity:0; } }
        @keyframes at-flimmern { 0%,100% { opacity:1; } 47% { opacity:0.86; } 50% { opacity:0.6; } 53% { opacity:0.92; } }
        #at-glitch { position:fixed; inset:0; z-index:90500; pointer-events:auto; }
        .at-botschaft { margin:26px 6px 14px; padding:14px 12px; text-align:left; font-family:'Courier New', monospace; font-size:13px; line-height:1.6; white-space:pre-wrap; color:#9fe89f; background:#020603; border:1px solid #27502a; border-radius:4px; text-shadow:1px 0 rgba(255,0,60,0.6), -1px 0 rgba(0,200,255,0.6); animation:at-zucken 4.2s steps(1) infinite; }
        @keyframes at-zucken { 0%,100% { transform:none; opacity:1; } 61% { transform:translateX(-3px) skewX(2deg); } 62% { transform:translateX(3px); opacity:0.55; } 63% { transform:none; opacity:1; } 88% { opacity:0.8; } 89% { opacity:1; } }`;
    document.head.appendChild(stil);

    // Die Nachricht unter der untersten Level-Belohnung (levelboost.js hängt sie an).
    window.altNachricht = () => T() ? '<div class="at-botschaft">' + T().nachricht.map(esc).join('\n') + '</div>' : '';

    // ---------- Übergang ----------
    function glitch(dauer, mitte) {
        const c = document.createElement('canvas');
        c.id = 'at-glitch';
        c.className = 'top-level';
        const w = c.width = Math.ceil(window.innerWidth / 3), h = c.height = Math.ceil(window.innerHeight / 3);
        c.style.cssText = 'width:100%; height:100%;';
        document.body.appendChild(c);
        const g = c.getContext('2d'), start = Date.now();
        let gewechselt = false;
        brumm([40, 60, 30, 60, 120]);
        const takt = setInterval(() => {
            const t = (Date.now() - start) / dauer, staerke = Math.sin(Math.min(1, t) * Math.PI);
            g.clearRect(0, 0, w, h);
            g.fillStyle = 'rgba(0,0,0,' + Math.min(1, staerke * 1.3) + ')';
            g.fillRect(0, 0, w, h);
            for (let i = 0; i < 60 * staerke; i++) {
                g.fillStyle = ['rgba(0,255,140,', 'rgba(255,0,80,', 'rgba(0,200,255,', 'rgba(230,230,200,'][i % 4] + Math.random() * staerke + ')';
                g.fillRect(Math.random() * w - w / 4, Math.random() * h, Math.random() * w * 0.8, Math.random() * 4 + 1);
            }
            if (!gewechselt && t >= 0.5) { gewechselt = true; mitte(); }
            if (t >= 1) { clearInterval(takt); c.remove(); }
        }, 45);
    }

    // ---------- Das alte Gerät ----------
    let huelle = null, inhalt = null, zeile = null, eingabe = '', raeume = [], spiel = 0, antwort = null;

    function baue() {
        if (huelle) return;
        huelle = document.createElement('div');
        huelle.id = 'alt-terminal';
        huelle.className = 'top-level';
        const reihen = [['q', 'w', 'e', 'r', 't', 'z', 'u', 'i', 'o', 'p', 'ü'], ['a', 's', 'd', 'f', 'g', 'h', 'j', 'k', 'l'], ['y', 'x', 'c', 'v', 'b', 'n', 'm', '-', '⌫'], ['LEER', '⏎']];
        const taste = (t, i) => '<button type="button" data-taste="' + t + '" style="' + (t === 'LEER' ? 'flex:4;' : t === '⏎' ? 'flex:2;' : '')
            + ((t.charCodeAt(0) * 7 + i) % 9 === 0 ? 'rotate:' + (i % 2 ? 4 : -4) + 'deg; color:#8d7f62;' : '') + '">' + (t === 'LEER' ? '' : t) + '</button>';
        const fleck = (l, t, g) => '<div class="at-schimmel" style="left:' + l + '; top:' + t + '; width:' + g + 'px; height:' + g + 'px;"></div>';
        huelle.innerHTML = '<div class="at-schild"><span>FLUX · MODELL 0</span><span>INV. 0047</span></div>'
            + '<div class="at-rohr"><div class="at-inhalt"></div><div class="at-zeilen"></div>'
            + fleck('-40px', '-30px', 130) + fleck('78%', '82%', 110) + fleck('88%', '-20px', 70) + fleck('-25px', '72%', 80) + '</div>'
            + '<div class="at-eingabe">ELSTER&gt; <span></span><b>█</b></div>'
            + reihen.map(r => '<div class="at-reihe">' + r.map(taste).join('') + '</div>').join('');
        inhalt = huelle.querySelector('.at-inhalt');
        zeile = huelle.querySelector('.at-eingabe span');
        huelle.addEventListener('click', e => {
            const b = e.target.closest('button[data-taste]');
            if (b) tippe(b.dataset.taste);
        });
        document.body.appendChild(huelle);
    }

    function tippe(t) {
        brumm(12);
        if (t === '⌫') eingabe = eingabe.slice(0, -1);
        else if (t === '⏎') { const w = eingabe.trim(); eingabe = ''; zeile.textContent = ''; return befehl(w); }
        else if (eingabe.length < 30) eingabe += t === 'LEER' ? ' ' : t;
        zeile.textContent = eingabe;
    }

    function befehl(w) {
        if (!w) return;
        if (w === 'zurück' || w === 'zurueck') return zurueck();
        if (!stand.wach) return; // erst wecken
        if (w === 'hilfe') return zeigeMenue('BEFEHLE:\n> auftrag\n> akten\n> zurück');
        if (w === 'auftrag') return zeigeAuftrag();
        if (w === 'akten') return zeigeAkten();
        if (antwort && antwort(w)) return;
        zeigeMenue('UNBEKANNT: ' + esc(w) + '\nTippe „hilfe“.');
    }

    // Setzt den Bildschirm neu und beendet, was dort gerade lief.
    function male(html) {
        spiel++;
        antwort = null;
        raeume.forEach(clearInterval);
        raeume = [];
        inhalt.innerHTML = html;
        inhalt.scrollTop = 0;
    }
    const knopf = (text, wofuer) => '<button type="button" class="at-knopf" data-tu="' + wofuer + '">' + text + '</button>';
    function verdrahte(aktionen) {
        inhalt.querySelectorAll('[data-tu]').forEach(k => k.onclick = () => { brumm(15); aktionen[k.dataset.tu](k); });
    }

    function zeigeMenue(vorweg) {
        male((vorweg ? vorweg + '\n\n' : '') + 'Befehle: hilfe · auftrag · akten · zurück\n'
            + '<div>' + knopf('AUFTRAG', 'auftrag') + knopf('AKTEN', 'akten') + '</div>');
        verdrahte({ auftrag: zeigeAuftrag, akten: zeigeAkten });
    }

    function zeigeAkten() {
        const da = T().auftraege.slice(0, stand.fertig);
        male((da.length ? da.map(a => a.akte.map(esc).join('\n')).join('\n\n— — —\n\n') : 'Noch keine Akten. Das Papierfach ist leer.')
            + '\n<div>' + knopf('ZURÜCK ZUM ANFANG', 'm') + '</div>');
        verdrahte({ m: () => zeigeMenue() });
    }

    // ---------- Aufwecken: Staub, Sicherung, Hauptschalter ----------
    function wecken() {
        male('');
        const c = document.createElement('canvas');
        c.style.cssText = 'position:absolute; inset:0; width:100%; height:100%; touch-action:none; z-index:2;';
        const rohr = inhalt.parentNode;
        rohr.appendChild(c);
        const w = c.width = rohr.clientWidth || 340, h = c.height = rohr.clientHeight || 420, g = c.getContext('2d');
        g.fillStyle = '#7d735f';
        g.fillRect(0, 0, w, h);
        for (let i = 0; i < w * h / 90; i++) {
            g.fillStyle = 'rgba(' + (Math.random() < 0.5 ? '60,52,40,' : '170,160,135,') + Math.random() * 0.6 + ')';
            g.fillRect(Math.random() * w, Math.random() * h, Math.random() * 3 + 1, Math.random() * 2 + 1);
        }
        g.fillStyle = '#2a251b';
        g.font = '15px Courier New';
        g.textAlign = 'center';
        g.fillText('( wischen )', w / 2, h / 2);
        const feld = 12, spalten = Math.ceil(w / 28), reihen = Math.ceil(h / 28), sauber = new Set();
        let letzte = null, fertig = false;
        const wische = e => {
            if (fertig || (e.type === 'pointermove' && !letzte)) return;
            const r = c.getBoundingClientRect(), x = (e.clientX - r.left) * w / r.width, y = (e.clientY - r.top) * h / r.height;
            g.globalCompositeOperation = 'destination-out';
            g.strokeStyle = '#000';
            g.lineCap = 'round';
            g.lineWidth = 56;
            g.beginPath();
            g.moveTo(...(letzte || [x, y]));
            g.lineTo(x + 0.1, y);
            g.stroke();
            // Die ganze gewischte Strecke zählt, nicht nur ihr Ende: schnelles Wischen liefert wenige Punkte.
            const von = letzte || [x, y], schritte = Math.max(1, Math.ceil(Math.hypot(x - von[0], y - von[1]) / feld));
            letzte = [x, y];
            for (let s = 0; s <= schritte; s++) for (let dx = -feld; dx <= feld; dx += feld) for (let dy = -feld; dy <= feld; dy += feld) {
                const sx = Math.floor((von[0] + (x - von[0]) * s / schritte + dx) / 28), sy = Math.floor((von[1] + (y - von[1]) * s / schritte + dy) / 28);
                if (sx >= 0 && sy >= 0 && sx < spalten && sy < reihen) sauber.add(sx + '_' + sy);
            }
            if (sauber.size > spalten * reihen * 0.6) {
                fertig = true;
                c.style.transition = 'opacity 0.7s';
                c.style.opacity = '0';
                setTimeout(() => { c.remove(); sicherung(); }, 700);
            }
        };
        c.addEventListener('pointerdown', e => { letzte = null; wische(e); c.setPointerCapture(e.pointerId); });
        c.addEventListener('pointermove', wische);
        c.addEventListener('pointerup', () => { letzte = null; });
    }

    function sicherung() {
        const glas = ganz => '<svg width="34" height="84" viewBox="0 0 34 84"><rect x="5" y="2" width="24" height="14" rx="3" fill="#8a7b55"/><rect x="5" y="68" width="24" height="14" rx="3" fill="#8a7b55"/>'
            + '<rect x="8" y="16" width="18" height="52" fill="' + (ganz ? 'rgba(200,225,210,0.28)' : 'rgba(70,55,40,0.65)') + '" stroke="#b9c9bd"/>'
            + (ganz ? '<path d="M17 16 L14 30 L20 44 L14 56 L17 68" fill="none" stroke="#e8d9a0" stroke-width="1.6"/>'
                : '<path d="M17 16 L14 30 L19 39 M15 49 L14 56 L17 68" fill="none" stroke="#6b5d3a" stroke-width="1.6"/><circle cx="17" cy="44" r="5" fill="rgba(20,12,6,0.8)"/>') + '</svg>';
        const gut = Math.floor(Math.random() * 4);
        male('Nichts. Der Sicherungshalter ist leer.\nIn der Schublade liegen vier alte Sicherungen.\n<div class="at-blech" style="display:flex; justify-content:space-around;">'
            + [0, 1, 2, 3].map(i => '<button type="button" data-tu="s' + i + '" style="background:none; border:0; padding:4px;">' + glas(i === gut) + '</button>').join('')
            + '</div><div data-meldung></div>');
        const aktionen = {};
        [0, 1, 2, 3].forEach(i => aktionen['s' + i] = k => {
            if (i === gut) return schalter();
            k.style.opacity = '0.25';
            k.disabled = true;
            brumm(120);
            inhalt.querySelector('[data-meldung]').textContent = 'Durchgebrannt. Sieh dir den Draht genau an.';
        });
        verdrahte(aktionen);
    }

    function schalter() {
        male('Die Sicherung sitzt.\n\nDaneben: ein großer Hebel.\n<div class="at-blech" style="text-align:center;">'
            + '<button type="button" data-tu="hebel" style="background:none; border:0;"><svg width="90" height="130" viewBox="0 0 90 130"><rect x="25" y="20" width="40" height="95" rx="8" fill="#1a160f" stroke="#6d6045" stroke-width="3"/>'
            + '<g style="transform-origin:45px 70px; transition:transform 0.35s;" data-arm><rect x="41" y="12" width="8" height="58" fill="#b0a079"/><circle cx="45" cy="14" r="13" fill="#8c2f22"/></g><circle cx="45" cy="70" r="7" fill="#6d6045"/></svg></button><div>UMLEGEN</div></div>');
        verdrahte({ hebel: k => {
            k.disabled = true;
            k.querySelector('[data-arm]').style.transform = 'rotate(180deg)';
            brumm([60, 80, 200]);
            const lauf = spiel;
            setTimeout(() => { if (lauf === spiel) hochfahren(); }, 900);
        } });
    }

    // Schreibt Zeile für Zeile, wie ein müdes altes Gerät.
    function schreibe(zeilen, danach) {
        male('');
        let i = 0;
        raeume.push(setInterval(() => {
            if (i < zeilen.length) { inhalt.textContent += zeilen[i++] + '\n'; inhalt.scrollTop = inhalt.scrollHeight; }
            else { clearInterval(raeume.pop()); danach(); }
        }, 650));
    }

    function hochfahren() {
        stand.wach = true;
        speichere();
        schreibe(T().boot.concat([''], T().gruss), () => {
            inhalt.insertAdjacentHTML('beforeend', '\n<div>' + knopf('AUFTRAG', 'auftrag') + '</div>Zurück kommst du mit: zurück');
            verdrahte({ auftrag: zeigeAuftrag });
            inhalt.scrollTop = inhalt.scrollHeight;
        });
    }

    // ---------- Aufträge ----------
    function zeigeAuftrag() {
        const liste = T().auftraege;
        if (stand.fertig >= liste.length) return zeigeMenue(T().spaeter.map(esc).join('\n'));
        if (stand.tag === heute()) return zeigeMenue(esc(T().morgen));
        const a = liste[stand.fertig];
        male('AUFTRAG ' + (stand.fertig + 1) + ': ' + esc(a.titel) + '\n\n' + a.notiz.map(esc).join('\n') + '\n<div data-spiel></div>');
        ({ kabel, funk, karte })[a.art](a, inhalt.querySelector('[data-spiel]'));
    }

    function geschafft(a) {
        stand.fertig++;
        stand.tag = heute();
        speichere();
        brumm([40, 40, 40, 40, 160]);
        schreibe([a.gewinn, ''].concat(a.akte), () => {
            inhalt.insertAdjacentHTML('beforeend', '\n<div>' + knopf('WEITER', 'm') + '</div>');
            verdrahte({ m: () => zeigeMenue() });
            inhalt.scrollTop = inhalt.scrollHeight;
        });
    }

    function kabel(a, ort) {
        const FARBEN = { rot: '#c0473a', blau: '#3f74c9', gelb: '#d8b53c', gruen: '#4f9e57' };
        const NAMEN = { rot: 'Rot', blau: 'Blau', gelb: 'Gelb', gruen: 'Grün' };
        const buchsen = [null, null, null, null];
        let gewaehlt = null;
        ort.className = 'at-blech';
        const male2 = meldung => {
            ort.innerHTML = '<div style="display:flex; justify-content:space-around; margin-bottom:14px;">'
                + buchsen.map((f, i) => '<button type="button" data-buchse="' + i + '" style="width:54px; height:54px; border-radius:50%; border:4px solid #8a7b55; background:' + (f ? FARBEN[f] : '#0c0a07') + '; color:#d9caa0; font-size:12px;">' + (f ? NAMEN[f] : i + 1) + '</button>').join('')
                + '</div><div style="display:flex; justify-content:space-around;">'
                + Object.keys(FARBEN).map(f => '<button type="button" data-stecker="' + f + '" style="width:62px; height:34px; border-radius:6px; border:2px solid ' + (gewaehlt === f ? '#fff' : 'transparent') + '; background:' + FARBEN[f] + '; color:#fff; font-size:12px; opacity:' + (buchsen.includes(f) ? 0.25 : 1) + ';">' + NAMEN[f] + '</button>').join('')
                + '</div><div style="margin-top:10px; font-size:12px; text-align:center;">' + (meldung || 'Stecker antippen, dann Buchse.') + '</div>';
            ort.querySelectorAll('[data-stecker]').forEach(k => k.onclick = () => {
                brumm(15);
                const f = k.dataset.stecker, wo = buchsen.indexOf(f);
                if (wo >= 0) buchsen[wo] = null;
                gewaehlt = f;
                male2();
            });
            ort.querySelectorAll('[data-buchse]').forEach(k => k.onclick = () => {
                brumm(25);
                const i = +k.dataset.buchse;
                if (!gewaehlt) { buchsen[i] = null; return male2(); }
                buchsen[i] = gewaehlt;
                gewaehlt = null;
                if (!buchsen.every(Boolean)) return male2();
                if (buchsen.every((f, j) => f === a.loesung[j])) return geschafft(a);
                brumm(200);
                buchsen.fill(null);
                male2('Funken. Alle Kabel sind wieder heraus.');
            });
        };
        male2();
    }

    function funk(a, ort) {
        let nr = 0, ruhe = 0, wert = 40;
        ort.className = 'at-blech';
        ort.innerHTML = '<div data-schrift style="min-height:96px; font-family:Courier New, monospace; background:#0a1a0d; color:#8fdc8f; border-radius:6px; padding:10px; font-size:13px; line-height:1.5;"></div>'
            + '<input type="range" min="0" max="1000" value="40" style="width:100%; margin:16px 0 6px; accent-color:#c9a94f;">'
            + '<div style="display:flex; justify-content:space-between; font-size:12px;"><span data-hz></span><span data-nr></span></div>';
        const schrift = ort.querySelector('[data-schrift]'), regler = ort.querySelector('input');
        regler.oninput = () => { wert = +regler.value; ruhe = 0; };
        const ZEICHEN = '▓▒░#%&?/\\=+*';
        raeume.push(setInterval(() => {
            const s = a.sender[nr], abstand = Math.abs(wert - s.bei), klar = Math.max(0, 1 - Math.max(0, abstand - 6) / 110);
            schrift.textContent = Array.from(mitName(s.text), z => z === ' ' || Math.random() < klar ? z : ZEICHEN[Math.floor(Math.random() * ZEICHEN.length)]).join('');
            ort.querySelector('[data-hz]').textContent = (87 + wert / 50).toFixed(2) + ' MHz';
            ort.querySelector('[data-nr]').textContent = 'Sender ' + (nr + 1) + ' von ' + a.sender.length;
            ruhe = abstand <= 6 ? ruhe + 1 : 0;
            if (ruhe === 22) {
                brumm([30, 30, 30]);
                if (++nr >= a.sender.length) return geschafft(a);
                ruhe = 0;
            }
        }, 110));
    }

    function karte(a, ort) {
        ort.className = 'at-blech';
        const spalten = Array.from(a.wort.replace(/ /g, ''), z => z.charCodeAt(0) - 64), werte = [16, 8, 4, 2, 1];
        ort.innerHTML = '<div style="background:#d8c9a0; color:#3a3020; border-radius:4px; padding:10px 8px; display:flex; justify-content:center; gap:3px;">'
            + '<div style="display:flex; flex-direction:column; gap:5px; font-size:11px; padding-right:4px;">' + werte.map(w => '<div style="height:16px; line-height:16px;">' + w + '</div>').join('') + '</div>'
            + spalten.map(n => '<div style="display:flex; flex-direction:column; gap:5px; flex:1; max-width:24px; align-items:center;">' + werte.map(w => '<div style="width:12px; height:16px; border-radius:3px; background:' + (n & w ? '#17130c' : 'rgba(0,0,0,0.1)') + ';"></div>').join('') + '</div>').join('')
            + '</div><div data-meldung style="margin-top:10px; font-size:12px; text-align:center;">Gib die Lösung unten ein und drücke ⏎.</div>';
        const lauf = spiel;
        antwort = w => {
            if (lauf !== spiel) return false;
            if (w.replace(/ /g, '').toUpperCase() === a.wort.replace(/ /g, '')) geschafft(a);
            else ort.querySelector('[data-meldung]').textContent = 'Das ergibt keinen Sinn. Zähl noch einmal nach.';
            return true;
        };
    }

    // ---------- Hinein und hinaus ----------
    function zeige() {
        huelle.style.display = 'flex';
        eingabe = '';
        zeile.textContent = '';
        if (!stand.wach) wecken();
        else zeigeMenue('Du bist wieder da.');
    }

    window.oeffneAltesTerminal = function () {
        baue();
        const laden = lade();
        glitch(1500, () => laden.then(da => {
            if (da) return zeige();
            window.schliesseAltesTerminal();
            const anzeige = document.getElementById('anzeige');
            if (anzeige) anzeige.innerHTML = '<div style="color:#9fe89f; font-family:monospace; text-align:center; margin-top:10vh;">[ KEIN SIGNAL ]<br>&gt; Ohne Verbindung bleibt es dunkel.</div>';
        }));
    };
    window.schliesseAltesTerminal = function () {
        if (!huelle) return;
        male('');
        huelle.querySelectorAll('.at-rohr canvas').forEach(c => c.remove());
        huelle.style.display = 'none';
    };
    function zurueck() {
        glitch(900, () => window.schliesseAltesTerminal());
    }

    // ---------- Befehle im normalen Terminal (app.js fragt hier zuerst) ----------
    window.altBefehl = function (cmd) {
        if (!T() || !window.agentName) return false;
        const melde = html => {
            const anzeige = document.getElementById('anzeige');
            if (anzeige) anzeige.innerHTML = '<div style="color:#9fe89f; font-family:monospace; text-align:center; margin-top:8vh;">' + html + '</div>';
        };
        if (window.adminMerkerAktiv && (cmd === '/alt' || cmd === '/alt-weiter' || cmd === '/alt-reset')) {
            if (cmd === '/alt') {
                localStorage.setItem(testSchluessel(), 'true');
                melde('[ TEST ] Kapitel auf diesem Gerät freigeschaltet.<br>So steht es unter der Level-500-Belohnung:' + window.altNachricht());
            } else if (cmd === '/alt-weiter') {
                lade().then(da => { if (da) { stand.tag = ''; speichere(); } });
                melde('[ TEST ] Der nächste Auftrag ist sofort dran.');
            } else {
                stand = neu();
                speichere();
                localStorage.removeItem(testSchluessel());
                melde('[ TEST ] Kapitel zurückgesetzt.');
            }
            return true;
        }
        if (!frei() || cmd !== T().befehl) return false;
        const feld = document.getElementById('terminal-input-field');
        if (feld) feld.blur();
        if (window.fullSystemRestore) window.fullSystemRestore(); // dahinter wartet das normale Terminal
        window.oeffneAltesTerminal();
        return true;
    };
})();

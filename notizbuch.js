// Holo-Notizbuch: Der Bildschirm über der Holo-Werkbank im Technik-Deck öffnet ein Blatt zum
// Selbstbeschreiben, mit eigener Tastatur. Die Notizen bleiben NUR auf diesem Gerät: Den Spielstand
// in der Datenbank dürfen auch andere Spieler lesen, dort gehören sie nicht hin. Läuft nach base-app.js.
(function () {
    const MAX = 5000;
    const REIHEN = [
        ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0'],
        ['q', 'w', 'e', 'r', 't', 'z', 'u', 'i', 'o', 'p', 'ü'],
        ['a', 's', 'd', 'f', 'g', 'h', 'j', 'k', 'l', 'ö', 'ä'],
        ['⇧', 'y', 'x', 'c', 'v', 'b', 'n', 'm', 'ß', '⌫'],
        ['-', ':', ',', 'LEER', '.', '!', '?', '⏎']
    ];
    let fenster = null, blatt = null, status = null, wiederholung = null, gross = false;
    const schluessel = () => 'flux_notizbuch_' + window.agentSlug(currentAgentName);

    const stil = document.createElement('style');
    stil.textContent = `
        #notizbuch { position:fixed; inset:0; z-index:69000; display:none; box-sizing:border-box; padding:10px 6px calc(10px + env(safe-area-inset-bottom)); background:rgba(0,8,3,0.97); }
        #notizbuch .nb-holo { display:flex; flex-direction:column; gap:6px; width:100%; max-width:480px; height:100%; margin:0 auto; }
        #notizbuch .nb-schirm { position:relative; flex:1; min-height:0; display:flex; flex-direction:column; border:1px solid #3f8; border-radius:6px; background:rgba(40,255,140,0.07); box-shadow:0 0 22px rgba(60,255,150,0.45), inset 0 0 30px rgba(60,255,150,0.18); }
        #notizbuch .nb-schirm::after { content:''; position:absolute; inset:0; pointer-events:none; background:repeating-linear-gradient(to bottom, rgba(120,255,180,0.07) 0 1px, transparent 1px 4px); animation:nb-flimmern 3s infinite; }
        @keyframes nb-flimmern { 0%, 100% { opacity:1; } 48% { opacity:0.7; } 50% { opacity:0.25; } 52% { opacity:0.9; } }
        #notizbuch .nb-kopf { display:flex; justify-content:space-between; align-items:center; padding:6px 8px 6px 14px; border-bottom:1px solid rgba(60,255,150,0.4); color:#3f8; font-family:Orbitron, monospace; font-size:13px; letter-spacing:2px; text-shadow:0 0 8px #3f8; }
        #notizbuch .nb-zu { width:34px; height:34px; margin:0; padding:0; border:0; background:none; box-shadow:none; color:#7dffb4; font-size:17px; cursor:pointer; }
        #notizbuch textarea { flex:1; min-height:0; width:100%; box-sizing:border-box; margin:0; padding:0 14px; border:0; border-radius:0; outline:0; resize:none; background:repeating-linear-gradient(transparent 0 25px, rgba(60,255,150,0.2) 25px 26px); background-attachment:local; color:#b8ffd6; caret-color:#3f8; font-family:monospace; font-size:16px; line-height:26px; text-shadow:0 0 6px rgba(60,255,150,0.6); }
        #notizbuch textarea::placeholder { color:rgba(125,255,180,0.45); }
        #notizbuch .nb-status { padding:4px 14px; border-top:1px solid rgba(60,255,150,0.25); color:#5c9; font-family:monospace; font-size:11px; text-align:right; }
        #notizbuch .nb-reihe { display:flex; gap:4px; }
        #notizbuch .nb-reihe button { flex:1 1 0; min-width:0; height:42px; margin:0; padding:0; border:1px solid #1f6b45; border-radius:4px; background:rgba(60,255,150,0.08); box-shadow:none; color:#7dffb4; font-family:monospace; font-size:17px; text-transform:none; transition:none; touch-action:manipulation; user-select:none; -webkit-user-select:none; cursor:pointer; }
        #notizbuch .nb-reihe button.gedrueckt, #notizbuch .nb-reihe button.an { background:rgba(60,255,150,0.4); color:#eafff2; }
        .item-werkbank.nb-klickbar { cursor:pointer; }`;
    document.head.appendChild(stil);

    function speichere() {
        let meldung = 'Auf diesem Gerät gespeichert';
        try { localStorage.setItem(schluessel(), blatt.value); }
        catch (e) { console.error('Notizbuch speichern:', e); meldung = 'NICHT GESPEICHERT: Speicher voll'; }
        status.textContent = meldung + ' · ' + blatt.value.length + ' / ' + MAX;
    }

    // Am Satzanfang wird von selbst groß geschrieben, wie auf dem Handy.
    function setzeGross(an) {
        gross = an;
        fenster.querySelectorAll('.nb-reihe button').forEach(k => {
            const z = k.dataset.taste;
            if (z.length === 1 && z !== 'ß') k.textContent = gross ? z.toUpperCase() : z;
            if (z === '⇧') k.classList.toggle('an', gross);
        });
    }
    const satzanfang = () => /(^|\n|[.!?]\s+)$/.test(blatt.value.slice(0, blatt.selectionStart));

    function tippe(taste) {
        if (taste === '⇧') return setzeGross(!gross);
        let a = blatt.selectionStart;
        const b = blatt.selectionEnd;
        if (taste === '⌫') {
            if (a === b && a > 0) a -= /[\uDC00-\uDFFF]/.test(blatt.value[a - 1]) ? 2 : 1; // Emojis ganz löschen
            blatt.setRangeText('', a, b, 'end');
        } else {
            const zeichen = taste === 'LEER' ? ' ' : taste === '⏎' ? '\n' : (gross && taste !== 'ß' ? taste.toUpperCase() : taste);
            if (blatt.value.length - (b - a) >= MAX) return;
            blatt.setRangeText(zeichen, a, b, 'end');
        }
        if (blatt.selectionStart === blatt.value.length) blatt.scrollTop = blatt.scrollHeight;
        setzeGross(satzanfang());
        speichere();
    }

    const stopp = () => { clearTimeout(wiederholung); wiederholung = null; };

    function knopf(zeichen) {
        const k = document.createElement('button');
        k.type = 'button';
        k.textContent = zeichen;
        k.dataset.taste = zeichen;
        if (zeichen === 'LEER') { k.style.flex = '3.5 1 0'; k.style.fontSize = '12px'; }
        k.addEventListener('pointerdown', e => {
            e.preventDefault(); // der Schreibstrich bleibt im Blatt
            stopp();
            k.classList.add('gedrueckt');
            if (navigator.vibrate) navigator.vibrate(12);
            tippe(zeichen);
            if (zeichen === '⌫') { // gedrückt halten löscht weiter
                const weiter = () => { tippe('⌫'); wiederholung = setTimeout(weiter, 80); };
                wiederholung = setTimeout(weiter, 450);
            }
        });
        const los = () => { k.classList.remove('gedrueckt'); stopp(); };
        ['pointerup', 'pointercancel', 'pointerleave'].forEach(n => k.addEventListener(n, los));
        k.addEventListener('contextmenu', e => e.preventDefault());
        return k;
    }

    function baue() {
        const el = (tag, klasse, text) => {
            const n = document.createElement(tag);
            if (klasse) n.className = klasse;
            if (text) n.textContent = text;
            return n;
        };
        fenster = el('div');
        fenster.id = 'notizbuch';
        const holo = el('div', 'nb-holo'), schirm = el('div', 'nb-schirm'), kopf = el('div', 'nb-kopf');
        const zu = el('button', 'nb-zu', '✕');
        zu.type = 'button';
        zu.setAttribute('aria-label', 'Schließen');
        zu.onclick = () => window.closeNotizbuch();
        kopf.append(el('span', '', 'HOLO-NOTIZBUCH'), zu);
        blatt = el('textarea');
        blatt.setAttribute('inputmode', 'none'); // die Handy-Tastatur bleibt zu
        blatt.spellcheck = false;
        blatt.maxLength = MAX;
        blatt.placeholder = 'Tippe deine Notizen ...';
        blatt.addEventListener('input', () => { setzeGross(satzanfang()); speichere(); }); // echte Tastatur, Einfügen
        blatt.addEventListener('keydown', e => { if (e.key === 'Escape') window.closeNotizbuch(); });
        status = el('div', 'nb-status');
        schirm.append(kopf, blatt, status);
        holo.appendChild(schirm);
        REIHEN.forEach(reihe => {
            const r = el('div', 'nb-reihe');
            reihe.forEach(z => r.appendChild(knopf(z)));
            holo.appendChild(r);
        });
        fenster.appendChild(holo);
        document.body.appendChild(fenster);
    }

    window.openNotizbuch = function () {
        if (!fenster) baue();
        blatt.value = localStorage.getItem(schluessel()) || '';
        status.textContent = 'Bleibt nur auf diesem Gerät · ' + blatt.value.length + ' / ' + MAX;
        fenster.style.display = 'block';
        blatt.focus();
        blatt.setSelectionRange(blatt.value.length, blatt.value.length);
        blatt.scrollTop = blatt.scrollHeight;
        setzeGross(satzanfang());
    };
    window.closeNotizbuch = function () {
        stopp();
        if (!fenster) return;
        blatt.blur();
        fenster.style.display = 'none';
    };

    const spawn = window.spawnFurniture;
    window.spawnFurniture = (type, count) => {
        spawn(type, count);
        if (type !== 'werkbank' || (window._roomAreaTargetId && window._roomAreaTargetId !== 'room-area')) return; // Vorschau bleibt still
        document.querySelectorAll('#room-area .item-werkbank').forEach(bank => {
            bank.classList.add('nb-klickbar');
            bank.title = 'Holo-Notizbuch';
            bank.onclick = ev => { ev.stopPropagation(); playBeepBase(1200, 0.05); window.openNotizbuch(); };
        });
    };
})();

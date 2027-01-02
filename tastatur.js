// Eigene Tastatur für die Befehlsleiste: Ein Antippen der Leiste öffnet ein Fenster mit der Eingabe
// oben und den Tasten darunter. So verdeckt die Handy-Tastatur nichts mehr.
(function () {
    const bereich = document.getElementById('terminal-input-area');
    const feld = document.getElementById('terminal-input-field');
    if (!bereich || !feld) return;

    feld.readOnly = true; // die Handy-Tastatur bleibt zu
    feld.setAttribute('inputmode', 'none');
    bereich.style.cursor = feld.style.cursor = 'pointer';

    const REIHEN = [
        ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0'],
        ['q', 'w', 'e', 'r', 't', 'z', 'u', 'i', 'o', 'p', 'ü'],
        ['a', 's', 'd', 'f', 'g', 'h', 'j', 'k', 'l', 'ö', 'ä'],
        ['y', 'x', 'c', 'v', 'b', 'n', 'm', 'ß', '⌫'],
        ['/', '-', '.', 'LEER']
    ];
    // Was oben im Fenster steht. Die Admin-Befehle sieht nur die Spielleitung.
    const BEFEHLE = ['log', 'protokoll', 'flugbericht', 'flux-reset', 'rekrutieren'];
    const ADMIN_BEFEHLE = ['/flux-warning', '/flux-crash', '/flux-loeschen', '/kontakt', '/alt', '/alt-weiter', '/alt-reset', 'control'];
    const MAX_LAENGE = 200;
    let fenster = null, anzeige = null, liste = null, text = '', wiederholung = null, ersatz = null;

    const stil = document.createElement('style');
    stil.textContent = `
        #tastatur button { flex:1 1 0; min-width:0; height:46px; margin:0; padding:0; font-family:monospace; font-size:18px; text-transform:none; transition:none; touch-action:manipulation; user-select:none; -webkit-user-select:none; }
        #tastatur button:hover { background:transparent; box-shadow:none; }
        #tastatur button.gedrueckt { background:rgba(0,255,204,0.35); }
        @keyframes tastatur-blinken { 50% { opacity:0; } }`;
    document.head.appendChild(stil);

    const vibriere = () => { if (navigator.vibrate) navigator.vibrate(15); };
    const zeige = () => { anzeige.textContent = text; };
    const stopp = () => { clearTimeout(wiederholung); wiederholung = null; };

    function zeigeBefehle() {
        const spalte = (titel, befehle) => '<div><div style="margin-bottom:4px;">[ ' + titel + ' ]</div>' + befehle.map(b => '<div>&gt; ' + b + '</div>').join('') + '</div>';
        const neue = window.altTerminalFrei && window.altTerminalFrei() && window.altTexte ? [window.altTexte.befehl] : [];
        liste.innerHTML = spalte('BEFEHLE', BEFEHLE.concat(neue)) + (window.adminMerkerAktiv ? spalte('ADMIN', ADMIN_BEFEHLE) : '');
    }

    function tippe(taste) {
        if (taste === '⌫') text = text.slice(0, -1);
        else if (text.length < MAX_LAENGE) text += taste === 'LEER' ? ' ' : taste;
        zeige();
    }

    function fuegeEin(roh) {
        const stueck = String(roh || '').replace(/\s+/g, ' ').trim();
        if (!stueck) return false;
        text = (text + stueck).slice(0, MAX_LAENGE);
        zeige();
        ersatz.style.display = 'none';
        return true;
    }

    // Knopf EINFÜGEN. Darf die App die Zwischenablage nicht lesen, erscheint ein Feld,
    // in das man wie gewohnt durch langes Drücken einfügt (die Handy-Tastatur bleibt zu).
    function einfuegen() {
        vibriere();
        const zeigeErsatz = () => { ersatz.value = ''; ersatz.style.display = 'block'; };
        if (!navigator.clipboard || !navigator.clipboard.readText) return zeigeErsatz();
        navigator.clipboard.readText().then(roh => { if (!fuegeEin(roh)) zeigeErsatz(); }, zeigeErsatz);
    }

    function ausfuehren() {
        const befehl = text;
        window.schliesseTastatur();
        if (!befehl.trim()) return;
        feld.value = befehl;
        feld.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    }

    function taste(zeichen) {
        const k = document.createElement('button');
        k.type = 'button';
        k.textContent = zeichen;
        k.dataset.taste = zeichen;
        if (zeichen === 'LEER') { k.style.flex = '4 1 0'; k.style.fontSize = '12px'; }
        k.addEventListener('pointerdown', e => {
            e.preventDefault();
            stopp();
            k.classList.add('gedrueckt');
            vibriere();
            tippe(zeichen);
            // Löschtaste gedrückt halten löscht weiter.
            if (zeichen === '⌫') {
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
        fenster = document.createElement('div');
        fenster.id = 'tastatur';
        fenster.className = 'top-level'; // sonst blendet style.css es aus
        fenster.style.cssText = 'position:fixed; inset:0; z-index:69000; background:rgba(0,0,0,0.98); display:none; flex-direction:column; justify-content:flex-end; padding:10px 6px calc(14px + env(safe-area-inset-bottom)); box-sizing:border-box;';

        const tafel = document.createElement('div');
        tafel.style.cssText = 'width:100%; max-width:480px; height:100%; margin:0 auto; display:flex; flex-direction:column; gap:6px; overflow-y:auto;';

        const zu = document.createElement('button');
        zu.type = 'button';
        zu.textContent = '✕';
        zu.setAttribute('aria-label', 'Schließen');
        zu.style.cssText = 'flex:none; width:36px; height:36px; padding:0; font-size:15px; color:#888; border-color:#555;';
        zu.onclick = () => { vibriere(); window.schliesseTastatur(); };

        const zeile = document.createElement('div');
        zeile.style.cssText = 'display:flex; align-items:center; gap:8px; margin-bottom:14px; padding:14px 10px; border:1px solid #00ffcc; border-radius:4px; background:rgba(0,255,204,0.07); color:#00ffcc; font-family:monospace; font-size:16px;';
        const vorne = document.createElement('span');
        vorne.textContent = 'ADM@FLUX:~$';
        vorne.style.cssText = 'flex:none; font-size:13px;';
        const eingabe = document.createElement('span');
        eingabe.style.cssText = 'min-width:0; white-space:pre-wrap; word-break:break-all;';
        anzeige = document.createElement('span');
        anzeige.id = 'tastatur-eingabe';
        const marke = document.createElement('span');
        marke.textContent = '▌';
        marke.style.animation = 'tastatur-blinken 1s step-end infinite';
        eingabe.append(anzeige, marke);
        eingabe.style.flex = '1';
        const einfuegeKnopf = document.createElement('button');
        einfuegeKnopf.type = 'button';
        einfuegeKnopf.id = 'tastatur-einfuegen';
        einfuegeKnopf.textContent = 'EINFÜGEN';
        einfuegeKnopf.style.cssText = 'flex:none; align-self:center; height:34px; padding:0 8px; font-size:11px;';
        einfuegeKnopf.onclick = einfuegen;
        zeile.append(vorne, eingabe, einfuegeKnopf);
        ersatz = document.createElement('input');
        ersatz.type = 'text';
        ersatz.id = 'tastatur-ersatz';
        ersatz.setAttribute('inputmode', 'none');
        ersatz.autocomplete = 'off';
        ersatz.placeholder = 'Hier lange drücken → Einfügen';
        ersatz.style.cssText = 'display:none; flex:none; width:100%; box-sizing:border-box; margin:-8px 0 14px; padding:12px 10px; border:1px dashed #00ffcc; border-radius:4px; background:#000; color:#00ffcc; font-family:monospace; font-size:14px;';
        liste = document.createElement('div');
        liste.id = 'tastatur-befehle';
        liste.style.cssText = 'display:flex; gap:18px; text-align:left; color:#0f8; font-family:monospace; font-size:15px; line-height:1.55; text-shadow:0 0 6px rgba(0,255,136,0.6);';
        const kopf = document.createElement('div');
        kopf.style.cssText = 'flex:none; display:flex; justify-content:space-between; align-items:flex-start; gap:8px; margin:0 0 auto; padding:4px 2px 10px;';
        kopf.append(liste, zu);
        tafel.append(kopf, zeile, ersatz);

        REIHEN.forEach(reihe => {
            const r = document.createElement('div');
            r.style.cssText = 'display:flex; gap:4px;';
            reihe.forEach(z => r.appendChild(taste(z)));
            tafel.appendChild(r);
        });

        const los = document.createElement('button');
        los.type = 'button';
        los.textContent = 'AUSFÜHREN ⏎';
        los.style.cssText = 'flex:none; height:50px; margin-top:6px; background:rgba(0,255,204,0.15); font-family:Orbitron, monospace; font-size:14px;';
        los.onclick = () => { vibriere(); ausfuehren(); };
        tafel.appendChild(los);

        fenster.appendChild(tafel);
        document.body.appendChild(fenster);
    }

    window.oeffneTastatur = function () {
        if (!fenster) baue();
        text = '';
        ersatz.style.display = 'none';
        zeige();
        zeigeBefehle();
        fenster.style.display = 'flex';
    };
    window.schliesseTastatur = function () {
        stopp();
        if (fenster) fenster.style.display = 'none';
    };
    // Die Zurück-Taste des Handys schließt die Tastatur statt die App.
    if (window.registerBackable) window.registerBackable('oeffneTastatur', 'schliesseTastatur');

    const offen = () => !!fenster && fenster.style.display !== 'none';
    bereich.addEventListener('click', () => { if (!offen()) { feld.blur(); vibriere(); window.oeffneTastatur(); } });

    // Einfügen über das Menü des Handys oder mit Strg+V.
    document.addEventListener('paste', e => {
        if (!offen() || !e.clipboardData) return;
        e.preventDefault();
        fuegeEin(e.clipboardData.getData('text'));
    });

    // Am Rechner tippt man wie gewohnt mit der echten Tastatur.
    document.addEventListener('keydown', e => {
        if (!offen() || e.ctrlKey || e.metaKey || e.altKey) return;
        if (e.key === 'Enter') ausfuehren();
        else if (e.key === 'Escape') window.schliesseTastatur();
        else if (e.key === 'Backspace') tippe('⌫');
        else if (e.key.length === 1) tippe(e.key.toLowerCase());
        else return;
        e.preventDefault();
    });
})();

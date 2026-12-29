// Schreibfelder ohne die Ausfüll-Leiste (Passwörter, Karten, Adressen), die das Handy sonst als
// weißen Streifen über die Tastatur legt. Die bekommt nur ein echtes <input>, deshalb sind die
// Chatfelder beschreibbare <div class="schreibfeld">. Der übrige Code nutzt weiter ".value".
(function () {
    const stil = document.createElement('style');
    stil.textContent = `
        .schreibfeld { flex:1; min-width:0; box-sizing:border-box; text-align:left; font-size:13.333px; line-height:1.4; white-space:pre-wrap; overflow-wrap:anywhere; max-height:5.5em; overflow-y:auto; outline:none; cursor:text; user-select:text; -webkit-user-select:text; }
        .schreibfeld:empty::before { content:attr(data-platzhalter); opacity:0.5; pointer-events:none; }`;
    document.head.appendChild(stil);

    function ruesten(feld) {
        if (feld.dataset.bereit) return;
        feld.dataset.bereit = '1';
        Object.defineProperty(feld, 'value', {
            configurable: true,
            get() { return this.textContent.replace(/[\r\n]+/g, ' '); },
            set(v) { this.textContent = String(v); }
        });
        // Einzeilig: Die Eingabetaste schickt ab, sie fügt keinen Absatz ein.
        feld.addEventListener('beforeinput', e => {
            if (e.inputType === 'insertParagraph' || e.inputType === 'insertLineBreak') e.preventDefault();
        });
        // Nach dem Leeren bleibt sonst ein <br> zurück und der Platzhalter fehlt.
        feld.addEventListener('input', () => { if (!feld.textContent) feld.textContent = ''; });
    }

    function suche(knoten) {
        if (knoten.nodeType !== 1) return;
        if (knoten.classList.contains('schreibfeld')) ruesten(knoten);
        knoten.querySelectorAll('.schreibfeld').forEach(ruesten);
    }
    new MutationObserver(aenderungen => aenderungen.forEach(a => a.addedNodes.forEach(suche)))
        .observe(document.documentElement, { childList: true, subtree: true });
    suche(document.documentElement);
})();

// Eigene Auswahlfelder statt der Browser-Menüs. Jedes <select> der Seite bekommt automatisch
// eines an seine Stelle; das <select> selbst bleibt (unsichtbar) der Speicher für den Wert, der
// übrige Code liest also weiter ".value". Ein deaktivierter Eintrag (disabled) dient als
// Platzhalter und erscheint nicht in der Liste.
(function () {
    let schliesseOffene = null;

    function baueKnopf() {
        const b = document.createElement('button');
        b.type = 'button';
        b.style.cssText = 'display:block; width:100%; box-sizing:border-box; margin:0; background:#000; text-align:left; text-transform:none; cursor:pointer; line-height:1.3;';
        return b;
    }

    function ersetze(select) {
        if (select.dataset.eigen) return;
        select.dataset.eigen = '1';
        const farbe = select.style.color || '#fff';
        const rand = select.style.borderColor || '#888';
        const schrift = select.style.fontFamily || 'inherit';
        const innen = select.style.padding || '10px';

        const huelle = document.createElement('div');
        huelle.style.cssText = 'position:relative; min-width:0;';
        huelle.style.flex = select.style.flex;
        huelle.style.width = select.style.width;
        huelle.style.marginBottom = select.style.marginBottom;

        const feld = baueKnopf();
        feld.setAttribute('aria-haspopup', 'listbox');
        feld.setAttribute('aria-expanded', 'false');
        feld.style.cssText += 'display:flex; justify-content:space-between; align-items:center; gap:6px; border:1px solid ' + rand + '; border-radius:4px; color:' + farbe + '; font-size:13px; padding:' + innen + ';';
        feld.style.fontFamily = schrift;
        const anzeige = document.createElement('span');
        const pfeil = document.createElement('span');
        pfeil.textContent = '▾';
        feld.append(anzeige, pfeil);

        const liste = document.createElement('div');
        liste.setAttribute('role', 'listbox');
        liste.style.cssText = 'display:none; position:absolute; top:calc(100% + 4px); left:0; right:0; z-index:20; max-height:320px; overflow-y:auto; background:#000; border:1px solid ' + rand + '; border-radius:4px; box-shadow:0 8px 24px rgba(0,0,0,0.8);';

        const beschrifte = () => {
            const o = select.options[select.selectedIndex];
            anzeige.textContent = o ? o.textContent : '';
        };
        const schliesse = () => {
            liste.style.display = 'none';
            pfeil.textContent = '▾';
            feld.setAttribute('aria-expanded', 'false');
            if (schliesseOffene === schliesse) schliesseOffene = null;
        };
        // Die Einträge entstehen erst beim Öffnen - so stimmen sie immer mit dem <select> überein.
        const oeffne = () => {
            if (schliesseOffene) schliesseOffene();
            liste.textContent = '';
            [...select.options].filter(o => !o.disabled).forEach((o, i) => {
                const gewaehlt = o.value === select.value;
                const eintrag = baueKnopf();
                eintrag.setAttribute('role', 'option');
                eintrag.setAttribute('aria-selected', String(gewaehlt));
                eintrag.textContent = o.textContent;
                eintrag.style.cssText += 'border:none; border-radius:0; font-size:13px; padding:11px 10px; color:' + (gewaehlt ? '#000' : farbe) + ';' + (i ? 'border-top:1px solid #333;' : '');
                if (gewaehlt) eintrag.style.background = farbe;
                eintrag.style.fontFamily = schrift;
                eintrag.addEventListener('click', () => {
                    select.value = o.value;
                    select.dispatchEvent(new Event('change', { bubbles: true }));
                    beschrifte();
                    schliesse();
                });
                liste.appendChild(eintrag);
            });
            liste.style.display = 'block';
            pfeil.textContent = '▴';
            feld.setAttribute('aria-expanded', 'true');
            schliesseOffene = schliesse;
        };
        feld.addEventListener('click', () => liste.style.display === 'none' ? oeffne() : schliesse());
        huelle.addEventListener('keydown', e => { if (e.key === 'Escape') schliesse(); });
        // Ein Tipp daneben schließt die Liste.
        document.addEventListener('click', e => { if (!huelle.contains(e.target) && liste.style.display !== 'none') schliesse(); }, true);

        beschrifte();
        new MutationObserver(beschrifte).observe(select, { childList: true });
        huelle.append(feld, liste);
        select.style.display = 'none';
        select.after(huelle);
    }

    function suche(knoten) {
        if (knoten.nodeType !== 1) return;
        if (knoten.tagName === 'SELECT') ersetze(knoten);
        else knoten.querySelectorAll('select').forEach(ersetze);
    }
    new MutationObserver(aenderungen => aenderungen.forEach(a => a.addedNodes.forEach(suche)))
        .observe(document.documentElement, { childList: true, subtree: true });
    suche(document.documentElement);
})();

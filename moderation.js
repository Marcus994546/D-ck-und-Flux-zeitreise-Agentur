// Verhaltensregeln, Blockieren und Melden. Eingebunden in Terminal, Basis und Netzwerk.
// Die eigentliche Sperre setzen die Datenbankregeln durch (agenten/<ich>/blockiert/<anderer>),
// Meldungen nimmt die Cloud Function "spielerMelden" entgegen.
(function () {
    // Bei inhaltlichen Änderungen an den Regeln hochzählen - dann muss jeder neu zustimmen.
    const KODEX_VERSION = 2;
    window.KODEX_VERSION = KODEX_VERSION;
    window.VERHALTENSREGELN_HTML =
        'Diese Regeln gelten für Agentennamen, Profiltexte, Allianznamen und Nachrichten. Verboten sind:<br>' +
        '- Beleidigungen, Belästigung, Mobbing und Drohungen<br>' +
        '- Hass und Diskriminierung, z. B. wegen Herkunft, Religion, Geschlecht, sexueller Orientierung oder Behinderung<br>' +
        '- sexuelle oder pornografische Inhalte, insbesondere jede Sexualisierung von Minderjährigen<br>' +
        '- Gewaltverherrlichung, Aufrufe zu Straftaten und andere rechtswidrige Inhalte<br>' +
        '- persönliche Daten anderer (Adresse, Telefonnummer, Fotos usw.) ohne deren Zustimmung<br>' +
        '- Spam, Betrug und sich als Spielleitung auszugeben<br><br>' +
        'Verstöße kannst du im Chat oder im Spielerprofil <b>melden</b>, andere Spieler kannst du dort auch <b>blockieren</b>. ' +
        'Die Spielleitung kann Inhalte entfernen, Allianzen umbenennen oder Konten löschen.';

    const GRUENDE = ['Beleidigung', 'Belästigung', 'Drohung', 'Hass oder Diskriminierung', 'Sexuelle Inhalte', 'Anstößiger Name oder Text', 'Sonstiges'];

    const ich = () => window.agentSlug(window.agentName);

    function baueKnopf(text, farbe, klick) {
        const b = document.createElement('button');
        b.type = 'button';
        b.textContent = text;
        b.style.cssText = 'flex:1; background:#000; border:1px solid ' + farbe + '; color:' + farbe + '; border-radius:4px; cursor:pointer; padding:9px; font-family:inherit; font-size:0.75em;';
        b.addEventListener('click', klick);
        return b;
    }

    // Unauffällige Variante für die Ecke oben rechts.
    function baueEckKnopf(text, farbe, klick) {
        const b = baueKnopf(text, farbe, klick);
        b.style.flex = 'none';
        b.style.padding = '5px 8px';
        b.style.fontSize = '10px';
        b.style.whiteSpace = 'nowrap';
        b.style.opacity = '0.85';
        return b;
    }

    function baueOverlay(farbe) {
        const hintergrund = document.createElement('div');
        hintergrund.style.cssText = 'position:fixed; inset:0; z-index:80000; background:rgba(0,0,0,0.94); display:flex; align-items:center; justify-content:center; padding:16px; box-sizing:border-box;';
        const kasten = document.createElement('div');
        kasten.setAttribute('role', 'dialog');
        kasten.setAttribute('aria-modal', 'true');
        kasten.style.cssText = 'width:100%; max-width:400px; max-height:100%; overflow-y:auto; border:1px solid ' + farbe + '; border-radius:8px; background:#04110f; color:#ddd; padding:18px; box-sizing:border-box; font-size:14px; line-height:1.5; text-align:left;';
        hintergrund.appendChild(kasten);
        document.body.appendChild(hintergrund);
        return { hintergrund, kasten };
    }

    // --- Zustimmung zu den Verhaltensregeln (auch für bestehende Konten, einmalig) ---
    let geprueftFuer = '';

    function zeigeKodex(slug) {
        const { hintergrund, kasten } = baueOverlay('#0f8');
        const titel = document.createElement('h3');
        titel.textContent = '[ NEUE VERHALTENSREGELN ]';
        titel.style.cssText = 'margin-top:0; color:#0f8; text-align:center;';
        const text = document.createElement('div');
        text.innerHTML = window.VERHALTENSREGELN_HTML;
        const fehler = document.createElement('div');
        fehler.style.cssText = 'color:#f66; min-height:18px; margin:8px 0; font-size:0.85em;';
        const knoepfe = document.createElement('div');
        knoepfe.style.cssText = 'display:flex; gap:8px;';
        const nein = window.fbSignOut
            ? baueKnopf('ABMELDEN', '#aaa', async () => { try { await window.fbSignOut(window.auth); } catch (e) {} location.reload(); })
            : baueKnopf('ZUM TERMINAL', '#aaa', () => { location.href = 'index.html'; });
        const ja = baueKnopf('AKZEPTIEREN', '#0f8', async () => {
            ja.disabled = true;
            fehler.textContent = '';
            try {
                await window.setDoc(window.doc(window.db, 'agenten', slug), { kodexVersion: KODEX_VERSION }, { merge: true });
                hintergrund.remove();
            } catch (e) {
                console.error(e);
                ja.disabled = false;
                fehler.textContent = 'Speichern fehlgeschlagen. Bitte Verbindung prüfen und erneut versuchen.';
            }
        });
        knoepfe.append(nein, ja);
        kasten.append(titel, text, fehler, knoepfe);
    }

    async function pruefeKodex() {
        if (!window.db || !window.getDoc || !window.agentName || !window.auth || !window.auth.currentUser) return;
        const slug = ich();
        if (slug === geprueftFuer) return;
        geprueftFuer = slug;
        try {
            const snap = await window.getDoc(window.doc(window.db, 'agenten', slug));
            if (!snap.exists()) { geprueftFuer = ''; return; }
            const d = snap.data();
            if (d.isAdmin || (d.kodexVersion || 0) >= KODEX_VERSION) return;
            zeigeKodex(slug);
        } catch (e) { geprueftFuer = ''; console.error('Kodex-Prüfung fehlgeschlagen:', e); }
    }
    setInterval(pruefeKodex, 1500);

    // --- Blockieren ---
    window.ladeBlockierte = async function () {
        try {
            const snap = await window.getDocs(window.collection(window.db, 'agenten', ich(), 'blockiert'));
            return new Set(snap.docs.map(d => d.id));
        } catch (e) { console.error('Blockierliste konnte nicht geladen werden:', e); return new Set(); }
    };

    // Was zwischen beiden noch offen ist, beim Blockieren abräumen (Einsätze gehen zurück).
    async function raeumeAuf(ziel) {
        const mich = ich();
        const offen = async (von, an, funktion) => {
            const snap = await window.getDocs(window.query(window.collection(window.db, 'handelsangebote'), window.where('von', '==', von), window.where('an', '==', an)));
            for (const d of snap.docs) {
                if (d.data().status === 'offen' && typeof funktion === 'function') await funktion(d.id);
            }
        };
        const schritte = [
            () => offen(ziel, mich, window.handelAblehnen),
            () => offen(mich, ziel, window.handelStornieren),
            async () => {
                const snap = await window.getDocs(window.query(window.collection(window.db, 'dual_missionen'), window.where('an', '==', mich), window.where('status', '==', 'offen')));
                for (const d of snap.docs) {
                    if (d.data().von === ziel) await window.setDoc(window.doc(window.db, 'dual_missionen', d.id), { status: 'abgelehnt' }, { merge: true });
                }
            },
            async () => {
                const ref = window.doc(window.db, 'mentorships', ziel + '_' + mich);
                const snap = await window.getDoc(ref);
                if (snap.exists() && snap.data().status === 'offen') await window.setDoc(ref, { status: 'abgelehnt' }, { merge: true });
            },
            async () => {
                const ref = window.doc(window.db, 'agenten_funk', [mich, ziel].sort().join('_'));
                const snap = await window.getDoc(ref);
                if (snap.exists() && snap.data().ungelesen_fuer === mich) await window.setDoc(ref, { ungelesen_fuer: '' }, { merge: true });
            }
        ];
        for (const schritt of schritte) {
            try { await schritt(); } catch (e) { console.error('Aufräumen nach dem Blockieren:', e); }
        }
    }

    async function blockiereJetzt(ziel) {
        await window.setDoc(window.doc(window.db, 'agenten', ich(), 'blockiert', ziel), { createdAt: Date.now() });
        await raeumeAuf(ziel);
        if (typeof window.logEreignis === 'function') window.logEreignis(ziel + ' blockiert.');
    }

    window.entblockeSpieler = async function (ziel) {
        await window.deleteDoc(window.doc(window.db, 'agenten', ich(), 'blockiert', ziel));
        if (typeof window.logEreignis === 'function') window.logEreignis('Blockierung von ' + ziel + ' aufgehoben.');
    };

    // Eigenes Auswahlfeld statt des Browser-Menüs: ein Feld, das eine Liste darunter aufklappt.
    function baueAuswahl(platzhalter, werte) {
        const huelle = document.createElement('div');
        huelle.style.marginBottom = '10px';
        const stil = 'display:block; width:100%; box-sizing:border-box; background:#000; color:#fff; font-family:inherit; font-size:14px; text-align:left; cursor:pointer;';
        const feld = document.createElement('button');
        feld.type = 'button';
        feld.setAttribute('aria-haspopup', 'listbox');
        feld.style.cssText = stil + 'display:flex; justify-content:space-between; align-items:center; border:1px solid #888; border-radius:4px; padding:10px;';
        const anzeige = document.createElement('span');
        anzeige.textContent = platzhalter;
        const pfeil = document.createElement('span');
        pfeil.style.color = '#ffaa00';
        feld.append(anzeige, pfeil);
        const liste = document.createElement('div');
        liste.setAttribute('role', 'listbox');
        liste.style.cssText = 'border:1px solid #ffaa00; border-radius:4px; margin-top:4px; overflow:hidden;';
        let wert = '';
        const offen = ja => {
            liste.style.display = ja ? 'block' : 'none';
            pfeil.textContent = ja ? '▴' : '▾';
            feld.setAttribute('aria-expanded', String(ja));
        };
        werte.forEach((w, i) => {
            const eintrag = document.createElement('button');
            eintrag.type = 'button';
            eintrag.setAttribute('role', 'option');
            eintrag.setAttribute('aria-selected', 'false');
            eintrag.textContent = w;
            eintrag.style.cssText = stil + 'border:none; padding:10px;' + (i ? 'border-top:1px solid #333;' : '');
            eintrag.addEventListener('click', () => {
                wert = w;
                anzeige.textContent = w;
                [...liste.children].forEach(e => {
                    const gewaehlt = e === eintrag;
                    e.setAttribute('aria-selected', String(gewaehlt));
                    e.style.background = gewaehlt ? '#3a2600' : '#000';
                    e.style.color = gewaehlt ? '#ffaa00' : '#fff';
                });
                offen(false);
            });
            liste.appendChild(eintrag);
        });
        feld.addEventListener('click', () => offen(liste.style.display === 'none'));
        offen(false);
        huelle.append(feld, liste);
        return { element: huelle, wert: () => wert };
    }

    // --- Melden ---
    function meldeSpieler(ziel, wo, istBlockiert, nachBlockieren) {
        const { hintergrund, kasten } = baueOverlay('#f44');
        const titel = document.createElement('h3');
        titel.textContent = '[ ' + ziel.toUpperCase() + ' MELDEN ]';
        titel.style.cssText = 'margin-top:0; color:#f66; text-align:center; overflow-wrap:anywhere;';
        const feldStil = 'width:100%; box-sizing:border-box; background:#000; color:#fff; border:1px solid #888; border-radius:4px; padding:9px; font-family:inherit; font-size:14px; margin-bottom:10px;';
        const grund = baueAuswahl('Grund wählen ...', GRUENDE);
        const kommentar = document.createElement('textarea');
        kommentar.maxLength = 200;
        kommentar.rows = 3;
        kommentar.placeholder = 'Was ist passiert? (freiwillig)';
        kommentar.style.cssText = feldStil + 'resize:vertical;';
        const hinweis = document.createElement('div');
        hinweis.style.cssText = 'font-size:0.8em; color:#aaa; margin-bottom:8px;';
        hinweis.textContent = wo === 'chat'
            ? 'Die Spielleitung erhält die letzten 10 Nachrichten dieses Chats mit.'
            : 'Die Spielleitung erhält den Profiltext und den Allianznamen mit.';
        const fehler = document.createElement('div');
        fehler.style.cssText = 'color:#f66; min-height:18px; margin-bottom:6px; font-size:0.85em;';
        const knoepfe = document.createElement('div');
        knoepfe.style.cssText = 'display:flex; gap:8px;';
        const zurueck = baueKnopf('ABBRECHEN', '#aaa', () => hintergrund.remove());
        const senden = baueKnopf('SENDEN', '#f66', async () => {
            if (!grund.wert()) { fehler.textContent = 'Bitte wähle einen Grund.'; return; }
            senden.disabled = true;
            fehler.textContent = '';
            try {
                await window.callFunction('spielerMelden', { zielSlug: ziel, grund: grund.wert(), wo, kommentar: kommentar.value.trim() });
            } catch (e) {
                console.error(e);
                senden.disabled = false;
                fehler.textContent = (e && e.message && e.code !== 'functions/internal') ? e.message : 'Meldung konnte nicht gesendet werden.';
                return;
            }
            hintergrund.remove();
            if (istBlockiert) { window.zeigeInfo('Meldung gesendet. Die Spielleitung prüft sie.'); return; }
            window.zeigeBestaetigung('Meldung gesendet. Die Spielleitung prüft sie.\n\nMöchtest du ' + ziel + ' zusätzlich blockieren?', async () => {
                try { await blockiereJetzt(ziel); nachBlockieren(); }
                catch (e) { console.error(e); window.zeigeInfo('Blockieren fehlgeschlagen.'); }
            });
        });
        knoepfe.append(zurueck, senden);
        kasten.append(titel, grund.element, kommentar, hinweis, fehler, knoepfe);
    }

    // Die beiden Knöpfe "Melden" und "Blockieren" in einen Container setzen. "geaendert" bekommt
    // bei jedem Zeichnen den aktuellen Zustand (blockiert ja/nein).
    window.zeigeModerationsKnoepfe = async function (container, ziel, wo, geaendert) {
        const istBlockiert = (await window.ladeBlockierte()).has(ziel);
        const neu = () => window.zeigeModerationsKnoepfe(container, ziel, wo, geaendert);
        container.textContent = '';
        container.style.display = 'flex';
        container.style.flexDirection = 'column';
        container.style.gap = '5px';
        container.appendChild(baueEckKnopf('⚠ MELDEN', '#ffaa00', () => meldeSpieler(ziel, wo, istBlockiert, neu)));
        container.appendChild(istBlockiert
            ? baueEckKnopf('✓ FREIGEBEN', '#0f8', async () => {
                try { await window.entblockeSpieler(ziel); neu(); }
                catch (e) { console.error(e); window.zeigeInfo('Aufheben fehlgeschlagen.'); }
            })
            : baueEckKnopf('⛔ BLOCKIEREN', '#f66', () => {
                window.zeigeBestaetigung(ziel + ' blockieren?\n\nDieser Spieler kann dir dann keine Nachrichten, Dual-Einladungen oder Handelsangebote mehr schicken. Offene Angebote und Einladungen werden abgelehnt.', async () => {
                    try { await blockiereJetzt(ziel); neu(); }
                    catch (e) { console.error(e); window.zeigeInfo('Blockieren fehlgeschlagen.'); }
                });
            }));
        if (typeof geaendert === 'function') geaendert(istBlockiert);
    };
})();

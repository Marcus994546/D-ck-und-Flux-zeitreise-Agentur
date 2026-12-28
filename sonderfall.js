// Sonderfall im Terminal. Die Texte sind absichtlich unleserlich abgelegt - wer suchen will, soll im Spiel suchen.
(function () {
    const t = (x) => decodeURIComponent(escape(atob(x)));
    const CREDITS = 3212, ZELLEN = 2;
    const schlaf = (ms) => new Promise(r => setTimeout(r, ms));

    // Ganz selten führt ein Portal der Flux-Kopplung an einen merkwürdigen Ort.
    window.seltenesZiel = () => Math.random() < 1 / 25 ? t('MzIuIERlemVtYmVy') : null;

    const passt = (eingabe) => {
        const n = String(eingabe).toLowerCase().replace(t('ZGV6ZW1iZXI='), '12').replace(/[\s.]/g, '').replace(/^(\d{4})(20)?\d\d$/, '$1');
        let h = 2166136261;
        for (const c of n) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); }
        return (h >>> 0) === 1168904467;
    };

    // Gibt die Belohnung genau einmal je Agent. true = neu, false = schon gehabt, null = keine Verbindung.
    async function belohne() {
        try {
            const slug = window.agentSlug(window.agentName);
            const basis = window.doc(window.db, 'Agent - Base', slug);
            const snap = await (window.getDocFromServer || window.getDoc)(basis);
            if (snap.exists() && snap.data().fundstueck) return false;
            await window.setDoc(basis, { fundstueck: Date.now() }, { merge: true });
            try {
                await window.setDoc(window.doc(window.db, 'agenten', slug), { credits: window.increment(CREDITS), chronoszellen: window.increment(ZELLEN) }, { merge: true });
            } catch (e) {
                await window.setDoc(basis, { fundstueck: 0 }, { merge: true }); // Auszahlung fehlgeschlagen: später erneut möglich
                throw e;
            }
            window.playerCredits += CREDITS;
            if (window.logEreignis) window.logEreignis(t('RHUgd2Fyc3QgYW4gZWluZW0gVGFnLCBkZW4gZXMgbmljaHQgZ2lidC4='));
            return true;
        } catch (e) {
            console.error('Sonderfall:', e);
            return null;
        }
    }

    const karte = () => ({
        titel: t('QVVTU0VSSEFMQiBERVIgWkVJVA=='),
        untertitel: t('QXVnZW56ZXVnZSBlaW5lcyBUYWdlcywgZGVuIGVzIG5pY2h0IGdpYnQ='),
        icon: t('8J+VsO+4jw=='),
        boxLabel: t('RlVORFNBQ0hF'),
        belohnungZeilen: [t('S2VpbiBLYWxlbmRlciB2ZXJ6ZWljaG5ldCBpaG4u'), t('S2VpbmUgVWhyIGhhdCBpaG4gZ2V6w6RobHQu'), t('VW5kIGRvY2ggd2FyIGplbWFuZCBkYS4=')],
        ortText: t('Wndpc2NoZW4gZGVuIEphaHJlbg=='),
        datumText: '??.??.????',
        teilText: t('SWNoIHdhciBhbiBlaW5lbSBUYWcsIGRlbiBlcyBuaWNodCBnaWJ0LiBGaW5kZXN0IGR1IGlobiBhdWNoPw=='),
        dateiname: 'fundsache'
    });

    async function auftritt() {
        if (document.getElementById('sonderfall')) return;
        if (document.activeElement) document.activeElement.blur(); // Handy-Tastatur zuklappen
        const b = document.createElement('div');
        b.id = 'sonderfall';
        b.className = 'top-level'; // sonst blendet style.css es aus
        b.style.cssText = 'position:fixed; inset:0; z-index:70000; background:#000; color:#0f8; font-family:monospace; display:flex; flex-direction:column; align-items:center; justify-content:center; gap:14px; padding:26px; text-align:center; line-height:1.6; overflow-y:auto;';
        document.body.appendChild(b);
        const zeile = (text, stil) => {
            const z = document.createElement('div');
            z.textContent = text;
            if (stil) z.style.cssText = stil;
            b.appendChild(z);
            return z;
        };
        const ton = (h, d) => { if (typeof playBeep === 'function') playBeep(h, d); };
        const ruettle = (m) => { if (navigator.vibrate) navigator.vibrate(m); };

        zeile(t('PiBLQUxFTkRFUkZFSExFUiBFUktBTk5U'), 'color:#f44; font-weight:bold;');
        ton(200, 0.4); ruettle([80, 60, 80]);
        await schlaf(1200);
        const uhr = zeile('', 'font-size:2.2em; color:#fff; text-shadow:0 0 12px #0ff;');
        const tag = zeile(t('MzEuIERlemVtYmVy'), 'opacity:0.8;');
        for (let s = 55; s <= 59; s++) { uhr.textContent = '23:59:' + s; ton(900, 0.05); await schlaf(800); }
        uhr.textContent = '00:00:00';
        tag.textContent = t('MS4gSmFudWFy');
        await schlaf(700);
        // Die Uhr überlegt es sich anders.
        for (let i = 0; i < 14; i++) {
            tag.textContent = i % 2 ? t('MS4gSmFudWFy') : t('MzIuIERlemVtYmVy');
            b.style.background = i % 2 ? '#000' : '#10001a';
            ton(300 + i * 90, 0.04);
            await schlaf(110);
        }
        tag.textContent = t('MzIuIERlemVtYmVy');
        tag.style.cssText = 'color:#f0f; font-size:1.5em; font-weight:bold; text-shadow:0 0 14px #f0f;';
        ruettle([200, 100, 300]);
        await schlaf(1400);
        zeile(t('RGllc2VuIFRhZyBnaWJ0IGVzIG5pY2h0Lg=='));
        await schlaf(1600);
        zeile(t('RHUgYmlzdCB0cm90emRlbSBoaWVyLg=='), 'color:#fff;');
        await schlaf(1600);

        const neu = await belohne();
        if (neu === true) {
            zeile(t('Wndpc2NoZW4gZGVuIEphaHJlbiBsaWVndCwgd2FzIG5pZSBqZW1hbmQgYWJnZWhvbHQgaGF0Og=='), 'opacity:0.8; max-width:340px;');
            zeile('+ ' + CREDITS.toLocaleString('de-DE') + ' Credits · + ' + ZELLEN + ' Chronos-Zellen', 'color:#ffcc00; font-weight:bold;');
            ton(1400, 0.15);
        } else if (neu === false) {
            zeile(t('RHUgd2Fyc3Qgc2Nob24gZWlubWFsIGhpZXIuIEVzIGxpZWd0IG5pY2h0cyBtZWhyIGhlcnVtLg=='), 'opacity:0.8; max-width:340px;');
        } else {
            zeile(t('RGllIFplaXRsZWl0dW5nIGlzdCBnZXN0w7ZydC4gVmVyc3VjaCBlcyBzcMOkdGVyIG5vY2ggZWlubWFsLg=='), 'color:#f44; max-width:340px;');
        }

        const knopf = (text, klick, farbe) => {
            const k = document.createElement('button');
            k.textContent = text;
            k.style.cssText = 'background:none; border:1px solid ' + farbe + '; color:' + farbe + '; border-radius:4px; padding:12px 22px; font-family:inherit; cursor:pointer; flex:0 0 auto; height:auto; min-height:0; width:min(280px,100%); margin:0;';
            k.onclick = klick;
            b.appendChild(k);
        };
        if (neu !== null) knopf(t('8J+TpCBCRVdFSVNLQVJURQ=='), () => { if (window.zeigeShareKarte) window.zeigeShareKarte(karte()); }, '#0ff');
        knopf(t('WlVSw5xDSyBJTiBESUUgWkVJVA=='), () => { b.remove(); if (window.fullSystemRestore) window.fullSystemRestore(); }, '#888');
        b.scrollTop = b.scrollHeight;
    }

    window.sonderBefehl = (eingabe) => {
        if (!window.agentName || !window.db || !passt(eingabe)) return false;
        auftritt();
        return true;
    };
})();

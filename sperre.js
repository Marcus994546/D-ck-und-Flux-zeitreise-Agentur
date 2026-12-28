// Sperr-Bildschirm mit Countdown. Läuft auf Terminal, Basis und Netzwerk.
(function () {
    let bis = 0, name = '', fenster = null, uhr = null, sekunden = 0;

    const slugVon = (n) => String(n || '').trim().toLowerCase().replace(/[^a-z0-9_-]/g, '_');
    const zwei = (n) => String(n).padStart(2, '0');

    async function frageServer() {
        const antwort = await window.callFunction('sperreStatus', { name: name });
        return antwort.data.bis;
    }

    function baue() {
        fenster = document.createElement('div');
        fenster.id = 'sperr-bildschirm';
        fenster.className = 'top-level';
        fenster.setAttribute('role', 'alertdialog');
        fenster.style.cssText = 'position:fixed; inset:0; z-index:200000; background:#000; color:#f44; display:flex; flex-direction:column; align-items:center; justify-content:center; gap:18px; padding:28px; box-sizing:border-box; text-align:center; font-family:monospace; line-height:1.6;';
        fenster.innerHTML = '<div style="font-size:44px;">⛔</div>'
            + '<div style="font-size:1.3em; font-weight:bold; letter-spacing:2px;">DU WURDEST GEBANNT</div>'
            + '<div id="sperr-text" style="color:#ccc; font-size:0.9em;">Dein Zugang ist gesperrt. Er öffnet sich wieder in:</div>'
            + '<div id="sperr-timer" style="font-size:1.7em; color:#fff; text-shadow:0 0 12px #f44;"></div>'
            + '<div id="sperr-ende" style="color:#888; font-size:0.8em;"></div>'
            + '<a href="konto-loeschen.html" style="color:#666; font-size:0.75em; margin-top:20px;">Konto löschen</a>';
        document.body.appendChild(fenster);
    }

    function fertig() {
        clearInterval(uhr);
        uhr = null;
        fenster.querySelector('#sperr-text').textContent = 'Deine Sperre ist vorbei.';
        fenster.querySelector('#sperr-timer').textContent = '';
        fenster.querySelector('#sperr-ende').textContent = '';
        const knopf = document.createElement('button');
        knopf.textContent = 'NEU ANMELDEN';
        knopf.style.cssText = 'flex:none; background:none; color:#0f8; border:1px solid #0f8; border-radius:4px; padding:12px 22px; font-family:inherit; cursor:pointer;';
        knopf.onclick = () => location.reload();
        fenster.insertBefore(knopf, fenster.querySelector('a'));
    }

    function zeichne() {
        const rest = Math.max(0, Math.ceil((bis - Date.now()) / 1000));
        const tage = Math.floor(rest / 86400);
        fenster.querySelector('#sperr-timer').textContent = (tage ? tage + (tage === 1 ? ' Tag ' : ' Tage ') : '')
            + zwei(Math.floor(rest / 3600) % 24) + ':' + zwei(Math.floor(rest / 60) % 60) + ':' + zwei(rest % 60);
        fenster.querySelector('#sperr-ende').textContent = 'Ende: ' + new Date(bis).toLocaleString('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }) + ' Uhr';
        // Jede Minute (und am Ende) nachfragen: abgelaufen oder vorzeitig aufgehoben?
        sekunden++;
        if (rest === 0 || sekunden % 60 === 0) {
            frageServer().then(neu => { if (!uhr) return; if (neu > Date.now()) bis = neu; else fertig(); }).catch(() => {});
        }
    }

    window.zeigeSperre = function (ende, agent) {
        bis = ende;
        name = agent;
        if (!fenster) baue();
        if (!uhr) { uhr = setInterval(zeichne, 1000); }
        zeichne();
    };

    // Login abgelehnt, weil deaktiviert: true = Sperr-Bildschirm steht.
    window.pruefeSperreBeimLogin = async function (agent) {
        name = agent;
        const ende = await frageServer();
        if (ende > Date.now()) { window.zeigeSperre(ende, agent); return true; }
        return false;
    };

    // Schon angemeldet: das eigene Profil im Blick behalten.
    let beobachtet = '';
    setInterval(() => {
        const nutzer = window.auth && window.auth.currentUser;
        if (!nutzer || !window.db || !window.onSnapshot) return;
        const slug = slugVon(String(nutzer.email || '').split('@')[0]);
        if (!slug || slug === beobachtet) return;
        beobachtet = slug;
        window.onSnapshot(window.doc(window.db, 'agenten', slug), async (snap) => {
            const ende = (snap.exists() && snap.data().gesperrtBis) || 0;
            if (ende <= Date.now()) { if (uhr) fertig(); return; }
            name = slug;
            let echt = ende;
            try { echt = await frageServer(); } catch (e) { console.error('Sperre nicht prüfbar:', e); }
            if (echt > Date.now()) window.zeigeSperre(echt, slug);
        }, (e) => { console.error('Profil nicht beobachtbar:', e); beobachtet = ''; });
    }, 2000);
})();

// Bewegter Hintergrund fürs Terminal: "Lebende Galaxie" oder "Wirbel", wahlweise hinter dem
// Terminal, im Bild oben oder beides. Standard bleibt das ruhige Bild. Die Wahl gilt je Gerät.
(function () {
    const SPEICHER = 'hintergrund';
    const TAU = Math.PI * 2, zufall = (a, b) => a + Math.random() * (b - a);
    let wahl = { art: 'bild', hinten: true, oben: true };
    try { wahl = { ...wahl, ...JSON.parse(localStorage.getItem(SPEICHER)) }; } catch (e) {}

    // Design des Terminals: "Patina" gibt es erst nach dem alten Terminal.
    const design = () => localStorage.getItem('design') === 'patina';
    if (design()) document.body.classList.add('patina');

    const banner = document.querySelector('img.banner-bild');
    const abdunkeln = document.querySelector('.background-overlay');
    if (!banner || !abdunkeln) return;
    const bild = new Image();
    bild.src = banner.src;

    // Das Foto ist klein und liegt quer. Auf hohen Bildschirmen wird es gedreht (im All gibt es kein
    // oben), so muss es viel weniger vergrößert werden. Dazu kommen feine Sterne in voller
    // Auflösung. Beides wird einmal zusammengesetzt und danach nur noch verschoben.
    const RAND = 1.18;
    function grundbild(w, h, p) {
        const el = document.createElement('canvas');
        const W = el.width = Math.round(w * RAND * p), H = el.height = Math.round(h * RAND * p);
        const c = el.getContext('2d'), hoch = H > W, iw = bild.naturalWidth, ih = bild.naturalHeight;
        const f = hoch ? Math.max(W / ih, H / iw) : Math.max(W / iw, H / ih), bw = iw * f, bh = ih * f;
        c.imageSmoothingQuality = 'high';
        c.translate(W / 2, H / 2);
        if (hoch) c.rotate(Math.PI / 2);
        c.drawImage(bild, -bw / 2, -bh / 2, bw, bh);
        const anzahl = Math.min(1600, Math.round(w * h / 450));
        for (let i = 0; i < anzahl; i++) {
            let x = Math.random(), y = Math.random();
            if (i % 3 === 0) { // ein Teil sammelt sich entlang der Galaxie (von links oben nach rechts unten im Foto)
                x = 0.18 + Math.random() * 0.64;
                y = 0.2 + (x - 0.18) * 0.95 + (Math.random() + Math.random() + Math.random() - 1.5) * 0.11;
            }
            punkt(c, (x - 0.5) * bw, (y - 0.5) * bh, zufall(0.25, 0.8) * p,
                (Math.random() < 0.3 ? 'rgba(180,220,255,' : 'rgba(255,255,255,') + zufall(0.25, 0.85) + ')');
        }
        return el;
    }
    function foto(s, c, w, h, zoom, dx, dy, dunkel) {
        if (!bild.naturalWidth) return;
        const groesse = w + 'x' + h;
        if (s.groesse !== groesse) { s.groesse = groesse; s.grund = grundbild(w, h, c.getTransform().a); }
        const bw = w * RAND * zoom / 1.12, bh = h * RAND * zoom / 1.12;
        c.drawImage(s.grund, (w - bw) / 2 + dx, (h - bh) / 2 + dy, bw, bh);
        if (dunkel) { c.fillStyle = 'rgba(2,4,12,' + dunkel + ')'; c.fillRect(0, 0, w, h); }
    }
    function punkt(c, x, y, r, farbe) { c.fillStyle = farbe; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); }

    const SZENEN = {
        galaxie: {
            neu(s, w, h) {
                const anzahl = Math.max(35, Math.min(200, Math.round(w * h / 3500)));
                s.sterne = Array.from({ length: anzahl }, () => ({ x: Math.random(), y: Math.random(), r: zufall(0.4, 1.5), p: zufall(0, TAU), v: zufall(0.6, 2.2) }));
                s.schnuppe = null;
                s.naechste = zufall(6, 15);
            },
            male(c, w, h, t, s, dt) {
                foto(s, c, w, h, 1.12 + Math.sin(t / 23) * 0.04, Math.sin(t / 17) * w * 0.035, Math.cos(t / 21) * h * 0.02, 0);
                for (const n of s.sterne) {
                    const a = Math.max(0, Math.sin(t * n.v + n.p));
                    punkt(c, n.x * w, n.y * h, n.r, 'rgba(255,255,255,' + (0.15 + a * 0.85) + ')');
                    if (n.r > 1.2 && a > 0.93) {
                        c.fillStyle = 'rgba(190,240,255,.6)';
                        c.fillRect(n.x * w - 4, n.y * h - 0.4, 8, 0.8);
                        c.fillRect(n.x * w - 0.4, n.y * h - 4, 0.8, 8);
                    }
                }
                if (!s.schnuppe && t > s.naechste) s.schnuppe = { x: zufall(0.3, 1) * w, y: zufall(0, 0.4) * h, t: 0 };
                if (s.schnuppe) {
                    const q = s.schnuppe;
                    q.t += dt; q.x -= 420 * dt; q.y += 190 * dt;
                    const g = c.createLinearGradient(q.x, q.y, q.x + 90, q.y - 41);
                    g.addColorStop(0, 'rgba(255,255,255,' + Math.max(0, 1 - q.t) + ')');
                    g.addColorStop(1, 'rgba(160,220,255,0)');
                    c.strokeStyle = g; c.lineWidth = 2; c.beginPath(); c.moveTo(q.x, q.y); c.lineTo(q.x + 90, q.y - 41); c.stroke();
                    if (q.t > 1) { s.schnuppe = null; s.naechste = t + zufall(20, 45); }
                }
            }
        },
        wirbel: {
            neu(s) {
                s.teile = Array.from({ length: 520 }, (_, i) => ({ d: Math.pow(Math.random(), 0.8), arm: i % 4, streu: zufall(-0.35, 0.35), r: zufall(0.5, 2) }));
            },
            male(c, w, h, t, s) {
                foto(s, c, w, h, 1.1, 0, 0, 0.6);
                const mx = w / 2, my = h * 0.42, m = Math.max(w, h) * 0.62;
                const g = c.createRadialGradient(mx, my, 0, mx, my, m);
                g.addColorStop(0, 'rgba(0,0,0,.95)'); g.addColorStop(0.09, 'rgba(0,0,0,.9)'); g.addColorStop(0.14, 'rgba(0,255,204,.35)');
                g.addColorStop(0.4, 'rgba(110,60,220,.18)'); g.addColorStop(1, 'rgba(0,0,0,0)');
                c.fillStyle = g; c.fillRect(0, 0, w, h);
                for (const n of s.teile) {
                    const d = ((n.d - t * 0.018) % 1 + 1) % 1, r = 0.1 * m + d * m;
                    const winkel = n.arm * TAU / 4 + n.streu + d * 4.2 - t * 0.16;
                    const a = Math.min(1, d * 5) * (1 - d) * 1.3;
                    punkt(c, mx + Math.cos(winkel) * r, my + Math.sin(winkel) * r * 0.8, n.r, (n.arm % 2 ? 'rgba(0,255,204,' : 'rgba(180,130,255,') + a + ')');
                }
            }
        }
    };

    // Zwei Zeichenflächen: eine hinter dem Terminal (über der Abdunklung), eine statt des Bildes oben.
    const hinten = document.createElement('canvas');
    hinten.className = 'top-level';
    hinten.setAttribute('aria-hidden', 'true');
    hinten.style.cssText = 'display:none; position:fixed; inset:0; width:100%; height:100%; z-index:1; pointer-events:none;';
    abdunkeln.after(hinten);
    const oben = document.createElement('canvas');
    oben.className = 'banner-bild';
    oben.setAttribute('aria-hidden', 'true');
    oben.style.display = 'none';
    banner.after(oben);

    // Bauteile für "Patina" wie im alten Terminal: Bildfeld, Halterung, Ecken, Zahnrad, Titel.
    // Ohne Patina sind sie unsichtbar bzw. ohne Wirkung (patina.css).
    function huelle(art, klasse, teile) {
        const h = document.createElement(art);
        h.className = klasse;
        teile[0].before(h);
        h.append(...teile);
    }
    huelle('div', 'bildfeld', [banner, oben]);
    const leiste = document.querySelector('.portal-container nav'); // das Spiel setzt sie mal auf flex, mal auf block
    if (leiste) huelle('div', 'knopfreihe', [...leiste.childNodes]);
    const netzwerk = document.getElementById('netzwerk-nav-btn');
    if (netzwerk) huelle('span', 'halterung', [netzwerk]);
    const rahmen = document.querySelector('.portal-container');
    if (rahmen) ['lo', 'ro', 'lu', 'ru'].forEach(e => rahmen.insertAdjacentHTML('beforeend', '<span class="ecke ' + e + '"></span>'));
    const zahnrad = document.querySelector('header [onclick*="openEinstellungenUeberIcon"]');
    if (zahnrad) {
        zahnrad.classList.add('zahn');
        zahnrad.innerHTML = '<span class="zahn-neu">' + zahnrad.textContent.trim() + '</span><span class="zahn-alt"><svg viewBox="0 0 32 32" fill="currentColor"><rect x="13.2" y="1.5" width="5.6" height="7" rx="1" transform="rotate(0 16 16)"/><rect x="13.2" y="1.5" width="5.6" height="7" rx="1" transform="rotate(45 16 16)"/><rect x="13.2" y="1.5" width="5.6" height="7" rx="1" transform="rotate(90 16 16)"/><rect x="13.2" y="1.5" width="5.6" height="7" rx="1" transform="rotate(135 16 16)"/><rect x="13.2" y="1.5" width="5.6" height="7" rx="1" transform="rotate(180 16 16)"/><rect x="13.2" y="1.5" width="5.6" height="7" rx="1" transform="rotate(225 16 16)"/><rect x="13.2" y="1.5" width="5.6" height="7" rx="1" transform="rotate(270 16 16)"/><rect x="13.2" y="1.5" width="5.6" height="7" rx="1" transform="rotate(315 16 16)"/><path fill-rule="evenodd" d="M16 5.500a10.500 10.500 0 1 1 0 21a10.500 10.500 0 1 1 0 -21Z M16 11.500a4.500 4.500 0 1 0 0 9a4.500 4.500 0 1 0 0 -9Z"/></svg></span>';
    }
    const titel = document.querySelector('header h1');
    if (titel && titel.textContent.trim() === 'Dück & Flux Zeitreise-Agentur') titel.innerHTML = 'Dück &amp; Flux Zeit<i class="zuckt">r</i>eise-Agent<i>u</i>r';

    const flaechen = [{ el: hinten, an: () => wahl.hinten }, { el: oben, an: () => wahl.oben }];
    let laeuft = 0, zuletzt = 0, start = 0;

    function male(jetzt) {
        laeuft = requestAnimationFrame(male);
        if (jetzt - zuletzt < 32) return; // 30 Bilder je Sekunde reichen und sparen Akku
        const dt = Math.min(0.05, (jetzt - zuletzt) / 1000);
        zuletzt = jetzt;
        const flug = document.getElementById('minigame-canvas'); // im Flug steht alles still
        if (flug && flug.offsetParent) return;
        const szene = SZENEN[wahl.art], t = (jetzt - start) / 1000;
        for (const f of flaechen) {
            if (!f.an()) continue;
            // Während der Kamera-Mission ist die Abdunklung weg, dann auch dieser Hintergrund.
            if (f.el === hinten) hinten.style.visibility = abdunkeln.style.display === 'none' ? 'hidden' : '';
            const w = f.el.clientWidth, h = f.el.clientHeight;
            if (!w || !h) continue;
            // Volle Schärfe, bei sehr großen Bildschirmen begrenzt, damit der Speicher reicht.
            const p = Math.min(2, window.devicePixelRatio || 1, Math.sqrt(3e6 / (w * h)));
            const groesse = w + 'x' + h;
            if (f.groesse !== groesse) {
                f.groesse = groesse;
                f.el.width = Math.round(w * p); f.el.height = Math.round(h * p);
                if (!f.stand) { f.stand = {}; szene.neu(f.stand, w, h); }
            }
            const c = f.el.getContext('2d');
            c.setTransform(p, 0, 0, p, 0, 0);
            c.clearRect(0, 0, w, h);
            szene.male(c, w, h, t, f.stand, dt);
        }
    }

    function anwenden() {
        cancelAnimationFrame(laeuft);
        const bewegt = !!SZENEN[wahl.art];
        hinten.style.display = bewegt && wahl.hinten ? 'block' : 'none';
        oben.style.display = bewegt && wahl.oben ? '' : 'none';
        banner.style.display = bewegt && wahl.oben ? 'none' : '';
        flaechen.forEach((f) => { f.stand = null; f.groesse = ''; });
        if (!bewegt || (!wahl.hinten && !wahl.oben)) return;
        start = zuletzt = performance.now();
        laeuft = requestAnimationFrame(male);
    }

    function merken() {
        try { localStorage.setItem(SPEICHER, JSON.stringify(wahl)); } catch (e) {}
    }

    // ---------- Das Auswahlfenster ----------
    let popup = null;

    function fuelle() {
        const knopf = (art, text) => '<button class="modell-btn" data-art="' + art + '" style="margin:6px 0;' +
            (wahl.art === art ? ' background:#0fc; color:#05070c; border-color:#0fc; font-weight:bold;' : '') + '">' + text + '</button>';
        const bewegt = wahl.art !== 'bild';
        const schalter = (ort, text) => '<button class="modell-btn" data-ort="' + ort + '" style="margin:6px 0; border-color:' + (wahl[ort] ? '#0f8' : '#f44') +
            '; color:' + (wahl[ort] ? '#0f8' : '#f44') + ';' + (bewegt ? '' : ' opacity:0.35;') + '"' + (bewegt ? '' : ' disabled') + '>' + text + ': ' + (wahl[ort] ? 'AN' : 'AUS') + '</button>';
        popup.firstElementChild.innerHTML = '<h3 style="margin:0 0 12px; color:#0fc;">HINTERGRUND</h3>'
            + knopf('bild', 'STANDARD (NUR BILD)') + knopf('galaxie', 'LEBENDE GALAXIE') + knopf('wirbel', 'WIRBEL')
            + '<div style="margin:14px 0 4px; font-family:monospace; font-size:0.8em; color:#aaa;">Wo soll es sich bewegen?</div>'
            + schalter('hinten', 'HINTERGRUND') + schalter('oben', 'OBERES BILD')
            + (window.patinaFrei && window.patinaFrei()
                ? '<div style="margin:14px 0 4px; font-family:monospace; font-size:0.8em; color:#aaa;">Design des Terminals</div>'
                    + [['neu', 'NEU'], ['patina', 'PATINA']].map(([wert, name]) => '<button class="modell-btn" data-design="' + wert + '" style="margin:6px 0;'
                        + ((design() ? 'patina' : 'neu') === wert ? ' background:#0fc; color:#05070c; border-color:#0fc; font-weight:bold;' : '') + '">' + name + '</button>').join('')
                : '')
            + '<button class="modell-btn" data-fertig style="margin:14px 0 0;">FERTIG</button>';
    }

    window.oeffneHintergrund = function () {
        if (!popup) {
            popup = document.createElement('div');
            popup.className = 'top-level';
            popup.id = 'hintergrund-popup';
            popup.style.cssText = 'display:none; position:fixed; inset:0; z-index:70000; background:rgba(0,0,0,0.45); align-items:flex-end; justify-content:center; padding:16px; box-sizing:border-box; font-family:Orbitron, monospace;';
            popup.innerHTML = '<div style="width:100%; max-width:340px; max-height:100%; overflow:auto; background:rgba(11,14,20,0.97); border:1px solid #0fc; border-radius:10px; box-shadow:0 0 25px rgba(0,255,204,0.35); padding:16px; text-align:center;"></div>';
            popup.addEventListener('click', (e) => {
                const b = e.target.closest('button');
                if (e.target === popup || (b && 'fertig' in b.dataset)) { window.schliesseHintergrund(); return; }
                if (!b) return;
                if (b.dataset.design) {
                    try { localStorage.setItem('design', b.dataset.design); } catch (err) {}
                    document.body.classList.toggle('patina', b.dataset.design === 'patina');
                } else if (b.dataset.art) {
                    // Wer vorher beides ausgeschaltet hatte, soll beim Wählen auch etwas sehen.
                    if (!wahl.hinten && !wahl.oben) wahl.hinten = wahl.oben = true;
                    wahl.art = b.dataset.art;
                } else if (b.dataset.ort) wahl[b.dataset.ort] = !wahl[b.dataset.ort];
                merken();
                anwenden();
                fuelle();
            });
            document.body.appendChild(popup);
        }
        fuelle();
        popup.style.display = 'flex';
        if (window.pruefePatina) window.pruefePatina().then(neu => { if (neu) fuelle(); });
    };
    window.schliesseHintergrund = function () {
        if (popup) popup.style.display = 'none';
    };

    anwenden();
})();

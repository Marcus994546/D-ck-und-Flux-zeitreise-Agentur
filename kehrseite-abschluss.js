// Der Abschluss: Sobald der Abschlussbericht in der Akte liegt, hängt in Raum 0 eine Medaille. Antippen öffnet den
// Glückwunsch mit einer Urkunden-Karte zum Teilen oder Herunterladen. Wer so weit ist, schreibt im Subraum-Nexus gratis.
(function () {
    // Gilt auch für die Basis (base-app.js: Kosten am Holoprojektor).
    window.kehrseiteDurchgespielt = () => {
        const k = typeof gameState !== 'undefined' && gameState.kehrseite, t = window.KEHRSEITE;
        return !!(k && t && k.berichte >= t.berichte.length - 1);
    };

    const WUNSCH = ['Herzlichen Glückwunsch!', 'Du bist den ganzen Weg bis ans Ende gegangen.', 'Danke, dass du dabei warst.'];

    const stil = document.createElement('style');
    stil.textContent = `
        #kehrseite .ks-menue .ks-karte.ks-abschluss { border-color:#e8c860; box-shadow:0 0 22px rgba(232,200,96,0.45); background:linear-gradient(180deg, #17122c, #07060f); max-height:92%; text-align:center; }
        #kehrseite .ks-menue .ks-karte.ks-abschluss h4 { color:#ffe08a; letter-spacing:4px; text-shadow:0 0 12px rgba(255,224,138,0.7); }
        #kehrseite .ks-abschluss p { margin:0; line-height:1.6; }
        #kehrseite .ks-abschluss .ks-gross { font-family:Orbitron, monospace; font-size:14px; color:#fff3c8; }
        #kehrseite .ks-abschluss canvas { display:block; width:100%; height:auto; border-radius:6px; box-shadow:0 0 18px rgba(232,200,96,0.35); }
        #kehrseite .ks-abschluss .ks-gruss { padding-top:8px; border-top:1px solid rgba(232,200,96,0.35); color:#fff3c8; }
        #kehrseite .ks-abschluss .ks-status { font-size:11px; color:#8fe8dc; }
        #kehrseite .ks-abschluss .ks-status:empty { display:none; }
    `;
    document.head.appendChild(stil);

    // ---------- Die Karte ----------
    function zufallsfolge(saat) { return () => (saat = (saat * 16807) % 2147483647) / 2147483647; }
    function goldverlauf(ctx, y1, y2) {
        const g = ctx.createLinearGradient(0, y1, 0, y2);
        g.addColorStop(0, '#fff6cf'); g.addColorStop(0.45, '#f0c95a'); g.addColorStop(0.55, '#b98a24'); g.addColorStop(1, '#ffe39a');
        return g;
    }
    function stern(ctx, x, y, aussen, innen, zacken) {
        ctx.beginPath();
        for (let i = 0; i < zacken * 2; i++) {
            const r = i % 2 ? innen : aussen, w = -Math.PI / 2 + i * Math.PI / zacken;
            ctx[i ? 'lineTo' : 'moveTo'](x + Math.cos(w) * r, y + Math.sin(w) * r);
        }
        ctx.closePath();
    }
    function zeilen(ctx, satz, breite) {
        const fertig = [];
        let zeile = '';
        satz.split(' ').forEach(wort => {
            const probe = zeile ? zeile + ' ' + wort : wort;
            if (zeile && ctx.measureText(probe).width > breite) { fertig.push(zeile); zeile = wort; } else zeile = probe;
        });
        return zeile ? fertig.concat(zeile) : fertig;
    }
    function passend(ctx, satz, x, y, breite, groesse, schrift) { // lange Namen werden kleiner statt abgeschnitten
        let g = groesse;
        do { ctx.font = '700 ' + g + 'px ' + schrift; g -= 2; } while (ctx.measureText(satz).width > breite && g > 20);
        ctx.fillText(satz, x, y);
    }

    function male(daten) {
        const c = document.createElement('canvas');
        c.width = 1080;
        c.height = 1350;
        const ctx = c.getContext('2d'), rnd = zufallsfolge(317), titel = 'Orbitron, sans-serif', serif = 'Georgia, "Times New Roman", serif';

        const grund = ctx.createRadialGradient(540, 430, 40, 540, 600, 900);
        grund.addColorStop(0, '#2b2152'); grund.addColorStop(0.5, '#110d28'); grund.addColorStop(1, '#030208');
        ctx.fillStyle = grund;
        ctx.fillRect(0, 0, 1080, 1350);
        for (let i = 0; i < 260; i++) {
            ctx.globalAlpha = 0.2 + rnd() * 0.7;
            ctx.fillStyle = rnd() < 0.3 ? '#ffe08a' : '#cfe8ff';
            ctx.beginPath(); ctx.arc(rnd() * 1080, rnd() * 1350, 0.6 + rnd() * 1.8, 0, 7); ctx.fill();
        }
        ctx.globalAlpha = 1;

        // Strahlenkranz hinter der Medaille
        ctx.save();
        ctx.translate(540, 455);
        for (let i = 0; i < 36; i++) {
            ctx.rotate(Math.PI / 18);
            const strahl = ctx.createLinearGradient(0, 0, 0, -430);
            strahl.addColorStop(0, 'rgba(255,214,110,0.30)'); strahl.addColorStop(1, 'rgba(255,214,110,0)');
            ctx.fillStyle = strahl;
            ctx.beginPath(); ctx.moveTo(-4, 0); ctx.lineTo(-22, -430); ctx.lineTo(22, -430); ctx.lineTo(4, 0); ctx.fill();
        }
        ctx.restore();

        // Doppelter Goldrahmen mit verzierten Ecken
        ctx.strokeStyle = goldverlauf(ctx, 30, 1320);
        ctx.shadowColor = 'rgba(255,214,110,0.7)'; ctx.shadowBlur = 24;
        ctx.lineWidth = 9; ctx.strokeRect(30, 30, 1020, 1290);
        ctx.shadowBlur = 0;
        ctx.lineWidth = 2; ctx.strokeRect(52, 52, 976, 1246);
        [[52, 52, 1, 1], [1028, 52, -1, 1], [52, 1298, 1, -1], [1028, 1298, -1, -1]].forEach(([x, y, a, b]) => {
            ctx.save(); ctx.translate(x, y); ctx.scale(a, b);
            ctx.lineWidth = 3;
            ctx.beginPath(); ctx.moveTo(0, 110); ctx.quadraticCurveTo(16, 16, 110, 0); ctx.stroke();
            ctx.beginPath(); ctx.moveTo(0, 70); ctx.quadraticCurveTo(10, 10, 70, 0); ctx.stroke();
            ctx.fillStyle = '#f0c95a'; stern(ctx, 34, 34, 15, 5, 4); ctx.fill();
            ctx.restore();
        });

        ctx.textAlign = 'center';
        ctx.fillStyle = goldverlauf(ctx, 100, 150);
        ctx.font = '700 44px ' + titel;
        ctx.fillText('DÜCK & FLUX', 540, 138);
        ctx.fillStyle = '#c9b98a';
        ctx.font = '400 24px ' + titel;
        ctx.fillText('Z E I T R E I S E - A G E N T U R', 540, 182);

        // Ordensband
        [[-1, '#7a1f3a'], [1, '#1f3f7a']].forEach(([seite, farbe]) => {
            ctx.save(); ctx.translate(540, 0);
            ctx.fillStyle = farbe;
            ctx.beginPath(); ctx.moveTo(seite * 125, 220); ctx.lineTo(seite * 52, 220); ctx.lineTo(0, 390); ctx.lineTo(seite * 74, 410); ctx.closePath(); ctx.fill();
            ctx.strokeStyle = '#f0c95a'; ctx.lineWidth = 4;
            ctx.beginPath(); ctx.moveTo(seite * 88, 220); ctx.lineTo(seite * 36, 398); ctx.stroke();
            ctx.restore();
        });

        // Lorbeerkranz
        ctx.fillStyle = goldverlauf(ctx, 320, 650);
        [-1, 1].forEach(seite => {
            for (let i = 0; i < 13; i++) {
                const w = Math.PI / 2 + seite * (0.22 + i * 0.185);
                [[196, 0.5], [164, -0.5]].forEach(([r, dreh]) => {
                    ctx.save();
                    ctx.translate(540 + Math.cos(w) * r, 462 + Math.sin(w) * r);
                    ctx.rotate(w + seite * (Math.PI / 2 + dreh));
                    ctx.beginPath(); ctx.ellipse(0, 0, 25 - i * 0.8, 10 - i * 0.35, 0, 0, 7); ctx.fill();
                    ctx.restore();
                });
            }
        });

        // Medaille
        ctx.shadowColor = 'rgba(255,214,110,0.9)'; ctx.shadowBlur = 45;
        ctx.fillStyle = goldverlauf(ctx, 340, 590);
        stern(ctx, 540, 462, 138, 126, 32); ctx.fill();
        ctx.shadowBlur = 0;
        ctx.fillStyle = '#8c6414'; ctx.beginPath(); ctx.arc(540, 462, 108, 0, 7); ctx.fill();
        ctx.fillStyle = goldverlauf(ctx, 362, 562); ctx.beginPath(); ctx.arc(540, 462, 98, 0, 7); ctx.fill();
        ctx.fillStyle = '#7a5410'; stern(ctx, 540, 466, 74, 31, 5); ctx.fill();
        ctx.fillStyle = '#fff6cf'; stern(ctx, 540, 461, 68, 28, 5); ctx.fill();

        ctx.shadowColor = 'rgba(255,214,110,0.8)'; ctx.shadowBlur = 28;
        ctx.fillStyle = goldverlauf(ctx, 660, 740);
        passend(ctx, 'DURCHGESPIELT', 540, 738, 900, 86, titel);
        ctx.shadowBlur = 0;
        ctx.fillStyle = '#ffffff';
        passend(ctx, daten.name, 540, 822, 860, 56, titel);
        ctx.strokeStyle = 'rgba(240,201,90,0.7)'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(280, 852); ctx.lineTo(515, 852); ctx.moveTo(565, 852); ctx.lineTo(800, 852); ctx.stroke();
        ctx.fillStyle = '#f0c95a'; stern(ctx, 540, 852, 13, 5, 4); ctx.fill();

        // Der Wunsch des Entwicklers
        ctx.fillStyle = '#f4ecd6';
        ctx.font = 'italic 36px ' + serif;
        let y = 908;
        WUNSCH.forEach(satz => zeilen(ctx, satz, 860).forEach(z => { ctx.fillText(z, 540, y); y += 48; }));
        ctx.fillStyle = '#f0c95a';
        ctx.font = 'italic 32px ' + serif;
        ctx.fillText('– dein Entwickler', 540, y + 8);

        daten.zahlen.forEach(([zahl, wort], i) => {
            const x = 130 + i * 280;
            ctx.fillStyle = 'rgba(240,201,90,0.09)'; ctx.fillRect(x, 1098, 260, 108);
            ctx.strokeStyle = 'rgba(240,201,90,0.6)'; ctx.lineWidth = 2; ctx.strokeRect(x, 1098, 260, 108);
            ctx.fillStyle = '#ffe08a'; passend(ctx, zahl, x + 130, 1152, 232, 42, titel);
            ctx.fillStyle = '#c9b98a'; ctx.font = '400 19px ' + titel; ctx.fillText(wort, x + 130, 1188);
        });

        ctx.fillStyle = '#c9b98a';
        ctx.font = '400 23px sans-serif';
        ctx.fillText('marcus994546.github.io/D-ck-und-Flux-zeitreise-Agentur', 540, 1262);
        return c;
    }

    window.baueAbschluss = K => {
        const erreicht = () => window.kehrseiteDurchgespielt();

        // Einmal ins Protokoll der Agentur, sobald die Medaille auftaucht (nochmal: Testknopf im Admin-Menü).
        function protokolliere(nochmal) {
            if (typeof window.logEreignis !== 'function' || (K.stand().imProtokoll && !nochmal)) return;
            K.stand().imProtokoll = true;
            K.sichern();
            window.logEreignis('★ DURCHGESPIELT: Der Abschlussbericht liegt in der Akte. Du hast alles geschafft – in Raum 0 hängt deine Medaille.');
        }

        // Die Medaille an der Wand, links neben der Tür
        function bild() {
            if (!erreicht()) return '';
            protokolliere();
            return '<g class="ks-medaille"><g transform="translate(112 74)">'
                + '<circle cy="6" r="26" fill="#ffe08a" opacity="0.14"><animate attributeName="opacity" values="0.08;0.24;0.08" dur="2.8s" repeatCount="indefinite"/></circle>'
                + '<path d="M-11 -22h9l5 22-8 3z" fill="#7a1f3a"/><path d="M11 -22h-9l-5 22 8 3z" fill="#1f3f7a"/><path d="M-12 -22h24" stroke="#f0c95a" stroke-width="2"/>'
                + '<circle cy="9" r="13" fill="#f0c95a" stroke="#fff3c0" stroke-width="1"/><circle cy="9" r="9.5" fill="#d8a936" stroke="#8c6414" stroke-width="1"/>'
                + '<path d="M0 2l2 4.6 5 .5-3.8 3.3 1.1 4.9L0 12.7l-4.3 2.6 1.1-4.9L-7 7.1l5-.5z" fill="#fff6cf"/>'
                + '<path d="M9 -3v8M5 1h8" stroke="#fff" stroke-width="1" opacity="0"><animate attributeName="opacity" values="0;0;1;0" keyTimes="0;0.8;0.9;1" dur="3.4s" repeatCount="indefinite"/></path>'
                + '</g><path d="M90 46h44v56h-44z" fill="transparent"/></g>';
        }

        // Unten auf der Karte: von wann bis wann man dabei war. Der Beginn ist der Tag, an dem das Konto angelegt wurde.
        function zeiten() {
            const meta = window.auth && window.auth.currentUser && window.auth.currentUser.metadata;
            const ende = new Date(K.stand().abschlussTag || Date.now());
            // Beim Admin zählt der erste Commit (Dienstag, 14.04.2026, 21:21 Uhr): Da fing das Spiel richtig an, lange vor dem Konto.
            const anfang = window.istAdminKonto && window.istAdminKonto() ? new Date(2026, 3, 14, 21, 21)
                : meta && meta.creationTime ? new Date(meta.creationTime) : null;
            const datum = d => d.toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric' });
            const tagNr = d => Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000;
            const tage = anfang ? Math.max(1, tagNr(ende) - tagNr(anfang) + 1) : 0;
            return [[anfang ? datum(anfang) : '–', 'BEGONNEN'], [tage ? tage.toLocaleString('de-DE') : '–', tage === 1 ? 'TAG DABEI' : 'TAGE DABEI'], [datum(ende), 'GESCHAFFT']];
        }

        let karte = null; // die fertige Karte, damit sie beim Neuzeichnen nicht flackert
        async function zeichne() {
            try { await Promise.all([document.fonts.load('700 60px Orbitron'), document.fonts.load('400 24px Orbitron')]); } catch (e) { /* dann die Ersatzschrift */ }
            return male({
                name: String(window.agentName || (typeof currentAgentName !== 'undefined' && currentAgentName) || 'Agent').toUpperCase(),
                zahlen: zeiten()
            });
        }
        function alsDatei(tun) { karte.toBlob(blob => blob && tun(blob), 'image/png'); }

        function fuellen(box) {
            box.classList.add('ks-abschluss');
            const platz = document.createElement('div'), status = K.el('p', 'ks-status', '');
            const teilen = K.knopf('📤 KARTE TEILEN', 'warm', () => alsDatei(async blob => {
                const datei = new File([blob], 'durchgespielt.png', { type: 'image/png' });
                if (!navigator.share || !navigator.canShare || !navigator.canShare({ files: [datei] })) {
                    status.textContent = 'Teilen geht auf diesem Gerät nicht. Du kannst die Karte herunterladen.';
                    return;
                }
                try { await navigator.share({ files: [datei], title: 'Durchgespielt', text: 'Ich habe die Dück & Flux Zeitreise-Agentur durchgespielt!' }); }
                catch (e) { /* abgebrochen */ }
            }));
            const laden = K.knopf('⬇ KARTE HERUNTERLADEN', '', () => alsDatei(blob => {
                const url = URL.createObjectURL(blob), a = document.createElement('a');
                a.href = url;
                a.download = 'durchgespielt.png';
                a.click();
                setTimeout(() => URL.revokeObjectURL(url), 5000);
                status.textContent = 'Karte gespeichert.';
            }));
            teilen.disabled = laden.disabled = !karte;
            if (karte) platz.appendChild(karte);
            else {
                platz.appendChild(K.el('p', 'ks-status', 'Deine Karte wird gezeichnet …'));
                zeichne().then(c => {
                    karte = c;
                    if (!platz.isConnected) return K.neu();
                    platz.textContent = '';
                    platz.appendChild(c);
                    teilen.disabled = laden.disabled = false;
                }).catch(e => { console.error('Abschluss-Karte', e); platz.textContent = 'Die Karte ließ sich nicht zeichnen.'; });
            }
            box.append(
                K.el('p', 'ks-gross', 'Du hast dieses Spiel erfolgreich durchgespielt!'),
                K.el('p', '', 'Du hast alles geschafft: Jeder Raum steht, die Akte ist vollständig. Die Anlage läuft jetzt auch ohne dich perfekt.'),
                platz, teilen, laden, status,
                K.el('p', 'ks-gruss', 'Ab jetzt kannst du mir jederzeit gratis über den Subraum-Nexus in deiner Basis schreiben.'),
                K.el('p', 'ks-gruss', 'Ich wünsche dir noch viel Erfolg!'));
        }

        function oeffnen() {
            karte = null; // der Name kann sich geändert haben
            if (!K.stand().abschlussTag) { // schon vorher durchgespielt: ab heute festgehalten
                K.stand().abschlussTag = Date.now();
                K.sichern();
            }
            [523, 659, 784, 1047].forEach((f, n) => setTimeout(() => K.ton(f, n === 3 ? 0.35 : 0.12), n * 140));
            K.surren([40, 60, 40, 60, 120]);
            K.holo('GLÜCKWUNSCH', fuellen);
        }
        return { erreicht, bild, oeffnen, protokolliere };
    };
})();

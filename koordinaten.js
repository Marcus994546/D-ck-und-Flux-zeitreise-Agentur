// Easter Egg: Wer irgendwelche Koordinaten in die Befehlszeile tippt, bekommt erst ein paar Systemzeilen
// und dann eine Antwort. Bei jedem Versuch kommt die nächste, nach der letzten wieder die erste. Ohne Ton.
(function () {
    const ANTWORTEN = [
        'Dort steht schon ein Agent. Er sagt, du sollst nicht so neugierig sein.',
        '⚠ SPERRSEKTOR. Dieser Ort ist laut Aktenlage nicht vorhanden. Bitte gehen Sie nicht nachsehen.',
        'Zielort geprüft. Du warst schon da. Du hast dir nur noch nicht Bescheid gesagt.',
        'ABBRUCH: Dort steht bereits das mobile Klo der Agentur. Es ist besetzt. Seit 1987.',
        'Sprung verweigert. Der Chef sagt, die Zeitmaschine ist nicht für Privatausflüge.',
        'Da ist nichts. Und das Nichts möchte nicht gestört werden.'
    ];
    const SPEICHER = 'flux_koordinaten_n';

    // Eine Angabe: Grad (auch mit Komma), wahlweise mit Minuten und Sekunden
    const WERT = String.raw`(-?\d{1,3}(?:[.,]\d+)?)(?:\s*°(?:\s*(\d{1,2}(?:[.,]\d+)?)\s*'(?:\s*(\d{1,2}(?:[.,]\d+)?)\s*")?)?)?`;
    const RICHTUNG = '([neosw])';
    const LOSE = String.raw`\s*[,;/|]?\s*`;              // mit Buchstaben darf alles zusammenkleben
    const FEST = String.raw`(?:\s*[,;/|]\s*|\s+)`;       // ohne Buchstaben muss etwas dazwischenstehen
    const muster = s => new RegExp('^' + s + '$');
    const VORNE = muster(RICHTUNG + String.raw`\s*:?\s*` + WERT + LOSE + RICHTUNG + String.raw`\s*:?\s*` + WERT);
    const HINTEN = muster(WERT + String.raw`\s*` + RICHTUNG + LOSE + WERT + String.raw`\s*` + RICHTUNG);
    const OHNE = muster(WERT + FEST + WERT);
    const EINE_VORNE = muster(RICHTUNG + String.raw`\s*:?\s*` + WERT);
    const EINE_HINTEN = muster(WERT + String.raw`\s*` + RICHTUNG);

    const zahl = t => Number((t || '0').replace(',', '.'));
    // Hat die Angabe Nachkommastellen oder ein Gradzeichen? Sonst wäre "5,7" schon eine Koordinate.
    const genau = (grad, roh) => /[.,]/.test(grad) || roh.includes('°');
    const istBreite = r => r === 'n' || r === 's';

    function angabe(grad, min, sek, richtung) {
        const minuten = zahl(min), sekunden = zahl(sek), g = zahl(grad);
        if (minuten >= 60 || sekunden >= 60) return null;
        const betrag = Math.abs(g) + minuten / 60 + sekunden / 3600;
        const minus = grad.startsWith('-') || richtung === 's' || richtung === 'w';
        return { wert: minus ? -betrag : betrag, richtung };
    }

    const rund = w => String(Math.round(Math.abs(w) * 100000) / 100000);
    const alsBreite = w => rund(w) + '° ' + (w < 0 ? 'S' : 'N');
    const alsLaenge = w => rund(w) + '° ' + (w < 0 ? 'W' : 'O');

    // Gibt die Koordinaten in einheitlicher Schreibweise zurück, sonst null.
    function lies(eingabe) {
        const t = String(eingabe).toLowerCase().replace(/[′’‘´`]/g, "'").replace(/''|[″“”]/g, '"').replace(/º/g, '°').trim();
        let m, a, b;
        if ((m = t.match(VORNE))) { a = angabe(m[2], m[3], m[4], m[1]); b = angabe(m[6], m[7], m[8], m[5]); }
        else if ((m = t.match(HINTEN))) { a = angabe(m[1], m[2], m[3], m[4]); b = angabe(m[5], m[6], m[7], m[8]); }
        else if ((m = t.match(OHNE)) && genau(m[1], t) && genau(m[4], t)) { a = angabe(m[1], m[2], m[3]); b = angabe(m[4], m[5], m[6]); }
        else {
            if ((m = t.match(EINE_VORNE))) a = genau(m[2], t) && angabe(m[2], m[3], m[4], m[1]);
            else if ((m = t.match(EINE_HINTEN))) a = genau(m[1], t) && angabe(m[1], m[2], m[3], m[4]);
            if (!a) return null;
            const breite = istBreite(a.richtung);
            return Math.abs(a.wert) > (breite ? 90 : 180) ? null : (breite ? alsBreite : alsLaenge)(a.wert);
        }
        if (!a || !b) return null;
        if (a.richtung) { // mit Buchstaben: eine Breite und eine Länge, die Reihenfolge ist egal
            if (istBreite(a.richtung) === istBreite(b.richtung)) return null;
            if (!istBreite(a.richtung)) [a, b] = [b, a];
        }
        if (Math.abs(a.wert) > 90 || Math.abs(b.wert) > 180) return null;
        return alsBreite(a.wert) + ', ' + alsLaenge(b.wert);
    }

    const warte = ms => new Promise(r => setTimeout(r, ms));

    async function zeige(ort, anzeige) {
        let n = 0;
        try { n = Number(localStorage.getItem(SPEICHER)) || 0; localStorage.setItem(SPEICHER, String((n + 1) % ANTWORTEN.length)); } catch (e) { /* dann eben immer die erste */ }
        const feld = document.createElement('div');
        feld.id = 'koordinaten';
        feld.style.cssText = 'color:#0f8; font-family:monospace; text-align:left; padding:16px 12px; font-size:0.8em; line-height:1.8; white-space:pre-wrap; overflow-wrap:anywhere;';
        anzeige.innerHTML = '';
        anzeige.appendChild(feld);
        // Zurück oder ein neuer Befehl: Das Feld ist weg, dann hört die Ausgabe auf.
        const zeile = (text, farbe) => {
            const z = document.createElement('div');
            z.textContent = text;
            if (farbe) z.style.color = farbe;
            feld.appendChild(z);
            return z;
        };
        const schritte = [
            '> KOORDINATEN EMPFANGEN\n  ' + ort,
            '> starte Sprungrechner ....... OK',
            '> lade Zeitlinie ............. OK'
        ];
        const PAUSE = 2000; // zwischen zwei Zeilen
        for (const s of schritte) { zeile(s); await warte(PAUSE); if (!feld.isConnected) return; }
        const scan = zeile('');
        for (let i = 0; i <= 8; i++) {
            scan.textContent = '> scanne Zielsektor  ' + '█'.repeat(i) + '░'.repeat(10 - i) + '  ' + i * 10 + ' %';
            await warte(130);
            if (!feld.isConnected) return;
        }
        for (const [s, farbe] of [['> prüfe Paradoxon-Risiko ..... 0,4 %'], ['> WARNUNG: Signatur am Zielort erkannt', '#ffcc00'], ['> entschlüssele Antwort ......']]) {
            await warte(PAUSE);
            if (!feld.isConnected) return;
            zeile(s, farbe).scrollIntoView({ block: 'nearest' });
        }
        await warte(PAUSE);
        if (!feld.isConnected) return;
        const antwort = zeile(ANTWORTEN[n % ANTWORTEN.length], '#fff');
        antwort.style.cssText += 'margin-top:14px; border:1px solid #0f8; border-radius:6px; padding:12px; font-size:1.15em; line-height:1.5; box-shadow:0 0 10px rgba(0,255,136,0.3);';
        antwort.scrollIntoView({ block: 'nearest' });
    }

    window.koordinatenBefehl = (eingabe, anzeige) => {
        const ort = lies(eingabe);
        if (!ort) return false;
        const feld = document.getElementById('terminal-input-field');
        if (feld) feld.blur(); // Handy-Tastatur zu, damit man die Zeilen sieht
        zeige(ort, anzeige);
        return true;
    };
    window.koordinatenLesen = lies;
})();

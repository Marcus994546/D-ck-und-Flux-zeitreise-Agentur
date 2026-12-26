// Push-Benachrichtigungen: meldet dieses Gerät an. Wird als Modul NACH dem Firebase-Start der
// jeweiligen Seite geladen. Abschalten geht über die Systemeinstellungen des Geräts.
import { getApps, getApp } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-app.js";
import { getFirestore, doc, getDoc, updateDoc, deleteField } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";
import { getAuth, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js";
import { getMessaging, getToken } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-messaging.js";

const VAPID_KEY = "BMxONEMvaFADMc11gHjYAk_jVtgj38WFOCNR0sgDdUEh2nwA7E-yUzmjw9HsxxvkTCDeXO4uoVACOHPz6jN5q7E";
const GERAETE_SCHLUESSEL = 'flux_push_token';
const kennung = (user) => (user.email || '').split('@')[0].toLowerCase().replace(/[^a-z0-9_\-]/g, '_');

// Aus der Android-App gestartet? Das steht nur beim allerersten Seitenaufruf im Verweis.
try { if (String(document.referrer).startsWith('android-app://')) sessionStorage.setItem('flux_aus_app', '1'); } catch (e) {}

// Kurze Angaben zur Fehlersuche: welcher Browser führt das Spiel aus, und läuft es als App?
const technik = () => {
    const ua = String(navigator.userAgent);
    const browser = (ua.match(/(SamsungBrowser|EdgA|OPR|Firefox|Chrome|CriOS|Version)\/(\d+)/) || []).slice(1).join(' ') || 'unbekannt';
    const alsApp = window.matchMedia && ['standalone', 'fullscreen'].some(a => window.matchMedia('(display-mode: ' + a + ')').matches);
    let ausApp = false;
    try { ausApp = sessionStorage.getItem('flux_aus_app') === '1'; } catch (e) {}
    return 'Technik: ' + Notification.permission + ' · ' + browser + ' · Anzeige ' + (alsApp ? 'App' : 'Browser') + ' · Start aus App: ' + (ausApp ? 'ja' : 'nein');
};

// Statuszeile unten im Netzwerk (Element "push-status"): sagt, ob dieses Gerät angemeldet ist.
const zeigeZeile = (text, farbe, antippen) => {
    const zeile = document.getElementById('push-status');
    if (!zeile) return;
    zeile.style.whiteSpace = 'pre-line';
    zeile.textContent = text;
    zeile.style.color = farbe;
    zeile.style.cursor = antippen ? 'pointer' : 'default';
    zeile.onclick = antippen || null;
};

if (getApps().length && 'Notification' in window && 'serviceWorker' in navigator) {
    const app = getApp();
    const db = getFirestore(app);
    const auth = getAuth(app);
    let angemeldet = false, fehler = '', laeuft = null, frage = null;

    const zeigeStatus = () => {
        if (Notification.permission === 'denied') {
            const hilfe = /iPhone|iPad|iPod/.test(navigator.userAgent)
                ? 'Einschalten: iPhone-Einstellungen → Mitteilungen → Dück & Flux.'
                : 'Android-Einstellungen → Apps → Dück & Flux → Benachrichtigungen einschalten, dann die App über "Beenden erzwingen" neu starten. Dort schon an? Dann in Chrome → Einstellungen → Website-Einstellungen → Benachrichtigungen die Seite ' + location.hostname + ' erlauben.';
            // Antippen fragt erneut - in der App reicht der Browser die Frage an Android weiter.
            zeigeZeile('🔕 Benachrichtigungen sind blockiert. ' + hilfe + '\n\n' + technik(), '#f99', async () => {
                await Notification.requestPermission();
                if (Notification.permission === 'granted') anmelden(); else zeigeStatus();
            });
        } else if (Notification.permission === 'default') {
            zeigeZeile('🔕 Benachrichtigungen noch nicht erlaubt. Hier antippen.\n\n' + technik(), '#ffcc00', () => window.registriereFuerPushBenachrichtigungen(true));
        } else if (angemeldet) {
            zeigeZeile('🔔 Benachrichtigungen aktiv auf diesem Gerät.', '#0f8');
        } else if (fehler) {
            zeigeZeile('⚠️ Anmeldung für Benachrichtigungen fehlgeschlagen: ' + fehler, '#f99', () => anmelden());
        } else {
            zeigeZeile('Benachrichtigungen: Gerät wird angemeldet …', '#aaa');
        }
    };
    window.pushZeigeStatus = zeigeStatus;

    const anmeldenEinmal = async () => {
        const user = auth.currentUser;
        if (!user) return false;
        try {
            // getToken braucht die Registrierung unseres sw.js. Ohne sie sucht Firebase eine
            // Datei im Wurzelverzeichnis der Domain, die es auf GitHub Pages nicht gibt.
            await navigator.serviceWorker.register('sw.js');
            const registrierung = await navigator.serviceWorker.ready;
            const token = await getToken(getMessaging(app), { vapidKey: VAPID_KEY, serviceWorkerRegistration: registrierung });
            if (!token) return false;
            await updateDoc(doc(db, 'agenten', kennung(user)), { fcmToken: token });
            localStorage.setItem(GERAETE_SCHLUESSEL, token);
            angemeldet = true; fehler = '';
            return true;
        } catch (e) {
            console.error('Push-Anmeldung fehlgeschlagen:', e);
            fehler = String((e && (e.code || e.message)) || e);
            return false;
        }
    };
    const anmelden = () => {
        if (!laeuft) {
            fehler = '';
            laeuft = anmeldenEinmal().finally(() => { laeuft = null; zeigeStatus(); });
            zeigeStatus();
        }
        return laeuft;
    };

    // Fragt von sich aus höchstens einmal nach der Erlaubnis; "erneut" = der Spieler hat selbst getippt.
    window.registriereFuerPushBenachrichtigungen = async (erneut) => {
        const user = auth.currentUser;
        if (!user || Notification.permission === 'denied') return false;
        if (Notification.permission === 'default') {
            const gefragt = 'flux_push_gefragt2_' + kennung(user);
            if (!frage) {
                if (erneut !== true && localStorage.getItem(gefragt)) return false;
                localStorage.setItem(gefragt, 'true');
                // Muss der erste Wartepunkt sein, damit das Antippen noch als Auslöser zählt.
                frage = Notification.requestPermission().finally(() => { frage = null; });
            }
            const antwort = await frage;
            zeigeStatus();
            if (antwort !== 'granted') return false;
        }
        return anmelden();
    };

    // Beim Abmelden: dieses Gerät austragen, damit es keine Nachrichten dieses Kontos mehr bekommt.
    window.pushAbmelden = async () => {
        const user = auth.currentUser;
        const token = localStorage.getItem(GERAETE_SCHLUESSEL);
        if (!user || !token) return;
        const austragen = async () => {
            const ref = doc(db, 'agenten', kennung(user));
            const snap = await getDoc(ref);
            if (snap.exists() && snap.data().fcmToken === token) await updateDoc(ref, { fcmToken: deleteField() });
            localStorage.removeItem(GERAETE_SCHLUESSEL);
        };
        try {
            await Promise.race([austragen(), new Promise(r => setTimeout(r, 3000))]); // ohne Netz nicht hängen bleiben
        } catch (e) { console.error('Push-Abmeldung fehlgeschlagen:', e); }
    };

    // Zurück aus den Android-Einstellungen: Erlaubnis neu lesen und gleich anmelden.
    document.addEventListener('visibilitychange', () => {
        if (document.visibilityState !== 'visible' || !auth.currentUser) return;
        if (Notification.permission === 'granted' && !angemeldet) anmelden();
        else zeigeStatus();
    });

    onAuthStateChanged(auth, (user) => {
        if (!user) return;
        if (Notification.permission === 'granted') {
            anmelden(); // Gerätekennung bei jedem Start auffrischen
        } else if (Notification.permission === 'default' && document.body.hasAttribute('data-push-frage')) {
            // Im Komm-Link beim ersten Antippen fragen.
            document.addEventListener('click', () => window.registriereFuerPushBenachrichtigungen(), { once: true, capture: true });
        }
        zeigeStatus();
    });
} else {
    // iPhone/iPad erlauben Push nur, wenn die Seite vom Home-Bildschirm aus geöffnet wurde.
    const appleBrowser = /iPhone|iPad|iPod/.test(navigator.userAgent) && !navigator.standalone;
    window.pushZeigeStatus = () => zeigeZeile(appleBrowser
        ? '🔕 Auf dem iPhone gibt es Benachrichtigungen nur als Home-Bildschirm-App: in Safari auf "Teilen", dann "Zum Home-Bildschirm". Das Spiel über das neue Symbol öffnen und anmelden.'
        : '🔕 Benachrichtigungen sind auf diesem Gerät nicht verfügbar.', '#f99');
    window.pushZeigeStatus();
}

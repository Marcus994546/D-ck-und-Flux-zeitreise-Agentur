// Push-Benachrichtigungen: meldet dieses Gerät an. Wird als Modul NACH dem Firebase-Start der
// jeweiligen Seite geladen. An- und Abschalten: Schalter in den Einstellungen des Terminals (je Gerät).
import { getApps, getApp } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-app.js";
import { getFirestore, doc, getDoc, updateDoc, deleteField } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";
import { getAuth, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js";
import { getMessaging, getToken } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-messaging.js";

const VAPID_KEY = "BMxONEMvaFADMc11gHjYAk_jVtgj38WFOCNR0sgDdUEh2nwA7E-yUzmjw9HsxxvkTCDeXO4uoVACOHPz6jN5q7E";
const GERAETE_SCHLUESSEL = 'flux_push_token';
const AUS_SCHLUESSEL = 'flux_push_aus_'; // + Kennung: Spieler hat auf diesem Gerät abgeschaltet
const kennung = (user) => (user.email || '').split('@')[0].toLowerCase().replace(/[^a-z0-9_\-]/g, '_');

// Statuszeile unten im Netzwerk (Element "push-status"): sagt, ob dieses Gerät angemeldet ist.
const zeigeZeile = (text, farbe, antippen) => {
    const zeile = document.getElementById('push-status');
    if (!zeile) return;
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

    const istAus = () => !!auth.currentUser && localStorage.getItem(AUS_SCHLUESSEL + kennung(auth.currentUser)) === 'true';

    const zeigeStatus = () => {
        if (istAus()) {
            zeigeZeile('🔕 Benachrichtigungen sind ausgeschaltet. Hier antippen zum Einschalten.', '#aaa', () => window.pushSchalten(true));
        } else if (Notification.permission === 'denied') {
            // Chrome liest die Erlaubnis der App nur beim eigenen Start (android-browser-helper #646),
            // deshalb hilft nach dem Einschalten erst das Beenden von Chrome. Antippen bringt hier nichts.
            const hilfe = /iPhone|iPad|iPod/.test(navigator.userAgent)
                ? 'Einschalten: iPhone-Einstellungen → Mitteilungen → Dück & Flux.'
                : 'In den Android-Einstellungen für "Dück & Flux" erlauben, dann unter Apps → Chrome "Beenden erzwingen" und das Spiel neu öffnen.';
            zeigeZeile('🔕 Benachrichtigungen sind blockiert. ' + hilfe, '#f99');
        } else if (Notification.permission === 'default') {
            zeigeZeile('🔕 Benachrichtigungen noch nicht erlaubt. Hier antippen.', '#ffcc00', () => window.registriereFuerPushBenachrichtigungen(true));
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
        if (!user || istAus()) return false;
        try {
            // getToken braucht die Registrierung unseres sw.js. Ohne sie sucht Firebase eine
            // Datei im Wurzelverzeichnis der Domain, die es auf GitHub Pages nicht gibt.
            await navigator.serviceWorker.register('sw.js');
            const registrierung = await navigator.serviceWorker.ready;
            const token = await getToken(getMessaging(app), { vapidKey: VAPID_KEY, serviceWorkerRegistration: registrierung });
            if (!token || istAus()) return false; // währenddessen abgeschaltet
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
        if (istAus() && erneut !== true) return false;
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

    // Für den Schalter in den Einstellungen: an | aus | blockiert | erlaubnis | fehler
    window.pushZustand = () => {
        if (!auth.currentUser || istAus()) return 'aus';
        if (Notification.permission === 'denied') return 'blockiert';
        if (Notification.permission === 'default') return 'erlaubnis';
        return (fehler && !angemeldet) ? 'fehler' : 'an';
    };
    // Muss direkt aus dem Antippen heraus aufgerufen werden, sonst fragt das Gerät nicht nach der Erlaubnis.
    window.pushSchalten = async (an) => {
        const user = auth.currentUser;
        if (!user) return 'fehler';
        if (an) {
            localStorage.removeItem(AUS_SCHLUESSEL + kennung(user));
            fehler = '';
            await window.registriereFuerPushBenachrichtigungen(true);
            zeigeStatus();
            return window.pushZustand();
        }
        localStorage.setItem(AUS_SCHLUESSEL + kennung(user), 'true');
        angemeldet = false;
        await window.pushAbmelden();
        zeigeStatus();
        // Kennung noch da = der Server hat es nicht erfahren (kein Netz). Der nächste Start holt das nach.
        return localStorage.getItem(GERAETE_SCHLUESSEL) ? 'spaeter' : 'aus';
    };

    // Einzelne Arten: beim Konto gespeichert, damit der Server Abgeschaltetes gar nicht erst schickt.
    window.pushArtenLaden = async () => {
        const user = auth.currentUser;
        if (!user) return null;
        const snap = await getDoc(doc(db, 'agenten', kennung(user)));
        const daten = snap.exists() ? snap.data() : {};
        return { aus: daten.pushAus || {}, admin: daten.isAdmin === true };
    };
    window.pushArtSchalten = async (art, an) => {
        await updateDoc(doc(db, 'agenten', kennung(auth.currentUser)), { ['pushAus.' + art]: !an });
    };

    // Zurück aus den Android-Einstellungen: Erlaubnis neu lesen und gleich anmelden.
    document.addEventListener('visibilitychange', () => {
        if (document.visibilityState !== 'visible' || !auth.currentUser) return;
        if (Notification.permission === 'granted' && !angemeldet && !istAus()) anmelden();
        else zeigeStatus();
    });

    onAuthStateChanged(auth, (user) => {
        if (!user) return;
        if (istAus()) {
            window.pushAbmelden(); // falls das Austragen beim Abschalten nicht durchging
        } else if (Notification.permission === 'granted') {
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
    window.pushZustand = () => 'geht-nicht';
    window.pushSchalten = async () => 'geht-nicht';
}

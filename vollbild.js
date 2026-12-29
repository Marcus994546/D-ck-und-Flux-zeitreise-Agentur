// Die App aus dem Play Store (ab dem Vollbild-Paket: Startadresse mit ?app=voll) und die als Vollbild
// installierte Web-App sind von selbst im Vollbild. Schaltet die Seite dann noch selbst um, blendet
// Chrome nach jedem Seitenwechsel seinen Hinweis ein.
try { if (new URLSearchParams(location.search).get('app') === 'voll') sessionStorage.setItem('flux_vollbild_app', '1'); } catch (e) {}
function istVollbildApp() {
    try { if (sessionStorage.getItem('flux_vollbild_app')) return true; } catch (e) {}
    return window.matchMedia('(display-mode: fullscreen)').matches;
}
// Basis und Netzwerk: wie im Terminal schaltet jedes Antippen ins Vollbild (blendet die Leiste unten aus).
document.addEventListener('click', () => {
    if (istVollbildApp() || document.fullscreenElement || document.webkitFullscreenElement) return;
    const elem = document.documentElement;
    const an = elem.requestFullscreen || elem.webkitRequestFullscreen;
    if (!an) return; // z. B. iPhone: dort gibt es das nicht
    const versuch = an.call(elem);
    if (versuch) versuch.catch(() => {});
}, { capture: true });

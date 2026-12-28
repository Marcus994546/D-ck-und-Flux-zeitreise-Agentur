// Basis und Netzwerk: wie im Terminal schaltet jedes Antippen ins Vollbild (blendet die Leiste unten aus).
document.addEventListener('click', () => {
    if (document.fullscreenElement || document.webkitFullscreenElement) return;
    const elem = document.documentElement;
    const an = elem.requestFullscreen || elem.webkitRequestFullscreen;
    if (!an) return; // z. B. iPhone: dort gibt es das nicht
    const versuch = an.call(elem);
    if (versuch) versuch.catch(() => {});
}, { capture: true });

// Nur in der Web-Fassung: Offline-Betrieb und „Spiel installieren“
{
const $ = id => document.getElementById(id);
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
navigator.storage?.persist?.().catch(() => {});
const alsApp = matchMedia('(display-mode:standalone),(display-mode:fullscreen)').matches || navigator.standalone;
const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Mac/.test(navigator.platform) && navigator.maxTouchPoints > 1);
let frage = null, weg = false;
try { weg = localStorage.getItem('welten-fabrik-install') === '1'; } catch {}
const merke = () => { weg = true; try { localStorage.setItem('welten-fabrik-install', '1'); } catch {} male(); };
const male = () => { $('instband').hidden = alsApp || weg || !(frage || ios); $('instmenue').hidden = !!alsApp; };
const installiere = async () => {
  if (frage) { const f = frage; frage = null; f.prompt(); const { outcome } = await f.userChoice; if (outcome === 'accepted') merke(); else male(); return; }
  $('insttext').innerHTML = ios
    ? '<ol><li>Öffne diese Seite in <b>Safari</b>.</li><li>Tippe auf <b>Teilen</b> (das Quadrat mit dem Pfeil nach oben).</li><li>Wähle <b>Zum Home-Bildschirm</b>.</li></ol><p>Mach das am besten gleich am Anfang. Dein Fortschritt aus dem Browser wandert meist nicht in die App mit.</p>'
    : '<ol><li>Öffne diese Seite in <b>Chrome</b> oder <b>Edge</b>.</li><li>Öffne das Browser-Menü mit den drei Punkten.</li><li>Wähle <b>App installieren</b> oder <b>Zum Startbildschirm hinzufügen</b>.</li></ol><p>Ist das Spiel schon installiert, findest du es bei deinen Apps.</p>';
  $('dmenue').close(); $('dinst').showModal();
};
$('instja').onclick = installiere; $('instmenue').onclick = installiere; $('instnein').onclick = merke;
addEventListener('beforeinstallprompt', e => { e.preventDefault(); frage = e; male(); });
addEventListener('appinstalled', merke);
male();
}

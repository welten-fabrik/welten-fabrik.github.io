// Einzige Stelle, an der das Spiel Werbung anfordert.
// Für die App später window.WerbeAnbieter = { zeige: async () => true } setzen (z. B. eine AdMob-Belohnungsanzeige).
// zeige() muss true liefern, wenn der Spot bis zum Ende lief, sonst false. Ohne Anbieter erscheint der Test-Spot.
const TESTSPOT_SEKUNDEN = 5;
const werbungZeigen = async () => {
  if (window.WerbeAnbieter) { try { return await window.WerbeAnbieter.zeige() === true; } catch { return false; } }
  return new Promise(fertig => {
    const d = document.getElementById('dwerb'), zahl = document.getElementById('werbzeit'), weiter = document.getElementById('werbweiter'), ab = document.getElementById('werbab');
    let rest = TESTSPOT_SEKUNDEN, uhr;
    const ende = ok => { clearInterval(uhr); d.oncancel = null; d.close(); fertig(ok); };
    const zeige = () => { zahl.textContent = rest; weiter.disabled = rest > 0; weiter.textContent = rest > 0 ? `Noch ${rest} Sekunden` : 'Weiter zum Glücksrad'; ab.hidden = rest <= 0; };
    weiter.onclick = () => ende(true); ab.onclick = () => ende(false); d.oncancel = e => { e.preventDefault(); ende(rest <= 0); };
    zeige(); d.showModal(); uhr = setInterval(() => { rest--; zeige(); if (rest <= 0) clearInterval(uhr); }, 1000);
  });
};

// Pristanak za Google Analytics (Consent Mode): bez pristanka se analitika ne pohranjuje.
(function () {
  var K = 'pl_consent';
  var banner = document.getElementById('consent');
  if (!banner) return;
  function dohvati() { try { return localStorage.getItem(K); } catch (e) { return null; } }
  function spremi(v) {
    try { localStorage.setItem(K, v); } catch (e) {}
    banner.classList.remove('prikazi');
    if (window.gtag) gtag('consent', 'update', { analytics_storage: v === 'granted' ? 'granted' : 'denied' });
  }
  document.getElementById('consent-da').addEventListener('click', function () { spremi('granted'); });
  document.getElementById('consent-ne').addEventListener('click', function () { spremi('denied'); });
  var postavke = document.getElementById('cookie-postavke');
  if (postavke) postavke.addEventListener('click', function () { banner.classList.add('prikazi'); });
  if (!dohvati()) banner.classList.add('prikazi');
})();

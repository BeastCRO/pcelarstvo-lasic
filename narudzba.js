// Godina u podnožju uvijek je tekuća.
(function () {
  var g = document.getElementById('godina');
  if (g) g.textContent = new Date().getFullYear();
})();

// Ljepljivi gumb "Naruči" na mobitelu: skriven dok su vidljivi hero ili obrazac.
(function () {
  var gumb = document.querySelector('.sticky-cta');
  if (!gumb || !('IntersectionObserver' in window)) return;
  var vidljivo = new Set();
  var io = new IntersectionObserver(function (zapisi) {
    zapisi.forEach(function (z) { if (z.isIntersecting) vidljivo.add(z.target); else vidljivo.delete(z.target); });
    gumb.classList.toggle('skriven', vidljivo.size > 0);
  });
  [document.querySelector('.hero'), document.getElementById('narudzba')].forEach(function (el) { if (el) io.observe(el); });
})();

// Obrazac za narudžbu: Turnstile provjera -> funkcija /api/naruci -> WhatsApp link.
(function () {
  var forma = document.getElementById('order-form');
  if (!forma) return;
  var jezik = document.documentElement.lang === 'en' ? 'en' : 'hr';
  var T = {
    hr: { salji: 'Pošalji narudžbu', radi: 'Provjeravam…', prazno: 'Odaberite barem jedan proizvod.', provjera: 'Provjera nije prošla, pokušajte ponovno.', opce: 'Nešto je pošlo po zlu, pokušajte ponovno za minutu.', gotovo: 'Hvala! Ako se WhatsApp nije otvorio, kliknite ovdje:', mail: 'Slanje trenutno ne radi. Pošaljite narudžbu mailom:' },
    en: { salji: 'Send order', radi: 'Checking…', prazno: 'Please choose at least one product.', provjera: 'Verification failed, please try again.', opce: 'Something went wrong, please try again in a minute.', gotovo: 'Thank you! If WhatsApp did not open, click here:', mail: 'Sending is temporarily unavailable. Send your order by email:' }
  }[jezik];
  var poruka = document.getElementById('order-msg');
  var gumb = forma.querySelector('button[type="submit"]');

  function prikazi(tekst, link, tekstLinka) {
    poruka.textContent = tekst;
    if (link) {
      var a = document.createElement('a');
      a.href = link; a.target = '_blank'; a.rel = 'noopener';
      a.textContent = ' ' + (tekstLinka || 'WhatsApp →');
      poruka.appendChild(a);
    }
  }

  function rezerva() {
    var nazivi = { med: jezik === 'en' ? 'Herzegovinian honey 1 kg' : 'Hercegovački med 1 kg', medovaca: jezik === 'en' ? 'Medovača 0.5 l' : 'Medovača 0,5 l', propolis: 'Propolis 10 ml' };
    var redovi = [];
    Object.keys(nazivi).forEach(function (k) {
      var v = parseInt(forma.elements['kol_' + k].value, 10) || 0;
      if (v > 0) redovi.push(v + ' × ' + nazivi[k]);
    });
    var tijelo = (jezik === 'en' ? 'Hello, I would like to order:\n' : 'Pozdrav, želim naručiti:\n') + redovi.join('\n') +
      '\n' + (jezik === 'en' ? 'Name: ' : 'Ime: ') + forma.elements.ime.value +
      '\n' + (jezik === 'en' ? 'Location: ' : 'Mjesto: ') + forma.elements.mjesto.value +
      (forma.elements.napomena.value ? '\n' + (jezik === 'en' ? 'Note: ' : 'Napomena: ') + forma.elements.napomena.value : '');
    var predmet = jezik === 'en' ? 'Order' : 'Narudžba';
    prikazi(T.mail, 'mailto:ilijalasic@yahoo.com?subject=' + encodeURIComponent(predmet) + '&body=' + encodeURIComponent(tijelo), 'ilijalasic@yahoo.com');
  }

  forma.addEventListener('submit', function (e) {
    e.preventDefault();
    var kol = {}, ukupno = 0;
    ['med', 'medovaca', 'propolis'].forEach(function (k) {
      var v = parseInt(forma.elements['kol_' + k].value, 10) || 0;
      kol[k] = v; ukupno += v;
    });
    if (!ukupno) { prikazi(T.prazno); return; }
    var token = forma.querySelector('[name="cf-turnstile-response"]');
    gumb.disabled = true; gumb.textContent = T.radi; prikazi('');
    fetch('/api/naruci', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        jezik: jezik, kolicine: kol,
        ime: forma.elements.ime.value, mjesto: forma.elements.mjesto.value,
        napomena: forma.elements.napomena.value, web: forma.elements.web.value,
        token: token ? token.value : ''
      })
    }).then(function (r) { return r.json().then(function (j) { return { r: r, j: j }; }); })
      .then(function (o) {
        if (o.j && o.j.ok) {
          if (window.gtag) gtag('event', 'whatsapp_click', { event_category: 'contact', event_label: 'order_form' });
          prikazi(T.gotovo, o.j.url);
          window.location.href = o.j.url;
        } else {
          if (o.j && o.j.greska === 'provjera') prikazi(T.provjera); else rezerva();
        }
      })
      .catch(rezerva)
      .then(function () {
        gumb.disabled = false; gumb.textContent = T.salji;
        if (window.turnstile) turnstile.reset();
      });
  });
})();

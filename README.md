# Pčelarstvo Lasić

Web stranica za obiteljsko pčelarstvo iz Uzarića kraj Širokog Brijega.
Domaći hercegovački med, medovača i propolis.

🌐 Live: https://pcelarstvolasic.ba
📸 Instagram: https://instagram.com/pcelarstvo_lasic

## Kako radi narudžba

Obrazac na stranici šalje podatke na Netlify funkciju `/api/naruci` (`netlify/functions/naruci.mjs`).
Funkcija provjeri Cloudflare Turnstile i tek tada vrati WhatsApp link s gotovom porukom.
Broj telefona nije u kodu stranice, nego u Netlify varijabli.

Netlify → Site configuration → Environment variables:

| Varijabla | Vrijednost |
|---|---|
| `WA_BROJ` | broj bez + i razmaka, npr. `38763355562` |
| `TURNSTILE_SECRET` | Secret key iz Cloudflare Turnstilea |

Site key (javni) upisuje se u `data-sitekey` u `index.html` i `en/index.html`.
Dok je tamo `1x00000000000000000000AA`, to je Cloudflareov testni ključ koji uvijek prolazi (ne štiti ništa).

## Slike i fontovi

- Izvorne fotografije su u `images/`, optimizirane WebP inačice (koje stranica koristi) u `images/web/`.
- Fontovi su na vlastitoj domeni u `fonts/` (bez Google Fontsa, zbog privatnosti).
- Analitika (GA4) radi s Consent Modeom: bez pristanka posjetitelja ne postavlja kolačiće.

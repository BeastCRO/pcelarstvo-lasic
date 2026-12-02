// Prima narudžbu iz obrasca, provjerava Cloudflare Turnstile i tek tada vraća WhatsApp link.
// Broj telefona postoji samo u Netlify varijabli WA_BROJ (npr. 38763355562), nikad u HTML-u.

const PROIZVODI = {
  med: { hr: "Hercegovački med 1 kg", en: "Herzegovinian honey 1 kg" },
  medovaca: { hr: "Medovača 0,5 l", en: "Medovača 0.5 l" },
  propolis: { hr: "Propolis 10 ml", en: "Propolis 10 ml" },
};

const json = (status, body) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
  });

const ocisti = (v, max) =>
  String(v ?? "").replace(/[\u0000-\u001f\u007f]/g, " ").trim().slice(0, max);

export default async (req) => {
  if (req.method !== "POST") return json(405, { ok: false });

  let d;
  try { d = await req.json(); } catch { return json(400, { ok: false }); }

  // honeypot: ljudi ovo polje ne vide, botovi ga popune
  if (d.web) return json(200, { ok: true, url: "https://pcelarstvolasic.ba/" });

  const jezik = d.jezik === "en" ? "en" : "hr";

  // ako Netlify varijable nisu postavljene, klijent nudi rezervu (mail)
  if (!process.env.TURNSTILE_SECRET || !(process.env.WA_BROJ || "").replace(/\D/g, "")) {
    return json(503, { ok: false, greska: "postavke" });
  }

  // Turnstile provjera
  const token = ocisti(d.token, 2048);
  if (!token) return json(400, { ok: false, greska: "provjera" });
  const ip = req.headers.get("x-nf-client-connection-ip") || "";
  const body = new URLSearchParams({ secret: process.env.TURNSTILE_SECRET || "", response: token });
  if (ip) body.set("remoteip", ip);
  let provjera;
  try {
    const r = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", { method: "POST", body });
    provjera = await r.json();
  } catch {
    return json(502, { ok: false, greska: "provjera" });
  }
  if (!provjera.success) return json(403, { ok: false, greska: "provjera" });

  // stavke narudžbe samo s popisa proizvoda, količina 1-50
  const stavke = [];
  for (const [kljuc, naziv] of Object.entries(PROIZVODI)) {
    const kol = parseInt(d.kolicine?.[kljuc], 10);
    if (Number.isInteger(kol) && kol > 0) stavke.push(`${Math.min(kol, 50)} × ${naziv[jezik]}`);
  }
  const ime = ocisti(d.ime, 60);
  const mjesto = ocisti(d.mjesto, 60);
  const napomena = ocisti(d.napomena, 300);
  if (!stavke.length || !ime || !mjesto) return json(400, { ok: false, greska: "podaci" });

  const tekst = jezik === "en"
    ? `Hello, I would like to order:\n${stavke.join("\n")}\nName: ${ime}\nLocation: ${mjesto}${napomena ? `\nNote: ${napomena}` : ""}`
    : `Pozdrav, želim naručiti:\n${stavke.join("\n")}\nIme: ${ime}\nMjesto: ${mjesto}${napomena ? `\nNapomena: ${napomena}` : ""}`;

  const broj = (process.env.WA_BROJ || "").replace(/\D/g, "");
  if (!broj) return json(500, { ok: false, greska: "postavke" });

  return json(200, { ok: true, url: `https://wa.me/${broj}?text=${encodeURIComponent(tekst)}` });
};

export const config = {
  path: "/api/naruci",
  rateLimit: { windowLimit: 10, windowSize: 60, aggregateBy: ["ip", "domain"] },
};

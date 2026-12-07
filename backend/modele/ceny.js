const { BladApi, zaokraglij } = require('../narzedzia');
const plany = require('./plany');

const CHEAPSHARK = 'https://www.cheapshark.com/api/1.0';
const NBP = 'https://api.nbp.pl/api/exchangerates/rates/a/usd/?format=json';
const NAGLOWKI = { 'User-Agent': 'LSIISP-Abonamenty/1.0 (projekt studencki)', Accept: 'application/json' };

const NAZWY_SKLEPOW = { 8: 'EA App', 13: 'Ubisoft Store' };

const GODZINA = 60 * 60 * 1000;
const pamiec = new Map();

async function zPamieci(klucz, waznosc, pobierz) {
  const zapis = pamiec.get(klucz);
  if (zapis && Date.now() - zapis.czas < waznosc) return zapis.dane;
  const dane = await pobierz();
  if (pamiec.size > 300) pamiec.delete(pamiec.keys().next().value);
  pamiec.set(klucz, { czas: Date.now(), dane });
  return dane;
}

async function pobierzJson(url) {
  const res = await fetch(url, { headers: NAGLOWKI, signal: AbortSignal.timeout(8000) });
  if (!res.ok) throw new Error(`${url} -> ${res.status}`);
  return res.json();
}

const kursUsd = () =>
  zPamieci('kurs', 6 * GODZINA, async () => {
    const json = await pobierzJson(NBP);
    return { kurs: json.rates[0].mid, data: json.rates[0].effectiveDate };
  });

const sklepy = () =>
  zPamieci('sklepy', 24 * GODZINA, async () => {
    const lista = await pobierzJson(`${CHEAPSHARK}/stores`);
    return Object.fromEntries(lista.map((s) => [s.storeID, NAZWY_SKLEPOW[s.storeID] || s.storeName]));
  });

const oferty = (tytul) =>
  zPamieci(`oferty:${tytul.toLowerCase()}`, GODZINA, () =>
    pobierzJson(`${CHEAPSHARK}/deals?title=${encodeURIComponent(tytul)}&pageSize=60`)
  );

const uprosc = (t) =>
  t
    .toLowerCase()
    .replace(/['’]/g, '')
    .replace(/[^a-z0-9ąćęłńóśźż]+/g, ' ')
    .trim();

function dopasowanie(tytul, szukane) {
  const t = uprosc(tytul);
  const s = uprosc(szukane);
  if (t === s) return 0;
  if (t.startsWith(s)) return 1;
  if (t.includes(s)) return 2;
  return 3;
}

async function szukaj(tytul) {
  const szukane = typeof tytul === 'string' ? tytul.trim() : '';
  if (szukane.length < 2) throw new BladApi('Wpisz co najmniej 2 znaki tytułu.');
  if (szukane.length > 100) throw new BladApi('Tytuł jest za długi.');

  let wyniki;
  try {
    const [lista, nazwySklepow, { kurs, data }] = await Promise.all([oferty(szukane), sklepy(), kursUsd()]);

    const gry = new Map();
    for (const o of lista) {
      const normalna = Number(o.normalPrice);
      const promocyjna = Number(o.salePrice);
      const g = gry.get(o.gameID) || {
        id: o.gameID,
        tytul: o.title,
        miniatura: o.thumb || null,
        regularnaUsd: 0,
        najnizszaUsd: Infinity,
        sklep: null,
        sklepy: new Map(),
      };
      const sklep = nazwySklepow[o.storeID] || `Sklep ${o.storeID}`;
      g.regularnaUsd = Math.max(g.regularnaUsd, normalna);
      if (promocyjna < g.najnizszaUsd) {
        g.najnizszaUsd = promocyjna;
        g.sklep = sklep;
      }
      const poprzednia = g.sklepy.get(sklep);
      if (!poprzednia || promocyjna < poprzednia.cenaUsd) g.sklepy.set(sklep, { sklep, cenaUsd: promocyjna, regularnaUsd: normalna });
      gry.set(o.gameID, g);
    }

    wyniki = [...gry.values()]
      .sort((a, b) => dopasowanie(a.tytul, szukane) - dopasowanie(b.tytul, szukane) || b.sklepy.size - a.sklepy.size || a.tytul.length - b.tytul.length)
      .slice(0, 6)
      .map((g) => ({
        id: g.id,
        tytul: g.tytul,
        miniatura: g.miniatura,
        cenaRegularna: zaokraglij(g.regularnaUsd * kurs),
        cenaNajnizsza: zaokraglij(g.najnizszaUsd * kurs),
        sklep: g.sklep,
        oferty: [...g.sklepy.values()]
          .sort((a, b) => a.cenaUsd - b.cenaUsd)
          .map((o) => ({
            sklep: o.sklep,
            cena: zaokraglij(o.cenaUsd * kurs),
            regularna: zaokraglij(o.regularnaUsd * kurs),
            promocja: o.cenaUsd < o.regularnaUsd,
          })),
      }));

    return { szukane, kurs, dataKursu: data, waluta: 'PLN', zrodlo: 'CheapShark, kurs USD z NBP', wyniki };
  } catch (err) {
    if (err instanceof BladApi) throw err;
    console.error('Błąd pobierania cen:', err.message);
    throw new BladApi('Nie udało się pobrać cen. Sprawdź połączenie z internetem i spróbuj ponownie.', 502);
  }
}

async function cennikAbonamentow(szukane) {
  let kurs = null;
  let dataKursu = null;
  try {
    ({ kurs, data: dataKursu } = await kursUsd());
  } catch (err) {
    console.error('Błąd pobierania kursu NBP:', err.message);
  }
  return { kurs, dataKursu, waluta: 'PLN', plany: plany.lista(szukane, kurs) };
}

module.exports = { szukaj, cennikAbonamentow };

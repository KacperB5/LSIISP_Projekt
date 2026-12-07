// dane przykładowe zamiast serwera, zmiany zapisują się w localStorage

const KLUCZ = 'abonamenty-dane-v1';

const DOMYSLNE_USTAWIENIA = {
  motyw: 'ciemny',
  progKosztu: 15,
  progGodzin: 5,
  alertDni: 3,
};

// daty

const toISO = (d) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

const dzisISO = () => toISO(new Date());
const biezacyMiesiac = () => dzisISO().slice(0, 7);

function zaDni(dni) {
  const d = new Date();
  d.setDate(d.getDate() + dni);
  return toISO(d);
}

// dane na start

function daneStartowe() {
  const m = biezacyMiesiac();
  return {
    nastepneId: 100,
    uslugi: [
      { id: 1, nazwa: 'PC Game Pass', model: 'abonament', oplata: 70, okres: 'miesieczny', odnowienie: zaDni(3), status: 'aktywna', zawiera: 'EA Play' },
      { id: 2, nazwa: 'EA Play', model: 'abonament', oplata: 25, okres: 'miesieczny', odnowienie: zaDni(16), status: 'aktywna', zawiera: null },
      { id: 3, nazwa: 'Ubisoft+', model: 'abonament', oplata: 60, okres: 'miesieczny', odnowienie: zaDni(11), status: 'aktywna', zawiera: null },
      { id: 4, nazwa: 'Humble Choice', model: 'pakiet', oplata: 50, okres: 'miesieczny', odnowienie: null, status: 'wstrzymana', zawiera: null },
    ],
    wpisy: [
      { id: 1, gra: 'Forza Horizon 5', usluga_id: 1, miesiac: m, godziny: 14, cena: 249, ukonczona: false },
      { id: 2, gra: 'Hi-Fi Rush', usluga_id: 1, miesiac: m, godziny: 9, cena: 50, ukonczona: true },
      { id: 3, gra: 'Pentiment', usluga_id: 1, miesiac: m, godziny: 5, cena: 30, ukonczona: false },
      { id: 4, gra: "Assassin's Creed Mirage", usluga_id: 3, miesiac: m, godziny: 3, cena: 119, ukonczona: false },
    ],
    ustawienia: { ...DOMYSLNE_USTAWIENIA },
  };
}

// zapis i odczyt z localStorage

let stan = wczytaj();

function wczytaj() {
  try {
    const zapis = JSON.parse(localStorage.getItem(KLUCZ));
    if (zapis?.uslugi && zapis?.wpisy) return zapis;
  } catch {
    // uszkodzony zapis, zaczynam od nowa
  }
  return daneStartowe();
}

function zapisz() {
  try {
    localStorage.setItem(KLUCZ, JSON.stringify(stan));
  } catch {
    // brak miejsca albo tryb prywatny, dane zostają tylko w pamięci
  }
}

// małe opóźnienie jak przy serwerze i kopia danych
const odpowiedz = (dane) => new Promise((ok) => setTimeout(() => ok(structuredClone(dane)), 120));

// błąd w takim samym formacie jak z serwera
function blad(bledy) {
  const err = new Error(bledy.join(' '));
  err.bledy = bledy;
  return Promise.reject(err);
}

// obliczenia

const kosztMiesieczny = (u) => (u.okres === 'roczny' ? u.oplata / 12 : u.oplata);
const MIESIAC_RE = /^\d{4}-\d{2}$/;
const zaliczona = (w) => !!w.ukonczona || w.godziny >= stan.ustawienia.progGodzin;
const znajdz = (id) => stan.uslugi.find((u) => u.id === Number(id));

// jak data odnowienia już minęła, to przesuwam ją o miesiąc albo rok
function przesunOdnowienia() {
  const dzis = dzisISO();
  let zmiana = false;
  for (const u of stan.uslugi) {
    if (!u.odnowienie || u.odnowienie >= dzis) continue;
    const d = new Date(u.odnowienie + 'T00:00:00');
    while (toISO(d) < dzis) {
      if (u.okres === 'roczny') d.setFullYear(d.getFullYear() + 1);
      else d.setMonth(d.getMonth() + 1);
    }
    u.odnowienie = toISO(d);
    zmiana = true;
  }
  if (zmiana) zapisz();
}

// sprawdzanie formularza usługi
function walidujUsluge(b) {
  const bledy = [];
  if (!b.nazwa || !String(b.nazwa).trim()) bledy.push('Podaj nazwę usługi.');
  if (!['abonament', 'pakiet'].includes(b.model)) bledy.push('Nieprawidłowy model usługi.');
  if (!(Number(b.oplata) >= 0)) bledy.push('Opłata musi być liczbą nieujemną.');
  if (!['miesieczny', 'roczny'].includes(b.okres)) bledy.push('Nieprawidłowy okres rozliczeniowy.');
  if (!['aktywna', 'wstrzymana'].includes(b.status)) bledy.push('Nieprawidłowy status.');
  if (b.odnowienie && !/^\d{4}-\d{2}-\d{2}$/.test(b.odnowienie)) bledy.push('Nieprawidłowa data odnowienia.');
  return bledy;
}

// sprawdzanie wpisu w rejestrze
function walidujWpis(b) {
  const bledy = [];
  if (!b.gra || !String(b.gra).trim()) bledy.push('Podaj tytuł gry.');
  if (!znajdz(b.usluga_id)) bledy.push('Wybierz usługę.');
  if (!MIESIAC_RE.test(b.miesiac || '')) bledy.push('Nieprawidłowy miesiąc.');
  if (!(Number(b.godziny) >= 0)) bledy.push('Czas grania musi być liczbą nieujemną.');
  if (!(Number(b.cena) >= 0)) bledy.push('Cena musi być liczbą nieujemną.');
  return bledy;
}

const uslugaZFormularza = (b) => ({
  nazwa: b.nazwa.trim(),
  model: b.model,
  oplata: Number(b.oplata),
  okres: b.okres,
  odnowienie: b.odnowienie || null,
  status: b.status,
  zawiera: b.zawiera?.trim() || null,
});

// wszystko do panelu głównego na dany miesiąc
function panel(miesiac) {
  przesunOdnowienia();
  const ust = stan.ustawienia;
  const aktywne = stan.uslugi.filter((u) => u.status === 'aktywna');
  const wpisy = stan.wpisy.filter((w) => w.miesiac === miesiac);

  const wiersze = aktywne.map((u) => {
    const moje = wpisy.filter((w) => w.usluga_id === u.id);
    const koszt = kosztMiesieczny(u);
    const godziny = moje.reduce((s, w) => s + w.godziny, 0);
    const wartosc = moje.filter(zaliczona).reduce((s, w) => s + w.cena, 0);
    return {
      id: u.id,
      nazwa: u.nazwa,
      koszt,
      gry: moje.length,
      godziny,
      kosztGodziny: godziny > 0 ? koszt / godziny : null,
      wartosc,
      bilans: wartosc - koszt,
    };
  });

  // wiersz razem
  const suma = (k) => wiersze.reduce((s, w) => s + w[k], 0);
  const razem = { koszt: suma('koszt'), gry: suma('gry'), godziny: suma('godziny'), wartosc: suma('wartosc') };
  razem.kosztGodziny = razem.godziny > 0 ? razem.koszt / razem.godziny : null;
  razem.bilans = razem.wartosc - razem.koszt;

  // flagi ostrzegawcze
  const flagi = [];
  for (const w of wiersze) {
    if (w.godziny === 0) flagi.push({ typ: 'brak', uslugaId: w.id, nazwa: w.nazwa, koszt: w.koszt });
    else if (w.kosztGodziny > ust.progKosztu)
      flagi.push({ typ: 'drogo', uslugaId: w.id, nazwa: w.nazwa, kosztGodziny: w.kosztGodziny, prog: ust.progKosztu });
  }
  const dzis = new Date(dzisISO() + 'T00:00:00');
  for (const u of aktywne) {
    if (!u.odnowienie) continue;
    const dni = Math.round((new Date(u.odnowienie + 'T00:00:00') - dzis) / 86400000);
    if (dni >= 0 && dni <= ust.alertDni)
      flagi.push({ typ: 'platnosc', uslugaId: u.id, nazwa: u.nazwa, dni, data: u.odnowienie, kwota: u.oplata });
  }
  const kolejnosc = { brak: 0, drogo: 1, platnosc: 2 };
  flagi.sort((a, b) => kolejnosc[a.typ] - kolejnosc[b.typ]);

  return {
    miesiac,
    wydatki: razem.koszt,
    aktywneUslugi: aktywne.length,
    wartosc: razem.wartosc,
    zaliczoneGry: wpisy.filter((w) => zaliczona(w) && aktywne.some((u) => u.id === w.usluga_id)).length,
    bilans: razem.bilans,
    flagi,
    wiersze,
    razem,
  };
}

const ustawieniaOdp = () => ({ ...stan.ustawienia, zrodlo: 'Dane przykładowe (zapisywane w przeglądarce)' });

// api

export const mockApi = {
  // panel główny
  panel: (miesiac) => odpowiedz(panel(MIESIAC_RE.test(miesiac || '') ? miesiac : biezacyMiesiac())),

  // usługi
  uslugi: () => {
    przesunOdnowienia();
    const lista = [...stan.uslugi].sort((a, b) => a.status.localeCompare(b.status) || a.id - b.id);
    return odpowiedz(lista.map((u) => ({ ...u, kosztMiesieczny: kosztMiesieczny(u) })));
  },

  usluga: (id) => {
    const u = znajdz(id);
    return u ? odpowiedz(u) : blad(['Nie znaleziono usługi.']);
  },

  dodajUsluge: (b) => {
    const bledy = walidujUsluge(b);
    if (bledy.length) return blad(bledy);
    const u = { id: stan.nastepneId++, ...uslugaZFormularza(b) };
    stan.uslugi.push(u);
    zapisz();
    return odpowiedz(u);
  },

  edytujUsluge: (id, b) => {
    const u = znajdz(id);
    if (!u) return blad(['Nie znaleziono usługi.']);
    const bledy = walidujUsluge(b);
    if (bledy.length) return blad(bledy);
    Object.assign(u, uslugaZFormularza(b));
    zapisz();
    return odpowiedz(u);
  },

  ustawStatus: (id, status) => {
    const u = znajdz(id);
    if (!u) return blad(['Nie znaleziono usługi.']);
    if (!['aktywna', 'wstrzymana'].includes(status)) return blad(['Nieprawidłowy status.']);
    u.status = status;
    zapisz();
    return odpowiedz(u);
  },

  usunUsluge: (id) => {
    if (!znajdz(id)) return blad(['Nie znaleziono usługi.']);
    stan.uslugi = stan.uslugi.filter((u) => u.id !== Number(id));
    stan.wpisy = stan.wpisy.filter((w) => w.usluga_id !== Number(id));
    zapisz();
    return odpowiedz(null);
  },

  // rejestr grania
  wpisy: (miesiac) => {
    const m = MIESIAC_RE.test(miesiac || '') ? miesiac : biezacyMiesiac();
    return odpowiedz(
      stan.wpisy
        .filter((w) => w.miesiac === m)
        .map((w) => ({ ...w, usluga: znajdz(w.usluga_id)?.nazwa ?? '—', zaliczona: zaliczona(w) }))
    );
  },

  dodajWpis: (b) => {
    const bledy = walidujWpis(b);
    if (bledy.length) return blad(bledy);
    const w = {
      id: stan.nastepneId++,
      gra: b.gra.trim(),
      usluga_id: Number(b.usluga_id),
      miesiac: b.miesiac,
      godziny: Number(b.godziny),
      cena: Number(b.cena),
      ukonczona: !!b.ukonczona,
    };
    stan.wpisy.push(w);
    zapisz();
    return odpowiedz(w);
  },

  usunWpis: (id) => {
    const przed = stan.wpisy.length;
    stan.wpisy = stan.wpisy.filter((w) => w.id !== Number(id));
    if (stan.wpisy.length === przed) return blad(['Nie znaleziono wpisu.']);
    zapisz();
    return odpowiedz(null);
  },

  // ustawienia
  ustawienia: () => odpowiedz(ustawieniaOdp()),

  zapiszUstawienia: (b) => {
    if (b.motyw !== undefined && !['jasny', 'ciemny'].includes(b.motyw)) return blad(['Nieprawidłowy motyw.']);
    for (const k of ['progKosztu', 'progGodzin', 'alertDni']) {
      if (b[k] !== undefined && !(Number(b[k]) >= 0)) return blad(['Progi muszą być liczbami nieujemnymi.']);
    }
    for (const k of Object.keys(DOMYSLNE_USTAWIENIA)) {
      if (b[k] !== undefined) stan.ustawienia[k] = k === 'motyw' ? b[k] : Number(b[k]);
    }
    zapisz();
    return odpowiedz(ustawieniaOdp());
  },

  resetujUstawienia: () => {
    stan.ustawienia = { ...DOMYSLNE_USTAWIENIA };
    zapisz();
    return odpowiedz(ustawieniaOdp());
  },

  // przywraca dane na start (tylko w danych przykładowych)
  resetujDane: () => {
    const motyw = stan.ustawienia.motyw;
    stan = daneStartowe();
    stan.ustawienia.motyw = motyw;
    zapisz();
    return odpowiedz(ustawieniaOdp());
  },

  cenyGier: () => blad(['Wyszukiwanie cen działa tylko z serwerem.']),
  cennikAbonamentow: () => blad(['Cennik abonamentów działa tylko z serwerem.']),
};

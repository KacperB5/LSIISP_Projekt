const { db } = require('../../baza/db');
const { dzisISO, zaokraglij } = require('../narzedzia');
const uslugi = require('./uslugi');
const ustawienia = require('./ustawienia');

const KOLEJNOSC_FLAG = { brak: 0, drogo: 1, platnosc: 2 };

function policz(uid, miesiac) {
  const ust = ustawienia.pobierz(uid);
  const aktywne = uslugi.aktywne(uid);
  const wpisy = db.prepare('SELECT * FROM wpisy_szczegoly WHERE uzytkownik_id = ? AND miesiac = ?').all(uid, miesiac);

  const wiersze = aktywne.map((u) => {
    const moje = wpisy.filter((w) => w.usluga_id === u.id);
    const koszt = uslugi.kosztMiesieczny(u);
    const godziny = moje.reduce((s, w) => s + w.godziny, 0);
    const wartosc = moje.filter((w) => w.zaliczona === 1).reduce((s, w) => s + w.cena, 0);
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

  const suma = (k) => wiersze.reduce((s, w) => s + w[k], 0);
  const razem = { koszt: suma('koszt'), gry: suma('gry'), godziny: suma('godziny'), wartosc: suma('wartosc') };
  razem.kosztGodziny = razem.godziny > 0 ? razem.koszt / razem.godziny : null;
  razem.bilans = razem.wartosc - razem.koszt;

  const flagi = [];
  for (const w of wiersze) {
    if (w.godziny === 0) flagi.push({ typ: 'brak', uslugaId: w.id, nazwa: w.nazwa, koszt: w.koszt });
    else if (w.kosztGodziny > ust.progKosztu)
      flagi.push({ typ: 'drogo', uslugaId: w.id, nazwa: w.nazwa, kosztGodziny: zaokraglij(w.kosztGodziny), prog: ust.progKosztu });
  }
  const dzis = new Date(dzisISO() + 'T00:00:00');
  for (const u of aktywne) {
    if (!u.odnowienie) continue;
    const dni = Math.round((new Date(u.odnowienie + 'T00:00:00') - dzis) / 86400000);
    if (dni >= 0 && dni <= ust.alertDni)
      flagi.push({ typ: 'platnosc', uslugaId: u.id, nazwa: u.nazwa, dni, data: u.odnowienie, kwota: u.oplata });
  }
  flagi.sort((a, b) => KOLEJNOSC_FLAG[a.typ] - KOLEJNOSC_FLAG[b.typ]);

  const idAktywnych = new Set(aktywne.map((u) => u.id));

  return {
    miesiac,
    wydatki: razem.koszt,
    aktywneUslugi: aktywne.length,
    wartosc: razem.wartosc,
    zaliczoneGry: wpisy.filter((w) => w.zaliczona === 1 && idAktywnych.has(w.usluga_id)).length,
    bilans: razem.bilans,
    flagi,
    wiersze,
    razem,
  };
}

module.exports = { policz };

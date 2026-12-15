const { db } = require('../../baza/db');
const { BladApi, doISO, dzisISO, poprawnaData, liczbaNieujemna } = require('../narzedzia');

const MODELE = ['abonament', 'pakiet'];
const OKRESY = ['miesieczny', 'roczny'];
const STATUSY = ['aktywna', 'wstrzymana'];

const kosztMiesieczny = (u) => (u.okres === 'roczny' ? u.oplata / 12 : u.oplata);

const doJson = (w) => ({
  id: w.id,
  nazwa: w.nazwa,
  model: w.model,
  oplata: w.oplata,
  okres: w.okres,
  odnowienie: w.odnowienie,
  status: w.status,
  zawiera: w.zawiera,
});

function przesunOdnowienia(uid) {
  const dzis = dzisISO();
  const stare = db
    .prepare('SELECT id, okres, odnowienie FROM uslugi WHERE uzytkownik_id = ? AND odnowienie IS NOT NULL AND odnowienie < ?')
    .all(uid, dzis);
  const zmien = db.prepare('UPDATE uslugi SET odnowienie = ? WHERE id = ?');
  for (const u of stare) {
    const d = new Date(u.odnowienie + 'T00:00:00');
    const dzien = d.getDate();
    while (doISO(d) < dzis) {
      if (u.okres === 'roczny') d.setFullYear(d.getFullYear() + 1, d.getMonth(), 1);
      else d.setMonth(d.getMonth() + 1, 1);
      const ostatni = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
      d.setDate(Math.min(dzien, ostatni));
    }
    zmien.run(doISO(d), u.id);
  }
}

function lista(uid) {
  przesunOdnowienia(uid);
  return db
    .prepare('SELECT * FROM uslugi WHERE uzytkownik_id = ? ORDER BY status, id')
    .all(uid)
    .map((w) => ({ ...doJson(w), kosztMiesieczny: kosztMiesieczny(w) }));
}

function aktywne(uid) {
  przesunOdnowienia(uid);
  return db.prepare("SELECT * FROM uslugi WHERE uzytkownik_id = ? AND status = 'aktywna' ORDER BY id").all(uid).map(doJson);
}

function znajdz(uid, id) {
  const w = db.prepare('SELECT * FROM uslugi WHERE id = ? AND uzytkownik_id = ?').get(id, uid);
  return w ? doJson(w) : null;
}

function pobierz(uid, id) {
  const u = znajdz(uid, id);
  if (!u) throw new BladApi('Nie znaleziono usługi.', 404);
  return u;
}

function waliduj(b) {
  const bledy = [];
  if (typeof b.nazwa !== 'string' || !b.nazwa.trim()) bledy.push('Podaj nazwę usługi.');
  else if (b.nazwa.trim().length > 100) bledy.push('Nazwa usługi może mieć najwyżej 100 znaków.');
  if (!MODELE.includes(b.model)) bledy.push('Nieprawidłowy model usługi.');
  if (!liczbaNieujemna(b.oplata)) bledy.push('Opłata musi być liczbą nieujemną.');
  if (!OKRESY.includes(b.okres)) bledy.push('Nieprawidłowy okres rozliczeniowy.');
  if (!STATUSY.includes(b.status)) bledy.push('Nieprawidłowy status.');
  if (b.odnowienie && !poprawnaData(b.odnowienie)) bledy.push('Nieprawidłowa data odnowienia.');
  if (b.zawiera != null && typeof b.zawiera !== 'string') bledy.push('Nieprawidłowe pole „zawiera”.');
  return bledy;
}

function zFormularza(b = {}) {
  const bledy = waliduj(b);
  if (bledy.length) throw new BladApi(bledy);
  return [
    b.nazwa.trim(),
    b.model,
    Number(b.oplata),
    b.okres,
    b.odnowienie || null,
    b.status,
    (typeof b.zawiera === 'string' && b.zawiera.trim()) || null,
  ];
}

function dodaj(uid, b) {
  const wynik = db
    .prepare('INSERT INTO uslugi (nazwa, model, oplata, okres, odnowienie, status, zawiera, uzytkownik_id) VALUES (?, ?, ?, ?, ?, ?, ?, ?)')
    .run(...zFormularza(b), uid);
  return pobierz(uid, Number(wynik.lastInsertRowid));
}

function edytuj(uid, id, b) {
  pobierz(uid, id);
  db.prepare(
    'UPDATE uslugi SET nazwa = ?, model = ?, oplata = ?, okres = ?, odnowienie = ?, status = ?, zawiera = ? WHERE id = ? AND uzytkownik_id = ?'
  ).run(...zFormularza(b), id, uid);
  return pobierz(uid, id);
}

function ustawStatus(uid, id, status) {
  pobierz(uid, id);
  if (!STATUSY.includes(status)) throw new BladApi('Nieprawidłowy status.');
  db.prepare('UPDATE uslugi SET status = ? WHERE id = ? AND uzytkownik_id = ?').run(status, id, uid);
  return pobierz(uid, id);
}

function usun(uid, id) {
  pobierz(uid, id);
  db.prepare('DELETE FROM uslugi WHERE id = ? AND uzytkownik_id = ?').run(id, uid);
}

module.exports = { kosztMiesieczny, lista, aktywne, znajdz, pobierz, dodaj, edytuj, ustawStatus, usun };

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

function przesunOdnowienia() {
  const dzis = dzisISO();
  const stare = db.prepare('SELECT id, okres, odnowienie FROM uslugi WHERE odnowienie IS NOT NULL AND odnowienie < ?').all(dzis);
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

function lista() {
  przesunOdnowienia();
  return db
    .prepare('SELECT * FROM uslugi ORDER BY status, id')
    .all()
    .map((w) => ({ ...doJson(w), kosztMiesieczny: kosztMiesieczny(w) }));
}

function aktywne() {
  przesunOdnowienia();
  return db.prepare("SELECT * FROM uslugi WHERE status = 'aktywna' ORDER BY id").all().map(doJson);
}

function znajdz(id) {
  const w = db.prepare('SELECT * FROM uslugi WHERE id = ?').get(id);
  return w ? doJson(w) : null;
}

function pobierz(id) {
  const u = znajdz(id);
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

function dodaj(b) {
  const wynik = db
    .prepare('INSERT INTO uslugi (nazwa, model, oplata, okres, odnowienie, status, zawiera) VALUES (?, ?, ?, ?, ?, ?, ?)')
    .run(...zFormularza(b));
  return pobierz(Number(wynik.lastInsertRowid));
}

function edytuj(id, b) {
  pobierz(id);
  db.prepare('UPDATE uslugi SET nazwa = ?, model = ?, oplata = ?, okres = ?, odnowienie = ?, status = ?, zawiera = ? WHERE id = ?').run(
    ...zFormularza(b),
    id
  );
  return pobierz(id);
}

function ustawStatus(id, status) {
  pobierz(id);
  if (!STATUSY.includes(status)) throw new BladApi('Nieprawidłowy status.');
  db.prepare('UPDATE uslugi SET status = ? WHERE id = ?').run(status, id);
  return pobierz(id);
}

function usun(id) {
  pobierz(id);
  db.prepare('DELETE FROM uslugi WHERE id = ?').run(id);
}

module.exports = { kosztMiesieczny, lista, aktywne, znajdz, pobierz, dodaj, edytuj, ustawStatus, usun };

const { db } = require('../../baza/db');
const { BladApi, MIESIAC_RE, liczbaNieujemna } = require('../narzedzia');
const uslugi = require('./uslugi');

const doJson = (w) => ({
  id: w.id,
  gra: w.gra,
  usluga_id: w.usluga_id,
  miesiac: w.miesiac,
  godziny: w.godziny,
  cena: w.cena,
  ukonczona: w.ukonczona === 1,
});

function zMiesiaca(uid, miesiac) {
  return db
    .prepare('SELECT * FROM wpisy_szczegoly WHERE uzytkownik_id = ? AND miesiac = ? ORDER BY id')
    .all(uid, miesiac)
    .map((w) => ({ ...doJson(w), usluga: w.usluga, zaliczona: w.zaliczona === 1 }));
}

function waliduj(uid, b) {
  const bledy = [];
  if (typeof b.gra !== 'string' || !b.gra.trim()) bledy.push('Podaj tytuł gry.');
  else if (b.gra.trim().length > 150) bledy.push('Tytuł gry może mieć najwyżej 150 znaków.');
  if (!Number.isInteger(Number(b.usluga_id)) || !uslugi.znajdz(uid, Number(b.usluga_id))) bledy.push('Wybierz usługę.');
  if (!MIESIAC_RE.test(b.miesiac || '')) bledy.push('Nieprawidłowy miesiąc.');
  if (!liczbaNieujemna(b.godziny)) bledy.push('Czas grania musi być liczbą nieujemną.');
  if (!liczbaNieujemna(b.cena)) bledy.push('Cena musi być liczbą nieujemną.');
  return bledy;
}

function dodaj(uid, b = {}) {
  const bledy = waliduj(uid, b);
  if (bledy.length) throw new BladApi(bledy);
  const wynik = db
    .prepare('INSERT INTO wpisy (gra, usluga_id, miesiac, godziny, cena, ukonczona) VALUES (?, ?, ?, ?, ?, ?)')
    .run(b.gra.trim(), Number(b.usluga_id), b.miesiac, Number(b.godziny), Number(b.cena), b.ukonczona ? 1 : 0);
  return doJson(db.prepare('SELECT * FROM wpisy WHERE id = ?').get(Number(wynik.lastInsertRowid)));
}

function usun(uid, id) {
  const wynik = db
    .prepare('DELETE FROM wpisy WHERE id = ? AND usluga_id IN (SELECT id FROM uslugi WHERE uzytkownik_id = ?)')
    .run(id, uid);
  if (wynik.changes === 0) throw new BladApi('Nie znaleziono wpisu.', 404);
}

module.exports = { zMiesiaca, dodaj, usun };

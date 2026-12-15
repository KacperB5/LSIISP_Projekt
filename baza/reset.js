const fs = require('fs');
const path = require('path');

const PLIK = path.join(__dirname, '..', 'abonamenty.db');

for (const plik of [PLIK, PLIK + '-wal', PLIK + '-shm', PLIK + '-journal']) {
  try {
    fs.rmSync(plik, { force: true });
  } catch (err) {
    console.error(`Nie udało się usunąć ${path.basename(plik)}. Wyłącz serwer i spróbuj jeszcze raz.`);
    process.exit(1);
  }
}

const { db } = require('./db');
const tabele = db
  .prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' ORDER BY name")
  .all()
  .map((t) => t.name);
db.close();

console.log(`Baza utworzona od nowa, bez kont. Tabele: ${tabele.join(', ')}.`);
console.log('Konto zakłada się przez rejestrację na stronie, dostaje wtedy dane przykładowe.');

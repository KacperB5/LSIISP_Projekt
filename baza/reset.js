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
const uslugi = db.prepare('SELECT COUNT(*) AS n FROM uslugi').get().n;
const wpisy = db.prepare('SELECT COUNT(*) AS n FROM wpisy').get().n;
db.close();

console.log(`Baza utworzona od nowa: ${uslugi} usługi, ${wpisy} wpisy.`);

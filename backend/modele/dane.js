const fs = require('fs');
const path = require('path');
const { db } = require('../../baza/db');
const ustawienia = require('./ustawienia');

const DANE_STARTOWE = fs.readFileSync(path.join(__dirname, '..', '..', 'baza', 'dane.sql'), 'utf8');

function resetuj() {
  const { motyw } = ustawienia.pobierz();
  db.exec('BEGIN');
  try {
    db.exec("DELETE FROM wpisy; DELETE FROM uslugi; DELETE FROM sqlite_sequence WHERE name IN ('wpisy', 'uslugi');");
    db.exec(DANE_STARTOWE);
    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }
  ustawienia.resetuj();
  return ustawienia.zapisz({ motyw });
}

module.exports = { resetuj };

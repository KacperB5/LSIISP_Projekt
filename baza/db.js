const fs = require('fs');
const path = require('path');
const { DatabaseSync } = require('node:sqlite');

const PLIK = path.join(__dirname, '..', 'abonamenty.db');
const WERSJA = 2;

const SCHEMAT = fs.readFileSync(path.join(__dirname, 'schemat.sql'), 'utf8');
const DANE = fs.readFileSync(path.join(__dirname, 'dane.sql'), 'utf8');

const db = new DatabaseSync(PLIK);

db.exec('PRAGMA journal_mode = WAL;');
db.exec('PRAGMA busy_timeout = 3000;');

const wersja = db.prepare('PRAGMA user_version').get().user_version;
const staraBaza = wersja < WERSJA && db.prepare("SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = 'uslugi'").get();

if (staraBaza) {
  db.exec(`
    PRAGMA foreign_keys = OFF;
    DROP VIEW IF EXISTS wpisy_szczegoly;
    DROP VIEW IF EXISTS uslugi_koszt;
    DROP TABLE IF EXISTS wpisy;
    DROP TABLE IF EXISTS uslugi;
    DROP TABLE IF EXISTS ustawienia;
  `);
}

db.exec('PRAGMA foreign_keys = ON;');
db.exec(SCHEMAT);
db.exec(`PRAGMA user_version = ${WERSJA};`);

function wgrajDanePrzykladowe(uzytkownikId) {
  db.exec('SAVEPOINT dane_przykladowe');
  try {
    db.exec('CREATE TEMP TABLE IF NOT EXISTS dane_dla (uzytkownik_id INTEGER NOT NULL)');
    db.exec('DELETE FROM temp.dane_dla');
    db.prepare('INSERT INTO temp.dane_dla (uzytkownik_id) VALUES (?)').run(uzytkownikId);
    db.exec(DANE);
    db.exec('DELETE FROM temp.dane_dla');
    db.exec('RELEASE dane_przykladowe');
  } catch (err) {
    db.exec('ROLLBACK TO dane_przykladowe');
    db.exec('RELEASE dane_przykladowe');
    throw err;
  }
}

function wTransakcji(funkcja) {
  db.exec('BEGIN IMMEDIATE');
  try {
    const wynik = funkcja();
    db.exec('COMMIT');
    return wynik;
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }
}

module.exports = { db, PLIK, wgrajDanePrzykladowe, wTransakcji };

const fs = require('fs');
const path = require('path');
const { DatabaseSync } = require('node:sqlite');

const PLIK = path.join(__dirname, '..', 'abonamenty.db');

const db = new DatabaseSync(PLIK);

db.exec('PRAGMA foreign_keys = ON;');

db.exec(fs.readFileSync(path.join(__dirname, 'schemat.sql'), 'utf8'));

const ileUslug = db.prepare('SELECT COUNT(*) AS n FROM uslugi').get().n;
if (ileUslug === 0) {
  db.exec(fs.readFileSync(path.join(__dirname, 'dane.sql'), 'utf8'));
}

module.exports = { db, PLIK };

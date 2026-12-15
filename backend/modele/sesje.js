const crypto = require('crypto');
const { db } = require('../../baza/db');
const { sha256 } = require('../hasla');

const CIASTECZKO = 'sesja';
const GODZINA = 60 * 60 * 1000;
const KROTKA = 12 * GODZINA;
const DLUGA = 30 * 24 * GODZINA;

function tokenZZadania(req) {
  const naglowek = req.headers.cookie || '';
  const wynik = naglowek.match(new RegExp(`(?:^|;\\s*)${CIASTECZKO}=([A-Za-z0-9_-]{20,100})`));
  return wynik ? wynik[1] : null;
}

const opcjeCiasteczka = (req) => ({ httpOnly: true, sameSite: 'lax', secure: req.secure, path: '/' });

function utworz(req, res, uzytkownikId, zapamietaj) {
  const teraz = Date.now();
  db.prepare('DELETE FROM sesje WHERE wygasa < ?').run(teraz);
  const token = crypto.randomBytes(32).toString('base64url');
  const czas = zapamietaj ? DLUGA : KROTKA;
  db.prepare('INSERT INTO sesje (token_hash, uzytkownik_id, wygasa) VALUES (?, ?, ?)').run(sha256(token), uzytkownikId, teraz + czas);
  res.cookie(CIASTECZKO, token, zapamietaj ? { ...opcjeCiasteczka(req), maxAge: DLUGA } : opcjeCiasteczka(req));
}

function uzytkownik(req) {
  const token = tokenZZadania(req);
  if (!token) return null;
  const w = db.prepare('SELECT id, nazwa, email, utworzono FROM sesje_uzytkownikow WHERE token_hash = ? AND wygasa > ?').get(sha256(token), Date.now());
  return w ? { id: w.id, nazwa: w.nazwa, email: w.email, utworzono: w.utworzono } : null;
}

function usun(req, res) {
  const token = tokenZZadania(req);
  if (token) db.prepare('DELETE FROM sesje WHERE token_hash = ?').run(sha256(token));
  res.clearCookie(CIASTECZKO, opcjeCiasteczka(req));
}

module.exports = { utworz, uzytkownik, usun };

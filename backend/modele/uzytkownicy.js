const { db, wgrajDanePrzykladowe, wTransakcji } = require('../../baza/db');
const { BladApi } = require('../narzedzia');
const hasla = require('../hasla');
const captcha = require('./captcha');

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const NAZWA_RE = /^[\p{L}\p{N}_.-]+$/u;
const LIMIT_PROB = 5;
const OKNO_PROB = 15 * 60 * 1000;

const publiczny = (w) => ({ id: w.id, nazwa: w.nazwa, email: w.email, utworzono: w.utworzono });

const tekst = (v) => (typeof v === 'string' ? v.trim() : '');

function walidujRejestracje(b) {
  const bledy = [];
  const nazwa = tekst(b.nazwa);
  const email = tekst(b.email).toLowerCase();
  if (nazwa.length < 3 || nazwa.length > 30) bledy.push('Nazwa użytkownika musi mieć od 3 do 30 znaków.');
  else if (!NAZWA_RE.test(nazwa)) bledy.push('Nazwa użytkownika może zawierać tylko litery, cyfry oraz znaki _ . -');
  if (!EMAIL_RE.test(email) || email.length > 254) bledy.push('Podaj poprawny adres e-mail.');
  if (typeof b.haslo !== 'string' || b.haslo.length < 8) bledy.push('Hasło musi mieć co najmniej 8 znaków.');
  else if (b.haslo.length > 128) bledy.push('Hasło może mieć najwyżej 128 znaków.');
  if (b.haslo2 !== undefined && b.haslo2 !== b.haslo) bledy.push('Hasła nie są takie same.');
  if (b.regulamin !== true) bledy.push('Zaakceptuj regulamin.');
  return { bledy, nazwa, email };
}

async function zarejestruj(b = {}) {
  const { bledy, nazwa, email } = walidujRejestracje(b);
  if (bledy.length) throw new BladApi(bledy);
  captcha.sprawdz(b.captchaId, b.captchaKod);

  const zajete = [];
  if (db.prepare('SELECT 1 FROM uzytkownicy WHERE nazwa = ?').get(nazwa)) zajete.push('Ta nazwa użytkownika jest już zajęta.');
  if (db.prepare('SELECT 1 FROM uzytkownicy WHERE email = ?').get(email)) zajete.push('Konto z tym adresem e-mail już istnieje.');
  if (zajete.length) throw new BladApi(zajete, 409);

  const hash = await hasla.hashuj(b.haslo);
  const id = wTransakcji(() => {
    const nowy = Number(db.prepare('INSERT INTO uzytkownicy (nazwa, email, haslo_hash) VALUES (?, ?, ?)').run(nazwa, email, hash).lastInsertRowid);
    wgrajDanePrzykladowe(nowy);
    return nowy;
  });
  return publiczny(db.prepare('SELECT * FROM uzytkownicy WHERE id = ?').get(id));
}

function zapiszProbe(email, ip, udana) {
  db.prepare('INSERT INTO proby_logowania (email, ip, udana, czas) VALUES (?, ?, ?, ?)').run(email, ip || null, udana ? 1 : 0, Date.now());
}

function sprawdzLimit(email) {
  const od = Date.now() - OKNO_PROB;
  db.prepare('DELETE FROM proby_logowania WHERE czas < ?').run(Date.now() - 24 * 60 * 60 * 1000);
  const ostatniaUdana = db.prepare('SELECT MAX(czas) AS czas FROM proby_logowania WHERE email = ? AND udana = 1').get(email).czas || 0;
  const nieudane = db
    .prepare('SELECT COUNT(*) AS n, MIN(czas) AS pierwsza FROM proby_logowania WHERE email = ? AND udana = 0 AND czas > ?')
    .get(email, Math.max(od, ostatniaUdana));
  if (nieudane.n >= LIMIT_PROB) {
    const minuty = Math.max(1, Math.ceil((nieudane.pierwsza + OKNO_PROB - Date.now()) / 60000));
    throw new BladApi(`Za dużo nieudanych prób logowania. Spróbuj ponownie za ${minuty} min.`, 429);
  }
}

async function zaloguj(b = {}, ip) {
  const email = tekst(b.email).toLowerCase();
  const bledy = [];
  if (!EMAIL_RE.test(email)) bledy.push('Podaj poprawny adres e-mail.');
  if (typeof b.haslo !== 'string' || !b.haslo) bledy.push('Podaj hasło.');
  if (bledy.length) throw new BladApi(bledy);

  sprawdzLimit(email);
  captcha.sprawdz(b.captchaId, b.captchaKod);

  const w = db.prepare('SELECT * FROM uzytkownicy WHERE email = ?').get(email);
  const poprawne = await hasla.sprawdz(b.haslo.slice(0, 128), w ? w.haslo_hash : await hasla.hashZastepczy());
  zapiszProbe(email, ip, Boolean(w && poprawne));
  if (!w || !poprawne) throw new BladApi('Nieprawidłowy e-mail lub hasło.', 401);

  db.prepare("UPDATE uzytkownicy SET ostatnie_logowanie = datetime('now', 'localtime') WHERE id = ?").run(w.id);
  return publiczny(w);
}

module.exports = { zarejestruj, zaloguj };

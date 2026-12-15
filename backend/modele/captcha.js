const crypto = require('crypto');
const { db } = require('../../baza/db');
const { BladApi } = require('../narzedzia');
const { sha256 } = require('../hasla');

const ZNAKI = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const DLUGOSC_KODU = 5;
const WAZNOSC = 10 * 60 * 1000;
const SZEROKOSC = 180;
const WYSOKOSC = 56;
const KOLORY_TEKSTU = ['#1e3a8a', '#0e7490', '#6d28d9', '#9a3412', '#047857', '#be123c'];
const KOLORY_SZUMU = ['#60a5fa', '#22d3ee', '#a78bfa', '#fb923c', '#34d399', '#f472b6'];

const losowa = (od, do_) => od + Math.random() * (do_ - od);
const wybierz = (lista) => lista[crypto.randomInt(lista.length)];

function losowyKod() {
  let kod = '';
  for (let i = 0; i < DLUGOSC_KODU; i++) kod += ZNAKI[crypto.randomInt(ZNAKI.length)];
  return kod;
}

function obrazek(kod) {
  const elementy = [];
  for (let i = 0; i < 6; i++) {
    elementy.push(
      `<path d="M${losowa(0, 40).toFixed(1)} ${losowa(5, WYSOKOSC - 5).toFixed(1)} Q${losowa(50, 130).toFixed(1)} ${losowa(0, WYSOKOSC).toFixed(1)} ${losowa(140, SZEROKOSC).toFixed(1)} ${losowa(5, WYSOKOSC - 5).toFixed(1)}" stroke="${wybierz(KOLORY_SZUMU)}" stroke-width="${losowa(1, 2.2).toFixed(1)}" fill="none" opacity="0.75"/>`
    );
  }
  for (let i = 0; i < 40; i++) {
    elementy.push(
      `<circle cx="${losowa(0, SZEROKOSC).toFixed(1)}" cy="${losowa(0, WYSOKOSC).toFixed(1)}" r="${losowa(0.6, 1.8).toFixed(1)}" fill="${wybierz(KOLORY_SZUMU)}" opacity="0.8"/>`
    );
  }
  const krok = (SZEROKOSC - 30) / kod.length;
  [...kod].forEach((znak, i) => {
    const x = 18 + i * krok + losowa(-3, 3);
    const y = 38 + losowa(-5, 5);
    const kat = losowa(-28, 28).toFixed(1);
    elementy.push(
      `<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" transform="rotate(${kat} ${x.toFixed(1)} ${(y - 10).toFixed(1)})" font-family="Verdana, Arial, sans-serif" font-size="${Math.round(losowa(25, 31))}" font-weight="700" fill="${wybierz(KOLORY_TEKSTU)}">${znak}</text>`
    );
  });
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${SZEROKOSC}" height="${WYSOKOSC}" viewBox="0 0 ${SZEROKOSC} ${WYSOKOSC}"><rect width="100%" height="100%" rx="8" fill="#eef2f9"/>${elementy.join('')}</svg>`;
  return `data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}`;
}

function utworz() {
  const teraz = Date.now();
  db.prepare('DELETE FROM captcha WHERE wygasa < ?').run(teraz);
  const id = crypto.randomUUID();
  const kod = losowyKod();
  db.prepare('INSERT INTO captcha (id, kod_hash, wygasa) VALUES (?, ?, ?)').run(id, sha256(kod), teraz + WAZNOSC);
  return { id, obrazek: obrazek(kod), waznosc: WAZNOSC / 1000 };
}

function sprawdz(id, kod) {
  if (typeof id !== 'string' || typeof kod !== 'string' || !kod.trim()) {
    throw new BladApi('Przepisz kod z obrazka.');
  }
  const wiersz = db.prepare('SELECT kod_hash, wygasa FROM captcha WHERE id = ?').get(id);
  db.prepare('DELETE FROM captcha WHERE id = ?').run(id);
  if (!wiersz || wiersz.wygasa < Date.now()) {
    throw new BladApi('Kod z obrazka wygasł. Przepisz nowy kod.');
  }
  const podany = Buffer.from(sha256(kod.trim().toUpperCase()));
  const oczekiwany = Buffer.from(wiersz.kod_hash);
  if (podany.length !== oczekiwany.length || !crypto.timingSafeEqual(podany, oczekiwany)) {
    throw new BladApi('Nieprawidłowy kod z obrazka.');
  }
}

module.exports = { utworz, sprawdz };

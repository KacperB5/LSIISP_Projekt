const crypto = require('crypto');
const { promisify } = require('util');

const scrypt = promisify(crypto.scrypt);

const N = 16384;
const R = 8;
const P = 1;
const DLUGOSC = 64;

async function hashuj(haslo) {
  const sol = crypto.randomBytes(16);
  const hash = await scrypt(haslo, sol, DLUGOSC, { N, r: R, p: P });
  return ['scrypt', N, R, P, sol.toString('base64'), hash.toString('base64')].join('$');
}

async function sprawdz(haslo, zapis) {
  const czesci = String(zapis).split('$');
  if (czesci.length !== 6 || czesci[0] !== 'scrypt') return false;
  const [, n, r, p, sol, wzor] = czesci;
  const oczekiwany = Buffer.from(wzor, 'base64');
  const hash = await scrypt(haslo, Buffer.from(sol, 'base64'), oczekiwany.length, { N: Number(n), r: Number(r), p: Number(p) });
  return hash.length === oczekiwany.length && crypto.timingSafeEqual(hash, oczekiwany);
}

let zastepczy = null;
const hashZastepczy = () => (zastepczy ??= hashuj(crypto.randomBytes(16).toString('hex')));

const sha256 = (tekst) => crypto.createHash('sha256').update(tekst).digest('hex');

module.exports = { hashuj, sprawdz, hashZastepczy, sha256 };

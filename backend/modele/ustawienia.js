const { db } = require('../../baza/db');
const { BladApi, liczbaNieujemna } = require('../narzedzia');

const DOMYSLNE = { motyw: 'ciemny', progKosztu: 15, progGodzin: 5, alertDni: 3 };

const KOLUMNY = { motyw: 'motyw', progKosztu: 'prog_kosztu', progGodzin: 'prog_godzin', alertDni: 'alert_dni' };

function pobierz(uid) {
  db.prepare('INSERT OR IGNORE INTO ustawienia (uzytkownik_id) VALUES (?)').run(uid);
  const w = db.prepare('SELECT * FROM ustawienia WHERE uzytkownik_id = ?').get(uid);
  return {
    motyw: w.motyw,
    progKosztu: w.prog_kosztu,
    progGodzin: w.prog_godzin,
    alertDni: w.alert_dni,
    zrodlo: 'Serwer aplikacji (baza SQLite)',
  };
}

function waliduj(b) {
  const bledy = [];
  if (b.motyw !== undefined && !['jasny', 'ciemny'].includes(b.motyw)) bledy.push('Nieprawidłowy motyw.');
  for (const k of ['progKosztu', 'progGodzin', 'alertDni']) {
    if (b[k] !== undefined && !liczbaNieujemna(b[k])) {
      bledy.push('Progi muszą być liczbami nieujemnymi.');
      break;
    }
  }
  if (b.alertDni !== undefined && liczbaNieujemna(b.alertDni) && !Number.isInteger(Number(b.alertDni))) {
    bledy.push('Liczba dni musi być całkowita.');
  }
  return bledy;
}

function zapisz(uid, b = {}) {
  const bledy = waliduj(b);
  if (bledy.length) throw new BladApi(bledy);
  pobierz(uid);
  const zmiany = Object.keys(KOLUMNY).filter((k) => b[k] !== undefined);
  if (zmiany.length) {
    const sql = `UPDATE ustawienia SET ${zmiany.map((k) => `${KOLUMNY[k]} = ?`).join(', ')} WHERE uzytkownik_id = ?`;
    db.prepare(sql).run(...zmiany.map((k) => (k === 'motyw' ? b[k] : Number(b[k]))), uid);
  }
  return pobierz(uid);
}

const resetuj = (uid) => zapisz(uid, DOMYSLNE);

module.exports = { DOMYSLNE, pobierz, zapisz, resetuj };

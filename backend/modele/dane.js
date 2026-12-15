const { db, wgrajDanePrzykladowe, wTransakcji } = require('../../baza/db');
const ustawienia = require('./ustawienia');

function resetuj(uid) {
  const { motyw } = ustawienia.pobierz(uid);
  wTransakcji(() => {
    db.prepare('DELETE FROM uslugi WHERE uzytkownik_id = ?').run(uid);
    wgrajDanePrzykladowe(uid);
  });
  ustawienia.resetuj(uid);
  return ustawienia.zapisz(uid, { motyw });
}

module.exports = { resetuj };

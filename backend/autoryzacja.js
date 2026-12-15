const sesje = require('./modele/sesje');
const { BladApi } = require('./narzedzia');

function wymagaLogowania(req, res, next) {
  const uzytkownik = sesje.uzytkownik(req);
  if (!uzytkownik) throw new BladApi('Zaloguj się, aby kontynuować.', 401);
  req.uzytkownik = uzytkownik;
  next();
}

module.exports = { wymagaLogowania };

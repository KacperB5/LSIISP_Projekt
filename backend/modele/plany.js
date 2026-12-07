const { zaokraglij } = require('../narzedzia');

const SPRAWDZONO = '2026-12-07';

const PLANY = [
  { id: 'ea-play-m', dostawca: 'EA', nazwa: 'EA Play', okres: 'miesieczny', cena: 24.9, waluta: 'PLN', zawiera: null, opis: 'Biblioteka gier EA, 10 h próbne nowości, 10% zniżki w sklepie EA', strona: 'https://www.ea.com/pl-pl/ea-play' },
  { id: 'ea-play-r', dostawca: 'EA', nazwa: 'EA Play', okres: 'roczny', cena: 179.9, waluta: 'PLN', zawiera: null, opis: 'EA Play płatne z góry za rok', strona: 'https://www.ea.com/pl-pl/ea-play' },
  { id: 'ea-play-pro-m', dostawca: 'EA', nazwa: 'EA Play Pro', okres: 'miesieczny', cena: 85, waluta: 'PLN', zawiera: 'EA Play', opis: 'Nowe gry EA w dniu premiery w pełnych wersjach (tylko PC)', strona: 'https://www.ea.com/pl-pl/ea-play' },
  { id: 'ea-play-pro-r', dostawca: 'EA', nazwa: 'EA Play Pro', okres: 'roczny', cena: 559.9, waluta: 'PLN', zawiera: 'EA Play', opis: 'EA Play Pro płatne z góry za rok', strona: 'https://www.ea.com/pl-pl/ea-play' },
  { id: 'ubisoft-classics-m', dostawca: 'Ubisoft', nazwa: 'Ubisoft+ Classics', okres: 'miesieczny', cena: 33.9, waluta: 'PLN', zawiera: null, opis: 'Katalog starszych gier Ubisoftu, bez premier i DLC', strona: 'https://www.ubisoft.com/pl-pl/ubisoft-plus' },
  { id: 'ubisoft-premium-m', dostawca: 'Ubisoft', nazwa: 'Ubisoft+ Premium', okres: 'miesieczny', cena: 74.9, waluta: 'PLN', zawiera: 'Ubisoft+ Classics', opis: 'Nowe gry Ubisoftu w dniu premiery, edycje premium i DLC', strona: 'https://www.ubisoft.com/pl-pl/ubisoft-plus' },
  { id: 'xbox-pc-m', dostawca: 'Xbox', nazwa: 'PC Game Pass', okres: 'miesieczny', cena: 53.99, waluta: 'PLN', zawiera: 'EA Play', opis: 'Ponad 300 gier na PC, premiery Xbox w dniu wydania', strona: 'https://www.xbox.com/pl-PL/xbox-game-pass' },
  { id: 'xbox-essential-m', dostawca: 'Xbox', nazwa: 'Xbox Game Pass Essential', okres: 'miesieczny', cena: 36.99, waluta: 'PLN', zawiera: null, opis: 'Gra online na konsoli i mniejszy katalog gier', strona: 'https://www.xbox.com/pl-PL/xbox-game-pass' },
  { id: 'xbox-premium-m', dostawca: 'Xbox', nazwa: 'Xbox Game Pass Premium', okres: 'miesieczny', cena: 54.99, waluta: 'PLN', zawiera: null, opis: 'Większy katalog gier na konsolę i PC', strona: 'https://www.xbox.com/pl-PL/xbox-game-pass' },
  { id: 'xbox-ultimate-m', dostawca: 'Xbox', nazwa: 'Xbox Game Pass Ultimate', okres: 'miesieczny', cena: 84.99, waluta: 'PLN', zawiera: 'EA Play', opis: 'Wszystkie gry Game Pass na konsolę, PC i w chmurze', strona: 'https://www.xbox.com/pl-PL/xbox-game-pass' },
  { id: 'humble-choice-m', dostawca: 'Humble', nazwa: 'Humble Choice', okres: 'miesieczny', cena: 11.99, waluta: 'USD', model: 'pakiet', zawiera: null, opis: 'Co miesiąc zestaw gier na własność (klucze Steam)', strona: 'https://www.humblebundle.com/membership' },
  { id: 'humble-choice-r', dostawca: 'Humble', nazwa: 'Humble Choice', okres: 'roczny', cena: 129.99, waluta: 'USD', model: 'pakiet', zawiera: null, opis: 'Humble Choice płatne z góry za rok', strona: 'https://www.humblebundle.com/membership' },
];

const uprosc = (t) => t.toLowerCase().replace(/[^a-z0-9]+/g, '');

function lista(szukaj, kursUsd) {
  const s = uprosc(szukaj || '');
  return PLANY.filter((p) => !s || uprosc(`${p.dostawca}${p.nazwa}`).includes(s) || uprosc(p.nazwa).includes(s)).map((p) => {
    const cenaPln = p.waluta === 'PLN' ? p.cena : kursUsd ? zaokraglij(p.cena * kursUsd) : null;
    return {
      id: p.id,
      dostawca: p.dostawca,
      nazwa: p.nazwa,
      model: p.model || 'abonament',
      okres: p.okres,
      cena: p.cena,
      waluta: p.waluta,
      cenaPln,
      kosztMiesieczny: cenaPln === null ? null : zaokraglij(p.okres === 'roczny' ? cenaPln / 12 : cenaPln),
      zawiera: p.zawiera,
      opis: p.opis,
      strona: p.strona,
      sprawdzono: SPRAWDZONO,
    };
  });
}

module.exports = { lista };

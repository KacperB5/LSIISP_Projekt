-- dane przykładowe dla jednego konta, id konta w tymczasowej tabeli dane_dla

INSERT INTO uslugi (uzytkownik_id, nazwa, model, oplata, okres, odnowienie, status, zawiera)
SELECT d.uzytkownik_id, v.column1, v.column2, v.column3, 'miesieczny', v.column4, v.column5, v.column6
FROM temp.dane_dla d
CROSS JOIN (VALUES
  ('PC Game Pass',  'abonament', 70, date('now', 'localtime', '+3 days'),  'aktywna',    'EA Play'),
  ('EA Play',       'abonament', 25, date('now', 'localtime', '+16 days'), 'aktywna',    NULL),
  ('Ubisoft+',      'abonament', 60, date('now', 'localtime', '+11 days'), 'aktywna',    NULL),
  ('Humble Choice', 'pakiet',    50, NULL,                                 'wstrzymana', NULL)
) v;

-- gry z obecnego miesiąca
INSERT INTO wpisy (gra, usluga_id, miesiac, godziny, cena, ukonczona)
SELECT v.column1, u.id, strftime('%Y-%m', 'now', 'localtime'), v.column3, v.column4, v.column5
FROM (VALUES
  ('Forza Horizon 5',         'PC Game Pass', 14, 249, 0),
  ('Hi-Fi Rush',              'PC Game Pass',  9,  50, 1),
  ('Pentiment',               'PC Game Pass',  5,  30, 0),
  ('Assassin''s Creed Mirage', 'Ubisoft+',      3, 119, 0)
) v
JOIN uslugi u ON u.nazwa = v.column2 AND u.uzytkownik_id = (SELECT uzytkownik_id FROM temp.dane_dla);

-- dane na start, te same co w danych przykładowych frontendu
-- daty liczone od dzisiaj, żeby flagi i odnowienia zawsze miały sens

INSERT INTO uslugi (id, nazwa, model, oplata, okres, odnowienie, status, zawiera) VALUES
  (1, 'PC Game Pass',  'abonament', 70, 'miesieczny', date('now', 'localtime', '+3 days'),  'aktywna',    'EA Play'),
  (2, 'EA Play',       'abonament', 25, 'miesieczny', date('now', 'localtime', '+16 days'), 'aktywna',    NULL),
  (3, 'Ubisoft+',      'abonament', 60, 'miesieczny', date('now', 'localtime', '+11 days'), 'aktywna',    NULL),
  (4, 'Humble Choice', 'pakiet',    50, 'miesieczny', NULL,                                 'wstrzymana', NULL);

-- gry z obecnego miesiąca
INSERT INTO wpisy (gra, usluga_id, miesiac, godziny, cena, ukonczona) VALUES
  ('Forza Horizon 5',         1, strftime('%Y-%m', 'now', 'localtime'), 14, 249, 0),
  ('Hi-Fi Rush',              1, strftime('%Y-%m', 'now', 'localtime'),  9,  50, 1),
  ('Pentiment',               1, strftime('%Y-%m', 'now', 'localtime'),  5,  30, 0),
  ('Assassin''s Creed Mirage', 3, strftime('%Y-%m', 'now', 'localtime'),  3, 119, 0);

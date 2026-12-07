-- schemat bazy: usługi, rejestr grania i ustawienia

PRAGMA foreign_keys = ON;

-- usługi (abonamenty i pakiety gier)
CREATE TABLE IF NOT EXISTS uslugi (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  nazwa       TEXT    NOT NULL CHECK (length(trim(nazwa)) > 0),
  model       TEXT    NOT NULL DEFAULT 'abonament' CHECK (model IN ('abonament', 'pakiet')),
  oplata      REAL    NOT NULL DEFAULT 0 CHECK (oplata >= 0),
  okres       TEXT    NOT NULL DEFAULT 'miesieczny' CHECK (okres IN ('miesieczny', 'roczny')),
  odnowienie  TEXT    CHECK (odnowienie IS NULL OR date(odnowienie) IS odnowienie), -- RRRR-MM-DD
  status      TEXT    NOT NULL DEFAULT 'aktywna' CHECK (status IN ('aktywna', 'wstrzymana')),
  zawiera     TEXT,                                                                   -- np. PC Game Pass zawiera EA Play
  utworzono   TEXT    NOT NULL DEFAULT (datetime('now', 'localtime'))
);

-- rejestr grania: jedna gra w jednej usłudze w danym miesiącu
CREATE TABLE IF NOT EXISTS wpisy (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  gra        TEXT    NOT NULL CHECK (length(trim(gra)) > 0),
  usluga_id  INTEGER NOT NULL REFERENCES uslugi(id) ON DELETE CASCADE,
  miesiac    TEXT    NOT NULL CHECK (date(miesiac || '-01') IS miesiac || '-01'),       -- RRRR-MM
  godziny    REAL    NOT NULL DEFAULT 0 CHECK (godziny >= 0),
  cena       REAL    NOT NULL DEFAULT 0 CHECK (cena >= 0),                           -- cena rynkowa gry
  ukonczona  INTEGER NOT NULL DEFAULT 0 CHECK (ukonczona IN (0, 1)),
  utworzono  TEXT    NOT NULL DEFAULT (datetime('now', 'localtime'))
);

-- szybsze wyszukiwanie wpisów z miesiąca i wpisów danej usługi
CREATE INDEX IF NOT EXISTS wpisy_miesiac ON wpisy (miesiac);
CREATE INDEX IF NOT EXISTS wpisy_usluga ON wpisy (usluga_id);

-- ustawienia, zawsze jeden wiersz z id = 1
CREATE TABLE IF NOT EXISTS ustawienia (
  id           INTEGER PRIMARY KEY CHECK (id = 1),
  motyw        TEXT    NOT NULL DEFAULT 'ciemny' CHECK (motyw IN ('jasny', 'ciemny')),
  prog_kosztu  REAL    NOT NULL DEFAULT 15 CHECK (prog_kosztu >= 0),   -- zł za godzinę, powyżej żółta flaga
  prog_godzin  REAL    NOT NULL DEFAULT 5 CHECK (prog_godzin >= 0),    -- od ilu godzin gra się liczy
  alert_dni    INTEGER NOT NULL DEFAULT 3 CHECK (alert_dni >= 0)       -- ile dni przed płatnością flaga
);

INSERT OR IGNORE INTO ustawienia (id) VALUES (1);

-- koszt miesięczny usługi (roczna opłata dzielona na 12)
CREATE VIEW IF NOT EXISTS uslugi_koszt AS
SELECT
  u.*,
  CASE WHEN u.okres = 'roczny' THEN u.oplata / 12.0 ELSE u.oplata END AS koszt_miesieczny
FROM uslugi u;

-- wpisy z nazwą usługi i informacją, czy gra się liczy do wartości
CREATE VIEW IF NOT EXISTS wpisy_szczegoly AS
SELECT
  w.*,
  u.nazwa AS usluga,
  CASE WHEN w.ukonczona = 1 OR w.godziny >= s.prog_godzin THEN 1 ELSE 0 END AS zaliczona
FROM wpisy w
JOIN uslugi u ON u.id = w.usluga_id
CROSS JOIN ustawienia s;

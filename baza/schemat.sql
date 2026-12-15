-- schemat bazy: konta, sesje, captcha, usługi, rejestr grania i ustawienia

PRAGMA foreign_keys = ON;

-- konta użytkowników, hasło tylko jako hash
CREATE TABLE IF NOT EXISTS uzytkownicy (
  id                  INTEGER PRIMARY KEY AUTOINCREMENT,
  nazwa               TEXT    NOT NULL UNIQUE COLLATE NOCASE CHECK (length(nazwa) BETWEEN 3 AND 30),
  email               TEXT    NOT NULL UNIQUE COLLATE NOCASE CHECK (length(email) <= 254 AND email LIKE '%_@_%._%'),
  haslo_hash          TEXT    NOT NULL CHECK (length(haslo_hash) > 0),
  utworzono           TEXT    NOT NULL DEFAULT (datetime('now', 'localtime')),
  ostatnie_logowanie  TEXT
);

-- zalogowane sesje, w bazie tylko hash tokenu z ciasteczka
CREATE TABLE IF NOT EXISTS sesje (
  token_hash     TEXT    PRIMARY KEY,
  uzytkownik_id  INTEGER NOT NULL REFERENCES uzytkownicy(id) ON DELETE CASCADE,
  wygasa         INTEGER NOT NULL,                                                 -- czas w ms
  utworzono      TEXT    NOT NULL DEFAULT (datetime('now', 'localtime'))
);

CREATE INDEX IF NOT EXISTS sesje_uzytkownik ON sesje (uzytkownik_id);
CREATE INDEX IF NOT EXISTS sesje_wygasa ON sesje (wygasa);

-- kody captcha, każdy do jednego użycia
CREATE TABLE IF NOT EXISTS captcha (
  id        TEXT    PRIMARY KEY,
  kod_hash  TEXT    NOT NULL,
  wygasa    INTEGER NOT NULL                                                       -- czas w ms
);

CREATE INDEX IF NOT EXISTS captcha_wygasa ON captcha (wygasa);

-- próby logowania, do blokady po kilku nieudanych
CREATE TABLE IF NOT EXISTS proby_logowania (
  id     INTEGER PRIMARY KEY AUTOINCREMENT,
  email  TEXT    NOT NULL COLLATE NOCASE,
  ip     TEXT,
  udana  INTEGER NOT NULL CHECK (udana IN (0, 1)),
  czas   INTEGER NOT NULL                                                          -- czas w ms
);

CREATE INDEX IF NOT EXISTS proby_email_czas ON proby_logowania (email, czas);

-- usługi (abonamenty i pakiety gier) danego użytkownika
CREATE TABLE IF NOT EXISTS uslugi (
  id             INTEGER PRIMARY KEY AUTOINCREMENT,
  uzytkownik_id  INTEGER NOT NULL REFERENCES uzytkownicy(id) ON DELETE CASCADE,
  nazwa          TEXT    NOT NULL CHECK (length(trim(nazwa)) > 0),
  model          TEXT    NOT NULL DEFAULT 'abonament' CHECK (model IN ('abonament', 'pakiet')),
  oplata         REAL    NOT NULL DEFAULT 0 CHECK (oplata >= 0),
  okres          TEXT    NOT NULL DEFAULT 'miesieczny' CHECK (okres IN ('miesieczny', 'roczny')),
  odnowienie     TEXT    CHECK (odnowienie IS NULL OR date(odnowienie) IS odnowienie), -- RRRR-MM-DD
  status         TEXT    NOT NULL DEFAULT 'aktywna' CHECK (status IN ('aktywna', 'wstrzymana')),
  zawiera        TEXT,
  utworzono      TEXT    NOT NULL DEFAULT (datetime('now', 'localtime'))
);

CREATE INDEX IF NOT EXISTS uslugi_uzytkownik ON uslugi (uzytkownik_id);

-- rejestr grania: jedna gra w jednej usłudze w danym miesiącu
CREATE TABLE IF NOT EXISTS wpisy (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  gra        TEXT    NOT NULL CHECK (length(trim(gra)) > 0),
  usluga_id  INTEGER NOT NULL REFERENCES uslugi(id) ON DELETE CASCADE,
  miesiac    TEXT    NOT NULL CHECK (date(miesiac || '-01') IS miesiac || '-01'),  -- RRRR-MM
  godziny    REAL    NOT NULL DEFAULT 0 CHECK (godziny >= 0),
  cena       REAL    NOT NULL DEFAULT 0 CHECK (cena >= 0),
  ukonczona  INTEGER NOT NULL DEFAULT 0 CHECK (ukonczona IN (0, 1)),
  utworzono  TEXT    NOT NULL DEFAULT (datetime('now', 'localtime'))
);

CREATE INDEX IF NOT EXISTS wpisy_miesiac ON wpisy (miesiac);
CREATE INDEX IF NOT EXISTS wpisy_usluga ON wpisy (usluga_id);

-- ustawienia, jeden wiersz na użytkownika
CREATE TABLE IF NOT EXISTS ustawienia (
  uzytkownik_id  INTEGER PRIMARY KEY REFERENCES uzytkownicy(id) ON DELETE CASCADE,
  motyw          TEXT    NOT NULL DEFAULT 'ciemny' CHECK (motyw IN ('jasny', 'ciemny')),
  prog_kosztu    REAL    NOT NULL DEFAULT 15 CHECK (prog_kosztu >= 0),
  prog_godzin    REAL    NOT NULL DEFAULT 5 CHECK (prog_godzin >= 0),
  alert_dni      INTEGER NOT NULL DEFAULT 3 CHECK (alert_dni >= 0)
);

-- nowe konto od razu dostaje domyślne ustawienia
CREATE TRIGGER IF NOT EXISTS uzytkownicy_ustawienia
AFTER INSERT ON uzytkownicy
BEGIN
  INSERT INTO ustawienia (uzytkownik_id) VALUES (NEW.id);
END;

-- koszt miesięczny usługi (roczna opłata dzielona na 12)
CREATE VIEW IF NOT EXISTS uslugi_koszt AS
SELECT
  u.*,
  CASE WHEN u.okres = 'roczny' THEN u.oplata / 12.0 ELSE u.oplata END AS koszt_miesieczny
FROM uslugi u;

-- wpisy z nazwą usługi, właścicielem i informacją, czy gra się liczy do wartości
CREATE VIEW IF NOT EXISTS wpisy_szczegoly AS
SELECT
  w.*,
  u.nazwa AS usluga,
  u.uzytkownik_id,
  CASE WHEN w.ukonczona = 1 OR w.godziny >= s.prog_godzin THEN 1 ELSE 0 END AS zaliczona
FROM wpisy w
JOIN uslugi u ON u.id = w.usluga_id
JOIN ustawienia s ON s.uzytkownik_id = u.uzytkownik_id;

-- aktywne sesje z danymi konta
CREATE VIEW IF NOT EXISTS sesje_uzytkownikow AS
SELECT
  s.token_hash,
  s.wygasa,
  u.id,
  u.nazwa,
  u.email,
  u.utworzono
FROM sesje s
JOIN uzytkownicy u ON u.id = s.uzytkownik_id;

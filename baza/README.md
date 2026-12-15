# Baza danych (SQLite)

Baza korzysta z wbudowanego w Node modułu `node:sqlite`, więc nic nie trzeba doinstalowywać.

## Pliki

| plik | co robi |
|---|---|
| `schemat.sql` | tabele, ograniczenia, indeksy, wyzwalacz i widoki |
| `dane.sql` | dane przykładowe dla jednego konta (wgrywane przy rejestracji) |
| `db.js` | otwiera bazę, zakłada tabele, przenosi starą bazę na nową wersję |
| `reset.js` | usuwa bazę i tworzy ją od nowa, bez kont |

Wersja schematu jest zapisana w `PRAGMA user_version` (teraz 2). Baza z wersji 1 (bez kont) jest
przy starcie zamieniana na nową, a stare dane usług i wpisów są usuwane, bo nie należały do żadnego konta.

Reset bazy (serwer musi być wyłączony):

```
npm run baza:reset
```

## Tabele

**uzytkownicy**

| kolumna | typ | uwagi |
|---|---|---|
| id | INTEGER | klucz |
| nazwa | TEXT | 3–30 znaków, unikalna bez względu na wielkość liter |
| email | TEXT | unikalny bez względu na wielkość liter |
| haslo_hash | TEXT | hash scrypt z solą, nigdy samo hasło |
| utworzono | TEXT | ustawiane automatycznie |
| ostatnie_logowanie | TEXT | data ostatniego udanego logowania |

**sesje**

| kolumna | typ | uwagi |
|---|---|---|
| token_hash | TEXT | klucz, sha256 z tokenu z ciasteczka |
| uzytkownik_id | INTEGER | usunięcie konta usuwa jego sesje |
| wygasa | INTEGER | czas w ms |
| utworzono | TEXT | ustawiane automatycznie |

**captcha**

| kolumna | typ | uwagi |
|---|---|---|
| id | TEXT | klucz (UUID) |
| kod_hash | TEXT | sha256 z kodu z obrazka |
| wygasa | INTEGER | czas w ms, kod jest jednorazowy |

**proby_logowania**

| kolumna | typ | uwagi |
|---|---|---|
| id | INTEGER | klucz |
| email | TEXT | na jaki adres próbowano się zalogować |
| ip | TEXT | adres klienta |
| udana | INTEGER | 0 / 1 |
| czas | INTEGER | czas w ms, do blokady po 5 nieudanych próbach |

**uslugi**

| kolumna | typ | uwagi |
|---|---|---|
| id | INTEGER | klucz |
| uzytkownik_id | INTEGER | właściciel; usunięcie konta usuwa jego usługi |
| nazwa | TEXT | wymagana |
| model | TEXT | `abonament` / `pakiet` |
| oplata | REAL | zł, nie mniej niż 0 |
| okres | TEXT | `miesieczny` / `roczny` |
| odnowienie | TEXT | data `RRRR-MM-DD` albo NULL |
| status | TEXT | `aktywna` / `wstrzymana` |
| zawiera | TEXT | np. „EA Play” przy PC Game Pass |
| utworzono | TEXT | ustawiane automatycznie |

**wpisy** (rejestr grania)

| kolumna | typ | uwagi |
|---|---|---|
| id | INTEGER | klucz |
| gra | TEXT | wymagana |
| usluga_id | INTEGER | odwołanie do `uslugi.id`; usunięcie usługi usuwa jej wpisy |
| miesiac | TEXT | `RRRR-MM` |
| godziny | REAL | nie mniej niż 0 |
| cena | REAL | cena rynkowa gry w zł |
| ukonczona | INTEGER | 0 / 1 |
| utworzono | TEXT | ustawiane automatycznie |

**ustawienia** (jeden wiersz na konto, tworzony wyzwalaczem `uzytkownicy_ustawienia` przy zakładaniu konta)

| kolumna | domyślnie | znaczenie |
|---|---|---|
| uzytkownik_id | – | klucz, odwołanie do `uzytkownicy.id` |
| motyw | `ciemny` | `jasny` / `ciemny` |
| prog_kosztu | 15 | zł za godzinę, powyżej gra jest „droga” |
| prog_godzin | 5 | od ilu godzin gra liczy się do wartości |
| alert_dni | 3 | ile dni przed płatnością pokazać ostrzeżenie |

## Widoki

- `uslugi_koszt`: wszystkie kolumny usługi plus `koszt_miesieczny` (opłata roczna podzielona na 12)
- `wpisy_szczegoly`: wszystkie kolumny wpisu plus `uzytkownik_id`, `usluga` (nazwa) i `zaliczona` (1, gdy gra ukończona albo ma co najmniej `prog_godzin` godzin tego konta)
- `sesje_uzytkownikow`: sesja razem z danymi konta (bez hasła), używana przy sprawdzaniu ciasteczka

## Użycie w serwerze

```js
const { db, wgrajDanePrzykladowe, wTransakcji } = require('./baza/db');

const uslugi = db.prepare('SELECT * FROM uslugi_koszt WHERE uzytkownik_id = ? ORDER BY nazwa').all(uid);

const wpisy = db.prepare('SELECT * FROM wpisy_szczegoly WHERE uzytkownik_id = ? AND miesiac = ?').all(uid, '2026-12');

const noweId = wTransakcji(() => {
  const id = Number(db.prepare('INSERT INTO uzytkownicy (nazwa, email, haslo_hash) VALUES (?, ?, ?)').run(nazwa, email, hash).lastInsertRowid);
  wgrajDanePrzykladowe(id);
  return id;
});

db.prepare('UPDATE ustawienia SET prog_kosztu = ? WHERE uzytkownik_id = ?').run(20, uid);
```

Nazwy w bazie są pisane z podkreślnikiem (`usluga_id`, `prog_kosztu`), a frontend oczekuje camelCase (`uslugaId`, `progKosztu`)
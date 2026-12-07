# Baza danych (SQLite)

Baza korzysta z wbudowanego w Node modułu `node:sqlite`, więc nic nie trzeba doinstalowywać.

## Pliki

| plik | co robi |
|---|---|
| `schemat.sql` | tabele, ograniczenia, indeksy i widoki |
| `dane.sql` | dane na start (te same co dane przykładowe frontendu) |
| `db.js` | otwiera bazę, zakłada tabele, przy pustej bazie wgrywa dane |
| `reset.js` | usuwa bazę i tworzy ją od nowa |

Reset bazy (serwer musi być wyłączony):

```
npm run baza:reset
```

## Tabele

**uslugi**

| kolumna | typ | uwagi |
|---|---|---|
| id | INTEGER | klucz |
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

**ustawienia** (zawsze jeden wiersz, `id = 1`)

| kolumna | domyślnie | znaczenie |
|---|---|---|
| motyw | `ciemny` | `jasny` / `ciemny` |
| prog_kosztu | 15 | zł za godzinę, powyżej gra jest „droga” |
| prog_godzin | 5 | od ilu godzin gra liczy się do wartości |
| alert_dni | 3 | ile dni przed płatnością pokazać ostrzeżenie |

## Widoki

- `uslugi_koszt`: wszystkie kolumny usługi plus `koszt_miesieczny` (opłata roczna podzielona na 12)
- `wpisy_szczegoly`: wszystkie kolumny wpisu plus `usluga` (nazwa) i `zaliczona` (1, gdy gra ukończona albo ma co najmniej `prog_godzin` godzin)

## Użycie w serwerze

```js
const { db } = require('./baza/db');

const uslugi = db.prepare('SELECT * FROM uslugi_koszt ORDER BY nazwa').all();

const wpisy = db.prepare('SELECT * FROM wpisy_szczegoly WHERE miesiac = ?').all('2026-12');

const wynik = db
  .prepare('INSERT INTO uslugi (nazwa, model, oplata, okres, odnowienie, status) VALUES (?, ?, ?, ?, ?, ?)')
  .run('Game Pass', 'abonament', 70, 'miesieczny', '2026-12-31', 'aktywna');
const noweId = wynik.lastInsertRowid;

db.prepare('UPDATE ustawienia SET prog_kosztu = ? WHERE id = 1').run(20);
```

Nazwy w bazie są pisane z podkreślnikiem (`usluga_id`, `prog_kosztu`), a frontend oczekuje camelCase (`uslugaId`, `progKosztu`)
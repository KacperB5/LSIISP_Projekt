# LSIISP_Projekt – Abonamenty growe

Aplikacja do kontroli wydatków i opłacalności abonamentów growych.

- **Frontend** – React + Vite, folder `client/`
- **Backend** (`server.js`) i **baza danych** – robią koledzy z zespołu

## Uruchomienie frontendu

```
npm install
npm run dev
```

Strona: http://localhost:5173

Domyślnie frontend działa na **danych przykładowych** (`client/src/dane/mock.js`), bez serwera.
Wszystko jest klikalne: dodawanie i edycja usług, wstrzymywanie, rejestr grania, ustawienia, motyw.
Zmiany zapisują się w przeglądarce (localStorage). W *Ustawieniach* jest przycisk
„Przywróć dane przykładowe”.

## Uruchomienie strony z serwera

```
npm run build
npm start
```

Strona: http://localhost:3000. `server.js` wysyła zbudowaną stronę z folderu `client/dist`,
a trasy `/api/...` działają jak wcześniej. Po każdej zmianie we frontendzie trzeba znowu zrobić `npm run build`.

## Podłączenie prawdziwego API

Utwórz plik `client/.env`:

```
VITE_API=true
```

Wtedy frontend wysyła zapytania na `/api/...`, a Vite przekierowuje je na `http://localhost:3000`
(ustawienie `proxy` w `client/vite.config.js`). Kod zapytań: `client/src/dane/http.js`.

## Czego frontend oczekuje od API

Odpowiedzi w JSON. Przy błędzie walidacji: status 400 i `{ "bledy": ["Komunikat…"] }`.

| Metoda | Ścieżka | Body | Odpowiedź |
| --- | --- | --- | --- |
| GET | `/api/uslugi` | – | lista usług (z polem `kosztMiesieczny`) |
| GET | `/api/uslugi/:id` | – | usługa |
| POST | `/api/uslugi` | usługa bez `id` | utworzona usługa |
| PUT | `/api/uslugi/:id` | usługa bez `id` | zapisana usługa |
| PATCH | `/api/uslugi/:id/status` | `{ "status": "aktywna" \| "wstrzymana" }` | usługa |
| DELETE | `/api/uslugi/:id` | – | 204 (usuwa też wpisy tej usługi) |
| GET | `/api/wpisy?miesiac=RRRR-MM` | – | wpisy z polami `usluga` (nazwa) i `zaliczona` |
| POST | `/api/wpisy` | wpis bez `id` | utworzony wpis |
| DELETE | `/api/wpisy/:id` | – | 204 |
| GET | `/api/panel?miesiac=RRRR-MM` | – | dane panelu głównego (niżej) |
| GET | `/api/ustawienia` | – | ustawienia |
| PUT | `/api/ustawienia` | dowolne z pól ustawień | ustawienia |
| POST | `/api/ustawienia/reset` | – | domyślne ustawienia |

**Usługa**

```json
{
  "id": 1,
  "nazwa": "PC Game Pass",
  "model": "abonament",          // "abonament" | "pakiet"
  "oplata": 70,
  "okres": "miesieczny",         // "miesieczny" | "roczny" (roczna opłata liczy się jako /12)
  "odnowienie": "2026-12-09",    // albo null
  "status": "aktywna",           // "aktywna" | "wstrzymana"
  "zawiera": "EA Play",          // albo null
  "kosztMiesieczny": 70          // tylko w GET /api/uslugi
}
```

**Wpis w rejestrze grania**

```json
{
  "id": 1, "gra": "Forza Horizon 5", "usluga_id": 1, "miesiac": "2026-12",
  "godziny": 14, "cena": 249, "ukonczona": false,
  "usluga": "PC Game Pass",      // tylko w GET
  "zaliczona": true              // tylko w GET: ukonczona || godziny >= progGodzin
}
```

**Ustawienia**: `{ "motyw": "ciemny" | "jasny", "progKosztu": 15, "progGodzin": 5, "alertDni": 3 }`

**Panel główny** (`GET /api/panel`) – liczony z aktywnych usług i wpisów z danego miesiąca:

```json
{
  "miesiac": "2026-12",
  "wydatki": 155, "aktywneUslugi": 3,
  "wartosc": 329, "zaliczoneGry": 3,
  "bilans": 174,
  "flagi": [
    { "typ": "brak", "uslugaId": 2, "nazwa": "EA Play", "koszt": 25 },
    { "typ": "drogo", "uslugaId": 3, "nazwa": "Ubisoft+", "kosztGodziny": 20, "prog": 15 },
    { "typ": "platnosc", "uslugaId": 1, "nazwa": "PC Game Pass", "dni": 2, "data": "2026-12-09", "kwota": 70 }
  ],
  "wiersze": [
    { "id": 1, "nazwa": "PC Game Pass", "koszt": 70, "gry": 3, "godziny": 28,
      "kosztGodziny": 2.5, "wartosc": 329, "bilans": 259 }
  ],
  "razem": { "koszt": 155, "gry": 4, "godziny": 31, "kosztGodziny": 5, "wartosc": 329, "bilans": 174 }
}
```

Zasady flag: `brak` – aktywna usługa bez żadnych godzin w miesiącu; `drogo` – koszt 1h większy niż
`progKosztu`; `platnosc` – odnowienie za `0…alertDni` dni. Dokładna logika (jako wzór) jest
w `client/src/dane/mock.js`.

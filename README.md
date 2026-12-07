# LSIISP_Projekt – Abonamenty growe

Aplikacja do kontroli wydatków i opłacalności abonamentów growych.

- **Frontend** – React + Vite, folder `client/`
- **Backend** – Express, folder `backend/`
- **Baza danych** – SQLite, folder `baza/` (opis w `baza/README.md`)

Wymagany Node 22.13 lub nowszy (wbudowany moduł `node:sqlite`).

## Uruchomienie

```
npm install
npm run build
npm start
```

Strona: http://localhost:3000. Serwer wysyła zbudowany frontend z `client/dist` i obsługuje `/api/...`.
Po zmianach we frontendzie trzeba znowu zrobić `npm run build`.

Plik bazy `abonamenty.db` tworzy się sam przy pierwszym starcie, z danymi przykładowymi.

## Praca nad kodem

```
npm run dev
```

Uruchamia razem serwer (port 3000, restart po zmianie plików) i Vite (http://localhost:5173),
który przekierowuje `/api` na serwer. Osobno: `npm run serwer` i `npm run klient`.

Pozostałe skrypty:

| skrypt | co robi |
| --- | --- |
| `npm run baza:reset` | tworzy bazę od nowa (serwer musi być wyłączony) |
| `npm run build` | buduje frontend do `client/dist` |

## Frontend bez serwera

Plik `client/.env` z linią `VITE_API=false` przełącza frontend na dane przykładowe
(`client/src/dane/mock.js`, zapis w localStorage). Ceny gier i cennik abonamentów działają wtedy tylko z serwerem.

## Ceny

- **Ceny gier** – `GET /api/ceny/gry?tytul=...`. Dane z [CheapShark](https://www.cheapshark.com/api)
  (Steam, Ubisoft Store, Epic Games Store, GOG i inne), przeliczone z USD na zł kursem średnim
  [NBP](https://api.nbp.pl). Sklep EA (Origin) jest w CheapShark wyłączony, więc gier EA szuka się w pozostałych sklepach.
  Wyniki są trzymane w pamięci serwera przez godzinę, kurs przez 6 godzin.
- **Cennik abonamentów** – `GET /api/ceny/abonamenty` (opcjonalnie `?szukaj=ea`). EA Play, EA Play Pro,
  Ubisoft+ Classics i Premium, plany Xbox Game Pass i Humble Choice. Ceny są wpisane w `backend/modele/plany.js`
  na podstawie oficjalnych stron (pole `sprawdzono`), Humble Choice w USD przeliczane kursem NBP.

W aplikacji: w *Rejestrze grania* po wpisaniu tytułu pojawiają się gry z cenami, kliknięcie uzupełnia cenę rynkową.
W formularzu usługi podpowiadają się plany z cennika, kliknięcie uzupełnia nazwę, opłatę, okres i model.

## API

Odpowiedzi w JSON. Przy błędzie: `{ "bledy": ["Komunikat…"] }` ze statusem 400 (walidacja), 404 (brak rekordu) albo 502 (nie udało się pobrać cen).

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
| POST | `/api/dane/reset` | – | przywraca dane przykładowe w bazie, zwraca ustawienia |
| GET | `/api/ceny/gry?tytul=` | – | `{ kurs, dataKursu, wyniki: [{ tytul, cenaRegularna, cenaNajnizsza, sklep, oferty: [{ sklep, cena, regularna, promocja }] }] }` |
| GET | `/api/ceny/abonamenty?szukaj=` | – | `{ kurs, plany: [{ dostawca, nazwa, model, okres, cena, waluta, cenaPln, kosztMiesieczny, zawiera, opis, strona, sprawdzono }] }` |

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
`progKosztu`; `platnosc` – odnowienie za `0…alertDni` dni. Logika: `backend/modele/panel.js`.

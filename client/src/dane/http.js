// zapytania do serwera

// wspólna funkcja do fetch, przy błędzie oddaje listę błędów z serwera
async function zapytanie(metoda, url, dane) {
  let res;
  try {
    res = await fetch(url, {
      method: metoda,
      headers: dane ? { 'Content-Type': 'application/json' } : undefined,
      body: dane ? JSON.stringify(dane) : undefined,
    });
  } catch {
    const err = new Error('Brak połączenia z serwerem.');
    err.bledy = [err.message];
    throw err;
  }
  if (res.status === 204) return null;
  const json = await res.json().catch(() => null);
  if (!res.ok) {
    const tekst = res.status === 502 || res.status === 504 ? 'Brak połączenia z serwerem. Uruchom go poleceniem npm run dev.' : `Błąd serwera (${res.status})`;
    const err = new Error(json?.bledy?.join(' ') || tekst);
    err.bledy = json?.bledy || [err.message];
    throw err;
  }
  return json;
}

export const httpApi = {
  // panel główny
  panel: (miesiac) => zapytanie('GET', `/api/panel?miesiac=${miesiac}`),

  // usługi
  uslugi: () => zapytanie('GET', '/api/uslugi'),
  usluga: (id) => zapytanie('GET', `/api/uslugi/${id}`),
  dodajUsluge: (dane) => zapytanie('POST', '/api/uslugi', dane),
  edytujUsluge: (id, dane) => zapytanie('PUT', `/api/uslugi/${id}`, dane),
  ustawStatus: (id, status) => zapytanie('PATCH', `/api/uslugi/${id}/status`, { status }),
  usunUsluge: (id) => zapytanie('DELETE', `/api/uslugi/${id}`),

  // rejestr grania
  wpisy: (miesiac) => zapytanie('GET', `/api/wpisy?miesiac=${miesiac}`),
  dodajWpis: (dane) => zapytanie('POST', '/api/wpisy', dane),
  usunWpis: (id) => zapytanie('DELETE', `/api/wpisy/${id}`),

  // ustawienia
  ustawienia: () => zapytanie('GET', '/api/ustawienia'),
  zapiszUstawienia: (dane) => zapytanie('PUT', '/api/ustawienia', dane),
  resetujUstawienia: () => zapytanie('POST', '/api/ustawienia/reset'),
  resetujDane: () => zapytanie('POST', '/api/dane/reset'),

  cenyGier: (tytul) => zapytanie('GET', `/api/ceny/gry?tytul=${encodeURIComponent(tytul)}`),
  cennikAbonamentow: () => zapytanie('GET', '/api/ceny/abonamenty'),
};

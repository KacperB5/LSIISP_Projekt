import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Ban,
  CalendarClock,
  Clock,
  Flame,
  Gamepad2,
  Plus,
  ShieldCheck,
  Trophy,
  TriangleAlert,
  Wallet,
} from 'lucide-react';
import { api } from '../api.js';
import { useApp } from '../App.jsx';
import { data, godziny, nazwaMiesiaca, odmiana, zl, zl2, zlZnak } from '../format.js';
import { dniDo, inicjaly, odcien } from '../efekty.js';
import Licznik from '../Licznik.jsx';
import WyborMiesiaca from './WyborMiesiaca.jsx';

// zielony na plusie, czerwony na minusie
const kolorBilansu = (v) => (v > 0.005 ? 'plus' : v < -0.005 ? 'minus' : '');

// jedna flaga ostrzegawcza: brak grania, drogi czas gry albo płatność
function Flaga({ f, onWstrzymaj }) {
  if (f.typ === 'brak') {
    return (
      <div className="flaga ton-czerwony">
        <span className="flaga-ikona"><Ban size={18} /></span>
        <div className="flaga-tresc">
          <strong>Brak grania</strong>
          <span>
            {f.nazwa} kosztowało {zl(f.koszt)}, a nie uruchomiłeś żadnej gry – sugerowane wstrzymanie
          </span>
        </div>
        <button className="flaga-akcja" onClick={() => onWstrzymaj(f.uslugaId)}>
          Wstrzymaj
        </button>
      </div>
    );
  }
  if (f.typ === 'drogo') {
    return (
      <div className="flaga ton-zolty">
        <span className="flaga-ikona"><TriangleAlert size={18} /></span>
        <div className="flaga-tresc">
          <strong>Drogi czas gry</strong>
          <span>
            {f.nazwa}: godzina grania kosztuje {zl(f.kosztGodziny)} (próg {zl(f.prog)})
          </span>
        </div>
      </div>
    );
  }
  const kiedy = f.dni === 0 ? 'Płatność dziś' : f.dni === 1 ? 'Płatność jutro' : `Płatność za ${f.dni} dni`;
  return (
    <div className="flaga ton-niebieski">
      <span className="flaga-ikona"><CalendarClock size={18} /></span>
      <div className="flaga-tresc">
        <strong>{kiedy}</strong>
        <span>
          {f.nazwa} odnowi się {data(f.data)} – {zl(f.kwota)}
        </span>
      </div>
    </div>
  );
}

// kafelek z liczbą
function Stat({ ikona: Ikona, ton, tytul, wartosc, format, opis, i }) {
  return (
    <div className={`karta stat glow lift wjazd ${ton}`} style={{ '--i': i }}>
      <span className="stat-ikona"><Ikona size={20} /></span>
      <div className="stat-tytul">{tytul}</div>
      <div className="stat-wartosc">
        {wartosc == null ? '—' : <Licznik wartosc={wartosc} format={format} />}
      </div>
      <div className="stat-opis">{opis}</div>
    </div>
  );
}

// baner z bilansem miesiąca
function Hero({ dane }) {
  const stosunek = dane.wydatki > 0 ? dane.wartosc / dane.wydatki : 0;
  const procent = Math.round(stosunek * 100);
  const opis =
    dane.wydatki === 0
      ? 'Nie masz aktywnych usług w tym miesiącu.'
      : dane.bilans >= 0
        ? 'Twoje abonamenty zwróciły się z nawiązką. Tak trzymaj!'
        : 'W tym miesiącu wydajesz więcej, niż odzyskujesz z grania.';

  return (
    <section className="hero glow wjazd" style={{ '--i': 0 }}>
      {/* ozdobne kształty */}
      <div className="hero-dekor" aria-hidden="true">
        <span className="k1" />
        <span className="k2" />
        <span className="k3" />
      </div>
      <div className="hero-tresc">
        <span className="hero-etykieta">
          <Flame size={14} /> Bilans miesiąca
        </span>
        <div className="hero-wartosc">
          <Licznik wartosc={dane.bilans} format={zlZnak} />
          <span className={`hero-chip ${dane.bilans >= 0 ? 'na-plus' : 'na-minus'}`}>
            {dane.bilans >= 0 ? 'na plusie' : 'na minusie'}
          </span>
        </div>
        <p className="hero-opis">{opis}</p>

        {/* ile kosztów się zwróciło, kreska na środku to 100% */}
        <div className="pasek" role="img" aria-label={`Odzyskano ${procent}% kosztów`}>
          <div className="pasek-wypelnienie" style={{ width: `${Math.min(stosunek / 2, 1) * 100}%` }} />
          <span className="pasek-prog" />
        </div>
        <div className="pasek-legenda">
          <span>
            Odzyskano <strong>{procent}%</strong> kosztów
          </span>
          <span className="pasek-legenda-prog">próg opłacalności</span>
          <span>200%</span>
        </div>
      </div>
    </section>
  );
}

export default function Panel() {
  const { miesiac, setMiesiac, ustawienia } = useApp();
  const [dane, setDane] = useState(null);
  const [uslugi, setUslugi] = useState([]);
  const [wpisy, setWpisy] = useState([]);
  const [blad, setBlad] = useState(null);

  // dane na wybrany miesiąc
  const wczytaj = useCallback(() => {
    Promise.all([api.panel(miesiac), api.uslugi(), api.wpisy(miesiac)])
      .then(([p, u, w]) => {
        setDane(p);
        setUslugi(u);
        setWpisy(w);
      })
      .catch((e) => setBlad(e.message));
  }, [miesiac]);

  useEffect(wczytaj, [wczytaj, ustawienia]);

  // przycisk wstrzymaj na czerwonej fladze
  const wstrzymaj = async (id) => {
    await api.ustawStatus(id, 'wstrzymana');
    wczytaj();
  };

  // najbliższe płatności do widżetu
  const odnowienia = uslugi
    .filter((u) => u.status === 'aktywna' && u.odnowienie)
    .sort((a, b) => a.odnowienie.localeCompare(b.odnowienie))
    .slice(0, 4);

  // gry z największą wartością
  const topGry = [...wpisy]
    .sort((a, b) => b.zaliczona - a.zaliczona || b.cena - a.cena)
    .slice(0, 4);

  return (
    <>
      <header className="naglowek">
        <div>
          <h1>Panel główny</h1>
          <div className="podtytul">Podsumowanie: {nazwaMiesiaca(miesiac).toLowerCase()}</div>
        </div>
        <WyborMiesiaca miesiac={miesiac} onZmiana={setMiesiac} />
      </header>

      {blad && <div className="komunikat-bledu">{blad}</div>}

      {dane && (
        <div className="uklad-z-bokiem">
          <div className="kolumna">
            <Hero dane={dane} />

            {/* kafelki */}
            <section className="staty">
              <Stat
                i={1}
                ikona={Wallet}
                ton="ton-niebieski"
                tytul="Wydatki w tym miesiącu"
                wartosc={dane.wydatki}
                format={zl}
                opis={`${dane.aktywneUslugi} ${odmiana(dane.aktywneUslugi, ['aktywna usługa', 'aktywne usługi', 'aktywnych usług'])}`}
              />
              <Stat
                i={2}
                ikona={Trophy}
                ton="ton-zielony"
                tytul="Wygenerowana wartość"
                wartosc={dane.wartosc}
                format={zl}
                opis={`${dane.zaliczoneGry} ${odmiana(dane.zaliczoneGry, ['zaliczona gra', 'zaliczone gry', 'zaliczonych gier'])}`}
              />
              <Stat
                i={3}
                ikona={Clock}
                ton="ton-fiolet"
                tytul="Średni koszt 1h grania"
                wartosc={dane.razem.kosztGodziny}
                format={zl2}
                opis={`${godziny(dane.razem.godziny)} łącznie`}
              />
            </section>

            {/* flagi */}
            <section className="wjazd" style={{ '--i': 4 }}>
              <h2>Flagi ostrzegawcze</h2>
              {dane.flagi.length ? (
                <div className="flagi">
                  {dane.flagi.map((f) => (
                    <Flaga key={`${f.typ}-${f.uslugaId}`} f={f} onWstrzymaj={wstrzymaj} />
                  ))}
                </div>
              ) : (
                <div className="flaga ton-zielony">
                  <span className="flaga-ikona"><ShieldCheck size={18} /></span>
                  <div className="flaga-tresc">
                    <strong>Wszystko gra</strong>
                    <span>Brak ostrzeżeń w tym miesiącu – każda usługa się opłaca.</span>
                  </div>
                </div>
              )}
            </section>

            {/* tabela */}
            <section className="wjazd" style={{ '--i': 5 }}>
              <h2>Bilans usług</h2>
              <div className="karta tabela-ramka">
                <table className="tabela">
                  <thead>
                    <tr>
                      <th>Usługa</th>
                      <th className="num">Koszt</th>
                      <th className="num">Gry</th>
                      <th className="num">Godziny</th>
                      <th className="num">Koszt 1h</th>
                      <th className="num">Wartość</th>
                      <th className="num">Bilans</th>
                    </tr>
                  </thead>
                  <tbody>
                    {dane.wiersze.map((w) => {
                      const st = w.koszt > 0 ? w.wartosc / w.koszt : 0;
                      return (
                        <tr key={w.id} style={{ '--h': odcien(w.nazwa) }}>
                          <td>
                            <div className="usluga-komorka">
                              <span className="kropka-kolor" />
                              <div>
                                <div>{w.nazwa}</div>
                                <div className="mini-pasek" title={`Odzyskano ${Math.round(st * 100)}% kosztu`}>
                                  <span style={{ width: `${Math.min(st / 2, 1) * 100}%` }} className={st >= 1 ? 'ok' : ''} />
                                </div>
                              </div>
                            </div>
                          </td>
                          <td className="num">{zl(w.koszt)}</td>
                          <td className="num">{w.gry}</td>
                          <td className="num">{godziny(w.godziny)}</td>
                          <td className={`num ${w.kosztGodziny > ustawienia?.progKosztu ? 'ostrzezenie mocny' : ''}`}>
                            {w.kosztGodziny == null ? '—' : zl2(w.kosztGodziny)}
                          </td>
                          <td className="num">{zl(w.wartosc)}</td>
                          <td className={`num mocny ${kolorBilansu(w.bilans)}`}>{zlZnak(w.bilans)}</td>
                        </tr>
                      );
                    })}
                    {!dane.wiersze.length && (
                      <tr>
                        <td colSpan={7} className="pusto">Brak aktywnych usług.</td>
                      </tr>
                    )}
                  </tbody>
                  {dane.wiersze.length > 0 && (
                    <tfoot>
                      <tr>
                        <td>Razem</td>
                        <td className="num">{zl(dane.razem.koszt)}</td>
                        <td className="num">{dane.razem.gry}</td>
                        <td className="num">{godziny(dane.razem.godziny)}</td>
                        <td className="num">{dane.razem.kosztGodziny == null ? '—' : zl2(dane.razem.kosztGodziny)}</td>
                        <td className="num">{zl(dane.razem.wartosc)}</td>
                        <td className={`num ${kolorBilansu(dane.razem.bilans)}`}>{zlZnak(dane.razem.bilans)}</td>
                      </tr>
                    </tfoot>
                  )}
                </table>
              </div>
            </section>
          </div>

          {/* widżety z boku */}
          <aside className="bok">
            <section className="karta widzet glow wjazd" style={{ '--i': 2 }}>
              <h3>
                <CalendarClock size={16} /> Najbliższe odnowienia
              </h3>
              {odnowienia.length ? (
                <ul className="lista">
                  {odnowienia.map((u) => {
                    const dni = dniDo(u.odnowienie);
                    return (
                      <li key={u.id} style={{ '--h': odcien(u.nazwa) }}>
                        <Link to={`/uslugi/${u.id}`} className="lista-el">
                          <span className="kafel">{inicjaly(u.nazwa)}</span>
                          <span className="lista-tekst">
                            <strong>{u.nazwa}</strong>
                            <small>
                              {data(u.odnowienie)} · {zl(u.oplata)}
                            </small>
                          </span>
                          <span className={`odliczanie ${dni <= (ustawienia?.alertDni ?? 3) ? 'pilne' : ''}`}>
                            {dni === 0 ? 'dziś' : dni === 1 ? 'jutro' : `${dni} dni`}
                          </span>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              ) : (
                <p className="pusto maly">Brak zaplanowanych płatności.</p>
              )}
            </section>

            <section className="karta widzet glow wjazd" style={{ '--i': 3 }}>
              <h3>
                <Trophy size={16} /> Top gry miesiąca
              </h3>
              {topGry.length ? (
                <ul className="lista">
                  {topGry.map((w, n) => (
                    <li key={w.id} style={{ '--h': odcien(w.gra) }}>
                      <Link to="/rejestr" className="lista-el">
                        <span className="kafel">
                          {inicjaly(w.gra)}
                          {n === 0 && w.zaliczona && <span className="korona" aria-hidden="true">★</span>}
                        </span>
                        <span className="lista-tekst">
                          <strong>{w.gra}</strong>
                          <small>
                            {w.usluga} · {godziny(w.godziny)}
                          </small>
                        </span>
                        <span className={`lista-kwota ${w.zaliczona ? 'plus' : 'wyblakle'}`}>{zl(w.cena)}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="pusto maly">Nie zapisano jeszcze żadnej gry.</p>
              )}
            </section>

            {/* szybkie akcje */}
            <section className="karta widzet wjazd" style={{ '--i': 4 }}>
              <h3>
                <Gamepad2 size={16} /> Szybkie akcje
              </h3>
              <div className="szybkie">
                <Link to="/rejestr" className="szybka">
                  <Gamepad2 size={18} />
                  <span>Dodaj wpis grania</span>
                  <ArrowRight size={16} className="strzalka" />
                </Link>
                <Link to="/uslugi/nowa" className="szybka">
                  <Plus size={18} />
                  <span>Dodaj usługę</span>
                  <ArrowRight size={16} className="strzalka" />
                </Link>
              </div>
            </section>
          </aside>
        </div>
      )}
    </>
  );
}

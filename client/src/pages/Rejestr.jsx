import { useCallback, useEffect, useRef, useState } from 'react';
import { api } from '../api.js';
import { useApp } from '../App.jsx';
import { Loader2, Plus, Search, Trash2 } from 'lucide-react';
import { godziny, nazwaMiesiaca, przesunMiesiac, zl, zl2 } from '../format.js';
import { inicjaly, odcien } from '../efekty.js';
import WyborMiesiaca from './WyborMiesiaca.jsx';

// tekst z przecinkiem na liczbę
const liczba = (s) => Number(String(s).replace(',', '.'));

export default function Rejestr() {
  const { miesiac, setMiesiac, ustawienia } = useApp();
  const [wpisy, setWpisy] = useState(null);
  const [uslugi, setUslugi] = useState([]);
  const [bledy, setBledy] = useState([]);
  const [f, setF] = useState({ gra: '', usluga_id: '', miesiac, godziny: '0', cena: '0,00', ukonczona: false });
  const [ceny, setCeny] = useState({ stan: 'pusto', wyniki: [] });
  const [otwarte, setOtwarte] = useState(false);
  const ostatnie = useRef('');

  useEffect(() => {
    const tytul = f.gra.trim();
    if (!otwarte || tytul.length < 3) return;
    if (ostatnie.current === tytul) return;
    const t = setTimeout(() => {
      ostatnie.current = tytul;
      setCeny((c) => ({ ...c, stan: 'laduje' }));
      api
        .cenyGier(tytul)
        .then((odp) => {
          if (ostatnie.current === tytul) setCeny({ stan: 'ok', wyniki: odp.wyniki, dataKursu: odp.dataKursu, kurs: odp.kurs });
        })
        .catch((e) => {
          if (ostatnie.current === tytul) setCeny({ stan: 'blad', wyniki: [], blad: e.bledy?.join(' ') || e.message });
        });
    }, 450);
    return () => clearTimeout(t);
  }, [f.gra, otwarte]);

  const wybierzCene = (g) => {
    setF((f) => ({ ...f, gra: g.tytul, cena: g.cenaRegularna.toFixed(2).replace('.', ',') }));
    ostatnie.current = g.tytul;
    setOtwarte(false);
  };

  // wpisy z wybranego miesiąca
  const wczytaj = useCallback(() => {
    api.wpisy(miesiac).then(setWpisy).catch((e) => setBledy(e.bledy));
  }, [miesiac]);

  useEffect(wczytaj, [wczytaj]);
  useEffect(() => setF((f) => ({ ...f, miesiac })), [miesiac]);
  // lista usług do wyboru, na start pierwsza aktywna
  useEffect(() => {
    api.uslugi().then((u) => {
      setUslugi(u);
      setF((f) => ({ ...f, usluga_id: f.usluga_id || String(u.find((x) => x.status === 'aktywna')?.id ?? u[0]?.id ?? '') }));
    });
  }, []);

  // do wyboru: następny miesiąc i 12 wcześniejszych
  const miesiace = Array.from({ length: 13 }, (_, i) => przesunMiesiac(miesiac, 1 - i));

  // dodanie wpisu i wyczyszczenie formularza
  const zapisz = async (e) => {
    e.preventDefault();
    try {
      await api.dodajWpis({ ...f, usluga_id: Number(f.usluga_id), godziny: liczba(f.godziny), cena: liczba(f.cena) });
      setBledy([]);
      setF({ ...f, gra: '', godziny: '0', cena: '0,00', ukonczona: false });
      if (f.miesiac === miesiac) wczytaj();
      else setMiesiac(f.miesiac);
    } catch (err) {
      setBledy(err.bledy);
    }
  };

  // usuwanie wpisu (kosz po najechaniu na wiersz)
  const usun = async (w) => {
    if (!confirm(`Usunąć wpis „${w.gra}”?`)) return;
    await api.usunWpis(w.id);
    wczytaj();
  };

  // od ilu godzin gra się liczy
  const prog = ustawienia?.progGodzin ?? 5;

  return (
    <>
      <header className="naglowek">
        <div>
          <h1>Rejestr grania</h1>
          <div className="podtytul">Gry, w które grałeś w ramach usług</div>
        </div>
        <WyborMiesiaca miesiac={miesiac} onZmiana={setMiesiac} />
      </header>

      <div className="uklad-rejestr">
        {/* tabela z grami */}
        <div className="wjazd" style={{ '--i': 0 }}>
          <div className="karta tabela-ramka">
            <table className="tabela">
              <thead>
                <tr>
                  <th>Gra</th>
                  <th>Usługa</th>
                  <th className="num">Czas</th>
                  <th className="num">Cena</th>
                  <th>Wartość</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {wpisy?.map((w) => (
                  <tr key={w.id} style={{ '--h': odcien(w.gra) }}>
                    <td>
                      <div className="usluga-komorka">
                        <span className="kafel">{inicjaly(w.gra)}</span>
                        <span>
                          {w.gra}
                          {w.ukonczona && <span className="ukonczona" title="Gra ukończona">✓</span>}
                        </span>
                      </div>
                    </td>
                    <td>{w.usluga}</td>
                    <td className="num">{godziny(w.godziny)}</td>
                    <td className="num">{zl(w.cena)}</td>
                    <td>
                      {w.zaliczona ? (
                        <span className="plakietka zielona">Zaliczona</span>
                      ) : (
                        <span className="plakietka zolta">Poniżej {prog} h</span>
                      )}
                    </td>
                    <td className="num">
                      <button className="ikona-btn maly kosz" onClick={() => usun(w)} aria-label={`Usuń ${w.gra}`} title="Usuń wpis">
                        <Trash2 size={15} />
                      </button>
                    </td>
                  </tr>
                ))}
                {wpisy && !wpisy.length && (
                  <tr>
                    <td colSpan={6} className="pusto">
                      Brak wpisów w {nazwaMiesiaca(miesiac).toLowerCase()}.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
          <p className="pomoc">Wartość jest zaliczana po {prog} godzinach grania lub po ukończeniu gry.</p>
        </div>

        {/* formularz dodawania */}
        <form className="karta formularz glow wjazd" style={{ '--i': 1 }} onSubmit={zapisz}>
          <h3>
            <Plus size={16} /> Dodaj wpis
          </h3>
          <div className="pole pole-podpowiedzi">
            <label htmlFor="gra">Gra</label>
            <div className="pole-ikona">
              <Search size={15} />
              <input
                id="gra"
                value={f.gra}
                autoComplete="off"
                onChange={(e) => {
                  setF({ ...f, gra: e.target.value });
                  setOtwarte(true);
                }}
                onFocus={() => setOtwarte(true)}
                onBlur={() => setOtwarte(false)}
                onKeyDown={(e) => e.key === 'Escape' && setOtwarte(false)}
                placeholder="Tytuł gry, np. Forza Horizon 5"
              />
              {ceny.stan === 'laduje' && <Loader2 size={15} className="kreci" />}
            </div>
            {otwarte && f.gra.trim().length >= 3 && ceny.stan !== 'pusto' && (
              <div className="podpowiedzi" onMouseDown={(e) => e.preventDefault()}>
                {ceny.stan === 'blad' && <div className="podpowiedzi-info">{ceny.blad}</div>}
                {ceny.stan === 'ok' && !ceny.wyniki.length && <div className="podpowiedzi-info">Nie znaleziono gry w sklepach.</div>}
                {ceny.wyniki.map((g) => (
                  <button type="button" key={g.id} className="podpowiedz" onClick={() => wybierzCene(g)}>
                    {g.miniatura ? <img src={g.miniatura} alt="" loading="lazy" /> : <span className="kafel">{inicjaly(g.tytul)}</span>}
                    <span className="podpowiedz-tresc">
                      <strong>{g.tytul}</strong>
                      <small>
                        cena {zl2(g.cenaRegularna)}
                        {g.cenaNajnizsza < g.cenaRegularna && ` · najtaniej ${zl2(g.cenaNajnizsza)} (${g.sklep})`}
                      </small>
                      <span className="podpowiedz-sklepy">
                        {g.oferty.slice(0, 4).map((o) => (
                          <span key={o.sklep} className={`sklep${/Ubisoft|EA App/.test(o.sklep) ? ' wydawca' : ''}`}>
                            {o.sklep} {zl2(o.cena)}
                          </span>
                        ))}
                      </span>
                    </span>
                  </button>
                ))}
                {ceny.stan === 'ok' && ceny.wyniki.length > 0 && (
                  <div className="podpowiedzi-info">
                    Ceny ze sklepów (CheapShark), przeliczone kursem NBP {ceny.kurs?.toFixed(4).replace('.', ',')} zł/USD z {ceny.dataKursu}
                  </div>
                )}
              </div>
            )}
          </div>
          <label className="pole">
            <span>Usługa</span>
            <select value={f.usluga_id} onChange={(e) => setF({ ...f, usluga_id: e.target.value })}>
              {uslugi.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.nazwa}
                  {u.status === 'wstrzymana' ? ' (wstrzymana)' : ''}
                </option>
              ))}
            </select>
          </label>
          <label className="pole">
            <span>Miesiąc</span>
            <select value={f.miesiac} onChange={(e) => setF({ ...f, miesiac: e.target.value })}>
              {miesiace.map((m) => (
                <option key={m} value={m}>
                  {nazwaMiesiaca(m)}
                </option>
              ))}
            </select>
          </label>
          <div className="wiersz-pol">
            <label className="pole">
              <span>Czas grania (h)</span>
              <input inputMode="decimal" value={f.godziny} onChange={(e) => setF({ ...f, godziny: e.target.value })} />
            </label>
            <label className="pole">
              <span>Cena rynkowa (zł)</span>
              <input inputMode="decimal" value={f.cena} onChange={(e) => setF({ ...f, cena: e.target.value })} />
            </label>
          </div>
          <label className="checkbox">
            <input type="checkbox" checked={f.ukonczona} onChange={(e) => setF({ ...f, ukonczona: e.target.checked })} />
            <span>Gra ukończona</span>
          </label>

          {bledy.length > 0 && <div className="komunikat-bledu">{bledy.join(' ')}</div>}

          <button type="submit" className="btn btn-glowny btn-pelny">
            Zapisz wpis
          </button>
        </form>
      </div>
    </>
  );
}

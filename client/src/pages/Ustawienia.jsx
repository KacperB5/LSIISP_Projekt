import { useEffect, useRef, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { api, PRAWDZIWE_API } from '../api.js';
import { useApp } from '../App.jsx';

// ustawienia na wartości w polach (z przecinkiem)
const doFormularza = (u) => ({
  motyw: u.motyw,
  progKosztu: u.progKosztu.toFixed(2).replace('.', ','),
  progGodzin: String(u.progGodzin),
  alertDni: String(u.alertDni),
});

// tekst z przecinkiem na liczbę
const liczba = (s) => Number(String(s).replace(',', '.'));

export default function Ustawienia() {
  const { ustawienia, setUstawienia } = useApp();
  const [f, setF] = useState(null);
  const [bledy, setBledy] = useState([]);
  const [info, setInfo] = useState('');

  // wypełnienie formularza po wczytaniu ustawień
  useEffect(() => {
    if (ustawienia && !f) setF(doFormularza(ustawienia));
  }, [ustawienia, f]);

  // motyw przełączony przyciskiem w nagłówku
  useEffect(() => {
    if (ustawienia?.motyw) setF((f) => (f ? { ...f, motyw: ustawienia.motyw } : f));
  }, [ustawienia?.motyw]);

  // po wyjściu bez zapisu wraca zapisany motyw
  const zapisanyMotyw = useRef(ustawienia?.motyw);
  zapisanyMotyw.current = ustawienia?.motyw;
  useEffect(
    () => () => {
      if (zapisanyMotyw.current) document.documentElement.dataset.theme = zapisanyMotyw.current;
    },
    []
  );

  if (!f) return null;

  // podgląd motywu od razu po kliknięciu
  const ustawMotyw = (motyw) => {
    setF({ ...f, motyw });
    document.documentElement.dataset.theme = motyw;
  };

  // po zapisie: nowe ustawienia i komunikat na chwilę
  const po = (nowe, komunikat) => {
    setUstawienia(nowe);
    setF(doFormularza(nowe));
    setBledy([]);
    setInfo(komunikat);
    setTimeout(() => setInfo(''), 2500);
  };

  // zapis ustawień
  const zapisz = async (e) => {
    e.preventDefault();
    try {
      const nowe = await api.zapiszUstawienia({
        motyw: f.motyw,
        progKosztu: liczba(f.progKosztu),
        progGodzin: liczba(f.progGodzin),
        alertDni: liczba(f.alertDni),
      });
      po(nowe, 'Zapisano ustawienia.');
    } catch (err) {
      setBledy(err.bledy);
    }
  };

  // domyślne progi i motyw
  const przywroc = async () => po(await api.resetujUstawienia(), 'Przywrócono domyślne ustawienia.');

  // dane przykładowe od nowa
  const przywrocDane = async () => {
    if (!confirm('Przywrócić dane przykładowe? Twoje usługi i wpisy zostaną zastąpione.')) return;
    po(await api.resetujDane(), 'Przywrócono dane przykładowe.');
  };

  return (
    <>
      <header className="naglowek">
        <div>
          <h1>Ustawienia</h1>
          <div className="podtytul">Wygląd, progi flag i dane</div>
        </div>
      </header>

      <form className="karta formularz formularz-ustawienia glow wjazd" onSubmit={zapisz}>
        {/* wygląd */}
        <h3>Wygląd</h3>
        <div className="pole">
          <span>Motyw</span>
          <div className="przelacznik przelacznik-waski" data-wybor={f.motyw === 'ciemny' ? 1 : 0}>
            <button type="button" className={f.motyw === 'jasny' ? 'wlaczony' : ''} onClick={() => ustawMotyw('jasny')}>
              Jasny
            </button>
            <button type="button" className={f.motyw === 'ciemny' ? 'wlaczony' : ''} onClick={() => ustawMotyw('ciemny')}>
              Ciemny
            </button>
          </div>
        </div>

        {/* progi */}
        <h3>Progi i flagi</h3>
        <div className="wiersz-pol trzy">
          <label className="pole">
            <span>Próg kosztu 1h (zł)</span>
            <input inputMode="decimal" value={f.progKosztu} onChange={(e) => setF({ ...f, progKosztu: e.target.value })} />
          </label>
          <label className="pole">
            <span>Próg zaliczenia wartości (h)</span>
            <input inputMode="decimal" value={f.progGodzin} onChange={(e) => setF({ ...f, progGodzin: e.target.value })} />
          </label>
          <label className="pole">
            <span>Alert o płatności (dni przed)</span>
            <input inputMode="numeric" value={f.alertDni} onChange={(e) => setF({ ...f, alertDni: e.target.value })} />
          </label>
        </div>
        <p className="pomoc">Żółta flaga pojawia się, gdy godzina grania kosztuje więcej niż próg.</p>

        {/* dane */}
        <h3>Dane</h3>
        <div className="wiersz-dane">
          <label className="pole">
            <span>Źródło danych</span>
            <input value={PRAWDZIWE_API ? 'Serwer aplikacji (/api)' : 'Dane przykładowe – zapisywane w przeglądarce'} readOnly />
          </label>
          {!PRAWDZIWE_API && (
            <button type="button" className="btn" onClick={przywrocDane}>
              <RotateCcw size={15} /> Przywróć dane przykładowe
            </button>
          )}
        </div>

        {bledy.length > 0 && <div className="komunikat-bledu">{bledy.join(' ')}</div>}

        <div className="przyciski">
          {info && <span className="info">{info}</span>}
          <span className="odstep" />
          <button type="button" className="btn" onClick={przywroc}>
            Przywróć domyślne
          </button>
          <button type="submit" className="btn btn-glowny">
            Zapisz ustawienia
          </button>
        </div>
      </form>
    </>
  );
}

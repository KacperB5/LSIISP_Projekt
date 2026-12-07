import { createContext, useContext, useEffect, useState } from 'react';
import { Link, Route, Routes, useLocation } from 'react-router-dom';
import { Database, Gamepad2, Moon, Sun } from 'lucide-react';
import { api, PRAWDZIWE_API } from './api.js';
import { biezacyMiesiac } from './format.js';
import { useSpotlight } from './efekty.js';
import NavBar from './NavBar.jsx';
import Panel from './pages/Panel.jsx';
import Uslugi from './pages/Uslugi.jsx';
import UslugaForm from './pages/UslugaForm.jsx';
import Rejestr from './pages/Rejestr.jsx';
import Ustawienia from './pages/Ustawienia.jsx';

// wspólne dane dla wszystkich stron: ustawienia i wybrany miesiąc
const AppContext = createContext(null);
export const useApp = () => useContext(AppContext);

export default function App() {
  const [ustawienia, setUstawienia] = useState(null);
  const [miesiac, setMiesiac] = useState(biezacyMiesiac());
  const { pathname } = useLocation();

  useSpotlight();

  // ustawienia przy starcie
  useEffect(() => {
    api.ustawienia().then(setUstawienia).catch(() => {});
  }, []);

  // motyw zapisuję też w przeglądarce, żeby strona nie mrugała przy starcie
  useEffect(() => {
    if (!ustawienia) return;
    document.documentElement.dataset.theme = ustawienia.motyw;
    try {
      localStorage.setItem("motyw", ustawienia.motyw);
    } catch {}
  }, [ustawienia]);

  // przycisk słońce / księżyc w nagłówku
  const jasny = ustawienia?.motyw === 'jasny';
  const przelaczMotyw = async () => {
    setUstawienia(await api.zapiszUstawienia({ motyw: jasny ? 'ciemny' : 'jasny' }));
  };

  return (
    <AppContext.Provider value={{ ustawienia, setUstawienia, miesiac, setMiesiac }}>
      {/* tło */}
      <div className="tlo" aria-hidden="true">
        <span className="plama p1" />
        <span className="plama p2" />
        <span className="plama p3" />
        <span className="siatka" />
      </div>

      <div className="kontener">
        {/* nagłówek */}
        <header className="gora">
          <Link to="/" className="logo">
            <span className="logo-ikona">
              <Gamepad2 size={26} strokeWidth={2.2} />
            </span>
            <span className="logo-tekst">
              <strong>
                Abonamenty <span>growe</span>
              </strong>
              <small>kontrola opłacalności</small>
            </span>
          </Link>

          <div className="gora-akcje">
            <span className="chip">
              <Database size={14} /> {PRAWDZIWE_API ? 'Połączono z serwerem' : 'Dane przykładowe'}
            </span>
            <button
              className="ikona-btn"
              onClick={przelaczMotyw}
              aria-label={jasny ? 'Włącz ciemny motyw' : 'Włącz jasny motyw'}
              title={jasny ? 'Ciemny motyw' : 'Jasny motyw'}
            >
              {jasny ? <Moon size={18} /> : <Sun size={18} />}
            </button>
          </div>
        </header>

        {/* menu */}
        <NavBar />

        {/* strony */}
        <main key={pathname} className="strona">
          <Routes>
            <Route path="/" element={<Panel />} />
            <Route path="/uslugi" element={<Uslugi />} />
            <Route path="/uslugi/nowa" element={<UslugaForm />} />
            <Route path="/uslugi/:id" element={<UslugaForm />} />
            <Route path="/rejestr" element={<Rejestr />} />
            <Route path="/ustawienia" element={<Ustawienia />} />
          </Routes>
        </main>

        {/* stopka */}
        <footer className="stopka">Abonamenty growe · kontrola wydatków na gry</footer>
      </div>
    </AppContext.Provider>
  );
}

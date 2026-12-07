import { useLayoutEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { Gamepad2, LayoutDashboard, Layers, Plus, Settings } from 'lucide-react';

// linki w menu
const LINKI = [
  { to: '/', etykieta: 'Panel główny', Ikona: LayoutDashboard, end: true },
  { to: '/uslugi', etykieta: 'Usługi', Ikona: Layers },
  { to: '/rejestr', etykieta: 'Rejestr grania', Ikona: Gamepad2 },
  { to: '/ustawienia', etykieta: 'Ustawienia', Ikona: Settings },
];

// gdzie jest link, żeby przesunąć pod niego podświetlenie
const pozycja = (el) => (el ? { left: el.offsetLeft, width: el.offsetWidth } : null);

export default function NavBar() {
  const linki = useRef(null);
  const { pathname } = useLocation();
  const [aktywny, setAktywny] = useState(null);
  const [hover, setHover] = useState({ left: 0, width: 0, widoczny: false });

  // podświetlenie pod aktywną stroną
  useLayoutEffect(() => {
    const zmierz = () => setAktywny(pozycja(linki.current?.querySelector('a.active')));
    zmierz();
    document.fonts?.ready.then(zmierz);
    window.addEventListener('resize', zmierz);
    return () => window.removeEventListener('resize', zmierz);
  }, [pathname]);

  // podświetlenie jedzie za myszką
  const najedz = (e) => setHover({ ...pozycja(e.currentTarget), widoczny: true });

  return (
    <nav className="nawigacja">
      <div className="nawigacja-linki" ref={linki} onMouseLeave={() => setHover((h) => ({ ...h, widoczny: false }))}>
        {/* podświetlenie pod myszką */}
        <span
          className="nav-hover"
          style={{ transform: `translateX(${hover.left}px)`, width: hover.width, opacity: hover.widoczny ? 1 : 0 }}
        />
        {/* podświetlenie aktywnej strony */}
        {aktywny && (
          <span className="nav-aktywny" style={{ transform: `translateX(${aktywny.left}px)`, width: aktywny.width }} />
        )}
        {LINKI.map(({ to, etykieta, Ikona, end }) => (
          <NavLink key={to} to={to} end={end} onMouseEnter={najedz}>
            <Ikona size={16} strokeWidth={2.2} />
            <span>{etykieta}</span>
          </NavLink>
        ))}
      </div>
      {/* przycisk dodawania po prawej */}
      <Link to="/uslugi/nowa" className="btn btn-glowny btn-maly nav-cta">
        <Plus size={15} strokeWidth={2.6} />
        <span>Dodaj usługę</span>
      </Link>
    </nav>
  );
}

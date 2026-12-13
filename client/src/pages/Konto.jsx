import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ArrowLeft, ArrowRight, BarChart3, BellRing, Eye, EyeOff, Gamepad2, Lock, Mail, User, Wallet } from 'lucide-react';
import Captcha from '../Captcha.jsx';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// siła hasła od 0 do 4
function silaHasla(h) {
  let s = 0;
  if (h.length >= 8) s++;
  if (/[a-ząćęłńóśźż]/.test(h) && /[A-ZĄĆĘŁŃÓŚŹŻ]/.test(h)) s++;
  if (/\d/.test(h)) s++;
  if (/[^\w\s]/.test(h) || h.length >= 14) s++;
  return h ? Math.max(1, s) : 0;
}

const SILA = ['', 'Słabe', 'Średnie', 'Dobre', 'Mocne'];

const ZALETY = [
  { Ikona: Wallet, tytul: 'Wszystkie wydatki w jednym miejscu', opis: 'Game Pass, EA Play, Ubisoft+ i pakiety gier' },
  { Ikona: BarChart3, tytul: 'Opłacalność każdej usługi', opis: 'Koszt godziny grania i wartość ogranych gier' },
  { Ikona: BellRing, tytul: 'Przypomnienia o płatnościach', opis: 'Flaga kilka dni przed odnowieniem' },
];

// pole z ikoną po lewej
function PoleIkona({ etykieta, Ikona, blad, children, dodatek }) {
  return (
    <label className={`pole${blad ? ' pole-blad' : ''}`}>
      <span>{etykieta}</span>
      <div className="pole-ikona">
        <Ikona size={15} />
        {children}
        {dodatek}
      </div>
      {blad && <small className="pole-komunikat">{blad}</small>}
    </label>
  );
}

export default function Konto() {
  const { pathname } = useLocation();
  const nav = useNavigate();
  const rejestracja = pathname === '/rejestracja';

  const [f, setF] = useState({ nazwa: '', email: '', haslo: '', haslo2: '', zapamietaj: true, regulamin: false });
  const [bledy, setBledy] = useState({});
  const [pokazHaslo, setPokazHaslo] = useState(false);
  const [info, setInfo] = useState('');

  const pole = (k) => (e) => setF({ ...f, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });

  const przelacz = (naRejestracje) => {
    setBledy({});
    setInfo('');
    nav(naRejestracje ? '/rejestracja' : '/logowanie');
  };

  // sprawdzanie pól przed wysłaniem
  const sprawdz = () => {
    const b = {};
    if (rejestracja && f.nazwa.trim().length < 3) b.nazwa = 'Nazwa musi mieć co najmniej 3 znaki.';
    if (!EMAIL_RE.test(f.email.trim())) b.email = 'Podaj poprawny adres e-mail.';
    if (rejestracja) {
      if (f.haslo.length < 8) b.haslo = 'Hasło musi mieć co najmniej 8 znaków.';
      if (f.haslo2 !== f.haslo) b.haslo2 = 'Hasła nie są takie same.';
      if (!f.regulamin) b.regulamin = 'Zaakceptuj regulamin.';
    } else if (!f.haslo) b.haslo = 'Podaj hasło.';
    return b;
  };

  const wyslij = (e) => {
    e.preventDefault();
    const b = sprawdz();
    setBledy(b);
    setInfo(Object.keys(b).length ? '' : rejestracja ? 'Dane konta są poprawne.' : 'Dane logowania są poprawne.');
  };

  const sila = silaHasla(f.haslo);

  const okoHasla = (
    <button
      type="button"
      className="pole-oko"
      onClick={() => setPokazHaslo((p) => !p)}
      aria-label={pokazHaslo ? 'Ukryj hasło' : 'Pokaż hasło'}
      title={pokazHaslo ? 'Ukryj hasło' : 'Pokaż hasło'}
    >
      {pokazHaslo ? <EyeOff size={16} /> : <Eye size={16} />}
    </button>
  );

  return (
    <div className="konto">
      {/* lewa strona: opis aplikacji */}
      <section className="konto-opis wjazd" style={{ '--i': 0 }}>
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

        <h1>
          Sprawdź, czy Twoje <span className="gradient-tekst">abonamenty</span> się opłacają
        </h1>
        <p className="konto-lead">Zapisuj, w co grasz, a aplikacja policzy, ile naprawdę kosztuje Cię godzina grania.</p>

        <ul className="konto-zalety">
          {ZALETY.map(({ Ikona, tytul, opis }, i) => (
            <li key={tytul} className="wjazd" style={{ '--i': i + 1 }}>
              <span className="konto-zaleta-ikona">
                <Ikona size={18} />
              </span>
              <span>
                <strong>{tytul}</strong>
                <small>{opis}</small>
              </span>
            </li>
          ))}
        </ul>

        <Link to="/" className="konto-powrot">
          <ArrowLeft size={15} /> Wróć do aplikacji
        </Link>
      </section>

      {/* prawa strona: formularz */}
      <form className="karta formularz konto-formularz glow wjazd" style={{ '--i': 1 }} onSubmit={wyslij} noValidate>
        <div className="przelacznik" data-wybor={rejestracja ? 1 : 0}>
          <button type="button" className={!rejestracja ? 'wlaczony' : ''} onClick={() => przelacz(false)}>
            Logowanie
          </button>
          <button type="button" className={rejestracja ? 'wlaczony' : ''} onClick={() => przelacz(true)}>
            Rejestracja
          </button>
        </div>

        <div className="konto-naglowek" key={rejestracja ? 'r' : 'l'}>
          <h2>{rejestracja ? 'Załóż konto' : 'Witaj ponownie'}</h2>
          <p>{rejestracja ? 'Kilka sekund i możesz liczyć swoje wydatki.' : 'Zaloguj się, żeby zobaczyć swoje abonamenty.'}</p>
        </div>

        {rejestracja && (
          <PoleIkona etykieta="Nazwa użytkownika" Ikona={User} blad={bledy.nazwa}>
            <input value={f.nazwa} onChange={pole('nazwa')} placeholder="np. gracz123" autoComplete="username" />
          </PoleIkona>
        )}

        <PoleIkona etykieta="E-mail" Ikona={Mail} blad={bledy.email}>
          <input type="email" value={f.email} onChange={pole('email')} placeholder="ty@przyklad.pl" autoComplete="email" />
        </PoleIkona>

        <PoleIkona etykieta="Hasło" Ikona={Lock} blad={bledy.haslo} dodatek={okoHasla}>
          <input
            type={pokazHaslo ? 'text' : 'password'}
            value={f.haslo}
            onChange={pole('haslo')}
            placeholder={rejestracja ? 'Co najmniej 8 znaków' : 'Twoje hasło'}
            autoComplete={rejestracja ? 'new-password' : 'current-password'}
          />
        </PoleIkona>

        {/* pasek siły hasła */}
        {rejestracja && f.haslo && (
          <div className="sila-hasla" data-sila={sila}>
            <span className="sila-paski">
              {[1, 2, 3, 4].map((n) => (
                <i key={n} className={n <= sila ? 'pelny' : ''} />
              ))}
            </span>
            <small>{SILA[sila]}</small>
          </div>
        )}

        {rejestracja && (
          <PoleIkona etykieta="Powtórz hasło" Ikona={Lock} blad={bledy.haslo2}>
            <input
              type={pokazHaslo ? 'text' : 'password'}
              value={f.haslo2}
              onChange={pole('haslo2')}
              placeholder="Wpisz hasło jeszcze raz"
              autoComplete="new-password"
            />
          </PoleIkona>
        )}

        {rejestracja ? (
          <div>
            <label className="checkbox">
              <input type="checkbox" checked={f.regulamin} onChange={pole('regulamin')} />
              <span>
                Akceptuję <a href="#regulamin">regulamin</a> i <a href="#prywatnosc">politykę prywatności</a>
              </span>
            </label>
            {bledy.regulamin && <small className="pole-komunikat">{bledy.regulamin}</small>}
          </div>
        ) : (
          <div className="konto-wiersz">
            <label className="checkbox">
              <input type="checkbox" checked={f.zapamietaj} onChange={pole('zapamietaj')} />
              <span>Zapamiętaj mnie</span>
            </label>
            <a href="#przypomnij" className="konto-link">
              Nie pamiętasz hasła?
            </a>
          </div>
        )}

        <Captcha />

        {info && <div className="komunikat-ok">{info}</div>}

        <button type="submit" className="btn btn-glowny btn-pelny konto-przycisk">
          {rejestracja ? 'Załóż konto' : 'Zaloguj się'} <ArrowRight size={16} />
        </button>

        <p className="konto-stopka">
          {rejestracja ? 'Masz już konto? ' : 'Nie masz konta? '}
          <button type="button" className="konto-link" onClick={() => przelacz(!rejestracja)}>
            {rejestracja ? 'Zaloguj się' : 'Zarejestruj się'}
          </button>
        </p>
      </form>
    </div>
  );
}

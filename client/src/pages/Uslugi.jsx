import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CalendarDays, Package, Pause, Pencil, Play, Plus, Wallet } from 'lucide-react';
import { api } from '../api.js';
import { data, odmiana, zl, zl2 } from '../format.js';
import { inicjaly, odcien } from '../efekty.js';
import Licznik from '../Licznik.jsx';

export default function Uslugi() {
  const [uslugi, setUslugi] = useState(null);
  const [blad, setBlad] = useState(null);

  const wczytaj = () => api.uslugi().then(setUslugi).catch((e) => setBlad(e.message));
  useEffect(() => {
    wczytaj();
  }, []);

  // wstrzymanie albo wznowienie
  const przelacz = async (u) => {
    await api.ustawStatus(u.id, u.status === 'aktywna' ? 'wstrzymana' : 'aktywna');
    wczytaj();
  };

  // suma tylko z aktywnych
  const aktywne = uslugi?.filter((u) => u.status === 'aktywna') ?? [];
  const suma = aktywne.reduce((s, u) => s + u.kosztMiesieczny, 0);

  return (
    <>
      <header className="naglowek">
        <div>
          <h1>Usługi</h1>
          {uslugi && (
            <div className="podtytul">
              {uslugi.length} {odmiana(uslugi.length, ['usługa', 'usługi', 'usług'])}, {aktywne.length}{' '}
              {odmiana(aktywne.length, ['aktywna', 'aktywne', 'aktywnych'])}
            </div>
          )}
        </div>
      </header>

      {blad && <div className="komunikat-bledu">{blad}</div>}

      {uslugi && (
        <>
          {/* karty usług */}
          <div className="siatka-uslug">
            {uslugi.map((u, i) => {
              const aktywna = u.status === 'aktywna';
              return (
                <article
                  key={u.id}
                  className={`karta usluga-karta glow wjazd ${aktywna ? '' : 'wstrzymana'}`}
                  style={{ '--h': odcien(u.nazwa), '--i': i }}
                >
                  <div className="usluga-gora">
                    <span className="usluga-avatar">{inicjaly(u.nazwa)}</span>
                    <div className="usluga-nazwa">
                      <h3>{u.nazwa}</h3>
                      <div className="plakietki">
                        <span className={`plakietka ${u.model === 'pakiet' ? 'fiolet' : 'niebieska'}`}>
                          {u.model === 'pakiet' ? 'Pakiet' : 'Abonament'}
                        </span>
                        <span className={`plakietka ${aktywna ? 'zielona' : 'szara'}`}>
                          {aktywna ? 'Aktywna' : 'Wstrzymana'}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* cena */}
                  <div className="usluga-cena">
                    <strong>{zl(u.oplata)}</strong>
                    <span>/ {u.okres === 'roczny' ? 'rok' : 'miesiąc'}</span>
                  </div>
                  {u.okres === 'roczny' && <div className="drobne">≈ {zl2(u.kosztMiesieczny)} miesięcznie</div>}

                  <dl className="usluga-info">
                    <div>
                      <dt>
                        <CalendarDays size={13} /> Odnowienie
                      </dt>
                      <dd>{aktywna ? data(u.odnowienie) : '—'}</dd>
                    </div>
                    <div>
                      <dt>
                        <Package size={13} /> Zawiera
                      </dt>
                      <dd>{u.zawiera || '—'}</dd>
                    </div>
                  </dl>

                  {/* przyciski */}
                  <div className="usluga-akcje">
                    <Link to={`/uslugi/${u.id}`} className="btn btn-maly">
                      <Pencil size={14} /> Edytuj
                    </Link>
                    <button className={`btn btn-maly ${aktywna ? '' : 'btn-akcent'}`} onClick={() => przelacz(u)}>
                      {aktywna ? <Pause size={14} /> : <Play size={14} />}
                      {aktywna ? 'Wstrzymaj' : 'Wznów'}
                    </button>
                  </div>
                </article>
              );
            })}

            {/* karta do dodania nowej */}
            <Link to="/uslugi/nowa" className="usluga-karta nowa wjazd" style={{ '--i': uslugi.length }}>
              <span className="nowa-ikona">
                <Plus size={26} />
              </span>
              <strong>Dodaj usługę</strong>
              <small>abonament albo pakiet gier</small>
            </Link>
          </div>

          {/* suma */}
          <div className="karta karta-suma glow wjazd" style={{ '--i': uslugi.length + 1 }}>
            <span className="karta-suma-opis">
              <span className="stat-ikona ton-niebieski">
                <Wallet size={18} />
              </span>
              Łączny miesięczny koszt aktywnych usług
            </span>
            <strong>
              <Licznik wartosc={suma} format={zl} />
            </strong>
          </div>
        </>
      )}
    </>
  );
}

import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api } from '../api.js';

// pusty formularz dla nowej usługi
const PUSTA = {
  nazwa: '',
  model: 'abonament',
  oplata: '',
  okres: 'miesieczny',
  odnowienie: '',
  status: 'aktywna',
  zawiera: '',
};

export default function UslugaForm() {
  const { id } = useParams();
  const edycja = Boolean(id);
  const nav = useNavigate();
  const [f, setF] = useState(PUSTA);
  const [bledy, setBledy] = useState([]);
  const [zapisuje, setZapisuje] = useState(false);

  // przy edycji wczytuję dane usługi
  useEffect(() => {
    if (!edycja) return;
    api
      .usluga(id)
      .then((u) => setF({ ...u, oplata: String(u.oplata), odnowienie: u.odnowienie || '', zawiera: u.zawiera || '' }))
      .catch((e) => setBledy(e.bledy));
  }, [id, edycja]);

  // zmiana jednego pola
  const pole = (k) => (e) => setF({ ...f, [k]: e.target.value });

  // zapis, przecinek w kwocie zamieniam na kropkę
  const zapisz = async (e) => {
    e.preventDefault();
    setZapisuje(true);
    const dane = { ...f, oplata: Number(String(f.oplata).replace(',', '.')) };
    try {
      if (edycja) await api.edytujUsluge(id, dane);
      else await api.dodajUsluge(dane);
      nav('/uslugi');
    } catch (err) {
      setBledy(err.bledy);
      setZapisuje(false);
    }
  };

  // usuwanie razem z wpisami w rejestrze
  const usun = async () => {
    if (!confirm(`Usunąć usługę „${f.nazwa}” razem z jej wpisami w rejestrze grania?`)) return;
    await api.usunUsluge(id);
    nav('/uslugi');
  };

  return (
    <>
      <header className="naglowek">
        <div>
          <h1>{edycja ? 'Edytuj usługę' : 'Dodaj usługę'}</h1>
          <div className="podtytul">
            <Link to="/uslugi">Usługi</Link> / {edycja ? f.nazwa || '…' : 'Nowa usługa'}
          </div>
        </div>
      </header>

      <form className="karta formularz formularz-srodek glow wjazd" onSubmit={zapisz}>
        <label className="pole">
          <span>Nazwa usługi</span>
          <input value={f.nazwa} onChange={pole('nazwa')} placeholder="np. PC Game Pass" autoFocus />
        </label>

        {/* abonament albo pakiet */}
        <div className="pole">
          <span>Model usługi</span>
          <div className="przelacznik" data-wybor={f.model === 'pakiet' ? 1 : 0}>
            <button type="button" className={f.model === 'abonament' ? 'wlaczony' : ''} onClick={() => setF({ ...f, model: 'abonament' })}>
              Abonament
            </button>
            <button type="button" className={f.model === 'pakiet' ? 'wlaczony' : ''} onClick={() => setF({ ...f, model: 'pakiet' })}>
              Pakiet (gry na własność)
            </button>
          </div>
        </div>

        <div className="wiersz-pol">
          <label className="pole">
            <span>Opłata (zł)</span>
            <input inputMode="decimal" value={f.oplata} onChange={pole('oplata')} placeholder="70,00" />
          </label>
          <label className="pole">
            <span>Okres rozliczeniowy</span>
            <select value={f.okres} onChange={pole('okres')}>
              <option value="miesieczny">miesięczny</option>
              <option value="roczny">roczny</option>
            </select>
          </label>
        </div>

        <div className="wiersz-pol">
          <label className="pole">
            <span>Data odnowienia</span>
            <input type="date" value={f.odnowienie} onChange={pole('odnowienie')} />
          </label>
          <label className="pole">
            <span>Status</span>
            <select value={f.status} onChange={pole('status')}>
              <option value="aktywna">Aktywna</option>
              <option value="wstrzymana">Wstrzymana</option>
            </select>
          </label>
        </div>

        <label className="pole">
          <span>Zawiera usługę (opcjonalnie)</span>
          <input value={f.zawiera} onChange={pole('zawiera')} placeholder="np. EA Play" />
        </label>

        <p className="pomoc">Opłata roczna jest przeliczana na koszt miesięczny.</p>

        {bledy.length > 0 && <div className="komunikat-bledu">{bledy.join(' ')}</div>}

        {/* przyciski na dole */}
        <div className="przyciski">
          {edycja && (
            <button type="button" className="btn btn-niebezpieczny" onClick={usun}>
              Usuń
            </button>
          )}
          <span className="odstep" />
          <Link to="/uslugi" className="btn">
            Anuluj
          </Link>
          <button type="submit" className="btn btn-glowny" disabled={zapisuje}>
            Zapisz usługę
          </button>
        </div>
      </form>
    </>
  );
}

class BladApi extends Error {
  constructor(bledy, status = 400) {
    const lista = Array.isArray(bledy) ? bledy : [bledy];
    super(lista.join(' '));
    this.bledy = lista;
    this.status = status;
  }
}

const doISO = (d) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

const dzisISO = () => doISO(new Date());
const biezacyMiesiac = () => dzisISO().slice(0, 7);

const MIESIAC_RE = /^\d{4}-(0[1-9]|1[0-2])$/;

function poprawnaData(tekst) {
  if (typeof tekst !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(tekst)) return false;
  const d = new Date(tekst + 'T00:00:00');
  return !Number.isNaN(d.getTime()) && doISO(d) === tekst;
}

const miesiacZZapytania = (m) => (MIESIAC_RE.test(m || '') ? m : biezacyMiesiac());

const liczbaNieujemna = (v) => v !== '' && v !== null && v !== undefined && Number.isFinite(Number(v)) && Number(v) >= 0;

const zaokraglij = (v) => Math.round(v * 100) / 100;

function idZParametru(v) {
  const id = Number(v);
  if (!Number.isInteger(id) || id <= 0) throw new BladApi('Nieprawidłowy identyfikator.', 404);
  return id;
}

module.exports = {
  BladApi,
  doISO,
  dzisISO,
  biezacyMiesiac,
  MIESIAC_RE,
  poprawnaData,
  miesiacZZapytania,
  liczbaNieujemna,
  zaokraglij,
  idZParametru,
};

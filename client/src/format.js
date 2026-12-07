// formatowanie kwot, dat i odmiana słów

const MIESIACE = [
  'Styczeń', 'Luty', 'Marzec', 'Kwiecień', 'Maj', 'Czerwiec',
  'Lipiec', 'Sierpień', 'Wrzesień', 'Październik', 'Listopad', 'Grudzień',
];

const liczba = (v, miejsca) =>
  new Intl.NumberFormat('pl-PL', {
    minimumFractionDigits: miejsca,
    maximumFractionDigits: miejsca,
  }).format(v);

// 155 zł, 12,50 zł
export function zl(v) {
  return `${liczba(v, Number.isInteger(Math.round(v * 100) / 100) ? 0 : 2)} zł`;
}

// zawsze dwa miejsca po przecinku: 2,50 zł
export function zl2(v) {
  return `${liczba(v, 2)} zł`;
}

// kwota ze znakiem: +174 zł, −25 zł
export function zlZnak(v) {
  const r = Math.round(v * 100) / 100;
  if (r > 0) return `+${zl(r)}`;
  if (r < 0) return `−${zl(-r)}`;
  return zl(0);
}

// 14 h, 6,5 h
export function godziny(v) {
  return `${liczba(v, Number.isInteger(v) ? 0 : 1)} h`;
}

// 2026-11 -> Listopad 2026
export function nazwaMiesiaca(m) {
  const [r, mm] = m.split('-').map(Number);
  return `${MIESIACE[mm - 1]} ${r}`;
}

// miesiąc wcześniej albo później
export function przesunMiesiac(m, o) {
  const [r, mm] = m.split('-').map(Number);
  const d = new Date(r, mm - 1 + o, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

// obecny miesiąc, np. 2026-12
export function biezacyMiesiac() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

// 2026-11-19 -> 19.11.2026
export function data(iso) {
  if (!iso) return '—';
  const [r, m, d] = iso.split('-');
  return `${d}.${m}.${r}`;
}

// odmiana słów: odmiana(3, ['usługa', 'usługi', 'usług']) -> 'usługi'
export function odmiana(n, [jeden, kilka, wiele]) {
  if (n === 1) return jeden;
  const j = n % 10;
  const d = n % 100;
  if (j >= 2 && j <= 4 && (d < 12 || d > 14)) return kilka;
  return wiele;
}

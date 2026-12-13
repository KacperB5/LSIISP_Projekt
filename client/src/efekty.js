import { useEffect, useRef, useState } from 'react';

// czy ktoś ma wyłączone animacje w systemie
const malyRuch = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// światło za kursorem na elementach z klasą .glow
export function useSpotlight() {
  useEffect(() => {
    if (!window.matchMedia('(hover: hover)').matches) return;
    let ostatni = null;
    let klatka = 0;
    const rysuj = () => {
      klatka = 0;
      const el = ostatni?.target.closest?.('.glow');
      if (!el) return;
      const r = el.getBoundingClientRect();
      el.style.setProperty('--mx', `${ostatni.clientX - r.left}px`);
      el.style.setProperty('--my', `${ostatni.clientY - r.top}px`);
    };
    const ruch = (e) => {
      ostatni = e;
      if (!klatka) klatka = requestAnimationFrame(rysuj);
    };
    document.addEventListener('pointermove', ruch, { passive: true });
    return () => {
      document.removeEventListener('pointermove', ruch);
      cancelAnimationFrame(klatka);
    };
  }, []);
}

// liczba płynnie dochodzi do nowej wartości
export function useCountUp(cel, czas = 900) {
  const [v, setV] = useState(0);
  const od = useRef(0);

  useEffect(() => {
    if (cel == null) return;
    if (malyRuch()) {
      od.current = cel;
      setV(cel);
      return;
    }
    const start = performance.now();
    const z = od.current;
    let raf;
    const krok = (t) => {
      const p = Math.min(1, (t - start) / czas);
      const x = z + (cel - z) * (1 - Math.pow(1 - p, 3));
      od.current = x;
      setV(x);
      if (p < 1) raf = requestAnimationFrame(krok);
    };
    raf = requestAnimationFrame(krok);
    return () => cancelAnimationFrame(raf);
  }, [cel, czas]);

  return v;
}

// stały kolor dla danej nazwy
export function odcien(tekst = '') {
  let h = 7;
  for (const c of tekst) h = (h * 31 + c.charCodeAt(0)) % 360;
  return h;
}

// pierwsze litery dwóch słów, np. PC Game Pass -> PG
export function inicjaly(tekst = '') {
  const slowa = tekst
    .replace(/[^\p{L}\p{N} ]/gu, ' ')
    .split(/\s+/)
    .filter(Boolean);
  return ((slowa[0]?.[0] ?? '') + (slowa[1]?.[0] ?? '')).toUpperCase() || '?';
}

// ile dni zostało do daty
export function dniDo(iso) {
  if (!iso) return null;
  const dzis = new Date();
  dzis.setHours(0, 0, 0, 0);
  return Math.round((new Date(iso + 'T00:00:00') - dzis) / 86400000);
}

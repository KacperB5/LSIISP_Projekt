import { useCountUp } from './efekty.js';

// liczba z animacją odliczania
export default function Licznik({ wartosc, format }) {
  const v = useCountUp(wartosc);
  const calkowita = Number.isInteger(Math.round(wartosc * 100) / 100);
  return <>{format(calkowita ? Math.round(v) : v)}</>;
}

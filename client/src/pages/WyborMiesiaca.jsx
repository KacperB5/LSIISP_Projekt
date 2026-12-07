import { ChevronLeft, ChevronRight } from 'lucide-react';
import { nazwaMiesiaca, przesunMiesiac } from '../format.js';

// strzałki do zmiany miesiąca
export default function WyborMiesiaca({ miesiac, onZmiana }) {
  return (
    <div className="wybor-miesiaca">
      <button aria-label="Poprzedni miesiąc" onClick={() => onZmiana(przesunMiesiac(miesiac, -1))}>
        <ChevronLeft size={16} />
      </button>
      <span key={miesiac}>{nazwaMiesiaca(miesiac)}</span>
      <button aria-label="Następny miesiąc" onClick={() => onZmiana(przesunMiesiac(miesiac, 1))}>
        <ChevronRight size={16} />
      </button>
    </div>
  );
}

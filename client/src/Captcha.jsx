import { ShieldCheck } from 'lucide-react';

// miejsce na captcha
export default function Captcha({ id = 'captcha' }) {
  return (
    <div className="captcha" id={id} data-captcha>
      <span className="captcha-ikona">
        <ShieldCheck size={20} />
      </span>
      <span className="captcha-tekst">
        <strong>Weryfikacja CAPTCHA</strong>
        <small>Tu pojawi się zabezpieczenie przed botami</small>
      </span>
    </div>
  );
}

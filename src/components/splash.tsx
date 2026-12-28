'use client';
import { useEffect, useState } from 'react';

const RING = 'M70.51 23.87A33 33 0 1 0 70.51 72.13';

// abertura ao carregar a página: o "C" da marca é traçado e apagado em ciclo até a tela ficar pronta.
// A animação é só CSS, para aparecer antes de o JavaScript chegar.
export default function Splash() {
  const [state, setState] = useState<'on' | 'out' | 'off'>('on');
  useEffect(() => {
    const wait = Math.max(900, 1600 - performance.now()); // tempo de ver o símbolo completo
    const page = document.documentElement.classList;
    const fade = setTimeout(() => {
      setState('out');
      page.add('entrar'); // a página entra enquanto a abertura sai
    }, wait);
    const remove = setTimeout(() => setState('off'), wait + 350);
    const done = setTimeout(() => page.remove('entrar'), wait + 1400);
    return () => {
      clearTimeout(fade);
      clearTimeout(remove);
      clearTimeout(done);
      page.remove('entrar');
    };
  }, []);
  if (state === 'off') return null;
  return (
    <div aria-hidden className="splash" data-out={state === 'out'}>
      <svg
        viewBox="0 0 96 96"
        className="size-28"
        fill="none"
        strokeWidth="15"
        strokeLinecap="round"
      >
        <path d={RING} stroke="#fff" opacity="0.14" />
        <path d={RING} stroke="#fff" pathLength="100" className="trace" />
        <path
          fill="#FFC83D"
          d="M43.5 35.2C43.5 32.5 46.4 30.9 48.7 32.3L69 44.8C71.3 46.2 71.3 49.8 69 51.2L48.7 63.7C46.4 65.1 43.5 63.5 43.5 60.8Z"
        />
      </svg>
    </div>
  );
}

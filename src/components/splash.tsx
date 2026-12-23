'use client';
import { useEffect, useState } from 'react';

// abertura ao carregar a página: o símbolo é traçado e apagado em ciclo até a tela ficar pronta.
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
      <svg viewBox="30 14 832 916" className="size-28">
        <defs>
          {/* um traço circular largo descobre o símbolo, acompanhando a curva do "C" */}
          <mask id="splash-trace" maskUnits="userSpaceOnUse" x="0" y="0" width="900" height="940">
            <circle
              className="trace"
              cx="446"
              cy="470"
              r="260"
              fill="none"
              stroke="#fff"
              strokeWidth="520"
              pathLength="100"
              transform="translate(0 940) scale(1 -1)"
            />
          </mask>
          <g id="splash-mark">
            <path
              fill="#A98AEF"
              fillRule="evenodd"
              d="M152 737C85 670 40 575 40 470C40 230 250 42 495 42C640 42 750 100 820 185C850 222 842 280 808 308C775 335 725 332 698 308C660 278 618 260 570 260C480 258 405 320 372 415C355 470 325 502 272 507C195 515 142 575 142 655C142 690 145 712 152 737ZM343 406a78 78 0 1 0-156 0a78 78 0 1 0 156 0Z"
            />
            <path
              fill="#EDE5FF"
              d="M300 543C345 543 385 565 412 603C480 690 570 737 670 738C730 740 780 722 815 716C838 712 842 736 830 752C750 845 640 903 510 903C330 903 180 780 180 665C180 598 232 543 300 543Z"
            />
            <circle fill="#EDE5FF" cx="748" cy="623" r="88" />
          </g>
        </defs>
        <use href="#splash-mark" opacity="0.12" />
        <use href="#splash-mark" mask="url(#splash-trace)" />
      </svg>
    </div>
  );
}

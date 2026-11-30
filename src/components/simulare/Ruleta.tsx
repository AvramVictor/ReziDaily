"use client";

import { useEffect, useRef, useState } from "react";

// Ruleta de raritate: o bandă de cartonașe (Comun … 💎 Rarisim) care trece
// prin dreptul unui ac, încetinește și se oprește pe treapta răspunsului,
// ca la deschiderea unui pachet de cărți. Banda e aleasă la întâmplare, dar
// cu „aproape”: dacă nu e Rarisim, diamantul e chiar lângă ac.

export type Cartonas = { nume: string; culoare: string; emoji: string };

const LAT = 92; // lățimea unui cartonaș
const SPATIU = 6;
const PAS = LAT + SPATIU;
const TINTA = 34; // al câtelea cartonaș e cel câștigător
const PONDERI = [44, 28, 16, 8, 4];

function laIntamplare(): number {
  let r = Math.random() * 100;
  for (let k = 0; k < PONDERI.length; k++) {
    if (r < PONDERI[k]) return k;
    r -= PONDERI[k];
  }
  return 0;
}

function banda(tinta: number): number[] {
  const b = Array.from({ length: TINTA + 6 }, laIntamplare);
  b[TINTA] = tinta;
  if (tinta < 4) {
    b[TINTA + 1] = 4; // diamantul, chiar după ac
    if (b[TINTA - 1] === tinta) b[TINTA - 1] = (tinta + 2) % 4;
  } else {
    b[TINTA - 1] = 3;
    b[TINTA + 1] = 0;
  }
  return b;
}

// încetinește mult spre final, ca o roată adevărată
const iesire = (t: number) => 1 - Math.pow(1 - t, 4);

export function Ruleta({
  tinta,
  trepte,
  durata = 3600,
  jos = false,
  onTic,
  onOprire,
}: {
  tinta: number;
  trepte: Cartonas[];
  durata?: number;
  jos?: boolean;
  onTic?: (viteza: number) => void;
  onOprire?: () => void;
}) {
  const [b] = useState(() => banda(tinta));
  // unde se oprește acul în cartonaș: la „aproape”, foarte aproape de diamant
  const [abatere] = useState(() => (tinta < 4 ? 0.3 + Math.random() * 0.12 : (Math.random() - 0.5) * 0.5));
  const cutie = useRef<HTMLDivElement>(null);
  const sir = useRef<HTMLDivElement>(null);
  const [oprit, setOprit] = useState(false);
  const callbacks = useRef({ onTic, onOprire });
  useEffect(() => {
    callbacks.current = { onTic, onOprire };
  });

  useEffect(() => {
    const final = TINTA * PAS + LAT / 2 + abatere * LAT;
    const start = performance.now();
    let ultimul = -1;
    let ultimX = 0;
    let id = 0;
    const tick = (acum: number) => {
      const t = Math.min(1, (acum - start) / durata);
      const x = final * iesire(t);
      const centru = (cutie.current?.clientWidth ?? 300) / 2;
      if (sir.current) sir.current.style.transform = `translate3d(${Math.round(centru - x)}px,0,0)`;
      const k = Math.floor((x + SPATIU / 2) / PAS);
      if (k !== ultimul) {
        ultimul = k;
        callbacks.current.onTic?.(x - ultimX);
      }
      ultimX = x;
      if (t < 1) id = requestAnimationFrame(tick);
      else {
        setOprit(true);
        callbacks.current.onOprire?.();
      }
    };
    id = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(id);
  }, [abatere, durata]);

  return (
    <div className={`rl ${jos ? "rl-jos" : ""} ${oprit ? "rl-oprit" : ""}`} ref={cutie} aria-hidden="true">
      <div className="rl-sir" ref={sir}>
        {b.map((t, i) => (
          <div
            key={i}
            className={`rl-carte rl-t${t} ${i === TINTA ? "rl-castig" : ""}`}
            style={{ width: LAT, marginRight: SPATIU, ["--rl-c" as string]: trepte[t].culoare }}
          >
            <span className="rl-emoji">{trepte[t].emoji}</span>
            <span className="rl-nume">{trepte[t].nume}</span>
          </div>
        ))}
      </div>
      <i className="rl-ac" />
    </div>
  );
}

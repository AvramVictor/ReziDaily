"use client";

import { useEffect, useRef, useState } from "react";
import "./ruleta.css";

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

const iesire = (t: number) => 1 - Math.pow(1 - t, 4);
const lin = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

// Cum se termină: banda pare că se oprește, apoi mai mișcă puțin.
//   inainte  (doar la Rarisim) stă la marginea cartonașului dinainte, apoi
//            se târăște în diamant
//   inapoi   intră puțin în diamant, apoi alunecă înapoi pe treapta ta
//   margine  se oprește chiar la granița cu diamantul și mai tremură o dată
export type Final = "inainte" | "inapoi" | "margine";

const RAPID = 2900; // ms: partea în care se învârte și încetinește
const PAUZA = 380;
const TARAS = 650;

export function Ruleta({
  tinta,
  trepte,
  onTic,
  onSuspans,
  onOprire,
}: {
  tinta: number;
  trepte: Cartonas[];
  // progresul, 0…1, la fiecare cartonaș care trece prin ac
  onTic?: (progres: number) => void;
  // începe ultima mișcare, după pauză
  onSuspans?: (final: Final) => void;
  onOprire?: () => void;
}) {
  const [b] = useState(() => banda(tinta));
  const [final] = useState<Final>(() => (tinta === 4 ? "inainte" : Math.random() < 0.6 ? "inapoi" : "margine"));
  const [jitter] = useState(() => (Math.random() - 0.5) * 0.3);
  const cutie = useRef<HTMLDivElement>(null);
  const sir = useRef<HTMLDivElement>(null);
  const ac = useRef<HTMLElement>(null);
  const carti = useRef<(HTMLDivElement | null)[]>([]);
  const [oprit, setOprit] = useState(false);
  const callbacks = useRef({ onTic, onSuspans, onOprire });
  useEffect(() => {
    callbacks.current = { onTic, onSuspans, onOprire };
  });

  useEffect(() => {
    // pozițiile (în px de la începutul benzii) unde stă acul
    const centru = (k: number, f: number) => k * PAS + LAT / 2 + f * LAT;
    const tintaX = centru(TINTA, final === "inainte" ? jitter * 0.6 : final === "margine" ? 0.45 : 0.26 + Math.random() * 0.1);
    const opritX =
      final === "inainte"
        ? centru(TINTA - 1, 0.44) // chiar înainte de diamant
        : final === "inapoi"
          ? centru(TINTA + 1, -0.36) // puțin în diamant
          : tintaX;
    const start = performance.now();
    let ultimul = -1;
    let ultimX = 0;
    let unghi = 0;
    let sub = -1;
    let suspans = false;
    let id = 0;
    const tick = (acum: number) => {
      const dt = acum - start;
      let x: number;
      if (dt < RAPID) x = opritX * iesire(dt / RAPID);
      else if (dt < RAPID + PAUZA) x = opritX;
      else {
        if (!suspans) {
          suspans = true;
          callbacks.current.onSuspans?.(final);
        }
        const u = Math.min(1, (dt - RAPID - PAUZA) / TARAS);
        x =
          final === "margine"
            ? opritX + Math.sin(u * Math.PI) * 5 // un ultim „aproape”
            : opritX + (tintaX - opritX) * lin(u);
      }
      const latime = (cutie.current?.clientWidth ?? 300) / 2;
      if (sir.current) sir.current.style.transform = `translate3d(${Math.round(latime - x)}px,0,0)`;

      // cartonașul de sub ac se luminează
      const k = Math.floor((x + SPATIU / 2) / PAS);
      if (k !== sub) {
        carti.current[sub]?.classList.remove("rl-sub");
        carti.current[k]?.classList.add("rl-sub");
        sub = k;
      }
      // acul e o clapetă: sare la fiecare cartonaș, apoi revine
      const v = Math.abs(x - ultimX);
      if (k !== ultimul) {
        ultimul = k;
        unghi = Math.min(10, 4 + v * 0.25) * Math.sign(x - ultimX || 1);
        callbacks.current.onTic?.(Math.min(1, dt / RAPID));
      } else unghi *= 0.8;
      if (ac.current) ac.current.style.transform = `rotate(${(-unghi).toFixed(1)}deg)`;
      // la viteză mare, banda e ușor încețoșată
      if (sir.current) sir.current.style.filter = v > 14 ? `blur(${Math.min(2.5, (v - 14) * 0.08).toFixed(1)}px)` : "";
      ultimX = x;

      if (dt < RAPID + PAUZA + TARAS) id = requestAnimationFrame(tick);
      else {
        setOprit(true);
        callbacks.current.onOprire?.();
      }
    };
    id = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(id);
  }, [final, jitter]);

  return (
    <div className={`rl-zona ${oprit ? "rl-oprit" : ""}`} style={{ ["--rl-win" as string]: trepte[tinta].culoare }} aria-hidden="true">
      <p className="rl-titlu">{oprit ? trepte[tinta].nume : "Cât de rar e răspunsul tău?"}</p>
      <div className="rl" ref={cutie}>
        <i className="rl-becuri" />
        <div className="rl-sir" ref={sir}>
          {b.map((t, i) => (
            <div
              key={i}
              ref={(el) => {
                carti.current[i] = el;
              }}
              className={`rl-carte rl-t${t} ${i === TINTA ? "rl-castig" : ""}`}
              style={{ width: LAT, marginRight: SPATIU, ["--rl-c" as string]: trepte[t].culoare }}
            >
              <span className="rl-emoji">{trepte[t].emoji}</span>
              <span className="rl-nume">{trepte[t].nume}</span>
            </div>
          ))}
        </div>
        <i className="rl-becuri rl-becuri-jos" />
        <i className="rl-ac" ref={ac} />
        <i className="rl-blitz" />
      </div>
    </div>
  );
}

"use client";

import { useEffect, useMemo, useState } from "react";
import type { Treapta } from "@/lib/rar";
import "./dezvaluire.css";

// Momentul în care afli cât de rar a fost răspunsul. Fiecare treaptă are
// animația ei, din ce în ce mai mare:
//   Comun      insigna apare mic, fără tam-tam
//   Mediu      insigna sare, câțiva pixeli verzi
//   Rar        insigna cade ca o ștampilă, monede aurii și o sclipire
//   Foarte rar ecranul se întunecă, inele violet, explozie de pixeli, tremur
//   Rarisim    fulger alb, raze care se rotesc, diamantul pixelat cade și
//              se învârte, literele sar pe rând, ploaie de confetti
// Se închide singur sau la o apăsare.

const DURATE = [1100, 1400, 1900, 2500, 3600];
const PARTICULE = [0, 10, 18, 28, 0];
const CULORI = [
  ["#5b8fd6"],
  ["#5cb878", "#8fe0a8", "#1e7a4c"],
  ["#f6c453", "#ffe08a", "#d99a1e", "#fff4c2"],
  ["#a77bff", "#c9b3ff", "#6b46c1", "#ffffff"],
  ["#f6c453", "#5cb878", "#5b8fd6", "#d65c54", "#c9b3ff", "#ffffff"],
];

// Diamantul, pixel cu pixel (13 × 11): 1 margine, 2 față, 3 lumină, 4 umbră.
const DIAMANT = [
  "...1111111...",
  "..133323221..",
  ".13332222241.",
  "1333222222241",
  "1111111111111",
  ".12222222241.",
  "..122222241..",
  "...1222241...",
  "....12241....",
  ".....141.....",
  "......1......",
];
const CULORI_DIAMANT: Record<string, string> = { "1": "#2a1a5e", "2": "#8fd8ff", "3": "#ffffff", "4": "#4a8fd6" };

function Diamant() {
  return (
    <svg viewBox="0 0 13 11" className="dz-diamant" shapeRendering="crispEdges" aria-hidden="true">
      {DIAMANT.flatMap((rand, y) =>
        [...rand].map((c, x) => (c === "." ? null : <rect key={`${x}-${y}`} x={x} y={y} width={1.02} height={1.02} fill={CULORI_DIAMANT[c]} />)),
      )}
    </svg>
  );
}

// Pseudo-aleator, dar stabil pentru un nivel: fără Math.random la randare.
function hash(n: number) {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}

export function Dezvaluire({ treapta, raspuns, onGata }: { treapta: Treapta; raspuns: string; onGata: () => void }) {
  const n = treapta.nivel;
  const [puncte, setPuncte] = useState(0);

  useEffect(() => {
    const id = window.setTimeout(onGata, DURATE[n]);
    return () => window.clearTimeout(id);
  }, [n, onGata]);

  // punctele urcă în trepte, ca la un aparat vechi
  useEffect(() => {
    const pasi = 6 + n * 2;
    const intarziere = [150, 200, 350, 500, 1300][n];
    let k = 0;
    let id = 0;
    const t = window.setTimeout(() => {
      id = window.setInterval(() => {
        k++;
        setPuncte(Math.round((treapta.puncte * k) / pasi));
        if (k >= pasi) window.clearInterval(id);
      }, 45);
    }, intarziere);
    return () => {
      window.clearTimeout(t);
      window.clearInterval(id);
    };
  }, [n, treapta.puncte]);

  const particule = useMemo(
    () =>
      Array.from({ length: PARTICULE[n] }, (_, i) => {
        const unghi = (i / PARTICULE[n]) * Math.PI * 2 + hash(i) * 0.5;
        const dist = 90 + hash(i + 50) * (60 + n * 40);
        return {
          dx: Math.round(Math.cos(unghi) * dist),
          dy: Math.round(Math.sin(unghi) * dist - (n === 2 ? 40 : 0)),
          marime: 4 + Math.round(hash(i + 9) * (n + 2)) * 2,
          culoare: CULORI[n][i % CULORI[n].length],
          intarziere: Math.round(hash(i + 3) * 120),
        };
      }),
    [n],
  );

  const confetti = useMemo(
    () =>
      n === 4
        ? Array.from({ length: 48 }, (_, i) => ({
            x: Math.round(hash(i + 100) * 100),
            marime: 6 + Math.round(hash(i + 200) * 3) * 2,
            culoare: CULORI[4][i % CULORI[4].length],
            intarziere: 900 + Math.round(hash(i + 300) * 1400),
            durata: 1400 + Math.round(hash(i + 400) * 900),
            deriva: Math.round((hash(i + 500) - 0.5) * 120),
          }))
        : [],
    [n],
  );

  return (
    <div
      className={`dz dz-${n}`}
      style={{ ["--dz-culoare" as string]: treapta.culoare, ["--dz-durata" as string]: `${DURATE[n]}ms` }}
      onClick={onGata}
      role="status"
      aria-live="polite"
    >
      {n >= 3 ? <div className="dz-fundal" /> : null}
      {n === 4 ? (
        <>
          <div className="dz-fulger" />
          <div className="dz-raze" />
        </>
      ) : null}
      {n === 3 ? (
        <>
          <i className="dz-inel" />
          <i className="dz-inel dz-inel-2" />
        </>
      ) : null}

      <div className="dz-centru">
        {particule.map((p, i) => (
          <i
            key={i}
            className="dz-particula"
            style={{
              ["--dx" as string]: `${p.dx}px`,
              ["--dy" as string]: `${p.dy}px`,
              width: p.marime,
              height: p.marime,
              background: p.culoare,
              animationDelay: `${p.intarziere + (n >= 3 ? 250 : 120)}ms`,
            }}
          />
        ))}

        {n === 4 ? <Diamant /> : null}

        <div className="dz-insigna">
          {n === 2 ? <i className="dz-sclipire" /> : null}
          {n === 4 ? (
            <span className="dz-litere" aria-label="Rarisim">
              {[..."RARISIM!"].map((l, k) => (
                <span key={k} style={{ animationDelay: `${1150 + k * 70}ms` }}>
                  {l}
                </span>
              ))}
            </span>
          ) : (
            <span>{treapta.nume}</span>
          )}
        </div>
        <p className="dz-puncte">+{puncte}</p>
        {n >= 2 ? <p className="dz-raspuns">{raspuns}</p> : null}
      </div>

      {confetti.map((c, i) => (
        <i
          key={`c${i}`}
          className="dz-confetti"
          style={{
            left: `${c.x}%`,
            width: c.marime,
            height: c.marime,
            background: c.culoare,
            animationDelay: `${c.intarziere}ms`,
            animationDuration: `${c.durata}ms`,
            ["--deriva" as string]: `${c.deriva}px`,
          }}
        />
      ))}
    </div>
  );
}

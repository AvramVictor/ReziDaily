"use client";

import { useMemo, useState } from "react";
import {
  adancime,
  distributie,
  inOrdine,
  percentila,
  procent,
  treapta,
  type Intrebare,
  type Raspuns,
} from "@/lib/rar";
import "./pagina-scor.css";

// Pagina de scor de la finalul turei, după modelul din krillion.io: scorul
// mare și curba cu scorurile estimate ale celorlalți jucători (și unde ești
// tu pe ea), apoi răspunsurile tale.

type Rezultat = { intrebare: Intrebare; raspuns: Raspuns | null };

const LC = 640; // lățimea graficelor, în unități SVG
const HC = 150; // înălțimea curbei

export function PaginaScor({ rezultate, total, zi }: { rezultate: Rezultat[]; total: number; zi: string }) {
  const [copiat, setCopiat] = useState(false);
  // toate răspunsurile acceptate stau ascunse: le deschide doar cine vrea
  const [toate, setToate] = useState(false);
  const d = useMemo(() => distributie(rezultate.map((r) => r.intrebare)), [rezultate]);
  const peste = percentila(d, total);
  const emoji = rezultate.map((r) => (r.raspuns ? treapta(r.raspuns).emoji : "⬛")).join("");
  const adancimeTotala = rezultate.reduce((s, r) => s + (r.raspuns ? Math.round(adancime(r.raspuns.p) * 1000) : 0), 0);

  const copiaza = async () => {
    try {
      await navigator.clipboard.writeText(
        `Rarisim · cel mai rar răspuns · ${zi.split("-").reverse().join(".")}\n${emoji}\n${total} puncte · peste ${peste}% dintre jucători`,
      );
      setCopiat(true);
    } catch {}
  };

  return (
    <section className="ps ps-strat">
      <div className="ps-cap">
        <span className="ps-titlu">Rarisim</span>
        <span className="ps-mic">Tura din {zi.split("-").reverse().join(".")} · terminată</span>
      </div>

      <div className="ps-scor">
        <span className="ps-numar">{total.toLocaleString("ro-RO")}</span>
        <span className="ps-adancime">−{adancimeTotala.toLocaleString("ro-RO")} m</span>
      </div>

      <Curba d={d} total={total} />
      <p className="ps-eticheta ps-cyan">Mai bun decât {peste}% dintre jucătorii de azi*</p>


      <div className="ps-sectiune">
        <span className="ps-eticheta">Răspunsurile tale</span>
      </div>
      <ol className="ps-lista">
        {rezultate.map(({ intrebare: q, raspuns: r }, i) => {
          const tr = r ? treapta(r) : null;
          return (
            <li key={q.id}>
              <div className="ps-rand">
                <span className="ps-nr">{i + 1}</span>
                <span className="ps-intrebare">{q.intrebare}</span>
                <span className="ps-puncte" style={{ color: tr?.culoare ?? "#d65c54" }}>
                  {tr ? `+${tr.puncte}` : "✕"}
                </span>
              </div>
              <p className="ps-raspuns">
                {r ? (
                  <>
                    <b>{r.t}</b> <span style={{ color: tr!.culoare }}>· {tr!.nume} · {procent(r.p)}</span>
                  </>
                ) : (
                  <span className="ps-stins">Fără răspuns corect</span>
                )}
              </p>
            </li>
          );
        })}
      </ol>

      <button
        type="button"
        onClick={() => setToate((v) => !v)}
        className="ps-buton-sec"
        aria-expanded={toate}
        aria-controls="ps-toate"
      >
        {toate ? "Ascunde răspunsurile" : "Vezi toate răspunsurile"}
      </button>
      {toate ? <ToateRaspunsurile rezultate={rezultate} /> : null}

      <p className="ps-emoji">{emoji}</p>
      <button type="button" onClick={copiaza} className="rr-buton mt-3 w-full">
        {copiat ? "Copiat" : "Copiază rezultatul"}
      </button>
      <p className="ps-nota">
        * Estimat din procentele fiecărui răspuns, până când avem răspunsurile reale ale jucătorilor. Mâine te așteaptă
        alte întrebări.
      </p>
    </section>
  );
}

// Toate răspunsurile acceptate, pe întrebări, de la cel mai comun la cel mai
// rar, cu al tău evidențiat.
function ToateRaspunsurile({ rezultate }: { rezultate: Rezultat[] }) {
  return (
    <div id="ps-toate" className="ps-toate">
      {rezultate.map(({ intrebare: q, raspuns: r }, i) => (
        <div key={q.id} className="ps-toate-q">
          <p className="ps-rand">
            <span className="ps-nr">{i + 1}</span>
            <span className="ps-intrebare">{q.intrebare}</span>
          </p>
          <ul>
            {inOrdine(q).map((x) => {
              const tr = treapta(x);
              return (
                <li key={x.id} className={x.id === r?.id ? "ps-al-tau" : ""}>
                  <span>
                    {x.gem ? "💎 " : ""}
                    {x.t}
                  </span>
                  <span style={{ color: tr.culoare }}>{procent(x.p)}</span>
                </li>
              );
            })}
          </ul>
          <p className="ps-sursa">{q.sursa}</p>
        </div>
      ))}
    </div>
  );
}

// Curba scorurilor: distribuția estimată, netezită, cu linia ta pe ea.
function Curba({ d, total }: { d: number[]; total: number }) {
  // axa se oprește unde nu mai e aproape nimeni (99,5%), dar cel puțin
  // puțin după scorul tău
  let cumul = 0;
  let coada = d.length - 1;
  for (let k = 0; k < d.length; k++) {
    cumul += d[k];
    if (cumul >= 0.995) {
      coada = k;
      break;
    }
  }
  const maxScor = Math.ceil((Math.max(coada * 10, total + 60) + 20) / 100) * 100;
  const x = (s: number) => 8 + (s / maxScor) * (LC - 16);
  const puncte = useMemo(() => {
    const sigma = 30;
    const rez: [number, number][] = [];
    for (let s = 0; s <= maxScor; s += 5) {
      let v = 0;
      d.forEach((p, k) => {
        if (p) v += p * Math.exp(-((s - k * 10) ** 2) / (2 * sigma * sigma));
      });
      rez.push([s, v]);
    }
    const max = Math.max(...rez.map(([, v]) => v));
    return rez.map(([s, v]) => [s, v / max] as [number, number]);
  }, [d, maxScor]);
  const y = (v: number) => HC - 18 - v * (HC - 34);
  const linie = puncte.map(([s, v], k) => `${k ? "L" : "M"}${x(s).toFixed(1)},${y(v).toFixed(1)}`).join("");
  const arie = `${linie}L${x(maxScor)},${HC - 18}L${x(0)},${HC - 18}Z`;
  const ales = puncte.reduce((a, b) => (Math.abs(b[0] - total) < Math.abs(a[0] - total) ? b : a));
  const repere = Array.from({ length: Math.floor(maxScor / 100) + 1 }, (_, k) => k * 100);

  return (
    <svg viewBox={`0 0 ${LC} ${HC}`} className="ps-curba" role="img" aria-label={`Scorul tău, ${total}, pe curba scorurilor`}>
      <defs>
        <linearGradient id="ps-umplere" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#3fb8c9" stopOpacity="0.55" />
          <stop offset="1" stopColor="#3fb8c9" stopOpacity="0.04" />
        </linearGradient>
        <pattern id="ps-linii" width="4" height="3" patternUnits="userSpaceOnUse">
          <rect width="4" height="1" fill="rgba(0,0,0,0.25)" />
        </pattern>
      </defs>
      <path d={arie} fill="url(#ps-umplere)" className="ps-arie" />
      <path d={arie} fill="url(#ps-linii)" />
      <path d={linie} fill="none" stroke="#3fb8c9" strokeWidth="2" className="ps-linie" pathLength={1} />
      <line x1={x(0)} x2={x(maxScor)} y1={HC - 18} y2={HC - 18} stroke="#25324a" />
      {repere.map((r) => (
        <g key={r}>
          <line x1={x(r)} x2={x(r)} y1={HC - 18} y2={HC - 14} stroke="#3a4a66" />
          {Math.abs(r - total) > 0.06 * maxScor ? (
            <text x={x(r)} y={HC - 2} className="ps-axa" textAnchor="middle">
              {r}
            </text>
          ) : null}
        </g>
      ))}
      <g className="ps-tu">
        <line x1={x(total)} x2={x(total)} y1={HC - 18} y2={y(ales[1])} stroke="#ff5c8a" strokeWidth="2" />
        <rect x={x(total) - 4} y={y(ales[1]) - 4} width="8" height="8" fill="#ff5c8a" />
        <text x={x(total)} y={HC - 2} className="ps-axa ps-axa-tu" textAnchor="middle">
          TU
        </text>
      </g>
    </svg>
  );
}

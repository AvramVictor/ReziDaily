"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { INTREBARI, procent, treapta, type Raspuns, type Treapta } from "@/lib/rar";
import { deseneazaSalon, I, L } from "../pixel";
import { pornesteAudio, sunete, ton } from "../sunete";
import { Dezvaluire } from "../Dezvaluire";
import { Monitor } from "./monitor";
import { Ruleta, type Cartonas } from "./Ruleta";
import "../rarisim.css";
import "../dezvaluire.css";
import "./simulare.css";

// Pagina de încercat ideile 2 (ruleta de raritate) și 4 (monitorul care
// reacționează) pentru momentul în care trimiți răspunsul. Nu atinge jocul:
// alegi efectul, apoi un răspuns de pe fiecare treaptă, și vezi ce se
// întâmplă înainte de animația de raritate de acum.

type Mod = "acum" | "ruleta" | "monitor" | "ambele";
const MODURI: { id: Mod; nume: string }[] = [
  { id: "ruleta", nume: "Ruleta" },
  { id: "monitor", nume: "Monitor" },
  { id: "ambele", nume: "Ambele" },
  { id: "acum", nume: "Ca acum" },
];

const SALON = 2;
const Q = INTREBARI[0];
const SCARA = 4; // pânza mare: 640×480

// câte un răspuns pentru fiecare treaptă, din prima întrebare
function exemple(): { r: Raspuns; tr: Treapta }[] {
  return [0, 1, 2, 3, 4].map((n) => {
    const r = Q.raspunsuri.find((x) => treapta(x).nivel === n) ?? Q.raspunsuri[0];
    return { r, tr: treapta(r) };
  });
}

// o treaptă la întâmplare, cu șansele aproximative din joc
function laIntamplare() {
  let r = Math.random() * 100;
  const p = [44, 28, 16, 8, 4];
  for (let k = 0; k < 5; k++) {
    if (r < p[k]) return k;
    r -= p[k];
  }
  return 0;
}

const SUNET_TREAPTA = [sunete.comun, sunete.mediu, sunete.rar, sunete.foarteRar, sunete.rarisim];

export function Simulare() {
  const ex = useMemo(() => exemple(), []);
  const trepte: Cartonas[] = useMemo(() => ex.map(({ tr }) => ({ nume: tr.nume, culoare: tr.culoare, emoji: tr.emoji })), [ex]);
  const [mod, setMod] = useState<Mod>("ruleta");
  const [ales, setAles] = useState<number | null>(null); // treapta în curs
  const [ruleta, setRuleta] = useState<{ tinta: number; cheie: number } | null>(null);
  const [calcul, setCalcul] = useState(false);
  const [dezvaluire, setDezvaluire] = useState<{ treapta: Treapta; raspuns: string } | null>(null);
  const [tremur, setTremur] = useState(false);
  const [sunet, setSunet] = useState(true);
  const sunetRef = useRef(sunet);
  useEffect(() => {
    sunetRef.current = sunet;
  });
  const canta = useCallback((f: () => void) => {
    if (sunetRef.current) f();
  }, []);

  const canvas = useRef<HTMLCanvasElement>(null);
  const [mon] = useState(() => new Monitor());
  const timere = useRef<number[]>([]);
  const dupa = (ms: number, f: () => void) => timere.current.push(window.setTimeout(f, ms));
  useEffect(() => () => timere.current.forEach((t) => window.clearTimeout(t)), []);

  // bucla de desenare: salonul pe o pânză de 2×, monitorul peste el, apoi
  // camera (zoom spre monitor) pe pânza mare
  useEffect(() => {
    const mare = canvas.current?.getContext("2d");
    if (!mare) return;
    const fina = document.createElement("canvas");
    fina.width = L * 2;
    fina.height = I * 2;
    const ctx = fina.getContext("2d")!;
    mare.imageSmoothingEnabled = false;
    let id = 0;
    let ant = performance.now();
    const cadru = (acum: number) => {
      const dt = acum - ant;
      ant = acum;
      const m = mon;
      m.avans(dt);
      ctx.setTransform(2, 0, 0, 2, 0, 0);
      deseneazaSalon(ctx, SALON, acum);
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      m.deseneaza(ctx);
      const c = m.cadru();
      mare.drawImage(fina, c.x * 2, c.y * 2, c.w * 2, c.h * 2, 0, 0, L * SCARA, I * SCARA);
      id = requestAnimationFrame(cadru);
    };
    id = requestAnimationFrame(cadru);
    return () => cancelAnimationFrame(id);
  }, [mon]);

  const arata = useCallback(
    (n: number) => {
      setRuleta(null);
      setCalcul(false);
      canta(SUNET_TREAPTA[n]);
      setDezvaluire({ treapta: ex[n].tr, raspuns: ex[n].r.t });
      if (n >= 3) dupa(n === 4 ? 300 : 150, () => setTremur(true));
    },
    [canta, ex],
  );

  useEffect(() => {
    if (!tremur) return;
    const id = window.setTimeout(() => setTremur(false), 400);
    return () => window.clearTimeout(id);
  }, [tremur]);

  // bătăile monitorului: un bip la fiecare, iar la verdict încheierea
  const modRef = useRef(mod);
  const alesRef = useRef(ales);
  useEffect(() => {
    modRef.current = mod;
    alesRef.current = ales;
  });
  useEffect(() => {
    mon.laBataie((t) => {
      const m = mon;
      if (t === null) {
        if (m.zoom > 0.05 || m.bpm > 80) canta(() => ton(880 + (m.bpm - 70) * 2.5, 0, 0.05, 0.03, "sine"));
        return;
      }
      if (t >= 2) {
        canta(() => {
          ton(1320 + t * 220, 0, 0.32, 0.07, "sine");
          ton(660 + t * 110, 0, 0.32, 0.04, "triangle");
        });
        if (t >= 3) setTremur(true);
      } else {
        canta(() => ton(880, 0, 0.06, 0.035, "sine"));
      }
      // vârful trece prin ecran, apoi camera se retrage și vine animația
      dupa(t >= 2 ? 1150 : 650, () => {
        m.inapoi();
        dupa(360, () => arata(t));
      });
    });
  }, [arata, canta, mon]);

  const trimite = (n: number) => {
    if (ales !== null) return;
    pornesteAudio();
    setAles(n);
    if (mod === "acum") {
      arata(n);
      return;
    }
    setCalcul(true);
    if (mod === "monitor" || mod === "ambele") mon.porneste();
    if (mod === "monitor") dupa(2400, () => mon.verdict(n));
    if (mod === "ruleta" || mod === "ambele") setRuleta({ tinta: n, cheie: n * 1000 + (ruleta?.cheie ?? 0) + 1 });
  };

  const oprireRuleta = useCallback(() => {
    const n = alesRef.current;
    if (n === null) return;
    canta(() => ton(1760, 0, 0.12, 0.05, "square"));
    if (modRef.current === "ambele") mon.verdict(n);
    else dupa(750, () => arata(n));
  }, [arata, canta, mon]);

  const tic = useCallback(() => canta(() => ton(1500, 0, 0.022, 0.025)), [canta]);

  const gata = useCallback(() => {
    setDezvaluire(null);
    setAles(null);
    mon.reseteaza();
  }, [mon]);

  const aleator = () => trimite(laIntamplare());

  return (
    <div className={`rr-garda sim flex flex-1 flex-col bg-[#101216] text-zinc-100 ${tremur ? "dz-tremur" : ""}`}>
      {dezvaluire ? <Dezvaluire treapta={dezvaluire.treapta} raspuns={dezvaluire.raspuns} onGata={gata} /> : null}
      <div className="rr-coloana mx-auto flex w-full max-w-xl flex-col gap-4 px-4 py-5 sm:px-6 sm:py-8">
        <header className="rr-cap flex items-center justify-between">
          <div>
            <p className="whitespace-nowrap text-[12px] uppercase tracking-[0.12em] text-[#c9b3ff]">Simulare · trimiterea răspunsului</p>
            <h1 className="text-3xl font-extrabold leading-none tracking-tight">Rarisim</h1>
          </div>
          <button type="button" className="rr-eticheta text-[13px]" onClick={() => setSunet((s) => !s)}>
            {sunet ? "Sunet: da" : "Sunet: nu"}
          </button>
        </header>

        <div className="rr-ecran relative">
          <canvas ref={canvas} width={L * SCARA} height={I * SCARA} className="rr-canvas block w-full" aria-label="Salonul, cu monitorul" />
          {calcul && mod !== "ruleta" ? <span className="sim-calcul rr-eticheta">Se calculează raritatea</span> : null}
          {ruleta ? (
            <Ruleta
              key={ruleta.cheie}
              tinta={ruleta.tinta}
              trepte={trepte}
              jos={mod === "ambele"}
              onTic={tic}
              onOprire={oprireRuleta}
            />
          ) : null}
        </div>

        <section className={`rr-panou sim-panou p-4 text-zinc-900 sm:p-5 ${ales !== null ? "sim-ascuns" : ""}`}>
          <p className="text-sm font-bold uppercase tracking-wider text-zinc-500">Efectul</p>
          <div className="sim-moduri mt-2" role="radiogroup" aria-label="Efectul">
            {MODURI.map((m) => (
              <button
                key={m.id}
                type="button"
                role="radio"
                aria-checked={mod === m.id}
                disabled={ales !== null}
                onClick={() => setMod(m.id)}
                className={mod === m.id ? "sim-mod sim-mod-ales" : "sim-mod"}
              >
                {m.nume}
              </button>
            ))}
          </div>

          <p className="mt-4 text-sm text-zinc-600">{Q.pacient}</p>
          <p className="mt-1 text-lg font-bold leading-snug">{Q.intrebare}</p>
          <p className="mt-1 text-sm text-zinc-500">Alege un răspuns, de pe fiecare treaptă:</p>
          <div className="mt-3 grid grid-cols-[minmax(0,1fr)] gap-2">
            {ex.map(({ r, tr }, n) => (
              <button key={n} type="button" disabled={ales !== null} onClick={() => trimite(n)} className="sim-raspuns">
                <span className="sim-insigna" style={{ background: tr.culoare }}>
                  {tr.emoji} {tr.nume}
                </span>
                <span className="min-w-0 flex-1 truncate text-left">{r.t}</span>
                <span className="shrink-0 text-xs text-zinc-500">{procent(r.p)}</span>
              </button>
            ))}
          </div>
          <button type="button" disabled={ales !== null} onClick={aleator} className="rr-buton mt-3 w-full">
            Răspuns la întâmplare
          </button>
          <p className="mt-3 text-xs leading-relaxed text-zinc-500">
            Ruleta durează ~4 s, monitorul ~3,5 s, ambele ~5 s, înainte de animația de raritate de acum. „Ca acum” e jocul de pe main, fără
            nimic în plus.
          </p>
        </section>
      </div>
    </div>
  );
}

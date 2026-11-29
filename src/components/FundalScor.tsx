"use client";

import { useEffect, useRef } from "react";
import { HF, LF, deseneazaCadru, deseneazaScena, fulgi } from "./fundalScor";

// Fundalul pe tot ecranul din spatele paginii de scor: spitalul noaptea,
// cu ninsoare. 12 cadre pe secundă, doar cât e vizibilă fila; cu „reduce
// motion” rămâne o imagine fixă.
export function FundalScor() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const c = ref.current?.getContext("2d");
    if (!c) return;
    const scena = document.createElement("canvas");
    scena.width = LF;
    scena.height = HF;
    const s = scena.getContext("2d");
    if (!s) return;
    deseneazaScena(s);
    const lista = fulgi();
    const start = performance.now();
    const cadru = () => deseneazaCadru(c, scena, lista, (performance.now() - start) / 1000);
    cadru();
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = window.setInterval(() => {
      if (!document.hidden) cadru();
    }, 1000 / 12);
    return () => window.clearInterval(id);
  }, []);

  return <canvas ref={ref} width={LF} height={HF} className="ps-fundal" aria-hidden="true" />;
}

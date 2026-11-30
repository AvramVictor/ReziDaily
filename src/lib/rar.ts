// Modul „cel mai rar răspuns” (după ideea din krillion.io): în fiecare
// salon e o întrebare deschisă, cu multe răspunsuri corecte. Orice răspuns
// corect e bun, dar unul pe care l-ar da puțini colegi valorează mult mai
// mult. Răspunsurile greșite nu iau nimic și consumă o încercare.
//
// Raritatea (`p`) e, deocamdată, procentul estimat de noi de jucători care
// ar da acel răspuns, după cât de des apare în Lawrence și în grile. Când
// vom avea un server, `p` se poate calcula din răspunsurile reale.

import date from "@/date/intrebari.json";
import { gasesteIn, ziuaDeAzi } from "@/lib/text";

export type Raspuns = { id: string; t: string; a: string[]; p: number; gem?: boolean };
export type Capcana = { a: string[]; de: string };
export type Intrebare = {
  id: string;
  pacient: string;
  intrebare: string;
  sursa: string;
  raspunsuri: Raspuns[];
  capcane?: Capcana[];
};

export const INTREBARI = date.intrebari as Intrebare[];
export const SALOANE = 5;
export const INCERCARI = 3;
export const SECUNDE = 30;
export { ziuaDeAzi };

// `nivel`: 0 Comun … 4 Rarisim; alege animația și sunetul.
export type Treapta = { nivel: 0 | 1 | 2 | 3 | 4; nume: string; puncte: number; emoji: string; culoare: string };

// Treptele de raritate. „Rarisim” e răspunsul-bijuterie al întrebării:
// rar, dar pe care chiar îl pot da câțiva dintre voi.
export function treapta(r: Raspuns): Treapta {
  if (r.gem) return { nivel: 4, nume: "Rarisim", puncte: 150, emoji: "💎", culoare: "#8a3ffc" };
  if (r.p < 1) return { nivel: 3, nume: "Foarte rar", puncte: 100, emoji: "🟪", culoare: "#6b46c1" };
  if (r.p < 5) return { nivel: 2, nume: "Rar", puncte: 60, emoji: "🟨", culoare: "#b7791f" };
  if (r.p < 20) return { nivel: 1, nume: "Mediu", puncte: 30, emoji: "🟩", culoare: "#1e7a4c" };
  return { nivel: 0, nume: "Comun", puncte: 10, emoji: "🟦", culoare: "#2b6cb0" };
}

export type Verdict =
  | { tip: "corect"; raspuns: Raspuns }
  | { tip: "capcana"; de: string }
  | { tip: "gresit" };

// Ce a scris jucătorul: un răspuns acceptat, o capcană (un răspuns greșit
// des întâlnit, cu explicația lui) sau nimic de pe listă. Câștigă potrivirea
// cu sinonimul cel mai lung, deci „volvulus de sigmoid” prinde capcana, nu
// „volvulus”.
export function verifica(q: Intrebare, text: string): Verdict {
  const capcane = (q.capcane ?? []).map((c, k) => ({ id: `capcana-${k}`, t: "", a: c.a, de: c.de }));
  const lista: { id: string; t: string; a: string[] }[] = [...q.raspunsuri, ...capcane];
  const g = gasesteIn(lista, text);
  if (!g) return { tip: "gresit" };
  const c = capcane.find((x) => x.id === g.id);
  if (c) return { tip: "capcana", de: c.de };
  return { tip: "corect", raspuns: g as Raspuns };
}

// Răspunsurile, de la cel mai comun la cel mai rar.
export function inOrdine(q: Intrebare): Raspuns[] {
  return [...q.raspunsuri].sort((a, b) => b.p - a.p);
}

// Procentul, scris pe românește: „sub 1%” pentru cele foarte rare.
export function procent(p: number): string {
  if (p < 1) return "sub 1%";
  return `${p.toLocaleString("ro-RO")}%`;
}

// Întrebările se iau la rând, câte 5 pe zi, începând cu 29.11.2026 (primul
// set din fișier). Când se termină lista, o ia de la capăt.
const PRIMA_ZI = Date.UTC(2026, 10, 29) / 86_400_000;

export function intrebarileZilei(zi: string): Intrebare[] {
  const [an, luna, data] = zi.split("-").map(Number);
  const nrZi = Math.floor(Date.UTC(an, luna - 1, data) / 86_400_000) - PRIMA_ZI;
  const zile = Math.max(1, Math.floor(INTREBARI.length / SALOANE));
  const start = (((nrZi % zile) + zile) % zile) * SALOANE;
  return INTREBARI.slice(start, start + SALOANE);
}

// ---------- Pagina de scor ----------

// Cât de „adânc” e un răspuns, de la 0 (îl dă toată lumea) la 1 (0,1% sau
// mai rar). Scară logaritmică, ca diferența dintre 2% și 0,2% să se vadă.
export function adancime(p: number): number {
  const d = Math.log10(100 / Math.max(p, 0.01)) / 3;
  return Math.min(1, Math.max(0, d));
}

// Distribuția estimată a scorurilor pe tura zilei: din procentele `p`
// presupunem cum ar răspunde jucătorii la fiecare întrebare (iar o parte
// nu găsesc niciun răspuns corect), apoi adunăm salon cu salon. Rezultatul
// e un vector de probabilități, indexat după scor / 10.
export const RATA_RATARE = 0.18;
export const APLATIZARE = 0.5;

export function distributie(intrebari: Intrebare[]): number[] {
  let d = [1];
  for (const q of intrebari) {
    // jucătorii știu că rar e mai bine, deci țintesc mai jos decât ar
    // răspunde la o grilă: aplatizăm procentele (rădăcina pătrată)
    const greutati = q.raspunsuri.map((r) => Math.pow(r.p, APLATIZARE));
    const suma = greutati.reduce((s, g) => s + g, 0);
    const pasi: [number, number][] = [[0, RATA_RATARE]];
    q.raspunsuri.forEach((r, k) => pasi.push([treapta(r).puncte / 10, ((1 - RATA_RATARE) * greutati[k]) / suma]));
    const max = Math.max(...pasi.map(([k]) => k));
    const nou = new Array(d.length + max).fill(0);
    d.forEach((pd, i) => {
      if (pd) for (const [k, pk] of pasi) nou[i + k] += pd * pk;
    });
    d = nou;
  }
  return d;
}

// Procentul de jucători estimați care au avut un scor mai mic decât tine
// (la egalitate, jumătate dintre ei).
export function percentila(d: number[], total: number): number {
  const i = Math.round(total / 10);
  let sub = 0;
  for (let k = 0; k < Math.min(i, d.length); k++) sub += d[k];
  return Math.round((sub + (d[i] ?? 0) / 2) * 100);
}

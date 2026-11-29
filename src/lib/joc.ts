// Rarisim: tura de gardă. Jocul zilnic din materia de rezidențiat.
//
// Mergi pe holul unui spital și intri pe rând în 5 saloane. În fiecare e un
// pacient: vezi anamneza și pui diagnosticul. Dacă greșești sau ceri ajutor,
// se dezvăluie următorul indiciu (examen clinic, analize, imagistică), dar
// salonul valorează mai puțin. Punctele se adună de la un salon la altul,
// iar o serie de diagnostice corecte la rând crește multiplicatorul.
//
// Totul rulează în browser (potrivire, scor, progres în localStorage), fără
// server și fără bază de date.

import date from "@/date/cazuri.json";

export type Diagnostic = { id: string; t: string; a: string[] };
export type Indiciu = { eticheta: string; text: string };
export type Caz = {
  id: string;
  pacient: string;
  diagnostic: string;
  indicii: Indiciu[];
  explicatie: string;
  sursa: string;
  pagina: number;
};

export const DIAGNOSTICE = date.diagnostice as Diagnostic[];
export const CAZURI = date.cazuri as Caz[];
export const SALOANE = 5;

// Secunde pentru fiecare indiciu. Când timpul se termină, contează ca o
// greșeală: se deschide următorul indiciu (sau pacientul e pierdut).
export const SECUNDE = 25;

// Puncte pentru diagnosticul corect, după câte indicii ai văzut.
export const PUNCTE_PE_INDICII = [400, 300, 200, 100];

// Multiplicatorul seriei: ×1 la primul salon rezolvat, apoi +0,5 pentru
// fiecare salon rezolvat la rând, până la ×3. O greșeală o ia de la ×1.
export function multiplicator(serie: number): number {
  return Math.min(3, 1 + serie * 0.5);
}

export function normalizeaza(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9% ]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function oLiteraDiferenta(a: string, b: string): boolean {
  if (a === b) return true;
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  let j = 0;
  let dif = 0;
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) {
      i++;
      j++;
      continue;
    }
    if (++dif > 1) return false;
    if (a.length > b.length) i++;
    else if (b.length > a.length) j++;
    else {
      i++;
      j++;
    }
  }
  return dif + (a.length - i) + (b.length - j) <= 1;
}

// Diagnosticul din listă la care se referă ce a scris jucătorul. Un alias se
// potrivește dacă un cuvânt scris începe cu el („colecist” prinde
// „colecistită”); câștigă aliasul cel mai lung. Acceptă o greșeală de
// tastare la aliasurile lungi dintr-un cuvânt.
export function gasesteDiagnostic(text: string): Diagnostic | null {
  return gasesteIn(DIAGNOSTICE, text);
}

// Aceeași potrivire, pe orice listă cu nume (`t`) și sinonime (`a`). O
// folosește și modul „cel mai rar răspuns”.
export function gasesteIn<T extends { t: string; a: string[] }>(lista: T[], text: string): T | null {
  const scris = ` ${normalizeaza(text)} `;
  if (scris.trim().length < 3) return null;
  const cuvinte = scris.trim().split(" ");
  let castigator: T | null = null;
  let lungime = 0;
  for (const d of lista) {
    for (const alias of [d.t.toLowerCase(), ...d.a]) {
      const al = normalizeaza(alias);
      if (!al) continue;
      let potrivit = scris.includes(` ${al}`);
      if (!potrivit && al.length >= 6 && !al.includes(" ")) {
        potrivit = cuvinte.some(
          (c) => c.length >= al.length - 1 && [-1, 0, 1].some((x) => oLiteraDiferenta(c.slice(0, al.length + x), al)),
        );
      }
      if (potrivit && al.length > lungime) {
        castigator = d;
        lungime = al.length;
      }
    }
  }
  return castigator;
}

// Sugestii pentru câmpul de diagnostic: diagnosticele al căror nume sau
// alias conține ce s-a scris.
export function sugestii(text: string, max = 5): Diagnostic[] {
  const s = normalizeaza(text);
  if (s.length < 2) return [];
  return DIAGNOSTICE.filter((d) => [d.t, ...d.a].some((a) => normalizeaza(a).includes(s))).slice(0, max);
}

// Ziua după ora României, ca toată lumea să aibă aceleași saloane.
export function ziuaDeAzi(acum = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Europe/Bucharest",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(acum);
}

// Cazurile zilei. Deocamdată sunt exact 5, deci aceleași în fiecare
// zi; cu mai multe cazuri, lista se ia la rând, câte 5 pe zi.
export function cazurileZilei(zi: string): Caz[] {
  const [an, luna, data] = zi.split("-").map(Number);
  const nrZi = Math.floor(Date.UTC(an, luna - 1, data) / 86_400_000);
  const zile = Math.max(1, Math.floor(CAZURI.length / SALOANE));
  const start = (nrZi % zile) * SALOANE;
  return CAZURI.slice(start, start + SALOANE);
}

export function numeDiagnostic(id: string): string {
  return DIAGNOSTICE.find((d) => d.id === id)?.t ?? id;
}

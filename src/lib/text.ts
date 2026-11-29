// Potrivirea răspunsurilor scrise de jucător și ziua jocului, după ora
// României.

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

// Răspunsul din listă la care se referă ce a scris jucătorul. Un alias se
// potrivește dacă un cuvânt scris începe cu el („colecist” prinde
// „colecistită”); câștigă aliasul cel mai lung. Acceptă o greșeală de
// tastare la aliasurile lungi dintr-un cuvânt.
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

// Ziua după ora României, ca toată lumea să aibă aceleași întrebări.
export function ziuaDeAzi(acum = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Europe/Bucharest",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(acum);
}

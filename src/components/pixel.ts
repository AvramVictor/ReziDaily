// Desenele pixelate ale jocului: holul spitalului (perspectivă la persoana
// întâi) și salonul cu pacientul. Totul se desenează pe un canvas mic,
// 160×120, mărit cu `image-rendering: pixelated`. Nu există buclă de
// desenare permanentă: componenta redesenează doar cât timp ceva se mișcă.

import { halou } from "./fundalScor";

export const L = 160;
export const I = 120;

export type StareUsa = "inchisa" | "curenta" | "corect" | "gresit";

const F = 82; // distanța focală, în pixeli
const PERETE = 0.8; // jumătate din lățimea holului
const PODEA = -0.5;
const TAVAN = 0.56;
const SUS_USA = 0.3;

export const Z_PRIMA_USA = 2.2;
export const PAS_USI = 1.7;
export const Z_CAPAT = Z_PRIMA_USA + 4 * PAS_USI + 1.9;

export function zUsa(i: number) {
  return Z_PRIMA_USA + i * PAS_USI;
}
export function parteUsa(i: number): -1 | 1 {
  return i % 2 === 0 ? -1 : 1;
}

type Rgb = [number, number, number];

function nuanta(c: Rgb, f: number): string {
  // Lumina scade cu distanța, spre un albastru-cenușiu de noapte.
  const noapte: Rgb = [16, 19, 32];
  const r = Math.round(noapte[0] + (c[0] - noapte[0]) * f);
  const g = Math.round(noapte[1] + (c[1] - noapte[1]) * f);
  const b = Math.round(noapte[2] + (c[2] - noapte[2]) * f);
  return `rgb(${r},${g},${b})`;
}

function lumina(dz: number) {
  return Math.max(0.22, Math.min(1, 1.12 - dz / 11));
}

type Cam = { z: number; leganare: number };

function proiecteaza(cam: Cam, x: number, y: number, z: number): [number, number] {
  const dz = Math.max(0.05, z - cam.z);
  return [L / 2 + (x / dz) * F, I / 2 + 4 - (y / dz) * F + cam.leganare];
}

function poligon(ctx: CanvasRenderingContext2D, pts: [number, number][], culoare: string) {
  ctx.fillStyle = culoare;
  ctx.beginPath();
  ctx.moveTo(Math.round(pts[0][0]), Math.round(pts[0][1]));
  for (let k = 1; k < pts.length; k++) ctx.lineTo(Math.round(pts[k][0]), Math.round(pts[k][1]));
  ctx.closePath();
  ctx.fill();
}

// Cifre 3×5, pentru numerele de pe uși.
const CIFRE: Record<string, string[]> = {
  "1": ["010", "110", "010", "010", "111"],
  "2": ["111", "001", "111", "100", "111"],
  "3": ["111", "001", "111", "001", "111"],
  "4": ["101", "101", "111", "001", "001"],
  "5": ["111", "100", "111", "001", "111"],
  "6": ["111", "100", "111", "101", "111"],
  "7": ["111", "001", "010", "010", "010"],
};

function cifra(ctx: CanvasRenderingContext2D, c: string, x: number, y: number, culoare: string) {
  const m = CIFRE[c];
  if (!m) return;
  ctx.fillStyle = culoare;
  m.forEach((rand, ry) =>
    [...rand].forEach((p, rx) => {
      if (p === "1") ctx.fillRect(Math.round(x) + rx, Math.round(y) + ry, 1, 1);
    }),
  );
}

const PLACUTA: Record<StareUsa, Rgb> = {
  inchisa: [236, 236, 228],
  curenta: [246, 196, 83],
  corect: [92, 184, 120],
  gresit: [214, 92, 84],
};

// ---------- Textul ----------
// Desenul e la 160×120 și se mărește pixelat, dar textul stă pe un al doilea
// canvas, de rezoluție mare, pus peste primul: literele rămân clare.
export const SCARA_TEXT = 8;
let scris: CanvasRenderingContext2D | null = null;

export function setStratText(c: CanvasRenderingContext2D | null) {
  scris = c;
  if (c) c.setTransform(SCARA_TEXT, 0, 0, SCARA_TEXT, 0, 0);
}

export function stergeText() {
  if (!scris) return;
  scris.clearRect(0, 0, L, I);
}

function text(
  t: string,
  x: number,
  y: number,
  o: { marime: number; culoare: string; font: string; aliniere?: CanvasTextAlign; baza?: CanvasTextBaseline; greutate?: number },
) {
  if (!scris) return;
  scris.font = `${o.greutate ?? 700} ${o.marime}px ${o.font}`;
  scris.fillStyle = o.culoare;
  scris.textAlign = o.aliniere ?? "left";
  scris.textBaseline = o.baza ?? "alphabetic";
  scris.fillText(t, x, y);
}

// Holul, noaptea: lămpi calde din loc în loc, linoleum care le oglindește,
// mână curentă de lemn, ghirlandă cu beculețe sub tavan și ferestre prin care
// se vede orașul înzăpezit. Același stil ca fundalul de la pagina de scor.
const CALD: Rgb = [255, 214, 150];
const BECURI = ["#ff6a5c", "#f6c453", "#7fb0ff", "#8fe0a8"];

// lumina caldă a lămpii din apropiere (g: 0…1)
function cald(c: Rgb, g: number): Rgb {
  return [
    Math.min(255, c[0] * (0.6 + 0.5 * g) + 24 * g),
    Math.min(255, c[1] * (0.6 + 0.42 * g) + 10 * g),
    Math.min(255, c[2] * (0.64 + 0.28 * g)),
  ];
}

function rgba(c: Rgb, a: number) {
  return `rgba(${c[0]},${c[1]},${c[2]},${a})`;
}

function punct(ctx: CanvasRenderingContext2D, cam: Cam, x: number, y: number, z: number, culoare: string) {
  const dz = z - cam.z;
  if (dz < 0.25) return;
  const [px, py] = proiecteaza(cam, x, y, z);
  const m = dz < 1.6 ? 2 : 1;
  ctx.fillStyle = culoare;
  ctx.fillRect(Math.round(px - m / 2), Math.round(py - m / 2), m, m);
}

// un dreptunghi pe peretele din stânga (s = -1) sau din dreapta (s = 1)
function pePerete(ctx: CanvasRenderingContext2D, cam: Cam, s: number, y0: number, y1: number, z0: number, z1: number, culoare: string) {
  const x = s * PERETE;
  poligon(ctx, [proiecteaza(cam, x, y1, z0), proiecteaza(cam, x, y1, z1), proiecteaza(cam, x, y0, z1), proiecteaza(cam, x, y0, z0)], culoare);
}

// un dreptunghi pe peretele din capăt
function peCapat(ctx: CanvasRenderingContext2D, cam: Cam, x0: number, x1: number, y0: number, y1: number, culoare: string) {
  const [ax, ay] = proiecteaza(cam, x0, y1, Z_CAPAT);
  const [bx, by] = proiecteaza(cam, x1, y0, Z_CAPAT);
  ctx.fillStyle = culoare;
  ctx.fillRect(Math.round(ax), Math.round(ay), Math.max(1, Math.round(bx - ax)), Math.max(1, Math.round(by - ay)));
}

export function deseneazaHol(
  ctx: CanvasRenderingContext2D,
  zCamera: number,
  usi: StareUsa[],
  optiuni: {
    leganare?: number;
    deschidere?: number;
    usaDeschisa?: number;
    clipeste?: boolean;
    // 0…1: ușa de ieșire din capăt se deschide spre lumină
    iesire?: number;
    // fontul pentru semnul de deasupra ușii din capăt
    font?: string;
  } = {},
) {
  const cam: Cam = { z: zCamera, leganare: optiuni.leganare ?? 0 };
  const faza = optiuni.clipeste === false && !miscareRedusa() ? 1 : 0;
  stergeText();
  ctx.fillStyle = "#101320";
  ctx.fillRect(0, 0, L, I);

  // Peretele din capăt: lambriu, ușa dublă de ieșire, semnul verde, un brad.
  const fCapat = lumina(Z_CAPAT - cam.z);
  peCapat(ctx, cam, -PERETE, PERETE, PODEA, TAVAN, nuanta(cald([176, 194, 182], 0.5), fCapat));
  peCapat(ctx, cam, -PERETE, PERETE, PODEA, -0.13, nuanta(cald([92, 118, 110], 0.5), fCapat));
  peCapat(ctx, cam, -PERETE, PERETE, -0.13, -0.1, nuanta(cald([168, 126, 84], 0.5), fCapat));
  const [ex, ey] = proiecteaza(cam, -0.28, 0.34, Z_CAPAT);
  const [fx, fy] = proiecteaza(cam, 0.28, PODEA, Z_CAPAT);
  const latUsa = Math.max(1, Math.round(fx - ex));
  const inaltUsa = Math.round(fy - ey);
  const iesire = optiuni.iesire ?? 0;
  // lumina din spatele ușii (se vede pe măsură ce ușa se deschide)
  ctx.fillStyle = `rgb(${Math.round(255 * Math.min(1, fCapat + 0.5))},${Math.round(240 * Math.min(1, fCapat + 0.5))},${Math.round(200 * Math.min(1, fCapat + 0.5))})`;
  ctx.fillRect(Math.round(ex), Math.round(ey), latUsa, inaltUsa);
  // cele două canaturi alunecă spre lateral, fiecare cu geam și bară
  const canat = Math.round((latUsa / 2) * (1 - iesire));
  const x0 = Math.round(ex);
  const y0 = Math.round(ey);
  for (const [xc, w] of [
    [x0, canat],
    [x0 + latUsa - canat, canat],
  ] as const) {
    if (w <= 0) continue;
    ctx.fillStyle = nuanta([120, 136, 146], fCapat);
    ctx.fillRect(xc, y0, w, inaltUsa);
    ctx.fillStyle = nuanta([84, 98, 108], fCapat);
    ctx.fillRect(xc, y0, w, 1);
    ctx.fillRect(xc + (xc === x0 ? w - 1 : 0), y0, 1, inaltUsa);
    if (w > 6) {
      ctx.fillStyle = nuanta([255, 226, 168], fCapat);
      ctx.fillRect(xc + Math.round(w * 0.25), y0 + Math.round(inaltUsa * 0.14), Math.max(1, Math.round(w * 0.5)), Math.max(1, Math.round(inaltUsa * 0.22)));
      ctx.fillStyle = nuanta([60, 66, 72], fCapat);
      ctx.fillRect(xc + 1, y0 + Math.round(inaltUsa * 0.52), w - 2, Math.max(1, Math.round(inaltUsa * 0.04)));
    }
  }
  ctx.fillStyle = nuanta([62, 76, 84], fCapat);
  ctx.fillRect(x0 - 1, y0 - 1, latUsa + 2, 1);
  ctx.fillRect(x0 - 1, y0, 1, inaltUsa);
  ctx.fillRect(x0 + latUsa, y0, 1, inaltUsa);
  // bradul de lângă ușă, cu beculețe
  const brad: [number, number, number][] = [
    [0.15, PODEA + 0.1, 0.0],
    [0.12, PODEA + 0.2, 0.08],
    [0.09, PODEA + 0.29, 0.16],
    [0.06, PODEA + 0.37, 0.24],
  ];
  peCapat(ctx, cam, 0.5, 0.58, PODEA, PODEA + 0.08, nuanta([150, 70, 56], fCapat));
  brad.forEach(([lat, jos], k) => {
    const sus = jos + 0.13;
    poligon(
      ctx,
      [proiecteaza(cam, 0.54 - lat, jos, Z_CAPAT), proiecteaza(cam, 0.54 + lat, jos, Z_CAPAT), proiecteaza(cam, 0.54, sus, Z_CAPAT)],
      nuanta(k % 2 ? [40, 96, 66] : [34, 84, 58], fCapat),
    );
    punct(ctx, cam, 0.54 - lat * 0.5, jos + 0.03, Z_CAPAT, BECURI[(k + faza) % 4]);
    punct(ctx, cam, 0.54 + lat * 0.45, jos + 0.05, Z_CAPAT, BECURI[(k + 2 + faza) % 4]);
  });
  punct(ctx, cam, 0.54, PODEA + 0.51, Z_CAPAT, "#f6c453");
  const [sx, sy] = proiecteaza(cam, -0.16, 0.48, Z_CAPAT);
  const [tx, ty] = proiecteaza(cam, 0.16, 0.38, Z_CAPAT);
  halou(ctx, (sx + tx) / 2, (sy + ty) / 2, Math.min(30, (tx - sx) * 0.9), "90,230,140", 0.12);
  ctx.fillStyle = nuanta([64, 200, 116], Math.min(1, fCapat + 0.45));
  ctx.fillRect(Math.round(sx), Math.round(sy), Math.max(2, Math.round(tx - sx)), Math.max(1, Math.round(ty - sy)));
  if (optiuni.font && tx - sx >= 22) {
    text("SCOR", (sx + tx) / 2, (sy + ty) / 2 + 0.3, {
      marime: Math.min(9, (ty - sy) * 0.75),
      culoare: "#f4fff6",
      font: optiuni.font,
      aliniere: "center",
      baza: "middle",
    });
  }

  // Felii de hol, fixe în lume (plăcile nu alunecă odată cu tine), de departe
  // spre aproape. O lampă la fiecare a patra felie.
  const pas = 0.425;
  const zAproape = cam.z + 0.18;
  for (let k = Math.ceil(Z_CAPAT / pas) - 1; k >= Math.floor(zAproape / pas); k--) {
    const z0 = Math.max(zAproape, k * pas);
    const z1 = Math.min(Z_CAPAT, (k + 1) * pas);
    if (z1 <= z0) continue;
    const f = lumina((z0 + z1) / 2 - cam.z);
    const g = Math.max(0, 1 - Math.abs(k - Math.round(k / 4) * 4) / 2.2);
    // linoleum în carouri, cu reflexia lămpii la mijloc
    const podea: Rgb = k % 2 === 0 ? [150, 136, 118] : [134, 121, 105];
    poligon(
      ctx,
      [proiecteaza(cam, -PERETE, PODEA, z0), proiecteaza(cam, PERETE, PODEA, z0), proiecteaza(cam, PERETE, PODEA, z1), proiecteaza(cam, -PERETE, PODEA, z1)],
      nuanta(cald(podea, g), f),
    );
    if (g > 0.3) {
      poligon(
        ctx,
        [proiecteaza(cam, -0.2, PODEA, z0), proiecteaza(cam, 0.2, PODEA, z0), proiecteaza(cam, 0.2, PODEA, z1), proiecteaza(cam, -0.2, PODEA, z1)],
        rgba(CALD, 0.16 * g * f),
      );
    }
    // tavan
    poligon(
      ctx,
      [proiecteaza(cam, -PERETE, TAVAN, z0), proiecteaza(cam, PERETE, TAVAN, z0), proiecteaza(cam, PERETE, TAVAN, z1), proiecteaza(cam, -PERETE, TAVAN, z1)],
      nuanta(cald([112, 116, 122], g), f * 0.9),
    );
    // pereți: verde pal sus, mână curentă de lemn, lambriu, plintă
    for (const s of [-1, 1]) {
      const fp = f * (s < 0 ? 1 : 0.92);
      pePerete(ctx, cam, s, -0.1, TAVAN, z0, z1, nuanta(cald([180, 198, 186], g), fp));
      pePerete(ctx, cam, s, PODEA, -0.13, z0, z1, nuanta(cald([94, 120, 112], g), fp));
      pePerete(ctx, cam, s, -0.13, -0.1, z0, z1, nuanta(cald([172, 128, 84], g), fp));
      pePerete(ctx, cam, s, -0.1, -0.09, z0, z1, nuanta([214, 172, 120], fp));
      pePerete(ctx, cam, s, PODEA, PODEA + 0.03, z0, z1, nuanta([58, 70, 70], fp));
      // ghirlanda de brad sub tavan, cu beculețe care clipesc
      pePerete(ctx, cam, s, TAVAN - 0.08, TAVAN - 0.03, z0, z1, nuanta([40, 88, 62], fp));
      for (const [j, u] of [
        [0, 0.25],
        [1, 0.75],
      ] as const) {
        const z = k * pas + pas * u;
        if (z > z0 && z < z1) punct(ctx, cam, s * (PERETE - 0.005), TAVAN - 0.065, z, BECURI[(k * 2 + j + faza + (s > 0 ? 1 : 0)) % 4]);
      }
    }
    // lampa de tavan, cu halou cald
    if (k % 4 === 0) {
      poligon(
        ctx,
        [proiecteaza(cam, -0.24, TAVAN, z0), proiecteaza(cam, 0.24, TAVAN, z0), proiecteaza(cam, 0.24, TAVAN, z1), proiecteaza(cam, -0.24, TAVAN, z1)],
        nuanta([255, 242, 206], Math.min(1, f + 0.3)),
      );
      const zm = (z0 + z1) / 2;
      const [hx, hy] = proiecteaza(cam, 0, TAVAN - 0.02, zm);
      halou(ctx, hx, hy, Math.min(38, (0.5 * F) / Math.max(0.4, zm - cam.z)), "255,214,150", 0.14 * f);
    }
  }

  // Ușile saloanelor și ferestrele de pe peretele opus, de departe spre aproape.
  for (let i = usi.length - 1; i >= 0; i--) {
    const z = zUsa(i);
    const s = parteUsa(i);
    const f = lumina(z - cam.z);

    // fereastra din fața ușii: orașul noaptea, zăpadă pe pervaz
    if (z - 0.3 > cam.z + 0.2) {
      const w0 = z - 0.3;
      const w1 = z + 0.3;
      pePerete(ctx, cam, -s, -0.04, 0.39, w0 - 0.03, w1 + 0.03, nuanta([206, 198, 180], f));
      pePerete(ctx, cam, -s, -0.01, 0.36, w0, w1, nuanta([30, 40, 74], Math.max(0.6, f)));
      pePerete(ctx, cam, -s, -0.01, 0.07, w0, w0 + 0.22, nuanta([20, 24, 40], Math.max(0.6, f)));
      pePerete(ctx, cam, -s, -0.01, 0.12, w1 - 0.26, w1, nuanta([24, 30, 48], Math.max(0.6, f)));
      pePerete(ctx, cam, -s, 0.07, 0.09, w0, w0 + 0.22, nuanta([226, 232, 242], Math.max(0.6, f)));
      pePerete(ctx, cam, -s, 0.12, 0.14, w1 - 0.26, w1, nuanta([226, 232, 242], Math.max(0.6, f)));
      punct(ctx, cam, -s * PERETE, 0.03, w0 + 0.08, "#ffcf7a");
      punct(ctx, cam, -s * PERETE, 0.06, w1 - 0.1, "#ffcf7a");
      for (let q = 0; q < 5; q++) {
        const zf = w0 + 0.05 + ((q * 37 + i * 13) % 50) / 100;
        const yf = 0.16 + ((q * 29 + i * 7 + faza * 4) % 18) / 100;
        punct(ctx, cam, -s * PERETE, yf, zf, "#e6ecf6");
      }
      pePerete(ctx, cam, -s, 0.165, 0.18, w0, w1, nuanta([206, 198, 180], f));
      pePerete(ctx, cam, -s, -0.01, 0.36, z - 0.015, z + 0.015, nuanta([206, 198, 180], f));
      pePerete(ctx, cam, -s, -0.06, -0.03, w0 - 0.05, w1 + 0.05, nuanta([238, 242, 248], f));
    }

    const z0 = z - 0.32;
    const z1 = z + 0.32;
    if (z0 <= cam.z + 0.2) continue;
    const x = s * PERETE;
    const stare = usi[i];
    // lumina caldă care iese pe sub ușă, pe linoleum
    poligon(
      ctx,
      [proiecteaza(cam, x, PODEA, z0), proiecteaza(cam, x, PODEA, z1), proiecteaza(cam, x - s * 0.14, PODEA, z1 - 0.08), proiecteaza(cam, x - s * 0.14, PODEA, z0 + 0.08)],
      rgba(CALD, (stare === "curenta" ? 0.34 : 0.18) * f),
    );
    // toc
    pePerete(ctx, cam, s, PODEA, SUS_USA + 0.05, z0 - 0.04, z1 + 0.04, nuanta([66, 76, 82], f));
    // interiorul (se vede când ușa se deschide)
    pePerete(ctx, cam, s, PODEA, SUS_USA, z0, z1, nuanta([255, 236, 196], Math.min(1, f * 0.8)));
    const deschidere = optiuni.usaDeschisa === i ? (optiuni.deschidere ?? 0) : 0;
    const zCanat = z0 + (z1 - z0) * (1 - deschidere);
    if (zCanat - z0 > 0.02) {
      pePerete(ctx, cam, s, PODEA, SUS_USA, z0, zCanat, nuanta([150, 110, 78], f));
      pePerete(ctx, cam, s, PODEA, PODEA + 0.06, z0, zCanat, nuanta([120, 126, 132], f));
      // geamul ușii, luminat din salon
      const zg0 = z0 + (zCanat - z0) * 0.3;
      const zg1 = z0 + (zCanat - z0) * 0.7;
      pePerete(ctx, cam, s, 0.06, 0.22, zg0, zg1, nuanta([255, 222, 160], Math.min(1, f + 0.15)));
      // clanța
      const zc = z0 + (zCanat - z0) * 0.86;
      pePerete(ctx, cam, s, -0.06, -0.04, zc - 0.02, zc + 0.03, nuanta([214, 190, 120], f));
    }
    // stingătorul de lângă ușile 1, 3 și 5
    if (i % 2 === 0 && z1 + 0.3 > cam.z + 0.3) {
      pePerete(ctx, cam, s, -0.3, -0.15, z1 + 0.18, z1 + 0.25, nuanta([204, 58, 48], f));
      pePerete(ctx, cam, s, -0.15, -0.13, z1 + 0.2, z1 + 0.23, nuanta([40, 40, 44], f));
      pePerete(ctx, cam, s, 0.0, 0.07, z1 + 0.17, z1 + 0.26, nuanta([214, 70, 60], f));
    }
    // plăcuța cu numărul salonului, deasupra ușii
    const aprinsa = stare !== "curenta" || optiuni.clipeste !== false;
    const culoarePlacuta = nuanta(PLACUTA[stare], aprinsa ? Math.min(1, f + 0.15) : f * 0.6);
    const [p0x, p0y] = proiecteaza(cam, x, SUS_USA + 0.17, z - 0.13);
    const [p1x, p1y] = proiecteaza(cam, x, SUS_USA + 0.08, z + 0.13);
    const st = Math.min(p0x, p1x);
    const lat = Math.max(2, Math.abs(p1x - p0x));
    if (stare === "curenta" && aprinsa) {
      halou(ctx, st + lat / 2, (p0y + p1y) / 2, Math.min(22, lat * 1.6), "246,196,83", 0.16);
    }
    pePerete(ctx, cam, s, SUS_USA + 0.08, SUS_USA + 0.17, z - 0.13, z + 0.13, culoarePlacuta);
    if (lat >= 4 && Math.abs(p1y - p0y) >= 4) {
      cifra(ctx, String(i + 1), st + lat / 2 - 1.5, Math.min(p0y, p1y) + Math.abs(p1y - p0y) / 2 - 2.5, "#1c2228");
    }
  }
}

// Lumina albă care umple ecranul când treci prin ușa de ieșire.
export function luminaIesire(ctx: CanvasRenderingContext2D, a: number) {
  if (a <= 0) return;
  if (a > 0.3) stergeText();
  ctx.fillStyle = `rgba(255,250,230,${Math.min(1, a)})`;
  ctx.fillRect(0, 0, L, I);
}

// ---------- Salonul ----------

type Pacient = { piele: Rgb; par: Rgb; patura: Rgb; copil?: boolean };

export const PACIENTI: Pacient[] = [
  { piele: [232, 190, 160], par: [70, 48, 36], patura: [120, 160, 200] },
  { piele: [226, 184, 150], par: [150, 96, 56], patura: [196, 140, 160] },
  { piele: [222, 182, 150], par: [120, 120, 120], patura: [140, 180, 150] },
  { piele: [214, 172, 140], par: [180, 180, 176], patura: [200, 170, 110] },
  { piele: [240, 200, 170], par: [196, 150, 80], patura: [240, 200, 110], copil: true },
  { piele: [210, 166, 130], par: [40, 32, 28], patura: [150, 150, 190] },
  { piele: [226, 190, 166], par: [224, 224, 220], patura: [176, 196, 210] },
];

function miscareRedusa() {
  return typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function dr(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, c: Rgb | string) {
  ctx.fillStyle = typeof c === "string" ? c : `rgb(${c[0]},${c[1]},${c[2]})`;
  ctx.fillRect(x, y, w, h);
}

export function deseneazaSalon(
  ctx: CanvasRenderingContext2D,
  nr: number,
  timp: number,
  stingere = 0,
  // pacientul pierdut: monitorul arată linie dreaptă, roșie, iar lumina scade
  pierdut = false,
) {
  stergeText();
  const p = PACIENTI[nr % PACIENTI.length];
  // ninsoarea, beculețele, picurătorul și aburul sunt decor: stau pe loc
  // pentru cine a cerut mai puțină mișcare (EKG-ul rămâne, e informație)
  const decor = miscareRedusa() ? 0 : timp;
  const sec = decor / 1000;
  const lemn: Rgb = [150, 110, 76];

  // perete cu dungi fine, brâu de lemn, lambriu
  dr(ctx, 0, 0, L, 84, [58, 72, 82]);
  for (let x = 3; x < L; x += 6) dr(ctx, x, 0, 1, 62, [63, 78, 88]);
  dr(ctx, 0, 62, L, 3, [140, 104, 72]);
  dr(ctx, 0, 62, L, 1, [184, 146, 104]);
  dr(ctx, 0, 65, L, 19, [44, 58, 64]);
  for (let x = 6; x < L; x += 12) dr(ctx, x, 65, 1, 19, [38, 50, 56]);
  // parchet
  dr(ctx, 0, 84, L, 36, [88, 66, 50]);
  for (let y = 84, rand = 0; y < I; y += 6, rand++) {
    dr(ctx, 0, y, L, 1, [70, 52, 40]);
    for (let x = (rand % 2) * 12; x < L; x += 24) dr(ctx, x, y, 1, 6, [70, 52, 40]);
  }
  dr(ctx, 0, 84, L, 2, [34, 28, 26]);

  // fereastra: cer de noapte, luna, acoperișuri cu zăpadă, ninsoare
  dr(ctx, 12, 10, 40, 36, [196, 186, 166]);
  for (let y = 12; y < 44; y++) {
    const t = (y - 12) / 32;
    dr(ctx, 14, y, 36, 1, [Math.round(14 + 22 * t), Math.round(18 + 22 * t), Math.round(40 + 34 * t)]);
  }
  dr(ctx, 41, 15, 5, 5, [244, 239, 220]);
  dr(ctx, 43, 15, 3, 3, [16, 21, 44]);
  for (const [sx, sy] of [[18, 14], [26, 18], [36, 13], [47, 24], [21, 22]]) dr(ctx, sx, sy, 1, 1, [150, 166, 200]);
  // orașul
  for (const [bx, by, bw] of [[14, 32, 9], [23, 36, 8], [33, 30, 7], [40, 35, 10]] as const) {
    dr(ctx, bx, by, bw, 44 - by, [22, 26, 42]);
    dr(ctx, bx, by, bw, 1, [226, 232, 242]);
    for (let wy = by + 3; wy < 42; wy += 3)
      for (let wx = bx + 1; wx < bx + bw - 1; wx += 3)
        if ((wx * 7 + wy * 3 + nr) % 5 < 2) dr(ctx, wx, wy, 1, 1, [255, 207, 122]);
  }
  for (let q = 0; q < 16; q++) {
    const v = 3 + ((q * 7) % 5);
    const fx = 14 + ((q * 23 + Math.round(Math.sin(sec * 0.7 + q) * 1.5) + 36) % 36);
    const fy = 12 + ((q * 13 + sec * v) % 32);
    dr(ctx, fx, Math.floor(fy), 1, 1, q % 4 === 0 ? [255, 255, 255] : [214, 222, 236]);
  }
  // zăpada strânsă în colțurile geamurilor, toc și pervaz
  dr(ctx, 14, 42, 17, 2, [226, 232, 242]);
  dr(ctx, 33, 42, 17, 2, [226, 232, 242]);
  dr(ctx, 14, 25, 17, 1, [190, 200, 218]);
  dr(ctx, 33, 25, 17, 1, [190, 200, 218]);
  dr(ctx, 31, 12, 2, 32, [196, 186, 166]);
  dr(ctx, 14, 26, 36, 2, [196, 186, 166]);
  dr(ctx, 9, 46, 46, 3, [214, 202, 180]);
  dr(ctx, 9, 49, 46, 1, [120, 108, 92]);
  // perdele și galeria cu beculețe
  for (const px of [4, 51]) {
    dr(ctx, px, 7, 9, 48, [128, 60, 58]);
    for (let k = 1; k < 9; k += 3) dr(ctx, px + k, 7, 1, 48, [104, 46, 46]);
    dr(ctx, px, 7, 9, 1, [156, 80, 74]);
    dr(ctx, px + 1, 34, 7, 2, [196, 150, 90]); // ciucurele
  }
  dr(ctx, 2, 5, 62, 2, lemn);
  const pas = Math.floor(decor / 700);
  for (let k = 0; k < 12; k++) {
    const aprins = (k + pas) % 3 !== 0;
    const c = BECURI[k % 4];
    ctx.fillStyle = aprins ? c : "#2a2f3a";
    ctx.fillRect(4 + k * 5, 8 + (k % 2), 1, 1);
  }

  // ceasul și numărul salonului
  dr(ctx, 70, 10, 13, 9, [240, 236, 224]);
  cifra(ctx, String(nr + 1), 75, 12, "#1c2228");
  dr(ctx, 88, 9, 11, 11, [40, 44, 50]);
  dr(ctx, 89, 10, 9, 9, [236, 232, 220]);
  dr(ctx, 93, 11, 1, 4, [30, 30, 34]);
  dr(ctx, 93, 14, 3, 1, [30, 30, 34]);
  dr(ctx, 93 + (Math.floor(sec) % 2), 16, 1, 1, [200, 60, 50]);

  // monitorul, cu lumina lui verde și EKG care se mișcă
  if (!pierdut) halou(ctx, 116, 35, 18, "90,220,140", 0.1);
  else halou(ctx, 116, 35, 18, "255,80,70", 0.1);
  dr(ctx, 104, 26, 24, 18, [44, 48, 54]);
  dr(ctx, 104, 26, 24, 1, [70, 76, 84]);
  dr(ctx, 106, 28, 20, 14, [10, 20, 16]);
  if (pierdut) {
    dr(ctx, 106, 35, 20, 1, Math.floor(timp / 400) % 2 === 0 ? [255, 80, 70] : [170, 50, 46]);
  } else {
    const faza = Math.floor(timp / 90) % 20;
    for (let k = 0; k < 20; k++) {
      const varf = (k + 20 - faza) % 20;
      const y = varf === 4 ? 30 : varf === 5 ? 38 : 35;
      dr(ctx, 106 + k, y, 1, varf === 4 ? 5 : 1, k === faza ? [200, 255, 200] : [70, 200, 110]);
    }
    dr(ctx, 122, 29, 3, 1, [246, 196, 83]);
  }
  dr(ctx, 114, 44, 2, 6, [44, 48, 54]);

  // stativul de perfuzie, cu picurătorul
  dr(ctx, 136, 20, 2, 76, [140, 146, 152]);
  dr(ctx, 130, 20, 14, 2, [140, 146, 152]);
  dr(ctx, 131, 23, 6, 10, [200, 226, 240]);
  dr(ctx, 131, 23, 6, 1, [232, 244, 250]);
  dr(ctx, 133, 33, 1, 14, [170, 196, 210]);
  if (!pierdut) dr(ctx, 133, 35 + (Math.floor(decor / 140) % 10), 1, 1, [236, 248, 255]);
  dr(ctx, 132, 96, 10, 2, [100, 106, 112]);

  // veioza de pe noptieră: lumina caldă a camerei
  halou(ctx, 14, 64, 34, "255,196,120", pierdut ? 0.1 : 0.24);
  halou(ctx, 16, 98, 26, "255,196,120", pierdut ? 0.05 : 0.12);
  dr(ctx, 4, 72, 20, 24, [112, 82, 58]);
  dr(ctx, 3, 70, 22, 3, lemn);
  dr(ctx, 3, 70, 22, 1, [186, 146, 104]);
  dr(ctx, 6, 80, 16, 1, [88, 62, 44]);
  dr(ctx, 13, 76, 2, 1, [214, 190, 120]);
  dr(ctx, 13, 85, 2, 1, [214, 190, 120]);
  dr(ctx, 12, 64, 3, 6, [70, 60, 52]);
  dr(ctx, 9, 58, 10, 7, pierdut ? [150, 130, 100] : [250, 224, 168]);
  dr(ctx, 10, 57, 8, 1, pierdut ? [150, 130, 100] : [255, 236, 190]);
  dr(ctx, 9, 64, 10, 1, [214, 170, 110]);
  // cana de ceai, cu abur
  dr(ctx, 18, 66, 4, 4, [226, 222, 214]);
  dr(ctx, 22, 67, 1, 2, [226, 222, 214]);
  if (!pierdut) {
    const a = Math.floor(decor / 500) % 3;
    dr(ctx, 19 + (a % 2), 63 - a, 1, 1, [200, 200, 196]);
    dr(ctx, 20 - (a % 2), 61 - a, 1, 1, [170, 172, 170]);
  }

  // patul
  dr(ctx, 34, 92, 94, 6, "rgba(20,14,12,0.35)");
  dr(ctx, 28, 58, 4, 38, [104, 110, 118]);
  dr(ctx, 28, 58, 4, 1, [150, 156, 162]);
  dr(ctx, 29, 62, 2, 1, [80, 86, 94]);
  dr(ctx, 126, 72, 3, 24, [104, 110, 118]);
  dr(ctx, 126, 72, 3, 1, [150, 156, 162]);
  dr(ctx, 32, 76, 96, 6, [226, 226, 220]);
  dr(ctx, 32, 81, 96, 1, [188, 188, 182]);
  dr(ctx, 32, 82, 96, 4, [112, 118, 126]);
  dr(ctx, 32, 82, 96, 1, [146, 152, 160]);
  dr(ctx, 36, 95, 3, 3, [26, 26, 30]);
  dr(ctx, 120, 95, 3, 3, [26, 26, 30]);
  // pernă și pacient
  dr(ctx, 35, 68, 19, 8, [244, 242, 236]);
  dr(ctx, 35, 75, 19, 1, [206, 204, 198]);
  const cap = p.copil ? 7 : 9;
  const cx = 42;
  const cy = p.copil ? 63 : 61;
  dr(ctx, cx, cy, cap, cap, p.piele);
  dr(ctx, cx, cy + cap - 1, cap, 1, [Math.max(0, p.piele[0] - 30), Math.max(0, p.piele[1] - 30), Math.max(0, p.piele[2] - 30)]);
  dr(ctx, cx, cy - 1, cap, 3, p.par);
  dr(ctx, cx - 1, cy, 2, cap - 3, p.par);
  dr(ctx, cx + cap - 3, cy + 4, 1, 1, [40, 40, 40]);
  dr(ctx, cx + cap - 2, cy + cap - 3, 2, 1, [170, 110, 100]);
  // pătura, cu falduri și cearșaful întors
  const patura: Rgb = p.patura;
  const umbra: Rgb = [Math.max(0, patura[0] - 34), Math.max(0, patura[1] - 34), Math.max(0, patura[2] - 30)];
  const px0 = 52;
  const py0 = p.copil ? 70 : 68;
  const pw = p.copil ? 50 : 74;
  const ph = p.copil ? 8 : 10;
  dr(ctx, px0, py0, pw, ph, patura);
  dr(ctx, px0, py0 + ph - 1, pw, 1, umbra);
  for (let k = 14; k < pw - 4; k += 16) dr(ctx, px0 + k, py0 + 2, 1, ph - 3, umbra);
  dr(ctx, px0, py0, 8, ph, [236, 236, 230]);
  dr(ctx, px0 + 7, py0, 1, ph, [200, 200, 194]);
  dr(ctx, px0, py0, pw, 1, [255, 255, 255]);
  dr(ctx, px0 + pw, py0 + 2, 2, ph + 6, umbra); // marginea care atârnă

  // umbre în colțuri, ca într-o cameră luminată doar de veioză
  for (let k = 0; k < 4; k++) {
    ctx.fillStyle = "rgba(8,10,20,0.07)";
    ctx.fillRect(0, 0, L, 3 + k * 3);
    ctx.fillRect(L - 4 - k * 4, 0, 4 + k * 4, I);
    ctx.fillRect(0, I - 2 - k * 2, L, 2 + k * 2);
  }

  if (pierdut) {
    ctx.fillStyle = "rgba(20,10,14,0.38)";
    ctx.fillRect(0, 0, L, I);
  }
  if (stingere > 0) {
    ctx.fillStyle = `rgba(16,18,22,${stingere})`;
    ctx.fillRect(0, 0, L, I);
  }
}

// Flatline: o bandă de monitor peste tot ecranul. Câteva bătăi verzi, apoi
// linia se face dreaptă și roșie, cu „ASISTOLIE” care clipește. t: 0…1.
export function deseneazaFlatline(ctx: CanvasRenderingContext2D, nr: number, t: number, font: string) {
  deseneazaSalon(ctx, nr, 0, 0, true);
  ctx.fillStyle = "rgba(8,10,12,0.86)";
  ctx.fillRect(0, 34, L, 52);
  ctx.fillStyle = "#1d2a24";
  for (let x = 0; x < L; x += 8) ctx.fillRect(x, 34, 1, 52);
  for (let y = 34; y < 86; y += 8) ctx.fillRect(0, y, L, 1);
  const cap = Math.floor(L * Math.min(1, t * 1.25));
  const pragPlat = 70;
  const baza = 62;
  let yAnt = baza;
  for (let x = 0; x < cap; x++) {
    let y = baza;
    if (x < pragPlat) {
      const k = x % 28;
      y = k === 10 ? baza - 3 : k === 13 ? baza - 18 : k === 14 ? baza + 8 : k === 15 ? baza - 2 : k >= 20 && k <= 23 ? baza - 3 : baza;
    }
    const sus = Math.min(y, yAnt);
    const jos = Math.max(y, yAnt);
    ctx.fillStyle = x < pragPlat ? "#5cdc8a" : "#ff5a4c";
    ctx.fillRect(x, sus, 1, jos - sus + 1);
    yAnt = y;
  }
  if (t > 0.62 && Math.floor(t * 12) % 2 === 0) {
    text("ASISTOLIE", L / 2, 50, { marime: 12, culoare: "#ff5a4c", font, aliniere: "center", greutate: 800 });
  }
  if (t > 0.55) {
    ctx.fillStyle = `rgba(214,60,52,${0.18 * (Math.floor(t * 12) % 2)})`;
    ctx.fillRect(0, 0, L, I);
  }
}

// Panoul de scor din camera de după ușa de ieșire.
export function deseneazaTabela(
  ctx: CanvasRenderingContext2D,
  randuri: { eticheta: string; valoare: string; bun: boolean | null }[],
  total: string,
  font: string,
  aparitie = 1,
) {
  stergeText();
  ctx.fillStyle = "#f4efdc";
  ctx.fillRect(0, 0, L, I);
  ctx.fillStyle = "#e2dac0";
  ctx.fillRect(0, 106, L, 1);
  // tabla
  ctx.fillStyle = "#2a3038";
  ctx.fillRect(18, 22, 124, 94);
  ctx.fillStyle = "#14251c";
  ctx.fillRect(21, 25, 118, 88);
  text("TABELA DE SCOR", L / 2, 36, { marime: 7, culoare: "#f6c453", font, aliniere: "center", greutate: 800 });
  const vizibile = Math.floor(randuri.length * Math.min(1, aparitie * 1.4) + 0.001);
  randuri.forEach((r, k) => {
    if (k >= vizibile) return;
    const y = 48 + k * 10;
    text(r.eticheta, 27, y, { marime: 7, culoare: "#cfe9d9", font, greutate: 500 });
    text(r.valoare, 133, y, { marime: 7, culoare: r.bun === false ? "#ff7a6c" : "#8fe0a8", font, aliniere: "right" });
  });
  if (aparitie >= 0.75) {
    ctx.fillStyle = "#3c5a48";
    ctx.fillRect(27, 48 + randuri.length * 10 - 6, 106, 1);
    text("TOTAL", 27, 48 + randuri.length * 10 + 7, { marime: 9, culoare: "#ffffff", font, greutate: 800 });
    text(total, 133, 48 + randuri.length * 10 + 7, { marime: 9, culoare: "#ffffff", font, aliniere: "right", greutate: 800 });
  }
}

export function intuneric(ctx: CanvasRenderingContext2D, a: number) {
  if (a <= 0) return;
  if (a > 0.3) stergeText();
  ctx.fillStyle = `rgba(16,18,22,${Math.min(1, a)})`;
  ctx.fillRect(0, 0, L, I);
}

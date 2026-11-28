// Desenele pixelate ale jocului: holul spitalului (perspectivă la persoana
// întâi) și salonul cu pacientul. Totul se desenează pe un canvas mic,
// 160×120, mărit cu `image-rendering: pixelated`. Nu există buclă de
// desenare permanentă: componenta redesenează doar cât timp ceva se mișcă.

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
  const noapte: Rgb = [24, 28, 36];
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
  stergeText();
  ctx.fillStyle = "#14171d";
  ctx.fillRect(0, 0, L, I);

  // Peretele din capăt, cu ușa de ieșire și semnul verde.
  const fCapat = lumina(Z_CAPAT - cam.z);
  const [ax, ay] = proiecteaza(cam, -PERETE, TAVAN, Z_CAPAT);
  const [bx, by] = proiecteaza(cam, PERETE, PODEA, Z_CAPAT);
  ctx.fillStyle = nuanta([188, 214, 200], fCapat);
  ctx.fillRect(Math.round(ax), Math.round(ay), Math.round(bx - ax), Math.round(by - ay));
  const [ex, ey] = proiecteaza(cam, -0.28, 0.34, Z_CAPAT);
  const [fx, fy] = proiecteaza(cam, 0.28, PODEA, Z_CAPAT);
  const latUsa = Math.max(1, Math.round(fx - ex));
  const inaltUsa = Math.round(fy - ey);
  const iesire = optiuni.iesire ?? 0;
  // lumina din spatele ușii (se vede pe măsură ce ușa se deschide)
  ctx.fillStyle = `rgb(${Math.round(255 * Math.min(1, fCapat + 0.5))},${Math.round(248 * Math.min(1, fCapat + 0.5))},${Math.round(220 * Math.min(1, fCapat + 0.5))})`;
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
    ctx.fillStyle = nuanta([132, 154, 164], fCapat);
    ctx.fillRect(xc, y0, w, inaltUsa);
    ctx.fillStyle = nuanta([92, 110, 120], fCapat);
    ctx.fillRect(xc, y0, w, 1);
    ctx.fillRect(xc + (xc === x0 ? w - 1 : 0), y0, 1, inaltUsa);
    if (w > 6) {
      ctx.fillStyle = nuanta([214, 232, 238], fCapat);
      ctx.fillRect(xc + Math.round(w * 0.25), y0 + Math.round(inaltUsa * 0.14), Math.max(1, Math.round(w * 0.5)), Math.max(1, Math.round(inaltUsa * 0.22)));
      ctx.fillStyle = nuanta([70, 80, 88], fCapat);
      ctx.fillRect(xc + 1, y0 + Math.round(inaltUsa * 0.52), w - 2, Math.max(1, Math.round(inaltUsa * 0.04)));
    }
  }
  ctx.fillStyle = nuanta([70, 96, 104], fCapat);
  ctx.fillRect(x0 - 1, y0 - 1, latUsa + 2, 1);
  ctx.fillRect(x0 - 1, y0, 1, inaltUsa);
  ctx.fillRect(x0 + latUsa, y0, 1, inaltUsa);
  const [sx, sy] = proiecteaza(cam, -0.16, 0.48, Z_CAPAT);
  const [tx, ty] = proiecteaza(cam, 0.16, 0.38, Z_CAPAT);
  ctx.fillStyle = nuanta([64, 190, 110], Math.min(1, fCapat + 0.35));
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

  // Felii de hol, de departe spre aproape.
  const pas = 0.425;
  const nFelii = Math.ceil((Z_CAPAT - cam.z) / pas);
  for (let k = nFelii; k >= 0; k--) {
    const z1 = Math.min(Z_CAPAT, cam.z + 0.18 + (k + 1) * pas);
    const z0 = cam.z + 0.18 + k * pas;
    if (z0 >= Z_CAPAT) continue;
    const f = lumina((z0 + z1) / 2 - cam.z);
    const indexGlobal = Math.floor((z0 + 100) / pas);
    // podea în carouri
    const podea: Rgb = indexGlobal % 2 === 0 ? [206, 200, 186] : [188, 181, 166];
    poligon(
      ctx,
      [
        proiecteaza(cam, -PERETE, PODEA, z0),
        proiecteaza(cam, PERETE, PODEA, z0),
        proiecteaza(cam, PERETE, PODEA, z1),
        proiecteaza(cam, -PERETE, PODEA, z1),
      ],
      nuanta(podea, f),
    );
    // tavan, cu panouri de lumină din 4 în 4 felii
    poligon(
      ctx,
      [
        proiecteaza(cam, -PERETE, TAVAN, z0),
        proiecteaza(cam, PERETE, TAVAN, z0),
        proiecteaza(cam, PERETE, TAVAN, z1),
        proiecteaza(cam, -PERETE, TAVAN, z1),
      ],
      nuanta([214, 218, 214], f * 0.92),
    );
    if (indexGlobal % 4 === 0) {
      poligon(
        ctx,
        [
          proiecteaza(cam, -0.22, TAVAN, z0),
          proiecteaza(cam, 0.22, TAVAN, z0),
          proiecteaza(cam, 0.22, TAVAN, z1),
          proiecteaza(cam, -0.22, TAVAN, z1),
        ],
        nuanta([255, 252, 236], Math.min(1, f + 0.25)),
      );
    }
    // pereți: verde de spital sus, plintă mai închisă jos, o dungă la mijloc
    for (const x of [-PERETE, PERETE]) {
      const fp = f * (x < 0 ? 0.96 : 0.9);
      poligon(
        ctx,
        [
          proiecteaza(cam, x, TAVAN, z0),
          proiecteaza(cam, x, TAVAN, z1),
          proiecteaza(cam, x, -0.02, z1),
          proiecteaza(cam, x, -0.02, z0),
        ],
        nuanta([196, 222, 206], fp),
      );
      poligon(
        ctx,
        [
          proiecteaza(cam, x, -0.02, z0),
          proiecteaza(cam, x, -0.02, z1),
          proiecteaza(cam, x, -0.08, z1),
          proiecteaza(cam, x, -0.08, z0),
        ],
        nuanta([86, 150, 130], fp),
      );
      poligon(
        ctx,
        [
          proiecteaza(cam, x, -0.08, z0),
          proiecteaza(cam, x, -0.08, z1),
          proiecteaza(cam, x, PODEA, z1),
          proiecteaza(cam, x, PODEA, z0),
        ],
        nuanta([150, 190, 172], fp),
      );
    }
  }

  // Ușile saloanelor, de departe spre aproape.
  for (let i = usi.length - 1; i >= 0; i--) {
    const z = zUsa(i);
    if (z - 0.32 <= cam.z + 0.2) continue;
    const x = parteUsa(i) * PERETE;
    const z0 = z - 0.32;
    const z1 = z + 0.32;
    const f = lumina(z - cam.z);
    // toc
    poligon(
      ctx,
      [proiecteaza(cam, x, SUS_USA + 0.05, z0 - 0.04), proiecteaza(cam, x, SUS_USA + 0.05, z1 + 0.04), proiecteaza(cam, x, PODEA, z1 + 0.04), proiecteaza(cam, x, PODEA, z0 - 0.04)],
      nuanta([70, 96, 104], f),
    );
    // interiorul (se vede când ușa se deschide)
    poligon(
      ctx,
      [proiecteaza(cam, x, SUS_USA, z0), proiecteaza(cam, x, SUS_USA, z1), proiecteaza(cam, x, PODEA, z1), proiecteaza(cam, x, PODEA, z0)],
      nuanta([255, 244, 214], f * 0.55),
    );
    const deschidere = optiuni.usaDeschisa === i ? (optiuni.deschidere ?? 0) : 0;
    const zCanat = z0 + (z1 - z0) * (1 - deschidere);
    if (zCanat - z0 > 0.02) {
      poligon(
        ctx,
        [proiecteaza(cam, x, SUS_USA, z0), proiecteaza(cam, x, SUS_USA, zCanat), proiecteaza(cam, x, PODEA, zCanat), proiecteaza(cam, x, PODEA, z0)],
        nuanta([118, 172, 186], f),
      );
      // geamul ușii
      const zg0 = z0 + (zCanat - z0) * 0.3;
      const zg1 = z0 + (zCanat - z0) * 0.7;
      poligon(
        ctx,
        [proiecteaza(cam, x, 0.22, zg0), proiecteaza(cam, x, 0.22, zg1), proiecteaza(cam, x, 0.06, zg1), proiecteaza(cam, x, 0.06, zg0)],
        nuanta([210, 232, 240], f),
      );
    }
    // plăcuța cu numărul salonului, deasupra ușii
    const stare = usi[i];
    const aprinsa = stare !== "curenta" || optiuni.clipeste !== false;
    const culoarePlacuta = nuanta(PLACUTA[stare], aprinsa ? Math.min(1, f + 0.15) : f * 0.6);
    const [p0x, p0y] = proiecteaza(cam, x, SUS_USA + 0.17, z - 0.13);
    const [p1x, p1y] = proiecteaza(cam, x, SUS_USA + 0.08, z + 0.13);
    const st = Math.min(p0x, p1x);
    const lat = Math.max(2, Math.abs(p1x - p0x));
    poligon(
      ctx,
      [proiecteaza(cam, x, SUS_USA + 0.17, z - 0.13), proiecteaza(cam, x, SUS_USA + 0.17, z + 0.13), proiecteaza(cam, x, SUS_USA + 0.08, z + 0.13), proiecteaza(cam, x, SUS_USA + 0.08, z - 0.13)],
      culoarePlacuta,
    );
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
  // perete și podea
  dr(ctx, 0, 0, L, 84, [206, 226, 214]);
  dr(ctx, 0, 62, L, 2, [96, 156, 136]);
  dr(ctx, 0, 64, L, 20, [168, 202, 186]);
  dr(ctx, 0, 84, L, 36, [196, 188, 172]);
  for (let x = 0; x < L; x += 16) dr(ctx, x, 84, 1, 36, [178, 170, 154]);
  for (let y = 92; y < I; y += 10) dr(ctx, 0, y, L, 1, [178, 170, 154]);
  // fereastra, cu noapte și o lună
  dr(ctx, 12, 12, 40, 32, [236, 238, 236]);
  dr(ctx, 14, 14, 36, 28, [36, 52, 92]);
  dr(ctx, 40, 18, 4, 4, [240, 236, 200]);
  dr(ctx, 20, 30, 1, 1, [220, 220, 240]);
  dr(ctx, 30, 22, 1, 1, [220, 220, 240]);
  dr(ctx, 31, 14, 2, 28, [236, 238, 236]);
  dr(ctx, 14, 27, 36, 2, [236, 238, 236]);
  // numărul salonului pe perete
  dr(ctx, 70, 10, 13, 9, [246, 246, 240]);
  cifra(ctx, String(nr + 1), 75, 12, "#1c2228");
  // stativul de perfuzie
  dr(ctx, 136, 20, 2, 76, [150, 156, 160]);
  dr(ctx, 130, 20, 14, 2, [150, 156, 160]);
  dr(ctx, 131, 23, 6, 10, [214, 236, 246]);
  dr(ctx, 133, 33, 1, 14, [190, 210, 220]);
  dr(ctx, 132, 96, 10, 2, [120, 126, 130]);
  // monitorul, cu EKG care se mișcă
  dr(ctx, 104, 26, 24, 18, [52, 56, 60]);
  dr(ctx, 106, 28, 20, 14, [12, 22, 18]);
  if (pierdut) {
    dr(ctx, 106, 35, 20, 1, Math.floor(timp / 400) % 2 === 0 ? [255, 80, 70] : [170, 50, 46]);
  } else {
    const faza = Math.floor(timp / 90) % 20;
    for (let k = 0; k < 20; k++) {
      const varf = (k + 20 - faza) % 20;
      const y = varf === 4 ? 30 : varf === 5 ? 38 : 35;
      dr(ctx, 106 + k, y, 1, varf === 4 ? 5 : 1, k === faza ? [200, 255, 200] : [70, 200, 110]);
    }
  }
  dr(ctx, 114, 44, 2, 6, [52, 56, 60]);
  // patul
  dr(ctx, 30, 70, 2, 26, [140, 146, 150]);
  dr(ctx, 126, 74, 2, 22, [140, 146, 150]);
  dr(ctx, 30, 66, 4, 8, [140, 146, 150]);
  dr(ctx, 32, 76, 96, 6, [236, 236, 232]);
  dr(ctx, 32, 82, 96, 4, [160, 166, 170]);
  // pernă și pacient
  dr(ctx, 36, 68, 18, 8, [248, 248, 244]);
  const cap = p.copil ? 7 : 9;
  const cx = 42;
  const cy = p.copil ? 63 : 61;
  dr(ctx, cx, cy, cap, cap, p.piele);
  dr(ctx, cx, cy - 1, cap, 3, p.par);
  dr(ctx, cx - 1, cy, 2, cap - 3, p.par);
  dr(ctx, cx + cap - 3, cy + 4, 1, 1, [40, 40, 40]);
  dr(ctx, cx + cap - 2, cy + cap - 3, 2, 1, [170, 110, 100]);
  // pătura
  const patura: Rgb = p.patura;
  dr(ctx, 52, p.copil ? 70 : 68, p.copil ? 50 : 74, p.copil ? 8 : 10, patura);
  dr(ctx, 52, p.copil ? 70 : 68, p.copil ? 50 : 74, 1, [255, 255, 255]);
  dr(ctx, 56, 72, p.copil ? 42 : 66, 1, [
    Math.max(0, patura[0] - 30),
    Math.max(0, patura[1] - 30),
    Math.max(0, patura[2] - 30),
  ]);
  // umbra de sub pat
  dr(ctx, 34, 96, 94, 2, [176, 168, 152]);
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

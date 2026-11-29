// Fundalul paginii de scor: spitalul noaptea, la urgențe, cu zăpadă,
// lumini calde la ferestre și ambulanța la intrare. Desen pixel art la
// 240 × 150; scena fixă se desenează o dată, iar peste ea cad fulgii și
// clipesc girofarurile.

export const LF = 240;
export const HF = 150;

type Ctx = CanvasRenderingContext2D;

function rng(seed: number) {
  let s = seed;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}

function r(c: Ctx, x: number, y: number, w: number, h: number, col: string) {
  c.fillStyle = col;
  c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

function cruce(c: Ctx, x: number, y: number, col: string, s: number) {
  r(c, x - s, y - 3 * s, 2 * s, 6 * s, col);
  r(c, x - 3 * s, y - s, 6 * s, 2 * s, col);
}

// halou cald în jurul unei surse de lumină, în trepte (fără blur)
export function halou(c: Ctx, x: number, y: number, raza: number, rgb: string, putere = 0.18) {
  for (let k = 4; k >= 1; k--) {
    const rr = (raza * k) / 4;
    c.fillStyle = `rgba(${rgb},${(putere * (5 - k)) / 10})`;
    for (let dy = -rr; dy <= rr; dy++) {
      const dx = Math.floor(Math.sqrt(rr * rr - dy * dy));
      c.fillRect(Math.round(x - dx), Math.round(y + dy), dx * 2, 1);
    }
  }
}

function cladire(c: Ctx, x: number, y: number, w: number, h: number, perete: string, aprinse: number, seed: number, jos = 12) {
  r(c, x, y, w, h, perete);
  const n = rng(seed);
  for (let fy = y + 6; fy < y + h - jos; fy += 9) {
    for (let fx = x + 4; fx < x + w - 5; fx += 8) {
      const on = n() < aprinse;
      r(c, fx, fy, 5, 5, on ? (n() > 0.3 ? "#ffcf7a" : "#ffe3a8") : "#1b2233");
      if (on) {
        r(c, fx, fy, 5, 1, "#e8a85a"); // perdea
        r(c, fx + 2, fy + 1, 1, 4, "#e8b46a"); // ramă
      }
      // zăpadă pe pervaz
      r(c, fx - 1, fy + 5, 7, 1, "#e9eef7");
    }
  }
  // zăpadă pe acoperiș
  r(c, x - 2, y - 3, w + 4, 3, "#eef2f8");
  r(c, x - 2, y, w + 4, 1, "#c9d2e2");
}

function ambulanta(c: Ctx, x: number, y: number) {
  r(c, x, y, 30, 13, "#ecebe5");
  r(c, x + 30, y + 4, 9, 9, "#ecebe5");
  r(c, x + 31, y + 5, 6, 3, "#7fb3dc");
  r(c, x + 1, y + 2, 6, 4, "#8fb8d8");
  r(c, x, y + 7, 39, 2, "#d65c54");
  cruce(c, x + 15, y + 5, "#d65c54", 1);
  r(c, x + 5, y + 13, 6, 3, "#121418");
  r(c, x + 27, y + 13, 6, 3, "#121418");
  r(c, x + 6, y + 14, 4, 1, "#3a3f4c");
  r(c, x + 28, y + 14, 4, 1, "#3a3f4c");
  // zăpadă pe plafon
  r(c, x - 1, y - 2, 32, 2, "#f4f7fb");
  r(c, x + 30, y + 2, 9, 2, "#f4f7fb");
  // farurile aruncă lumină pe zăpadă
  r(c, x + 39, y + 9, 2, 2, "#fff1c0");
  c.fillStyle = "rgba(255,240,190,0.18)";
  c.beginPath();
  c.moveTo(x + 41, y + 9);
  c.lineTo(x + 70, y + 20);
  c.lineTo(x + 70, y + 8);
  c.fill();
}

// Scena fixă: cer, oraș, spital, intrare, drum înzăpezit, felinar, ambulanță.
export function deseneazaScena(c: Ctx) {
  c.imageSmoothingEnabled = false;
  for (let y = 0; y < 112; y++) {
    const t = y / 112;
    const m = [14 + 24 * t, 18 + 22 * t, 38 + 30 * t].map(Math.round);
    r(c, 0, y, LF, 1, `rgb(${m})`);
  }
  // luna, cu halou
  halou(c, 204, 18, 14, "220,230,255", 0.12);
  r(c, 200, 14, 8, 8, "#f4efdc");
  r(c, 203, 14, 5, 5, "#1a2340");
  const n = rng(3);
  for (let i = 0; i < 40; i++) r(c, n() * LF, n() * 60, 1, 1, n() > 0.7 ? "#ffffff" : "#8fa3c4");

  cladire(c, 8, 60, 42, 52, "#263044", 0.3, 5);
  cladire(c, 190, 52, 44, 60, "#263044", 0.35, 6);
  cladire(c, 58, 32, 124, 80, "#cfc6b0", 0.6, 7, 24);
  r(c, 58, 108, 124, 4, "#a89f88");

  // crucea roșie luminată de pe acoperiș
  halou(c, 120, 18, 16, "255,90,80", 0.14);
  cruce(c, 120, 18, "#e8463c", 3);
  r(c, 118, 9, 4, 1, "#ff8a7c");

  // intrarea de la urgențe: copertină, ușă caldă, firmă
  halou(c, 120, 100, 34, "255,210,140", 0.22);
  r(c, 98, 88, 44, 24, "#8a8272");
  r(c, 102, 92, 36, 20, "#ffe2a0");
  r(c, 119, 92, 2, 20, "#d6b276");
  r(c, 104, 100, 4, 8, "#c9a36a"); // un om în ușă
  r(c, 105, 98, 2, 2, "#c9a36a");
  r(c, 92, 82, 56, 6, "#c8372f");
  r(c, 92, 80, 56, 2, "#f4f7fb");
  const F: Record<string, string[]> = {
    U: ["101", "101", "101", "111"],
    R: ["110", "101", "110", "1010"],
    G: ["111", "100", "101", "111"],
    E: ["111", "110", "100", "111"],
    N: ["1001", "1101", "1011", "1001"],
    T: ["111", "010", "010", "010"],
  };
  [..."URGENTE"].forEach((l, k) =>
    F[l].forEach((rand, y) => [...rand].forEach((b, x) => b === "1" && r(c, 98 + k * 6 + x, 83 + y, 1, 1, "#fff4e0"))),
  );

  // pământ înzăpezit, drum cu urme de roți
  r(c, 0, 112, LF, 38, "#dfe6f1");
  r(c, 0, 112, LF, 2, "#f6f8fc");
  r(c, 0, 124, LF, 14, "#c3cddd");
  r(c, 0, 128, LF, 1, "#aab6ca");
  r(c, 0, 133, LF, 1, "#aab6ca");
  // lumina caldă de la intrare pe zăpadă
  c.fillStyle = "rgba(255,214,150,0.28)";
  c.beginPath();
  c.moveTo(102, 112);
  c.lineTo(138, 112);
  c.lineTo(156, 126);
  c.lineTo(84, 126);
  c.fill();

  // felinar
  halou(c, 36, 92, 16, "255,200,120", 0.32);
  r(c, 35, 92, 2, 22, "#3a3f4c");
  r(c, 32, 90, 8, 2, "#2a2f3a");
  r(c, 33, 92, 6, 2, "#ffe7b0");
  r(c, 32, 89, 8, 1, "#f4f7fb");

  // brazi cu lumini, de o parte și de alta
  const brad = (x: number, y: number, seed: number) => {
    for (let i = 0; i < 5; i++) r(c, x - i * 2 - 1, y + i * 4, i * 4 + 2, 4, "#24513a");
    for (let i = 0; i < 5; i++) r(c, x - i * 2 - 1, y + i * 4, i * 4 + 2, 1, "#eef2f8");
    r(c, x - 1, y + 20, 2, 3, "#3a2a20");
    r(c, x - 1, y - 2, 2, 2, "#f6c453");
    const m = rng(seed);
    for (let i = 0; i < 6; i++) r(c, x - 6 + m() * 12, y + 4 + m() * 14, 1, 1, ["#e0463c", "#f6c453", "#5b8fd6"][i % 3]);
  };
  brad(14, 92, 11);
  brad(232, 92, 12);

  ambulanta(c, 182, 100);
  // troiene
  r(c, 52, 110, 18, 3, "#f4f7fb");
  r(c, 150, 111, 12, 2, "#f4f7fb");
}

export type Fulg = { x: number; y: number; v: number; m: number; f: number };

export function fulgi(n = 140): Fulg[] {
  const m = rng(77);
  return Array.from({ length: n }, () => ({
    x: m() * LF,
    y: m() * HF,
    v: 6 + m() * 10,
    m: m() > 0.85 ? 2 : 1,
    f: m() * Math.PI * 2,
  }));
}

// Un cadru: scena fixă (din canvasul pregătit), girofarurile și fulgii.
export function deseneazaCadru(c: Ctx, scena: CanvasImageSource, lista: Fulg[], t: number) {
  c.drawImage(scena, 0, 0);
  const albastru = Math.floor(t * 2.5) % 2 === 0;
  r(c, 190, 96, 5, 2, albastru ? "#7fb0ff" : "#2a3a66");
  r(c, 198, 96, 5, 2, albastru ? "#5a2a2a" : "#ff6a5c");
  if (albastru) halou(c, 192, 97, 8, "120,170,255", 0.1);
  else halou(c, 200, 97, 8, "255,110,100", 0.1);
  for (const f of lista) {
    const y = (f.y + t * f.v) % (HF + 4);
    const x = (f.x + Math.sin(t * 0.8 + f.f) * 3 + LF) % LF;
    r(c, x, y - 2, f.m, f.m, f.m === 2 ? "#ffffff" : "#e6ecf6");
  }
}

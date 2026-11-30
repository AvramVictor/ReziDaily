// Monitorul din salon, pentru simularea ideii „monitorul reacționează”.
// Se desenează peste ecranul monitorului din `deseneazaSalon`, pe o pânză
// de două ori mai fină (320×240), ca să încapă bătăile rapide și pulsul.
//
// Cât timp se calculează scorul, pulsul urcă de la ~72 la ~170. Când vine
// verdictul, următoarea bătaie e un vârf pe măsura rarității: mic la Mediu,
// peste marginea ecranului la Rar, până sus pe perete la Rarisim. La un
// răspuns comun nu e niciun vârf, pulsul doar se liniștește.

import { halou } from "../fundalScor";

// ecranul monitorului, în pixelii pânzei de 2×
const X0 = 212;
const Y0 = 56;
const LAT = 40;
const IN = 28;
const BAZA = 72;
const COL_MS = 22; // cât durează o coloană din traseu

export const VERDE = "#46c86e";
// culoarea liniei după vârf, pe trepte (0 Comun … 4 Rarisim)
export const CULOARE_TREAPTA = [VERDE, "#8fe0a8", "#f6c453", "#c9b3ff", "#8fd8ff"];
const RGB_TREAPTA = ["70,200,110", "143,224,168", "246,196,83", "201,179,255", "143,216,255"];
// cât de sus sare vârful (1 = o bătaie normală)
const AMPLITUDINE = [1, 1.5, 2.4, 3.6, 5.6];

const CIFRE: Record<string, string[]> = {
  "0": ["111", "101", "101", "101", "111"],
  "1": ["010", "110", "010", "010", "111"],
  "2": ["111", "001", "111", "100", "111"],
  "3": ["111", "001", "111", "001", "111"],
  "4": ["101", "101", "111", "001", "001"],
  "5": ["111", "100", "111", "001", "111"],
  "6": ["111", "100", "111", "101", "111"],
  "7": ["111", "001", "010", "010", "010"],
  "8": ["111", "101", "111", "101", "111"],
  "9": ["111", "101", "111", "001", "111"],
};

function scrie(ctx: CanvasRenderingContext2D, s: string, x: number, y: number, culoare: string) {
  ctx.fillStyle = culoare;
  [...s].forEach((c, i) =>
    CIFRE[c]?.forEach((rand, ry) =>
      [...rand].forEach((p, rx) => {
        if (p === "1") ctx.fillRect(x + i * 4 + rx, y + ry, 1, 1);
      }),
    ),
  );
}

// forma unei bătăi, coloană cu coloană: P, Q, R (vârful), S, T
function forma(k: number, amp: number) {
  if (k === 0) return -1;
  if (k === 2) return 2;
  if (k === 3) return -11 * amp;
  if (k === 4) return 5 * Math.min(amp, 1.6);
  if (k === 5) return 1;
  if (k === 8 || k === 9) return -2;
  return 0;
}

type Coloana = { y: number; c: string };

export class Monitor {
  cols: Coloana[] = Array.from({ length: LAT }, () => ({ y: BAZA, c: VERDE }));
  bpm = 72;
  bpmTinta = 72;
  private acum = 0;
  private dela = 0;
  private amp = 1;
  private culoare = VERDE;
  private varf: number | null = null; // treapta care așteaptă bătaia următoare
  private puls = 0; // ms de când a fost ultima bătaie
  blitz = 0; // 0…1, străfulgerarea de după vârf
  private blitzRgb = RGB_TREAPTA[0];
  zoom = 0; // 0…1
  zoomTinta = 0;
  private onBataie?: (amp: number, treapta: number | null) => void;

  laBataie(f: (treapta: number | null) => void) {
    this.onBataie = (_amp, t) => f(t);
  }

  // pornește calculul: pulsul urcă, camera se apropie
  porneste() {
    this.bpmTinta = 170;
    this.zoomTinta = 1;
  }

  // verdictul: vârful vine la bătaia imediat următoare
  verdict(treapta: number) {
    this.varf = treapta;
    this.dela = 1e9;
  }

  inapoi() {
    this.zoomTinta = 0;
  }

  reseteaza() {
    this.bpmTinta = 72;
    this.culoare = VERDE;
    this.zoomTinta = 0;
    this.varf = null;
  }

  avans(dt: number) {
    // pulsul urcă încet (ca o accelerare reală) și coboară ceva mai repede
    const viteza = this.bpmTinta > this.bpm ? 1 / 1300 : 1 / 700;
    this.bpm += (this.bpmTinta - this.bpm) * Math.min(1, dt * viteza * 2.2);
    const pasZoom = dt / 380;
    this.zoom = this.zoomTinta > this.zoom ? Math.min(this.zoomTinta, this.zoom + pasZoom) : Math.max(this.zoomTinta, this.zoom - pasZoom);
    this.blitz = Math.max(0, this.blitz - dt / 900);
    this.puls += dt;
    this.acum += Math.min(dt, 200);
    while (this.acum >= COL_MS) {
      this.acum -= COL_MS;
      this.pas();
    }
  }

  private pas() {
    this.dela++;
    const interval = 60000 / this.bpm / COL_MS;
    if (this.dela >= interval) {
      this.dela = 0;
      this.puls = 0;
      if (this.varf !== null) {
        const t = this.varf;
        this.varf = null;
        this.amp = AMPLITUDINE[t];
        this.culoare = CULOARE_TREAPTA[t];
        if (t >= 2) {
          this.blitz = 1;
          this.blitzRgb = RGB_TREAPTA[t];
          this.bpmTinta = 120; // după vârf, inima bate tot repede, dar se calmează
        } else {
          this.bpmTinta = 68;
        }
        this.onBataie?.(this.amp, t);
      } else {
        this.amp = 1;
        this.onBataie?.(1, null);
      }
    }
    this.cols.shift();
    this.cols.push({ y: Math.round(BAZA + forma(this.dela, this.amp)), c: this.culoare });
  }

  // camera: ce bucată din salon (în pixelii de 1×) se vede pe ecran
  cadru(): { x: number; y: number; w: number; h: number } {
    const z = this.zoom < 0.5 ? 4 * this.zoom ** 3 : 1 - (-2 * this.zoom + 2) ** 3 / 2;
    const f = 1 + 1.25 * z;
    const w = 160 / f;
    const h = 120 / f;
    const cx = 80 + (115 - 80) * z;
    const cy = 60 + (38 - 60) * z;
    return {
      x: Math.max(0, Math.min(160 - w, cx - w / 2)),
      y: Math.max(0, Math.min(120 - h, cy - h / 2)),
      w,
      h,
    };
  }

  // peste salonul deja desenat (pânza de 2×, fără transformări)
  deseneaza(ctx: CanvasRenderingContext2D) {
    ctx.fillStyle = "#0a1410";
    ctx.fillRect(X0, Y0, LAT, IN);
    ctx.fillStyle = "#11241b";
    for (let x = X0 + 4; x < X0 + LAT; x += 8) for (let y = Y0 + 3; y < Y0 + IN; y += 4) ctx.fillRect(x, y, 1, 1);

    // străfulgerarea vârfului: lumina monitorului în tot salonul
    if (this.blitz > 0) {
      halou(ctx, 232, 60, 80, this.blitzRgb, 0.5 * this.blitz);
    }

    let ant = this.cols[0].y;
    for (let k = 0; k < LAT; k++) {
      const { y, c } = this.cols[k];
      const sus = Math.min(y, ant);
      const jos = Math.max(y, ant);
      ctx.fillStyle = k === LAT - 1 ? "#e6ffe9" : c;
      ctx.fillRect(X0 + k, sus, 1, jos - sus + 1);
      // un vârf care iese din ecran strălucește
      if (y < Y0 - 2 && c !== VERDE) halou(ctx, X0 + k, y, 10, this.blitzRgb, 0.35);
      ant = y;
    }

    // pulsul, sus în dreapta, și o inimă care clipește la fiecare bătaie
    const bpm = String(Math.round(this.bpm));
    const culoareBpm = this.bpm > 130 ? "#ff7a6a" : "#f6c453";
    scrie(ctx, bpm, X0 + LAT - 1 - bpm.length * 4, Y0 + 2, culoareBpm);
    if (this.puls < 140) {
      ctx.fillStyle = "#ff5a4c";
      const hx = X0 + LAT - 3 - bpm.length * 4 - 6;
      ctx.fillRect(hx, Y0 + 2, 2, 1);
      ctx.fillRect(hx + 3, Y0 + 2, 2, 1);
      ctx.fillRect(hx, Y0 + 3, 5, 1);
      ctx.fillRect(hx + 1, Y0 + 4, 3, 1);
      ctx.fillRect(hx + 2, Y0 + 5, 1, 1);
    }

    if (this.blitz > 0) {
      ctx.fillStyle = `rgba(${this.blitzRgb},${0.18 * this.blitz})`;
      ctx.fillRect(0, 0, 320, 240);
    }
  }
}

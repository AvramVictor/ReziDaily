// Sunetele jocului, generate pe loc cu Web Audio (fără fișiere de
// descărcat): bipuri în stil 8-bit și tonul continuu al monitorului la
// asistolie. Contextul audio pornește abia la prima apăsare (cerința
// browserelor), iar sunetul se poate opri din colțul ecranului.

let ac: AudioContext | null = null;

function context(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (!ac) {
    const C = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!C) return null;
    ac = new C();
  }
  if (ac.state === "suspended") void ac.resume();
  return ac;
}

// Apelat la prima apăsare, ca iOS să permită sunetul mai târziu.
export function pornesteAudio() {
  context();
}

function ton(frecventa: number, start: number, durata: number, volum = 0.08, tip: OscillatorType = "square") {
  const c = context();
  if (!c) return;
  const t0 = c.currentTime + start;
  const osc = c.createOscillator();
  const g = c.createGain();
  osc.type = tip;
  osc.frequency.setValueAtTime(frecventa, t0);
  g.gain.setValueAtTime(0, t0);
  g.gain.linearRampToValueAtTime(volum, t0 + 0.01);
  g.gain.setValueAtTime(volum, t0 + Math.max(0.01, durata - 0.04));
  g.gain.linearRampToValueAtTime(0, t0 + durata);
  osc.connect(g).connect(c.destination);
  osc.start(t0);
  osc.stop(t0 + durata + 0.02);
}

export const sunete = {
  // diagnostic corect: trei note care urcă
  corect() {
    ton(660, 0, 0.09);
    ton(880, 0.09, 0.09);
    ton(1320, 0.18, 0.18);
  },
  // greșeală care nu e finală: două note joase
  gresit() {
    ton(220, 0, 0.12, 0.07);
    ton(165, 0.12, 0.2, 0.07);
  },
  // ultimele secunde ale timerului
  tic() {
    ton(1200, 0, 0.04, 0.04);
  },
  // indiciu nou deschis
  indiciu() {
    ton(520, 0, 0.06, 0.05);
  },
  // asistolie: câteva bipuri de monitor, apoi tonul continuu
  flatline() {
    ton(960, 0, 0.09, 0.06, "sine");
    ton(960, 0.55, 0.09, 0.06, "sine");
    ton(960, 1.1, 2.6, 0.07, "sine");
  },
  // răspunsurile din modul „cel mai rar”: cu cât e mai rar, cu atât mai
  // multă muzică
  comun() {
    ton(523, 0, 0.08, 0.05);
    ton(659, 0.08, 0.12, 0.05);
  },
  mediu() {
    ton(523, 0, 0.07);
    ton(659, 0.07, 0.07);
    ton(784, 0.14, 0.16);
  },
  // sunetul de monedă: două note scurte, a doua ținută
  rar() {
    ton(988, 0, 0.07, 0.07);
    ton(1319, 0.07, 0.35, 0.07);
    ton(1568, 0.42, 0.18, 0.05);
  },
  foarteRar() {
    [523, 659, 784, 1047, 1319, 1568].forEach((f, k) => ton(f, k * 0.06, 0.08, 0.06));
    ton(2093, 0.36, 0.4, 0.06, "triangle");
    ton(1047, 0.36, 0.4, 0.05);
  },
  // fanfară pentru răspunsul-bijuterie, cu sclipiri la final
  rarisim() {
    ton(523, 0, 0.12, 0.07);
    ton(523, 0.12, 0.08, 0.07);
    ton(523, 0.2, 0.08, 0.07);
    ton(698, 0.28, 0.5, 0.08);
    ton(880, 0.28, 0.5, 0.05, "triangle");
    ton(784, 0.8, 0.12, 0.07);
    ton(880, 0.92, 0.12, 0.07);
    ton(1047, 1.04, 0.6, 0.08);
    ton(1319, 1.04, 0.6, 0.05, "triangle");
    [2637, 3136, 2637, 3520, 3136, 4186].forEach((f, k) => ton(f, 1.25 + k * 0.08, 0.06, 0.025, "sine"));
  },
  // ruleta de raritate: un clic la fiecare cartonaș care trece prin ac,
  // apoi un sunet scurt când se oprește
  // p: 0…1, cât a încetinit; clicurile urcă, ca tensiunea
  ticRuleta(p = 0) {
    ton(1100 + p * 900, 0, 0.022, 0.025);
  },
  // ultima mișcare: „aproape” (alunecă înapoi) sau urcarea spre diamant
  aproape() {
    ton(523, 0, 0.12, 0.05, "triangle");
    ton(415, 0.13, 0.12, 0.05, "triangle");
    ton(330, 0.26, 0.3, 0.05, "triangle");
  },
  urca() {
    [784, 988, 1175, 1568].forEach((f, k) => ton(f, k * 0.12, 0.1, 0.05));
  },
  opritRuleta() {
    ton(1760, 0, 0.12, 0.05);
  },
  // ușa de ieșire se deschide spre tabela de scor
  usa() {
    ton(392, 0, 0.12, 0.05);
    ton(523, 0.12, 0.12, 0.05);
    ton(659, 0.24, 0.12, 0.05);
    ton(784, 0.36, 0.3, 0.06);
  },
};

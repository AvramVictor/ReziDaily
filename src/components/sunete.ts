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
  // ușa de ieșire se deschide spre tabela de scor
  usa() {
    ton(392, 0, 0.12, 0.05);
    ton(523, 0.12, 0.12, 0.05);
    ton(659, 0.24, 0.12, 0.05);
    ton(784, 0.36, 0.3, 0.06);
  },
};

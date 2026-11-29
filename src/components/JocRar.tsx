"use client";

import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { fontText } from "@/lib/fonturi";
import {
  INCERCARI,
  SALOANE,
  SECUNDE,
  inOrdine,
  intrebarileZilei,
  procent,
  treapta,
  verifica,
  ziuaDeAzi,
  type Intrebare,
  type Treapta,
} from "@/lib/rar";
import {
  I,
  L,
  Z_CAPAT,
  deseneazaFlatline,
  deseneazaHol,
  deseneazaSalon,
  deseneazaTabela,
  intuneric,
  luminaIesire,
  SCARA_TEXT,
  setStratText,
  zUsa,
  type StareUsa,
} from "./pixel";
import { pornesteAudio, sunete } from "./sunete";
import { Dezvaluire } from "./Dezvaluire";
import "./rarisim.css";

const font = fontText.style.fontFamily;

// Un salon: încercările greșite (textul scris și, la capcane, explicația)
// și răspunsul corect găsit (id), sau `false` când pacientul e pierdut.
type Greseala = { text: string; de?: string };
type Salon = { gresite: Greseala[]; raspuns: string | null | false };
type Stare = { zi: string; pornit: boolean; curent: number; inSalon: boolean; saloane: Salon[] };
type Faza = "hol" | "mers" | "intrare" | "salon" | "flatline" | "iesire" | "spre-tabela" | "final";

const CHEIE = "rarisim-rar-v1";
const CHEIE_SUNET = "rarisim-sunet-v1";

function stareNoua(zi: string): Stare {
  return {
    zi,
    pornit: false,
    curent: 0,
    inSalon: false,
    saloane: Array.from({ length: SALOANE }, () => ({ gresite: [], raspuns: null })),
  };
}

function citesteStare(zi: string): Stare {
  try {
    const s = JSON.parse(localStorage.getItem(CHEIE) ?? "null") as Stare | null;
    if (s && s.zi === zi && s.saloane?.length === SALOANE) return s;
  } catch {}
  return stareNoua(zi);
}

function raspunsGasit(q: Intrebare, s: Salon) {
  return typeof s.raspuns === "string" ? q.raspunsuri.find((r) => r.id === s.raspuns) ?? null : null;
}

function puncteSalon(q: Intrebare, s: Salon) {
  const r = raspunsGasit(q, s);
  return r ? treapta(r).puncte : 0;
}

function zCameraPentru(salon: number) {
  return salon >= SALOANE ? Z_CAPAT - 1.35 : zUsa(salon) - 1.15;
}

const usor = (t: number) => 1 - Math.pow(1 - t, 3);
const acum = () => performance.now();

export function JocRar() {
  const [zi] = useState(() => ziuaDeAzi());
  const [intrebari] = useState(() => intrebarileZilei(zi));
  const [stare, setStare] = useState<Stare>(() => citesteStare(zi));
  const [faza, setFaza] = useState<Faza>(() => {
    const s = citesteStare(zi);
    if (s.curent >= SALOANE) return "final";
    return s.inSalon ? "salon" : "hol";
  });
  const canvas = useRef<HTMLCanvasElement>(null);
  const stratText = useRef<HTMLCanvasElement>(null);
  const cadru = useRef(0);
  const [sunet, setSunet] = useState(() => localStorage.getItem(CHEIE_SUNET) !== "0");
  const canta = (f: () => void) => {
    if (sunet) f();
  };
  // animația de raritate, cât timp e pe ecran
  const [dezvaluire, setDezvaluire] = useState<{ treapta: Treapta; raspuns: string } | null>(null);
  const [tremur, setTremur] = useState(false);
  useEffect(() => {
    if (!tremur) return;
    const id = window.setTimeout(() => setTremur(false), 400);
    return () => window.clearTimeout(id);
  }, [tremur]);
  const inchideDezvaluire = useCallback(() => setDezvaluire(null), []);
  const zCam = useRef(stare.curent === 0 && !stare.pornit ? 0 : zCameraPentru(stare.curent));

  useEffect(() => {
    localStorage.setItem(CHEIE, JSON.stringify(stare));
  }, [stare]);

  const total = stare.saloane.reduce((s, sl, k) => s + puncteSalon(intrebari[k], sl), 0);

  const usi: StareUsa[] = stare.saloane.map((s, i) =>
    typeof s.raspuns === "string" ? "corect" : s.raspuns === false ? "gresit" : i === stare.curent ? "curenta" : "inchisa",
  );
  const usiRef = useRef(usi);
  useEffect(() => {
    usiRef.current = usi;
  });

  const ctx = () => canvas.current?.getContext("2d") ?? null;

  useEffect(() => {
    setStratText(stratText.current?.getContext("2d") ?? null);
    return () => setStratText(null);
  }, []);

  function randuriTabela() {
    return stare.saloane.map((sl, k) => {
      const r = raspunsGasit(intrebari[k], sl);
      return {
        eticheta: r ? `${k + 1}. ${treapta(r).nume}` : `${k + 1}. Pierdut`,
        valoare: r ? `+${treapta(r).puncte}` : "0",
        bun: r ? true : sl.raspuns === false ? false : null,
      };
    });
  }

  useEffect(() => {
    const c = ctx();
    if (!c) return;
    if (faza === "final") {
      let anulat = false;
      void document.fonts
        .load(`10px ${font}`)
        .catch(() => undefined)
        .then(() => {
          if (!anulat) deseneazaTabela(c, randuriTabela(), total.toLocaleString("ro-RO"), font);
        });
      return () => {
        anulat = true;
      };
    }
    if (faza === "hol") {
      let clipire = true;
      deseneazaHol(c, zCam.current, usiRef.current);
      const id = window.setInterval(() => {
        if (document.hidden) return;
        clipire = !clipire;
        deseneazaHol(c, zCam.current, usiRef.current, { clipeste: clipire });
      }, 600);
      return () => window.clearInterval(id);
    }
    if (faza === "salon") {
      const pierdut = stare.saloane[stare.curent]?.raspuns === false;
      deseneazaSalon(c, stare.curent, acum(), 0, pierdut);
      const id = window.setInterval(() => {
        if (!document.hidden) deseneazaSalon(c, stare.curent, acum(), 0, pierdut);
      }, 100);
      return () => window.clearInterval(id);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [faza, stare.curent, stare.saloane]);

  useEffect(() => () => cancelAnimationFrame(cadru.current), []);

  const anima = useCallback((durata: number, pas: (t: number) => void) => {
    return new Promise<void>((gata) => {
      const start = acum();
      const tick = (acum: number) => {
        const t = Math.min(1, (acum - start) / durata);
        pas(t);
        if (t < 1) cadru.current = requestAnimationFrame(tick);
        else gata();
      };
      cadru.current = requestAnimationFrame(tick);
    });
  }, []);

  const reducere = typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const actualizeazaSalon = (f: (s: Salon) => Salon) =>
    setStare((s) => ({ ...s, saloane: s.saloane.map((x, i) => (i === s.curent ? f(x) : x)) }));

  const flatline = async () => {
    const c = ctx();
    setFaza("flatline");
    canta(sunete.flatline);
    canvas.current?.scrollIntoView({ block: "center", behavior: reducere ? "auto" : "smooth" });
    if (c && !reducere) {
      await document.fonts.load(`12px ${font}`).catch(() => undefined);
      await anima(2600, (t) => deseneazaFlatline(c, stare.curent, t, font));
    }
    setFaza("salon");
  };

  // O încercare: textul scris, sau `null` când a expirat timpul.
  const raspunde = (text: string | null): "corect" | "gresit" | "repetat" => {
    const q = intrebari[stare.curent];
    const sl = stare.saloane[stare.curent];
    if (!q || !sl || sl.raspuns !== null) return "gresit";
    const v = text ? verifica(q, text) : ({ tip: "gresit" } as const);
    if (v.tip === "corect") {
      const tr = treapta(v.raspuns);
      canta([sunete.comun, sunete.mediu, sunete.rar, sunete.foarteRar, sunete.rarisim][tr.nivel]);
      setDezvaluire({ treapta: tr, raspuns: v.raspuns.t });
      if (tr.nivel >= 3) window.setTimeout(() => setTremur(true), tr.nivel === 4 ? 300 : 150);
      actualizeazaSalon((x) => ({ ...x, raspuns: v.raspuns.id }));
      return "corect";
    }
    if (text && sl.gresite.some((g) => g.text.trim().toLowerCase() === text.trim().toLowerCase())) return "repetat";
    const g: Greseala = { text: text ?? "Timpul a expirat", de: v.tip === "capcana" ? v.de : undefined };
    if (sl.gresite.length + 1 >= INCERCARI) {
      actualizeazaSalon((x) => ({ ...x, gresite: [...x.gresite, g], raspuns: false }));
      void flatline();
    } else {
      canta(sunete.gresit);
      actualizeazaSalon((x) => ({ ...x, gresite: [...x.gresite, g] }));
    }
    return "gresit";
  };

  const intra = async () => {
    const c = ctx();
    if (!c) return;
    const i = stare.curent;
    pornesteAudio();
    setStare((s) => ({ ...s, pornit: true }));
    setFaza("mers");
    const z0 = zCam.current;
    const z1 = zCameraPentru(i);
    if (!reducere) {
      const durata = Math.min(1400, 500 + Math.abs(z1 - z0) * 260);
      await anima(durata, (t) => {
        zCam.current = z0 + (z1 - z0) * usor(t);
        deseneazaHol(c, zCam.current, usiRef.current, { leganare: Math.round(Math.sin(t * Math.PI * 6) * 1.2) * (1 - t), font });
      });
      setFaza("intrare");
      await anima(420, (t) => deseneazaHol(c, zCam.current, usiRef.current, { usaDeschisa: i, deschidere: usor(t) }));
      await anima(260, (t) => {
        deseneazaHol(c, zCam.current, usiRef.current, { usaDeschisa: i, deschidere: 1 });
        intuneric(c, t);
      });
      await anima(300, (t) => deseneazaSalon(c, i, acum(), 1 - t));
    }
    zCam.current = z1;
    setStare((s) => ({ ...s, pornit: true, inSalon: true }));
    setFaza("salon");
  };

  const iesi = async () => {
    const c = ctx();
    const urmatorul = stare.curent + 1;
    if (c && !reducere) {
      setFaza("iesire");
      await anima(260, (t) => {
        deseneazaSalon(c, stare.curent, acum());
        intuneric(c, t);
      });
    }
    setStare((s) => ({ ...s, inSalon: false, curent: urmatorul }));
    if (urmatorul >= SALOANE) {
      setFaza("spre-tabela");
      if (c && !reducere) {
        const z0 = zCam.current;
        const z1 = zCameraPentru(SALOANE);
        await anima(1500, (t) => {
          zCam.current = z0 + (z1 - z0) * usor(t);
          deseneazaHol(c, zCam.current, usiRef.current, { leganare: Math.round(Math.sin(t * Math.PI * 6) * 1.2) * (1 - t), font });
          intuneric(c, 1 - Math.min(1, t * 3));
        });
        canta(sunete.usa);
        await anima(900, (t) => deseneazaHol(c, zCam.current, usiRef.current, { iesire: usor(t), font }));
        await anima(700, (t) => {
          deseneazaHol(c, zCam.current + t * 1.0, usiRef.current, { iesire: 1, font });
          luminaIesire(c, t);
        });
        await document.fonts.load(`10px ${font}`).catch(() => undefined);
        await anima(1100, (t) => {
          deseneazaTabela(c, randuriTabela(), total.toLocaleString("ro-RO"), font, t);
          luminaIesire(c, 1 - Math.min(1, t * 2.5));
        });
      }
      zCam.current = zCameraPentru(SALOANE);
      setFaza("final");
    } else {
      setFaza("hol");
      if (c && !reducere)
        await anima(260, (t) => {
          deseneazaHol(c, zCam.current, usiRef.current);
          intuneric(c, 1 - t);
        });
    }
  };

  const idx = Math.min(stare.curent, SALOANE - 1);
  const q = intrebari[idx];
  const salon = stare.saloane[idx];
  const nrSalon = idx + 1;

  return (
    <div
      className={`rr-garda flex flex-1 flex-col bg-[#101216] text-zinc-100 ${tremur ? "dz-tremur" : ""}`}
    >
      {dezvaluire ? <Dezvaluire treapta={dezvaluire.treapta} raspuns={dezvaluire.raspuns} onGata={inchideDezvaluire} /> : null}
      <div className="rr-coloana mx-auto flex w-full max-w-xl flex-col gap-4 px-4 py-5 sm:px-6 sm:py-8">
        <header className="rr-cap flex items-center justify-between">
          <div>
            <p className="whitespace-nowrap text-[12px] uppercase tracking-[0.12em] text-[#c9b3ff]">Cel mai rar răspuns</p>
            <h1 className="text-3xl font-extrabold leading-none tracking-tight">Rarisim</h1>
          </div>
          <div className="text-right">
            <span className="block text-3xl leading-none tabular-nums">{total.toLocaleString("ro-RO")}</span>
            <span className="whitespace-nowrap text-[12px] uppercase tracking-[0.12em] text-zinc-400">puncte</span>
          </div>
        </header>

        <div className="rr-ecran relative">
          <canvas ref={canvas} width={L} height={I} className="rr-canvas block w-full" aria-label="Holul spitalului" />
          <canvas
            ref={stratText}
            width={L * SCARA_TEXT}
            height={I * SCARA_TEXT}
            className="pointer-events-none absolute inset-0 h-full w-full"
            aria-hidden="true"
          />
          <div className="rr-colturi pointer-events-none absolute inset-x-0 top-0 flex justify-between p-2 text-[13px] leading-none">
            <span className="rr-eticheta">
              {faza === "final" || faza === "spre-tabela"
                ? "Tabela de scor"
                : faza === "salon" || faza === "iesire" || faza === "flatline"
                  ? `Salonul ${nrSalon}`
                  : `Hol · ${stare.curent}/${SALOANE}`}
            </span>
            <span className="flex items-center gap-1.5">
              <span className="rr-eticheta flex gap-1" aria-label="Saloane">
                {usi.map((u, k) => (
                  <i key={k} className={`rr-bec rr-bec-${u}`} />
                ))}
              </span>
              <button
                type="button"
                onClick={() => {
                  const nou = !sunet;
                  setSunet(nou);
                  localStorage.setItem(CHEIE_SUNET, nou ? "1" : "0");
                  if (nou) pornesteAudio();
                }}
                className="rr-eticheta pointer-events-auto"
                aria-label={sunet ? "Oprește sunetul" : "Pornește sunetul"}
              >
                {sunet ? "Sunet" : "Mut"}
              </button>
            </span>
          </div>
        </div>

        {faza === "hol" || faza === "mers" || faza === "intrare" ? (
          <Panou>
            {!stare.pornit ? (
              <>
                <p className="text-xl">Orice răspuns corect e bun. Unul rar e mult mai bun.</p>
                <p className="mt-2 text-sm leading-relaxed text-zinc-600">
                  În fiecare din cele 5 saloane primești o întrebare cu multe răspunsuri corecte. Dă unul singur, dar
                  alege-l pe cel pe care colegii tăi nu l-ar da: <b>Comun 10 · Mediu 30 · Rar 60 · Foarte rar 100</b>{" "}
                  puncte, iar răspunsul-bijuterie <b>💎 Rarisim</b> ia 150. Ai <b>{INCERCARI} încercări</b> și{" "}
                  <b>{SECUNDE} de secunde</b> pentru fiecare. După trei greșeli, pierzi pacientul.
                </p>
              </>
            ) : (
              <p className="text-sm text-zinc-600">
                Următorul: <b className="text-zinc-900">Salonul {nrSalon}</b> · {q.pacient}
              </p>
            )}
            <button type="button" onClick={intra} disabled={faza !== "hol"} className="rr-buton mt-4 w-full">
              {stare.pornit ? `Intră în salonul ${nrSalon}` : "Începe tura"}
            </button>
          </Panou>
        ) : null}

        {faza === "salon" || faza === "iesire" || faza === "flatline" ? (
          <SalonRar
            key={stare.curent}
            q={q}
            salon={salon}
            nr={nrSalon}
            activ={faza === "salon"}
            ascundeRezultat={faza === "flatline"}
            onRaspuns={raspunde}
            onTic={() => canta(sunete.tic)}
            onRenunt={() => {
              actualizeazaSalon((s) => ({ ...s, raspuns: false }));
              void flatline();
            }}
            onIesi={iesi}
            ultimul={stare.curent === SALOANE - 1}
          />
        ) : null}

        {faza === "final" ? <FinalRar intrebari={intrebari} saloane={stare.saloane} total={total} zi={zi} /> : null}

        <div className="flex items-center justify-center gap-4 text-xs text-zinc-500">
          <button
            type="button"
            onClick={() => {
              cancelAnimationFrame(cadru.current);
              zCam.current = 0;
              setStare(stareNoua(zi));
              setFaza("hol");
            }}
            className="underline-offset-4 hover:underline"
          >
            Ia tura de la capăt (prototip)
          </button>
          <Link href="/" className="underline-offset-4 hover:underline">
            Modul cu diagnostice
          </Link>
        </div>
      </div>
    </div>
  );
}

function Panou({ children }: { children: React.ReactNode }) {
  return <section className="rr-panou p-4 text-zinc-900 sm:p-5">{children}</section>;
}

function Eticheta({ nume, culoare }: { nume: string; culoare: string }) {
  return (
    <span className="inline-block px-2 py-0.5 text-[12px] font-bold uppercase tracking-wider text-white" style={{ background: culoare }}>
      {nume}
    </span>
  );
}

function SalonRar({
  q,
  salon,
  nr,
  activ,
  ascundeRezultat,
  onRaspuns,
  onRenunt,
  onTic,
  onIesi,
  ultimul,
}: {
  q: Intrebare;
  salon: Salon;
  nr: number;
  activ: boolean;
  ascundeRezultat: boolean;
  onRaspuns: (text: string | null) => "corect" | "gresit" | "repetat";
  onRenunt: () => void;
  onTic: () => void;
  onIesi: () => void;
  ultimul: boolean;
}) {
  const [text, setText] = useState("");
  const [mesaj, setMesaj] = useState<string | null>(null);
  const [scuturat, setScuturat] = useState(0);
  const terminat = salon.raspuns !== null;
  const gasit = raspunsGasit(q, salon);
  const ramase = INCERCARI - salon.gresite.length;

  const trimite = () => {
    if (!text.trim()) return;
    const r = onRaspuns(text);
    if (r === "repetat") {
      setMesaj("Ai încercat deja asta.");
      return;
    }
    setMesaj(null);
    setText("");
    if (r === "gresit") setScuturat((k) => k + 1);
  };

  return (
    <Panou>
      <div className="flex items-baseline justify-between gap-3">
        <p className="text-sm text-zinc-600">
          Salonul {nr} · {q.pacient}
        </p>
        {!terminat ? (
          <span className="shrink-0 text-sm text-zinc-500" aria-label={`${ramase} încercări rămase`}>
            {"●".repeat(ramase)}
            <span className="text-zinc-300">{"●".repeat(INCERCARI - ramase)}</span>
          </span>
        ) : null}
      </div>
      <p className="mt-2 text-xl font-bold leading-snug">{q.intrebare}</p>
      {!terminat ? <p className="mt-1 text-sm text-zinc-500">Cu cât e mai rar răspunsul, cu atât valorează mai mult.</p> : null}

      {!terminat ? (
        <Cronometru key={`timp-${salon.gresite.length}`} activ={activ} onGata={() => onRaspuns(null)} onTic={onTic} />
      ) : null}

      {salon.gresite.length > 0 ? (
        <ul key={`gresite-${scuturat}`} className={`mt-3 flex flex-col gap-1.5 ${scuturat ? "rr-scutura" : ""}`}>
          {salon.gresite.map((g, k) => (
            <li key={k} className="rr-gresit text-[13px]">
              ✕ {g.text}
              {g.de ? <span className="block text-[12px] text-[#8e2b24]/80">{g.de}</span> : null}
            </li>
          ))}
        </ul>
      ) : null}

      {!terminat ? (
        <>
          <form
            className="mt-4 flex gap-2"
            onSubmit={(e: FormEvent) => {
              e.preventDefault();
              trimite();
            }}
          >
            <input
              value={text}
              onChange={(e) => {
                setText(e.target.value);
                setMesaj(null);
              }}
              autoComplete="off"
              autoCapitalize="off"
              spellCheck={false}
              enterKeyHint="send"
              placeholder="Răspunsul tău"
              aria-label="Răspunsul tău"
              className="rr-input min-w-0 flex-1 text-base"
            />
            <button type="submit" disabled={!text.trim()} className="rr-buton">
              Răspunde
            </button>
          </form>
          {mesaj ? <p className="mt-2 text-sm text-zinc-600">{mesaj}</p> : null}
          <button type="button" onClick={onRenunt} className="rr-buton-sec mt-3 w-full">
            Nu știu, arată-mi răspunsurile
          </button>
        </>
      ) : ascundeRezultat ? null : (
        <div className="rr-rezultat mt-4">
          {gasit ? (
            <>
              <div className="flex flex-wrap items-center gap-2">
                <Eticheta {...treapta(gasit)} />
                <span className="text-xl text-[#1a6a42]">+{treapta(gasit).puncte}</span>
              </div>
              <p className="mt-2 text-[15px] font-semibold text-zinc-900">{gasit.t}</p>
              <p className="text-sm text-zinc-600">
                Estimăm că {procent(gasit.p)} dintre colegi ar da acest răspuns.
              </p>
            </>
          ) : (
            <p className="text-xl text-[#b23a32]">Asistolie. Pacientul a fost pierdut.</p>
          )}
          <p className="mt-4 text-[12px] uppercase tracking-wider text-zinc-500">Toate răspunsurile acceptate</p>
          <ul className="mt-1 flex flex-col">
            {inOrdine(q).map((r) => {
              const tr = treapta(r);
              const al = r.id === gasit?.id;
              return (
                <li
                  key={r.id}
                  className={`flex items-center justify-between gap-3 border-b border-dashed border-zinc-300 py-1.5 text-sm last:border-0 ${al ? "bg-[#e6f3ec] px-1.5 font-semibold" : ""}`}
                >
                  <span className="min-w-0">
                    {r.gem ? "💎 " : ""}
                    {r.t}
                  </span>
                  <span className="shrink-0 text-[12px] tabular-nums" style={{ color: tr.culoare }}>
                    {procent(r.p)}
                  </span>
                </li>
              );
            })}
          </ul>
          <p className="mt-2 text-xs text-zinc-500">{q.sursa}. Procentele sunt estimări, până avem răspunsurile jucătorilor.</p>
          <button type="button" onClick={onIesi} className="rr-buton mt-4 w-full">
            {ultimul ? "Termină tura" : "Ieși pe hol"}
          </button>
        </div>
      )}
    </Panou>
  );
}

function Cronometru({ activ, onGata, onTic }: { activ: boolean; onGata: () => void; onTic: () => void }) {
  const [ramas, setRamas] = useState(SECUNDE);
  const gata = useRef(onGata);
  const tic = useRef(onTic);
  useEffect(() => {
    gata.current = onGata;
    tic.current = onTic;
  });
  useEffect(() => {
    if (!activ) return;
    const id = window.setInterval(() => setRamas((r) => Math.max(0, r - 1)), 1000);
    return () => window.clearInterval(id);
  }, [activ]);
  useEffect(() => {
    if (ramas === 0) gata.current();
    else if (ramas <= 5) tic.current();
  }, [ramas]);
  const putin = ramas <= 5;
  return (
    <div className="mt-3 flex items-center gap-2" aria-label={`${ramas} secunde rămase`}>
      <div className="rr-timp h-2.5 flex-1">
        <i className={putin ? "rr-timp-putin" : ""} style={{ transform: `scaleX(${ramas / SECUNDE})` }} />
      </div>
      <span className={`w-7 text-right text-sm tabular-nums ${putin ? "text-[#b23a32]" : "text-zinc-600"}`}>{ramas}</span>
    </div>
  );
}

function FinalRar({ intrebari, saloane, total, zi }: { intrebari: Intrebare[]; saloane: Salon[]; total: number; zi: string }) {
  const [copiat, setCopiat] = useState(false);
  const randuri = saloane.map((s, k) => {
    const r = raspunsGasit(intrebari[k], s);
    return r ? treapta(r).emoji : "⬛";
  });
  const copiaza = async () => {
    try {
      await navigator.clipboard.writeText(
        `Rarisim · cel mai rar răspuns · ${zi.split("-").reverse().join(".")}\n${randuri.join("")}\n${total} puncte`,
      );
      setCopiat(true);
    } catch {}
  };
  return (
    <Panou>
      <p className="text-sm uppercase tracking-wider text-zinc-500">Tura s-a terminat</p>
      <p className="mt-1 text-5xl tabular-nums">{total.toLocaleString("ro-RO")}</p>
      <p className="mt-1 text-2xl tracking-widest">{randuri.join("")}</p>
      <ul className="mt-4 flex flex-col">
        {intrebari.map((q, i) => {
          const r = raspunsGasit(q, saloane[i]);
          const bijuterie = q.raspunsuri.find((x) => x.gem);
          return (
            <li key={q.id} className="border-b border-dashed border-zinc-300 py-2 text-sm last:border-0">
              <div className="flex items-center justify-between gap-3">
                <span className="min-w-0 text-zinc-600">
                  {i + 1}. {q.intrebare}
                </span>
                <span className={`shrink-0 ${r ? "text-[#1a6a42]" : "text-[#b23a32]"}`}>{r ? `+${treapta(r).puncte}` : "✕"}</span>
              </div>
              <p className="mt-0.5">
                {r ? (
                  <>
                    <b>{r.t}</b> · {procent(r.p)}
                  </>
                ) : (
                  <span className="text-zinc-500">Fără răspuns corect</span>
                )}
              </p>
              {bijuterie && bijuterie.id !== r?.id ? (
                <p className="text-[13px] text-zinc-500">💎 Rarisim era: {bijuterie.t}</p>
              ) : null}
            </li>
          );
        })}
      </ul>
      <button type="button" onClick={copiaza} className="rr-buton mt-4 w-full">
        {copiat ? "Copiat" : "Copiază rezultatul"}
      </button>
      <p className="mt-3 text-center text-sm text-zinc-500">Mâine te așteaptă alte întrebări.</p>
    </Panou>
  );
}

"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { fontText } from "@/lib/fonturi";
import {
  PUNCTE_PE_INDICII,
  SALOANE,
  SECUNDE,
  cazurileZilei,
  gasesteDiagnostic,
  multiplicator,
  numeDiagnostic,
  sugestii,
  ziuaDeAzi,
  type Caz,
} from "@/lib/joc";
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
import "./rarisim.css";

const font = fontText.style.fontFamily;

type Salon = { indicii: number; ghiciri: string[]; corect: boolean | null };
type Stare = { zi: string; pornit: boolean; curent: number; inSalon: boolean; saloane: Salon[] };
type Faza = "hol" | "mers" | "intrare" | "salon" | "flatline" | "iesire" | "spre-tabela" | "final";

const CHEIE = "rarisim-garda-v2";
const CHEIE_SUNET = "rarisim-sunet-v1";

function stareNoua(zi: string): Stare {
  return {
    zi,
    pornit: false,
    curent: 0,
    inSalon: false,
    saloane: Array.from({ length: SALOANE }, () => ({ indicii: 1, ghiciri: [], corect: null })),
  };
}

function citesteStare(zi: string): Stare {
  try {
    const s = JSON.parse(localStorage.getItem(CHEIE) ?? "null") as Stare | null;
    if (s && s.zi === zi && s.saloane?.length === SALOANE) return s;
  } catch {}
  return stareNoua(zi);
}

// Scorul se calculează mereu din istoricul saloanelor, în ordine: puncte
// după indicii × multiplicatorul seriei de atunci.
function calculeaza(saloane: Salon[]) {
  let total = 0;
  let serie = 0;
  const detalii = saloane.map((s) => {
    if (s.corect === true) {
      const baza = PUNCTE_PE_INDICII[s.indicii - 1];
      const mult = multiplicator(serie);
      const puncte = Math.round(baza * mult);
      total += puncte;
      serie++;
      return { baza, mult, puncte };
    }
    if (s.corect === false) serie = 0;
    return null;
  });
  return { total, serie, detalii };
}

function zCameraPentru(salon: number) {
  return salon >= SALOANE ? Z_CAPAT - 1.35 : zUsa(salon) - 1.15;
}

const usor = (t: number) => 1 - Math.pow(1 - t, 3);
const acum = () => performance.now();

export function JocRarisim() {
  const [zi] = useState(() => ziuaDeAzi());
  const cazuri = useMemo(() => cazurileZilei(zi), [zi]);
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
  const zCam = useRef(stare.curent === 0 && !stare.pornit ? 0 : zCameraPentru(stare.curent));

  useEffect(() => {
    localStorage.setItem(CHEIE, JSON.stringify(stare));
  }, [stare]);

  const { total, serie, detalii } = calculeaza(stare.saloane);

  const usi: StareUsa[] = stare.saloane.map((s, i) =>
    s.corect === true ? "corect" : s.corect === false ? "gresit" : i === stare.curent ? "curenta" : "inchisa",
  );
  const usiRef = useRef(usi);
  useEffect(() => {
    usiRef.current = usi;
  });

  const ctx = () => canvas.current?.getContext("2d") ?? null;

  // Stratul de text (rezoluție mare, peste desenul pixelat).
  useEffect(() => {
    setStratText(stratText.current?.getContext("2d") ?? null);
    return () => setStratText(null);
  }, []);

  // Desenul static (hol sau salon), refăcut doar când se schimbă starea.
  // În salon, monitorul se mișcă: 10 cadre pe secundă, doar cât timp ești
  // acolo și fila e vizibilă.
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
      const pierdut = stare.saloane[stare.curent]?.corect === false;
      deseneazaSalon(c, stare.curent, acum(), 0, pierdut);
      const id = window.setInterval(() => {
        if (!document.hidden) deseneazaSalon(c, stare.curent, acum(), 0, pierdut);
      }, 100);
      return () => window.clearInterval(id);
    }
    // randuriTabela și total derivă din stare.saloane, care e deja aici.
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

  function randuriTabela() {
    return stare.saloane.map((sl, k) => ({
      eticheta: `Salonul ${k + 1}`,
      valoare: sl.corect ? `+${detalii[k]?.puncte ?? 0}` : "0",
      bun: sl.corect,
    }));
  }

  // Pacientul e pierdut: monitorul trece în asistolie, cu tonul continuu.
  const flatline = async () => {
    const c = ctx();
    setFaza("flatline");
    canta(sunete.flatline);
    // pe telefon câmpul de text e mai jos: urcă la monitor ca să se vadă
    canvas.current?.scrollIntoView({ block: "center", behavior: reducere ? "auto" : "smooth" });
    if (c && !reducere) {
      await document.fonts.load(`12px ${font}`).catch(() => undefined);
      await anima(2600, (t) => deseneazaFlatline(c, stare.curent, t, font));
    }
    setFaza("salon");
  };

  const cazCurent = cazuri[Math.min(stare.curent, SALOANE - 1)];

  // Un diagnostic pus (sau `null` când a expirat timpul).
  const ghiceste = (id: string | null) => {
    const sl = stare.saloane[stare.curent];
    if (!sl || sl.corect !== null) return;
    const ghiciri = id ? [...sl.ghiciri, id] : sl.ghiciri;
    if (id === cazCurent.diagnostic) {
      canta(sunete.corect);
      actualizeazaSalon((x) => ({ ...x, ghiciri, corect: true }));
      return;
    }
    if (sl.indicii >= cazCurent.indicii.length) {
      actualizeazaSalon((x) => ({ ...x, ghiciri, corect: false }));
      void flatline();
      return;
    }
    canta(sunete.gresit);
    actualizeazaSalon((x) => ({ ...x, ghiciri, indicii: x.indicii + 1 }));
  };

  // Mersul pe hol până la următoarea ușă, apoi ușa se deschide și intri.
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
        const e = usor(t);
        zCam.current = z0 + (z1 - z0) * e;
        deseneazaHol(c, zCam.current, usiRef.current, { leganare: Math.round(Math.sin(t * Math.PI * 6) * 1.2) * (1 - t), font: font });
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
      // ultimul salon: mergi până la ușa din capătul holului, ea se
      // deschide spre lumină, iar dincolo e tabela de scor
      setFaza("spre-tabela");
      if (c && !reducere) {
        const z0 = zCam.current;
        const z1 = zCameraPentru(SALOANE);
        await anima(1500, (t) => {
          zCam.current = z0 + (z1 - z0) * usor(t);
          deseneazaHol(c, zCam.current, usiRef.current, { leganare: Math.round(Math.sin(t * Math.PI * 6) * 1.2) * (1 - t), font: font });
          intuneric(c, 1 - Math.min(1, t * 3));
        });
        canta(sunete.usa);
        await anima(900, (t) => deseneazaHol(c, zCam.current, usiRef.current, { iesire: usor(t), font: font }));
        await anima(700, (t) => {
          deseneazaHol(c, zCam.current + t * 1.0, usiRef.current, { iesire: 1, font: font });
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
      if (c && !reducere) await anima(260, (t) => {
        deseneazaHol(c, zCam.current, usiRef.current);
        intuneric(c, 1 - t);
      });
    }
  };

  const actualizeazaSalon = (f: (s: Salon) => Salon) =>
    setStare((s) => ({ ...s, saloane: s.saloane.map((x, i) => (i === s.curent ? f(x) : x)) }));

  const caz = cazuri[Math.min(stare.curent, SALOANE - 1)];
  const salon = stare.saloane[Math.min(stare.curent, SALOANE - 1)];
  const nrSalon = Math.min(stare.curent, SALOANE - 1) + 1;

  return (
    <div className="rr-garda flex flex-1 flex-col bg-[#101216] text-zinc-100">
      <div className="rr-coloana mx-auto flex w-full max-w-xl flex-col gap-4 px-4 py-5 sm:px-6 sm:py-8">
        <header className="rr-cap flex items-center justify-between">
          <div>
            <p className="whitespace-nowrap text-[12px] uppercase tracking-[0.12em] text-[#8fd1ab]">Tura de gardă</p>
            <h1 className="text-3xl font-extrabold leading-none tracking-tight">Rarisim</h1>
          </div>
          <div className="text-right">
            <Numar valoare={total} className="block text-3xl leading-none tabular-nums" />
            <span className="whitespace-nowrap text-[12px] uppercase tracking-[0.12em] text-zinc-400">
              puncte{serie > 0 ? ` · serie ×${multiplicator(serie).toLocaleString("ro-RO")}` : ""}
            </span>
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
                <p className="text-xl">E noapte. Ai 5 saloane de văzut.</p>
                <p className="mt-2 text-sm leading-relaxed text-zinc-600">
                  În fiecare salon e un pacient. Primești anamneza și pui diagnosticul. Dacă greșești sau ceri ajutor,
                  afli examenul clinic, apoi analizele, apoi imagistica, dar salonul valorează mai puțin:{" "}
                  <b>400 · 300 · 200 · 100</b> puncte. Ai <b>{SECUNDE} de secunde</b> pentru fiecare indiciu. Diagnosticele
                  corecte la rând cresc multiplicatorul până la ×3. Dacă nu ghicești nici după imagistică, pierzi
                  pacientul.
                </p>
              </>
            ) : (
              <p className="text-sm text-zinc-600">
                Următorul: <b className="text-zinc-900">Salonul {nrSalon}</b> · {caz.pacient}
              </p>
            )}
            <button type="button" onClick={intra} disabled={faza !== "hol"} className="rr-buton mt-4 w-full">
              {stare.pornit ? `Intră în salonul ${nrSalon}` : "Începe tura"}
            </button>
          </Panou>
        ) : null}

        {faza === "salon" || faza === "iesire" || faza === "flatline" ? (
          <SalonPanou
            key={stare.curent}
            caz={caz}
            salon={salon}
            nr={nrSalon}
            detaliu={detalii[stare.curent]}
            multiplicatorAcum={multiplicator(serie)}
            activ={faza === "salon"}
            ascundeRezultat={faza === "flatline"}
            onGhicit={ghiceste}
            onIndiciu={() => {
              canta(sunete.indiciu);
              actualizeazaSalon((s) => ({ ...s, indicii: Math.min(caz.indicii.length, s.indicii + 1) }));
            }}
            onTic={() => canta(sunete.tic)}
            onRenunt={() => {
              actualizeazaSalon((s) => ({ ...s, corect: false }));
              void flatline();
            }}
            onIesi={iesi}
            ultimul={stare.curent === SALOANE - 1}
          />
        ) : null}

        {faza === "final" ? <Final cazuri={cazuri} saloane={stare.saloane} total={total} detalii={detalii} zi={zi} /> : null}

        <button
          type="button"
          onClick={() => {
            cancelAnimationFrame(cadru.current);
            zCam.current = 0;
            setStare(stareNoua(zi));
            setFaza("hol");
          }}
          className="self-center text-xs text-zinc-500 underline-offset-4 hover:underline"
        >
          Ia tura de la capăt (prototip)
        </button>
      </div>
    </div>
  );
}

function Panou({ children }: { children: React.ReactNode }) {
  return <section className="rr-panou p-4 text-zinc-900 sm:p-5">{children}</section>;
}

function Numar({ valoare, className }: { valoare: number; className?: string }) {
  const [afisat, setAfisat] = useState(valoare);
  const de = useRef(valoare);
  useEffect(() => {
    const start = acum();
    const din = de.current;
    let id = 0;
    const tick = (acum: number) => {
      const t = Math.min(1, (acum - start) / 700);
      setAfisat(Math.round(din + (valoare - din) * usor(t)));
      if (t < 1) id = requestAnimationFrame(tick);
      else de.current = valoare;
    };
    id = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(id);
  }, [valoare]);
  return <span className={className}>{afisat.toLocaleString("ro-RO")}</span>;
}

function SalonPanou({
  caz,
  salon,
  nr,
  detaliu,
  multiplicatorAcum,
  activ,
  ascundeRezultat,
  onGhicit,
  onIndiciu,
  onRenunt,
  onTic,
  onIesi,
  ultimul,
}: {
  caz: Caz;
  salon: Salon;
  nr: number;
  detaliu: { baza: number; mult: number; puncte: number } | null;
  multiplicatorAcum: number;
  activ: boolean;
  ascundeRezultat: boolean;
  onGhicit: (id: string | null) => void;
  onIndiciu: () => void;
  onRenunt: () => void;
  onTic: () => void;
  onIesi: () => void;
  ultimul: boolean;
}) {
  const [text, setText] = useState("");
  const [mesaj, setMesaj] = useState<string | null>(null);
  const [scuturat, setScuturat] = useState(0);
  const terminat = salon.corect !== null;
  const lista = terminat ? [] : sugestii(text);
  const valoare = PUNCTE_PE_INDICII[salon.indicii - 1];

  const trimite = (ales?: string) => {
    const d = gasesteDiagnostic(ales ?? text);
    if (!d) {
      setMesaj("Nu recunosc diagnosticul. Alege din listă.");
      return;
    }
    if (salon.ghiciri.includes(d.id)) {
      setMesaj(`Ai încercat deja „${d.t}”.`);
      return;
    }
    setMesaj(null);
    setText("");
    if (d.id !== caz.diagnostic) setScuturat((k) => k + 1);
    onGhicit(d.id);
  };

  return (
    <Panou>
      <div className="flex items-baseline justify-between gap-3">
        <p className="text-lg">
          Salonul {nr} · {caz.pacient}
        </p>
        {!terminat ? (
          <span className="shrink-0 text-sm text-zinc-500">
            {valoare} × {multiplicatorAcum.toLocaleString("ro-RO")}
          </span>
        ) : null}
      </div>

      {!terminat ? (
        <Cronometru key={salon.indicii} activ={activ} onGata={() => onGhicit(null)} onTic={onTic} />
      ) : null}

      <ol className="mt-3 flex flex-col gap-2">
        {caz.indicii.map((ind, k) =>
          k < salon.indicii || terminat ? (
            <li key={k} className={`rr-indiciu ${k === salon.indicii - 1 && !terminat ? "rr-indiciu-nou" : ""}`}>
              <span className="text-[13px] uppercase tracking-wider text-[#1a6a42]">
                {ind.eticheta}
              </span>
              <p className="mt-0.5 text-[14px] leading-relaxed text-zinc-800">{ind.text}</p>
            </li>
          ) : (
            <li key={k} className="rr-indiciu-inchis">
              ▒ {ind.eticheta}
            </li>
          ),
        )}
      </ol>

      {salon.ghiciri.filter((g) => g !== caz.diagnostic).length > 0 ? (
        <ul key={scuturat} className={`mt-3 flex flex-wrap gap-1.5 ${scuturat ? "rr-scutura" : ""}`}>
          {salon.ghiciri
            .filter((g) => g !== caz.diagnostic)
            .map((g) => (
              <li key={g} className="rr-gresit text-[13px]">
                ✕ {numeDiagnostic(g)}
              </li>
            ))}
        </ul>
      ) : null}

      {!terminat ? (
        <>
          <form
            className="relative mt-4 flex gap-2"
            onSubmit={(e: FormEvent) => {
              e.preventDefault();
              trimite(lista.length === 1 ? lista[0].t : undefined);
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
              placeholder="Diagnosticul tău"
              aria-label="Diagnosticul tău"
              className="rr-input min-w-0 flex-1 text-base"
            />
            <button type="submit" disabled={!text.trim()} className="rr-buton">
              Pune
            </button>
            {lista.length > 0 && !(lista.length === 1 && lista[0].t === text) ? (
              <ul className="rr-sugestii absolute inset-x-0 top-full z-10 mt-1">
                {lista.map((d) => (
                  <li key={d.id}>
                    <button
                      type="button"
                      onClick={() => trimite(d.t)}
                      className="block w-full px-3 py-2.5 text-left text-sm text-zinc-800 hover:bg-[#e6f3ec]"
                    >
                      {d.t}
                    </button>
                  </li>
                ))}
              </ul>
            ) : null}
          </form>
          {mesaj ? <p className="mt-2 text-sm text-zinc-600">{mesaj}</p> : null}
          <div className="mt-3 flex gap-2">
            {salon.indicii < caz.indicii.length ? (
              <button type="button" onClick={onIndiciu} className="rr-buton-sec flex-1">
                Cere {caz.indicii[salon.indicii].eticheta.toLowerCase()} (−100)
              </button>
            ) : (
              <button type="button" onClick={onRenunt} className="rr-buton-sec flex-1">
                Nu știu, arată-mi
              </button>
            )}
          </div>
        </>
      ) : ascundeRezultat ? null : (
        <div className="rr-rezultat mt-4">
          {salon.corect && detaliu ? (
            <p className="text-xl text-[#1a6a42]">
              Corect! {detaliu.baza} × {detaliu.mult.toLocaleString("ro-RO")} = +{detaliu.puncte}
            </p>
          ) : (
            <p className="text-xl text-[#b23a32]">Asistolie. Pacientul a fost pierdut.</p>
          )}
          <p className="mt-1 text-[15px] font-semibold text-zinc-900">{numeDiagnostic(caz.diagnostic)}</p>
          <p className="mt-2 text-sm leading-relaxed text-zinc-700">{caz.explicatie}</p>
          <p className="mt-2 text-xs text-zinc-500">
            Lawrence · {caz.sursa} · pagina {caz.pagina} din PDF
          </p>
          <button type="button" onClick={onIesi} className="rr-buton mt-4 w-full">
            {ultimul ? "Termină tura" : "Ieși pe hol"}
          </button>
        </div>
      )}
    </Panou>
  );
}

// 25 de secunde pentru fiecare indiciu. Se reia de la capăt (prin `key`)
// la fiecare indiciu nou; la zero contează ca o greșeală.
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
    const id = window.setInterval(() => {
      setRamas((r) => Math.max(0, r - 1));
    }, 1000);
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
        <i
          className={putin ? "rr-timp-putin" : ""}
          style={{ transform: `scaleX(${ramas / SECUNDE})` }}
        />
      </div>
      <span className={`w-7 text-right text-sm tabular-nums ${putin ? "text-[#b23a32]" : "text-zinc-600"}`}>
        {ramas}
      </span>
    </div>
  );
}

function Final({
  cazuri,
  saloane,
  total,
  detalii,
  zi,
}: {
  cazuri: Caz[];
  saloane: Salon[];
  total: number;
  detalii: ({ puncte: number } | null)[];
  zi: string;
}) {
  const [copiat, setCopiat] = useState(false);
  const rezolvate = saloane.filter((s) => s.corect).length;
  const copiaza = async () => {
    const randuri = saloane.map((s) => (s.corect ? ["🟩", "🟨", "🟧", "🟥"][s.indicii - 1] : "⬛")).join("");
    try {
      await navigator.clipboard.writeText(`Rarisim · tura din ${zi.split("-").reverse().join(".")}\n${randuri}\n${total} puncte`);
      setCopiat(true);
    } catch {}
  };
  return (
    <Panou>
      <p className="text-sm uppercase tracking-wider text-zinc-500">Tura s-a terminat</p>
      <p className="mt-1 text-5xl tabular-nums">{total.toLocaleString("ro-RO")}</p>
      <p className="mt-1 text-sm text-zinc-600">
        {rezolvate} din {SALOANE} pacienți diagnosticați corect
      </p>
      <ul className="mt-4 flex flex-col">
        {cazuri.map((c, i) => (
          <li key={c.id} className="flex items-center justify-between gap-3 border-b border-dashed border-zinc-300 py-2 text-sm last:border-0">
            <span className="min-w-0">
              <span className="mr-2 text-zinc-500">{i + 1}</span>
              {numeDiagnostic(c.diagnostic)}
            </span>
            <span className={`shrink-0 ${saloane[i].corect ? "text-[#1a6a42]" : "text-[#b23a32]"}`}>
              {saloane[i].corect ? `+${detalii[i]?.puncte ?? 0}` : "✕"}
            </span>
          </li>
        ))}
      </ul>
      <button type="button" onClick={copiaza} className="rr-buton mt-4 w-full">
        {copiat ? "Copiat" : "Copiază rezultatul"}
      </button>
      <p className="mt-3 text-center text-sm text-zinc-500">Mâine te așteaptă alte saloane.</p>
    </Panou>
  );
}

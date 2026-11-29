# ReziDaily · Rarisim, cel mai rar răspuns

Joc zilnic pentru rezidențiat, după ideea din krillion.io. Mergi pe holul unui spital (pixel art, la persoana întâi) și intri pe rând în 5 saloane. În fiecare e o întrebare deschisă cu multe răspunsuri corecte (de ex. „Numește o cauză de pancreatită acută”). Orice răspuns corect e bun, dar unul rar valorează mai mult: Comun 10 · Mediu 30 · Rar 60 · Foarte rar 100, iar răspunsul-bijuterie (💎 Rarisim) 150.

- Ai 3 încercări și 30 de secunde pentru fiecare. După 3 greșeli, pacientul intră în asistolie (flatline + sunet).
- După răspuns vezi toată lista, de la cel mai comun la cel mai rar.
- La final apare pagina de scor, cu spitalul noaptea, pe ninsoare.

## Pornire

```bash
npm install
npm run dev        # http://localhost:3000
npm run typecheck
npm run lint
npm run build
```

Next.js 16 (app router), React 19, Tailwind 4, TypeScript. Fără server propriu și fără bază de date: totul rulează în browser, iar progresul zilei stă în `localStorage`.

## Structura

| Fișier | Ce face |
| --- | --- |
| `src/date/intrebari.json` | Întrebările, cu răspunsurile acceptate, raritatea și capcanele |
| `src/lib/rar.ts` | Reguli: trepte de raritate, puncte, întrebările zilei |
| `src/lib/text.ts` | Potrivirea răspunsului scris (sinonime, o greșeală de tastare) și ziua după ora României |
| `src/components/JocRar.tsx` | Jocul: faze (hol, salon, flatline, final), timer, interfață |
| `src/components/PaginaScor.tsx` | Pagina de scor de la final |
| `src/components/Dezvaluire.tsx` | Animația pentru fiecare treaptă de raritate |
| `src/components/pixel.ts` | Desenul pe canvas 160×120: hol, salon, monitor, ușă |
| `src/components/sunete.ts` | Sunete generate cu Web Audio (fără fișiere audio) |
| `src/components/rarisim.css` | Stilul pixelat al panourilor și aranjarea pe ecran (desktop și telefon) |

## Cum adaugi întrebări

În `src/date/intrebari.json`, la finalul listei `intrebari`:

1. `pacient`, `intrebare`, `sursa` (capitolul și pagina din Lawrence).
2. `raspunsuri`: fiecare cu `t` (numele afișat), `a` (sinonime/prescurtări acceptate) și `p` (procentul estimat de jucători care l-ar da). Unul singur are `gem: true`.
3. `capcane` (opțional): răspunsuri greșite des întâlnite, cu explicația afișată jucătorului.

Întrebările se iau la rând, câte 5 pe zi, începând cu 29.11.2026; când se termină lista, o ia de la capăt. Procentele sunt estimate de noi; ca raritatea să vină din răspunsurile reale ale jucătorilor, e nevoie de un server care să le numere.

## Fonturi

- Tot textul: Atkinson Hyperlegible Next (lizibil, cu diacritice românești), definit în `src/lib/fonturi.ts`.
- Desenul jocului e pixel art la 160×120, dar textul de pe ecranul jocului (ASISTOLIE, semnul SCOR) e desenat pe un al doilea canvas, de rezoluție mare, pus peste: rămâne clar.

# ReziDaily · Rarisim, tura de gardă

Joc zilnic cu cazuri clinice pentru rezidențiat. Mergi pe holul unui spital (pixel art, la persoana întâi), intri pe rând în 5 saloane și pui diagnosticul fiecărui pacient.

- Fiecare caz are 4 indicii: anamneză, examen clinic, analize, imagistică. Primești câte unul nou când greșești, ceri ajutor sau expiră timpul (25 s pe indiciu).
- Punctaj: 400 / 300 / 200 / 100 după câte indicii ai văzut, înmulțit cu seria (×1 până la ×3).
- Dacă greșești și după imagistică, pacientul intră în asistolie (flatline + sunet).
- La final se deschide ușa de la capătul holului și apare tabela de scor.

Conținutul cazurilor e luat din Lawrence, Chirurgie (partea 1); fiecare caz are capitolul și pagina în `sursa` / `pagina`.

## Modul „cel mai rar răspuns” (prototip, `/rar`)

După ideea din krillion.io: în fiecare salon e o întrebare deschisă cu multe răspunsuri corecte (de ex. „Numește o cauză de pancreatită acută”). Orice răspuns corect e bun, dar unul rar valorează mai mult: Comun 10 · Mediu 30 · Rar 60 · Foarte rar 100, iar răspunsul-bijuterie (💎 Rarisim) 150. Ai 3 încercări și 30 de secunde pentru fiecare; după 3 greșeli pacientul intră în asistolie. După răspuns vezi toată lista, de la cel mai comun la cel mai rar.

- Întrebările sunt în `src/date/intrebari.json`: fiecare răspuns are `p` (procentul estimat de jucători care l-ar da), sinonime în `a`, iar unul are `gem: true`. `capcane` sunt răspunsuri greșite des întâlnite, cu explicația afișată jucătorului.
- Întrebările se iau la rând, câte 5 pe zi, începând cu 29.11.2026; când se termină lista, o ia de la capăt. Pentru o zi nouă adaugi 5 întrebări la finalul fișierului.
- Regulile sunt în `src/lib/rar.ts`, jocul în `src/components/JocRar.tsx`.
- Procentele sunt estimate de noi. Ca raritatea să vină din răspunsurile reale ale jucătorilor, e nevoie de un server care să le numere.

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
| `src/date/cazuri.json` | Diagnosticele (cu sinonime) și cazurile clinice |
| `src/lib/joc.ts` | Reguli: scor, multiplicator, potrivirea diagnosticului scris, cazurile zilei |
| `src/components/JocRarisim.tsx` | Jocul: faze (hol, salon, flatline, tabelă), timer, interfață |
| `src/components/pixel.ts` | Desenul pe canvas 160×120: hol, salon, monitor, ușă, tabelă |
| `src/components/sunete.ts` | Sunete generate cu Web Audio (fără fișiere audio) |
| `src/components/rarisim.css` | Stilul pixelat al panourilor și animațiile |

## Cum adaugi un caz

În `src/date/cazuri.json`:

1. Dacă diagnosticul nu există în `diagnostice`, adaugă-l: `id`, `t` (numele afișat) și `a` (sinonime/prescurtări acceptate, fără diacritice nu e obligatoriu).
2. Adaugă cazul în `cazuri`: `pacient`, `diagnostic` (id-ul de mai sus), exact 4 `indicii` (de la cel mai vag la cel mai clar), `explicatie`, `sursa`, `pagina`.

Cazurile se iau la rând câte 5 pe zi (ziua după ora României), deci 10 cazuri înseamnă 2 zile diferite care alternează.

## Fonturi

- Tot textul: Atkinson Hyperlegible Next (lizibil, cu diacritice românești), definit în `src/lib/fonturi.ts`.
- Desenul jocului e pixel art la 160×120, dar textul de pe ecranul jocului (ASISTOLIE, tabela de scor, semnul SCOR) e desenat pe un al doilea canvas, de rezoluție mare, pus peste: rămâne clar.

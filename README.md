# ReziDaily · Rarisim, tura de gardă

Joc zilnic cu cazuri clinice pentru rezidențiat. Mergi pe holul unui spital (pixel art, la persoana întâi), intri pe rând în 5 saloane și pui diagnosticul fiecărui pacient.

- Fiecare caz are 4 indicii: anamneză, examen clinic, analize, imagistică. Primești câte unul nou când greșești, ceri ajutor sau expiră timpul (25 s pe indiciu).
- Punctaj: 400 / 300 / 200 / 100 după câte indicii ai văzut, înmulțit cu seria (×1 până la ×3).
- Dacă greșești și după imagistică, pacientul intră în asistolie (flatline + sunet).
- La final se deschide ușa de la capătul holului și apare tabela de scor.

Conținutul cazurilor e luat din Lawrence, Chirurgie (partea 1); fiecare caz are capitolul și pagina în `sursa` / `pagina`.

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

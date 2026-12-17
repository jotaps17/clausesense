# ClauseSense

Browser extension (Chrome/Firefox) that scans the Terms of Service or Privacy
Policy of the page you're on and flags data-privacy and security hazards —
data sharing, retention, dispute resolution, dark patterns, and more — so you
don't have to read the whole document to spot the risky parts. Not legal
advice.

## Features

- Extracts the policy text from the current page and runs it through a rule
  engine entirely client-side (no data leaves the browser).
- Detects which jurisdiction(s) the text is written for — US, EU, or Brazil —
  by scoring regex signals (e.g. `GDPR`, `LGPD`, `CCPA`) and the page's TLD
  against a threshold, then runs only the relevant jurisdiction's rules.
- Rule set covers common hazards (data collection, data sharing, data
  retention, dispute resolution, consent model, dark patterns, security
  posture) plus jurisdiction-specific ones (e.g. LGPD for Brazil, GDPR
  profiling/cross-border transfer/user rights for the EU, children & minors
  and user rights for the US).
- Popup UI (Preact) summarizes the hazards found on the current page;
  options page for settings.
- Rules match policies written in English and Portuguese (BR); results are
  shown in English, Portuguese (BR) or Spanish (defaults to the browser's
  language).
- Brazil/LGPD checks: data-subject rights (art. 18), Encarregado/DPO contact
  (art. 41), legal basis (arts. 7/9), generic consent (art. 8 §4), sensitive
  data (art. 11), international transfer (art. 33), children's data (art. 14)
  and the right to petition the ANPD.

## Privacy

No data leaves the browser. See [PRIVACY.md](PRIVACY.md). Chrome Web Store
submission kit: [docs/chrome-web-store.md](docs/chrome-web-store.md).

## Stack

TypeScript, Preact, esbuild (bundler), Jest + ts-jest (tests), Manifest V3
(Chrome and Firefox builds).

## Running it

```bash
npm ci
npm run build:chrome   # → dist/chrome/ (also: npm run build)
npm run build:firefox  # → dist/firefox/
npm run check          # typecheck, tests, build + package check of both extensions
```

Load the unpacked extension from `dist/chrome/` (Chrome) or `dist/firefox/`
(Firefox) via the browser's extension developer mode.

## Tests

```bash
npm test          # Jest
npm run typecheck # tsc --noEmit
```

## Calculadora Jurídica (segunda extensão)

A pasta [`calculadora/`](calculadora/) gera uma extensão separada, com manifest,
permissões e ficha de loja próprios (a Chrome Web Store exige finalidade única por
extensão). Ela atualiza débitos judiciais e CDAs do Estado de Mato Grosso:

- Correção monetária por IPCA, IPCA-E, IPCA-15, INPC, IGP-M, IGP-DI, Selic ou TR, com as
  séries do Banco Central (SGS) embutidas no pacote: funciona sem internet.
- Juros de mora com termo próprio, multa e honorários (sobre a condenação ou sobre o valor
  da causa corrigido), despesas.
- CDA-MT com as três fases legais (IGP-DI, IPCA, Selic) aplicadas automaticamente.
- Memória de cálculo mês a mês, resumo para copiar e exportação em CSV.
- Aritmética decimal exata com `BigInt` (sem ponto flutuante, sem dependências novas).

O motor é um porte do motor Python do ContaLegal (do mesmo autor), com as mesmas convenções
e testado contra os resultados dele (`test/calculadora/referencia.spec.ts`). Diferença
intencional: na CDA-MT, as transições de fase são comparadas por mês (o original pulava o
mês de transição quando o início não era dia 1).

Privacidade: valores e datas dos cálculos nunca saem do navegador; o rascunho do formulário
fica só em `storage.session`. A única rede possível é a permissão **opcional**
`https://api.bcb.gov.br/*`, pedida quando o usuário clica em "Atualizar índices"; a CSP
(`connect-src https://api.bcb.gov.br`) e a verificação do pacote barram qualquer outro
destino. Veja [`calculadora/PRIVACY.md`](calculadora/PRIVACY.md) e
[`calculadora/docs/chrome-web-store.md`](calculadora/docs/chrome-web-store.md).

```bash
npm run build:calculadora    # → dist/calculadora/
npm run package:calculadora  # → release/calculadora-juridica-<versão>.zip
NODE_USE_ENV_PROXY=1 npm run indices:atualizar  # séries do BCB → calculadora/data/indices.json (sem o mês em curso)
```

## Screenshots

> _placeholder — add screenshots of the popup and options page here_

## License

MIT — see [LICENSE](LICENSE).

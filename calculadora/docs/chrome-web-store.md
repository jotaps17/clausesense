# Calculadora Jurídica — kit de publicação na Chrome Web Store

Extensão separada da ClauseSense: a loja exige uma finalidade única por extensão. Mesma conta de desenvolvedor da J², ficha própria. Itens entre colchetes dependem de decisão ou de dado que ainda não existe.

## 1. Pré-requisitos

- [ ] Política de privacidade publicada em `https://j2data.com.br/calculadora/privacidade` (texto em `calculadora/PRIVACY.md`).
- [ ] Razão social, CNPJ e encarregado preenchidos na política.
- [ ] Ícones definitivos (16, 32, 48, 128 px). Os atuais são provisórios.
- [ ] Capturas de tela 1280×800: cálculo de débito judicial com resultado, memória de cálculo, atualização de CDA-MT, tela de índices.
- [ ] Imagem promocional pequena 440×280.
- [ ] Conferência dos resultados contra a calculadora de pelo menos um tribunal (ver seção 5).

## 2. Ficha da loja

**Nome:** Calculadora Jurídica

**Resumo (até 132 caracteres):**
Atualiza débitos judiciais e CDAs com índices oficiais do Banco Central: correção, juros, multa e honorários.

**Descrição:**
Faça em segundos a atualização de um débito judicial, sem sair do navegador.

• Correção monetária por IPCA, IPCA-E, IPCA-15, INPC, IGP-M, IGP-DI, Selic ou TR, com as séries oficiais do Banco Central.
• Juros de mora com termo inicial próprio, multa (por exemplo, a do art. 523 do CPC) e honorários sobre a condenação ou sobre o valor da causa corrigido.
• Atualização de Certidões de Dívida Ativa do Estado de Mato Grosso, com as três fases legais (IGP-DI, IPCA e Selic) aplicadas automaticamente.
• Memória de cálculo mês a mês, resumo pronto para copiar e exportação em CSV.
• Aritmética decimal exata, sem erros de arredondamento de ponto flutuante.

Privacidade: os valores e datas dos seus cálculos nunca saem do navegador. Os índices vêm dentro da extensão e funcionam sem internet. Se quiser, você pode buscar os meses mais recentes diretamente no Banco Central; só o código da série e o intervalo de datas são enviados.

Ferramenta de apoio, sem valor de laudo. Confira índices, datas e critérios da decisão.

Uma ferramenta da J² Data & Intelligence.

**Categoria:** Produtividade
**Idioma principal:** Português (Brasil)

## 3. Aba "Práticas de privacidade"

**Finalidade única (single purpose):**
Calcular a atualização monetária de débitos judiciais e de dívida ativa com índices oficiais do Banco Central.

**Justificativa das permissões:**

| Permissão | Justificativa |
|---|---|
| `storage` | Guardar os meses de índices que o usuário baixa do Banco Central (dados públicos) e, só na memória da sessão, o rascunho do formulário para não perdê-lo ao fechar o popup. |
| `https://api.bcb.gov.br/*` (opcional) | Pedida só quando o usuário clica em "Atualizar índices". Consulta as séries públicas do SGS do Banco Central. Nenhum dado do usuário é enviado. |

**Código remoto:** Não. Todo o código vai no pacote. A extensão só baixa dados numéricos (séries de índices), validados antes do uso.

**Dados do usuário:** nenhum dado é coletado ou transmitido. Os valores e datas digitados ficam só na memória do navegador (`storage.session`) e somem ao fechá-lo.

**Certificações (marcar as três):**
- Não vendo nem transfiro dados de usuários a terceiros fora dos casos de uso aprovados.
- Não uso nem transfiro dados para fins não relacionados à finalidade única.
- Não uso nem transfiro dados para avaliar crédito ou conceder empréstimos.

**URL da política de privacidade:** `https://j2data.com.br/calculadora/privacidade`

## 4. Envio

1. Atualizar os índices embutidos: `npm run indices:atualizar` (precisa de acesso a api.bcb.gov.br) e conferir o diff de `calculadora/data/indices.json`.
2. Ajustar a versão em `calculadora/package.json`.
3. `npm ci && npm run check`: tipos, testes, build e verificação das duas extensões. Gera `release/calculadora-juridica-<versão>.zip`. A verificação barra acesso à rede para qualquer endereço que não seja o do BCB.
4. Enviar o .zip, preencher as abas acima e mandar para revisão.

## 5. Antes de enviar (teste manual)

- Carregar `dist/calculadora/` como extensão descompactada.
- Refazer pelo menos 5 cálculos reais já conferidos (de processos encerrados) e comparar com a calculadora do tribunal ou o cálculo do contador. Registrar diferenças de convenção (por exemplo, se o mês inicial entra na correção).
- Testar "Atualizar índices" aceitando e recusando a permissão, e "Apagar meses baixados".

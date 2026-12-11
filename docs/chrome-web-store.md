# ClauseSense — kit de publicação na Chrome Web Store

Tudo o que o painel de desenvolvedor pede, pronto para colar. Itens entre colchetes dependem de decisão ou de dado que ainda não existe.

## 1. Pré-requisitos

- [ ] Conta de desenvolvedor criada com um e-mail da J² (o e-mail não pode ser trocado depois) e taxa única paga.
- [ ] Política de privacidade publicada em `https://j2data.com.br/clausesense/privacidade` (texto em `PRIVACY.md`). Depende do site no ar.
- [ ] Razão social, CNPJ e encarregado preenchidos na política.
- [ ] Ícones com a marca J² (16, 32, 48, 128 px). Os atuais são provisórios.
- [ ] Capturas de tela 1280×800 (mínimo 1, ideal 3–5): popup com resultado numa política brasileira, detalhe de um achado de LGPD, tela de configurações.
- [ ] Imagem promocional pequena 440×280.

## 2. Ficha da loja

**Nome:** ClauseSense

**Resumo (até 132 caracteres):**
Encontra cláusulas de risco em termos de uso e políticas de privacidade, com regras da LGPD. Tudo roda no seu navegador.

**Descrição:**
A ClauseSense lê o termo de uso ou a política de privacidade da página aberta e aponta, em segundos, as cláusulas que merecem atenção: venda e compartilhamento de dados, retenção por tempo indeterminado, arbitragem obrigatória, mudança de termos sem aviso, dados sensíveis, transferência internacional e mais.

Para políticas brasileiras, verifica itens da LGPD: direitos do titular, contato do encarregado, base legal, consentimento genérico, dados de crianças e menção à ANPD.

Privacidade em primeiro lugar: a análise acontece inteira no seu navegador. Nenhum texto ou endereço de página é enviado para servidores.

Disponível em português, inglês e espanhol. Não é aconselhamento jurídico.

Uma ferramenta da J² Data & Intelligence.

**Categoria:** Produtividade (alternativa: Ferramentas)
**Idioma principal:** Português (Brasil); adicionar inglês e espanhol.

## 3. Aba "Práticas de privacidade"

**Finalidade única (single purpose):**
Analisar o texto de termos de uso e políticas de privacidade na aba atual e destacar cláusulas de risco para dados e privacidade.

**Justificativa das permissões:**

| Permissão | Justificativa |
|---|---|
| `activeTab` | Ler o texto da aba atual apenas quando o usuário clica no ícone da extensão, para analisar o documento. |
| `scripting` | Injetar, sob demanda e só na aba atual, o script que extrai o texto da página para análise local. |
| `storage` | Guardar as preferências do usuário (local) e os últimos relatórios de análise (só na memória da sessão). |

**Código remoto:** Não. Todo o código vai no pacote.

**Dados do usuário:** a extensão lê "conteúdo do site" localmente, mas não o transmite. [VERIFICAR no FAQ de dados do usuário da Chrome Web Store se processamento só local precisa ser marcado como "coletado". Na dúvida, marcar "Conteúdo do site" e explicar que fica no dispositivo.]

**Certificações (marcar as três):**
- Não vendo nem transfiro dados de usuários a terceiros fora dos casos de uso aprovados.
- Não uso nem transfiro dados para fins não relacionados à finalidade única.
- Não uso nem transfiro dados para avaliar crédito ou conceder empréstimos.

**URL da política de privacidade:** `https://j2data.com.br/clausesense/privacidade`

## 4. Envio

1. Ajustar a versão em `package.json` (é a única fonte; o build a grava no manifest).
2. `npm ci && npm run check`: roda tipos, testes, build de produção, a verificação do pacote e gera `release/clausesense-chrome-<versão>.zip`. Se a verificação achar arquivo faltando, script inline, acesso à rede ou URL inesperada, o .zip não é gerado.
3. Enviar o .zip, preencher as abas acima e mandar para revisão.
4. A revisão leva de alguns dias a algumas semanas. Permissões mínimas e sem código remoto tendem a encurtar.

## 5. Antes de enviar (teste manual)

Carregar `dist/chrome/` como extensão descompactada e rodar em pelo menos 10 políticas brasileiras reais (bancos, varejo, apps de entrega, órgãos públicos, uma pequena empresa). Para cada uma, anotar achados corretos, falsos positivos e o que faltou, e ajustar as regras em `src/engine/rules/`.

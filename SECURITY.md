# Segurança

Encontrou uma vulnerabilidade na ClauseSense? Não abra uma issue pública.
Use **Security → Report a vulnerability** neste repositório ou escreva para
contato@j2data.com.br. Respondemos em até 5 dias úteis.

## Princípios do projeto

- Nenhum dado sai do navegador: sem requisições de rede, sem analytics.
- Permissões mínimas (`activeTab`, `scripting`, `storage`), sem `host_permissions`.
- Sem código remoto; CSP restrita a `script-src 'self'`.
- Nenhum segredo no repositório (`.env` está no `.gitignore`).

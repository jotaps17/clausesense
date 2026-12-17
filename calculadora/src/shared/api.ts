/**
 * API de extensão do navegador (chrome.* ou browser.*). Lida de globalThis para que os
 * módulos possam ser importados em testes, fora do navegador.
 */
const g = globalThis as unknown as { browser?: typeof chrome; chrome?: typeof chrome };
export const api = (g.browser ?? g.chrome) as typeof chrome;

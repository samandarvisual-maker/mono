export const resolve = (s, c, next) => (s === 'sdk' || s.startsWith('sdk/') ? { url: new URL('./sdk.mjs', import.meta.url).href, shortCircuit: true } : next(s, c));

import { EndpointError } from 'sdk';
// O'yinchiga ko'rinadigan rad javobi
export const refuse = (text, code = 'NO') => { throw new EndpointError(text, { code }); };

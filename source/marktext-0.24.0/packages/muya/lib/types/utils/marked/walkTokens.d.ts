import type { Token } from 'marked';
import type { Heading, ILexOption } from './types';
declare function walkTokens(options: ILexOption): (token: Token | Heading) => void;
export default walkTokens;

import type { Token } from './types';
/** Paired enter/exit events keep consumers independent of the JavaScript call-stack limit. */
export declare function tokenEvents(tokens: readonly Token[], descend?: (token: Token) => boolean): Generator<{
    token: Token;
    exiting: boolean;
}>;

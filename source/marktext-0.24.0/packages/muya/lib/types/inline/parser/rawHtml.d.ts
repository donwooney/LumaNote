import type { HTMLTagToken } from '../model/types';
export declare const rawHtmlToken: RegExp;
interface IHtmlMatch {
    raw: string;
    tag: string;
    kind: NonNullable<HTMLTagToken['kind']>;
    openTag: string;
    closeTag?: string;
    content?: string;
}
/** Paired tags are a display convenience; recognition and precedence remain atomic. */
export declare class HtmlTagScanner {
    private _source;
    private _protectedEnd;
    private _closers;
    private _indexedOpeners;
    constructor(_source: string, _protectedEnd: (index: number) => number);
    read(index: number, end?: number): IHtmlMatch | null;
    private _indexClosers;
}
export {};

import type { IMatch, ISearchOption } from '../search/types';
export interface IStringMatch {
    match: string;
    subMatches: (string | undefined)[];
    index: number;
}
export declare function matchString(text: string, value: string, options: ISearchOption): IStringMatch[];
export declare function buildRegexValue(match: IMatch, value: string): string;

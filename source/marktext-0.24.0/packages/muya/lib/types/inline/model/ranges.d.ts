import type { IHighlight, ITokenRange } from './types';
export declare function intersectingHighlights(range: ITokenRange, highlights: readonly IHighlight[]): IHighlight[];
/** Source partitions retain syntax characters even when their presentation is hidden. */
export declare function delimitedRanges(range: ITokenRange, openingLength: number, closingLength?: number, contentRange?: ITokenRange): {
    opening: {
        start: number;
        end: number;
    };
    content: ITokenRange;
    closing: {
        start: number;
        end: number;
    };
};

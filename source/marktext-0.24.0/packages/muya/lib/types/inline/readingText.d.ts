import type { VNode } from 'snabbdom';
import type { ITokenRange } from './model/types';
export interface IReadingSpan extends ITokenRange {
    text: string;
    object?: boolean;
}
export declare function collectReadingSpans(root: VNode, spans: IReadingSpan[]): void;
export declare function renderedObject(reading: boolean, node: VNode, range: ITokenRange): VNode;
export declare function renderedText(reading: boolean, text: string, start: number, end: number, node: VNode): VNode;
export declare function renderedText(reading: boolean, text: string, start: number): VNode | string;
export declare function selectedReadingText(spans: IReadingSpan[], start: number, end: number): string;

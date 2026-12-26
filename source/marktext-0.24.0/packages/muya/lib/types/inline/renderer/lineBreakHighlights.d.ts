import type { VNode } from 'snabbdom';
import type { Token } from '../model/types';
import type Renderer from './index';
import type { H } from './types';
export default function lineBreakHighlights(this: Renderer, h: H, token: Token, rStart: number, rEnd: number): (string | VNode)[];
export declare function readingBreak(renderer: Renderer, h: H, token: Token, start: number, end: number): VNode;

import type { SoftLineBreakToken } from '../model/types';
import type Renderer from './index';
import type { ISyntaxRenderOptions } from './types';
export default function softLineBreak(this: Renderer, { h, token, block, cursor, outerClass }: ISyntaxRenderOptions & {
    token: SoftLineBreakToken;
}): import("snabbdom").VNode[];

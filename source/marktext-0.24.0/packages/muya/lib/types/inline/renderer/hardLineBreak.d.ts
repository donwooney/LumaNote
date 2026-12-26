import type { HardLineBreakToken } from '../model/types';
import type Renderer from './index';
import type { ISyntaxRenderOptions } from './types';
export default function hardLineBreak(this: Renderer, { h, token, block, cursor, outerClass }: ISyntaxRenderOptions & {
    token: HardLineBreakToken;
}): import("snabbdom").VNode[];

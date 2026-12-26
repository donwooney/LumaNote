import type { InlineDiffToken } from '../model/types';
import type Renderer from './index';
import type { ISyntaxRenderOptions } from './types';
export default function inlineDiff(this: Renderer, { h, cursor, block, token, outerClass, }: ISyntaxRenderOptions & {
    token: InlineDiffToken;
}): import("snabbdom").VNode[];

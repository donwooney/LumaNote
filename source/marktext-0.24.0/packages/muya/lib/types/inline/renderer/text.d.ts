import type { TextToken } from '../model/types';
import type Renderer from './index';
import type { ISyntaxRenderOptions } from './types';
export default function text(this: Renderer, { h, block, token, cursor, outerClass }: ISyntaxRenderOptions & {
    token: TextToken;
}): import("snabbdom").VNode[];

import type { TailHeaderToken } from '../model/types';
import type Renderer from './index';
import type { ISyntaxRenderOptions } from './types';
export default function tailHeader(this: Renderer, { h, cursor, block, token, outerClass, }: ISyntaxRenderOptions & {
    token: TailHeaderToken;
}): (string | import("snabbdom").VNode)[];

import type { AutoLinkToken } from '../model/types';
import type Renderer from './index';
import type { ISyntaxRenderOptions } from './types';
export default function autoLink(this: Renderer, { h, cursor, block, token, outerClass }: ISyntaxRenderOptions & {
    token: AutoLinkToken;
}): import("snabbdom").VNode[];

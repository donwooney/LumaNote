import type { BeginRuleToken } from '../model/types';
import type Renderer from './index';
import type { ISyntaxRenderOptions } from './types';
export default function header(this: Renderer, { h, cursor, block, token, outerClass, }: ISyntaxRenderOptions & {
    token: BeginRuleToken;
}): import("snabbdom").VNode[];

import type { BeginRuleToken } from '../model/types';
import type Renderer from './index';
import type { ISyntaxRenderOptions } from './types';
export default function codeFence(this: Renderer, { h, block, token }: ISyntaxRenderOptions & {
    token: BeginRuleToken;
}): import("snabbdom").VNode[];

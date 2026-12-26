import type { SuperSubScriptToken } from '../model/types';
import type Renderer from './index';
import type { ISyntaxRenderOptions } from './types';
export default function superSubScript(this: Renderer, { h, cursor, block, token, outerClass, }: ISyntaxRenderOptions & {
    token: SuperSubScriptToken;
}): import("snabbdom").VNode[];

import type { AutoLinkExtensionToken } from '../model/types';
import type Renderer from './index';
import type { ISyntaxRenderOptions } from './types';
export default function autoLinkExtension(this: Renderer, { h, block, token }: ISyntaxRenderOptions & {
    token: AutoLinkExtensionToken;
}): import("snabbdom").VNode[];

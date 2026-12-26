import type { EmojiToken } from '../model/types';
import type Renderer from './index';
import type { ISyntaxRenderOptions } from './types';
export default function emoji(this: Renderer, { h, cursor, block, token, outerClass }: ISyntaxRenderOptions & {
    token: EmojiToken;
}): import("snabbdom").VNode[];

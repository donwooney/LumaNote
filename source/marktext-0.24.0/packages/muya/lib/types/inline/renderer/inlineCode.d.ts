import type { VNode } from 'snabbdom';
import type { InlineCodeToken } from '../model/types';
import type Renderer from './index';
import type { ISyntaxRenderOptions } from './types';
export default function inlineCode(this: Renderer, { h, cursor, block, token, outerClass, }: ISyntaxRenderOptions & {
    token: InlineCodeToken;
}): VNode[];

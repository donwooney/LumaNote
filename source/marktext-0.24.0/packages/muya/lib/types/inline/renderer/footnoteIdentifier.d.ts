import type { FootnoteIdentifierToken } from '../model/types';
import type Renderer from './index';
import type { ISyntaxRenderOptions } from './types';
export default function footnoteIdentifier(this: Renderer, { h, cursor, block, token, outerClass, }: ISyntaxRenderOptions & {
    token: FootnoteIdentifierToken;
}): import("snabbdom").VNode[];

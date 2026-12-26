import type { InlineMathToken } from '../model/types';
import type Renderer from './index';
import type { ISyntaxRenderOptions } from './types';
import 'katex/dist/contrib/mhchem.mjs';
import 'katex/dist/katex.min.css';
export default function inlineMath(this: Renderer, { h, cursor, block, token, outerClass, }: ISyntaxRenderOptions & {
    token: InlineMathToken;
}): import("snabbdom").VNode[];

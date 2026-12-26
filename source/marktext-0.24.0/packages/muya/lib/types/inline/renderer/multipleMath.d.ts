import type Renderer from './index';
import type { ISyntaxRenderOptions } from './types';
export default function multipleMath(this: Renderer, { h, block, token }: ISyntaxRenderOptions): import("snabbdom").VNode[];

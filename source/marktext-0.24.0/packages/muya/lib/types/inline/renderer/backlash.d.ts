import type Renderer from './index';
import type { ISyntaxRenderOptions } from './types';
export default function backlash(this: Renderer, { h, cursor, block, token, outerClass }: ISyntaxRenderOptions): import("snabbdom").VNode[];

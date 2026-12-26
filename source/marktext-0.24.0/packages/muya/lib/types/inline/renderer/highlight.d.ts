import type { Token } from '../model/types';
import type Renderer from './index';
import type { H, IRenderBlock } from './types';
export default function highlight(this: Renderer, h: H, block: IRenderBlock, rStart: number, rEnd: number, token: Token): (string | import("snabbdom").VNode)[];

import type { Token } from '../model/types';
import type Renderer from './index';
import type { H } from './types';
export default function backlashInToken(this: Renderer, h: H, backlashes: string, outerClass: string, start: number, token: Token): import("snabbdom").VNode[];

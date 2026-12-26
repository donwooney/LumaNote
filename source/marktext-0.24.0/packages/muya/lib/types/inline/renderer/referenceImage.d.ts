import type { ReferenceImageToken } from '../model/types';
import type Renderer from './index';
import type { ISyntaxRenderOptions } from './types';
export default function referenceImage(this: Renderer, { h, cursor, block, token, outerClass, }: ISyntaxRenderOptions & {
    token: ReferenceImageToken;
}): import("snabbdom").VNode[];

import type { ReferenceLinkToken } from '../model/types';
import type Renderer from './index';
import type { IContainerRenderOptions } from './types';
export default function referenceLink(this: Renderer, { h, cursor, block, token, outerClass, childNodes, }: IContainerRenderOptions & {
    token: ReferenceLinkToken;
}): import("snabbdom").VNode[];

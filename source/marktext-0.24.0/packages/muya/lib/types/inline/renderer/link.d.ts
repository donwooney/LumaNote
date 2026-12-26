import type { LinkToken } from '../model/types';
import type Renderer from './index';
import type { IContainerRenderOptions } from './types';
export default function link(this: Renderer, { h, cursor, block, token, outerClass, childNodes, }: IContainerRenderOptions & {
    token: LinkToken;
}): (string | import("snabbdom").VNode)[];

import type { VNode } from 'snabbdom';
import type { DelToken, MarkToken, StrongEmToken } from '../model/types';
import type Renderer from './index';
import type { IContainerRenderOptions } from './types';
export default function delEmStrongFac(this: Renderer, type: 'del' | 'mark' | 'em' | 'strong', { h, cursor, block, token, outerClass, childNodes, }: IContainerRenderOptions & {
    token: StrongEmToken | DelToken | MarkToken;
}): VNode[];

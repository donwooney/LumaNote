import type { VNode } from 'snabbdom';
import type { HTMLTagToken } from '../model/types';
import type Renderer from './index';
import type { IContainerRenderOptions } from './types';
export declare function isLiteralHtml(token: HTMLTagToken): boolean;
export default function htmlTag(this: Renderer, { h, cursor, block, token, outerClass, childNodes, }: IContainerRenderOptions & {
    token: HTMLTagToken;
}): (string | VNode)[];

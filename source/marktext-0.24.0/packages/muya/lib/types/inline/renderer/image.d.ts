import type { VNode } from 'snabbdom';
import type { TSelectableImageToken } from '../../utils/image';
import type { ImageToken } from '../model/types';
import type Renderer from './index';
import type { ISyntaxRenderOptions } from './types';
export declare function markdownImage(this: Renderer, options: ISyntaxRenderOptions & {
    token: ImageToken;
}): VNode[];
export default function image(this: Renderer, { h, block, token }: ISyntaxRenderOptions & {
    token: TSelectableImageToken;
}): VNode[];

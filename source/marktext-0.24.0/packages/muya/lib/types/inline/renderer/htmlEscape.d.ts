import type { HTMLEscapeToken } from '../model/types';
import type Renderer from './index';
import type { ISyntaxRenderOptions } from './types';
export default function htmlEscape(this: Renderer, { h, cursor, block, token, outerClass, }: ISyntaxRenderOptions & {
    token: HTMLEscapeToken;
}): import("snabbdom").VNode[];
export declare function renderCharacter(renderer: Renderer, { h, block, token }: Pick<ISyntaxRenderOptions, 'h' | 'block' | 'token'>, className: string, character: string, syntax: string, range?: import("../model/types").ITokenRange): import("snabbdom").VNode;

import type { ReferenceDefinitionToken } from '../model/types';
import type Renderer from './index';
import type { ISyntaxRenderOptions } from './types';
export default function referenceDefinition(this: Renderer, { h, block, token }: ISyntaxRenderOptions & {
    token: ReferenceDefinitionToken;
}): import("snabbdom").VNode[];

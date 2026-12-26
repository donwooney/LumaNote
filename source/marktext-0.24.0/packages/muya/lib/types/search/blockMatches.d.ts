import type Content from '../block/base/content';
import type { IMatch, ISearchOption } from './types';
export declare function matchBlock(block: Content, query: string, options: ISearchOption, readOnly: boolean): IMatch[];

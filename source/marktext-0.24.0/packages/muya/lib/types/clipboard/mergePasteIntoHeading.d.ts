import type Content from '../block/base/content';
import type Parent from '../block/base/parent';
import type { TState } from '../state/types';
import type { Nullable } from '../types';
interface IPasteCursor {
    startOffset: number;
    endOffset: number;
}
export declare function mergePasteIntoHeading(anchorBlock: Content, wrapperBlock: Nullable<Pick<Parent, 'blockName'>>, states: TState[], cursor: IPasteCursor): TState[];
export {};

import type Content from '../block/base/content';
import type { TBlockPath } from '../block/types';
import type { Muya } from '../muya';
import type { IAnchorFocusInfo, ISelectionEndpoint, ISelectionEndpoints, ITextSelectionState, TSelectionState } from './types';
export declare function comparePaths(a: readonly (string | number)[], b: readonly (string | number)[]): number;
export declare function contentPath(block: Content): TBlockPath;
export declare function createTextSelectionState(anchor: IAnchorFocusInfo, focus: IAnchorFocusInfo): ITextSelectionState;
export declare function resolveContent(muya: Muya, path: Readonly<TBlockPath>): Content | null;
export declare function resolveEndpoint(muya: Muya, point: ISelectionEndpoint): IAnchorFocusInfo | null;
export declare function isLegalOffset(text: string, offset: number): boolean;
export declare function resolveTextSelectionEndpoints(muya: Muya, state: unknown, { validateOffsets }?: {
    validateOffsets?: boolean | undefined;
}): ISelectionEndpoints | null;
export declare function copySelectionState(state: TSelectionState | null): TSelectionState | null;
export declare function equalSelections(a: TSelectionState | null, b: TSelectionState | null): boolean;
export declare function isSelectionState(value: unknown): value is TSelectionState;

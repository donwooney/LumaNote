import type { Muya } from '../../muya';
import type { TState } from '../../state/types';
import type Content from '../base/content';
import type TreeNode from '../base/treeNode';
import type { IConstructor, TBlockPath } from '../types';
import Parent from '../base/parent';
export declare class ScrollPage extends Parent {
    private _blurFocus;
    static blockName: string;
    private static _registeredBlocks;
    static register(Block: IConstructor<TreeNode>): void;
    static loadBlock(blockName: string): IConstructor<Parent>;
    static create(muya: Muya, state: TState[]): ScrollPage;
    get path(): never[];
    constructor(muya: Muya);
    getState(): TState;
    private _listenDomEvent;
    updateState(state: TState[]): void;
    /** One undo step, preserving adjacent block instances; the caller restores the replacement's selection. */
    replaceBlock(block: Parent, states: TState[]): Parent[];
    queryBlock(path: TBlockPath): Parent | Content | undefined;
    updateRefLinkAndImage(label: string): void;
    handleBlurFromContent(block: Content): void;
    handleFocusFromContent(block: Content): void;
    private _updateActiveStatus;
    private _clickHandler;
}

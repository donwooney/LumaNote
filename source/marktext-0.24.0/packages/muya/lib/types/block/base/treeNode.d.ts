import type { Muya } from '../../muya';
import type { Nullable } from '../../types';
import type { IAttributes, IDatasets } from '../../utils/types';
import type { IConstructor } from '../types';
import type Content from './content';
import type { ILinkedNode } from './linkedList/linkedNode';
import type Parent from './parent';
import { ChangeSource } from '../../types';
declare class TreeNode implements ILinkedNode {
    muya: Muya;
    prev: Nullable<TreeNode>;
    next: Nullable<TreeNode>;
    parent: Nullable<Parent>;
    domNode: Nullable<HTMLElement>;
    tagName: string;
    classList: string[];
    attributes: IAttributes;
    datasets: IDatasets;
    static blockName: string;
    protected get static(): IConstructor<TreeNode>;
    get blockName(): string;
    get transactions(): import("../../editor/transactions").EditTransactions;
    get scrollPage(): Nullable<import("../scrollPage").ScrollPage>;
    get isScrollPage(): boolean;
    get isOutMostBlock(): boolean;
    get outMostBlock(): Nullable<Parent>;
    constructor(muya: Muya);
    isContent(this: TreeNode): this is Content;
    isParent(this: TreeNode): this is Parent;
    createDomNode(): void;
    /** Pass skipFolded for caret navigation; editing defaults to the full block tree. */
    previousContentInContext(skipFolded?: boolean): Nullable<Content>;
    /** Pass skipFolded for caret navigation; editing defaults to the full block tree. */
    nextContentInContext(skipFolded?: boolean): Nullable<Content>;
    isOnlyChild(): boolean;
    isFirstChild(): boolean;
    isLastChild(): boolean;
    isInBlock(block: Parent): boolean;
    closestBlock(blockName: string): Nullable<TreeNode>;
    farthestBlock(blockName: string): Nullable<TreeNode>;
    insertInto(parent: Parent, refBlock?: Nullable<Parent>): void;
    remove(_source?: ChangeSource): this | undefined;
}
export default TreeNode;

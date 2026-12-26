import type { Muya } from '../../../muya';
import type { ITableState } from '../../../state/types';
import type { Nullable } from '../../../types';
import type Content from '../../base/content';
import type TableCellContent from '../../content/tableCell';
import type { TBlockPath } from '../../types';
import type TableBodyCell from './cell';
import type TableInner from './table';
import { LinkedList } from '../../base/linkedList/linkedList';
import Parent from '../../base/parent';
declare class Table extends Parent {
    children: LinkedList<TableInner>;
    static blockName: string;
    static create(muya: Muya, state: ITableState): Table;
    static createWithHeader(muya: Muya, header: string[]): Table;
    get path(): (string | number)[];
    get rowCount(): number;
    get columnCount(): number;
    constructor(muya: Muya);
    isEmpty(): boolean;
    private _listenDomEvent;
    queryBlock(path: TBlockPath): Parent | Content | undefined;
    protected empty(): void;
    insertRow(offset: number): any;
    insertColumn(offset: number, align?: string): TableCellContent;
    removeRow(offset: number): Nullable<Content>;
    removeColumn(offset: number): Nullable<Content>;
    alignColumn(offset: number, value: string): void;
    cellAt(row: number, column: number): Nullable<TableBodyCell>;
    /**
     * Build an `ITableState` for the rectangular block of cells bounded by
     * (`startRow`, `startColumn`) and (`endRow`, `endColumn`) inclusive. The
     * bounds may be passed in any order — they are normalised — and are clamped
     * to the table's dimensions, so a copied cell rectangle round-trips to GFM
     * table markdown via `StateToMarkdown`. The first selected row becomes the
     * header
     * row of the resulting sub-table, preserving each cell's alignment.
     */
    getSubTableState(startRow: number, startColumn: number, endRow: number, endColumn: number): ITableState;
    getState(): ITableState;
}
export default Table;

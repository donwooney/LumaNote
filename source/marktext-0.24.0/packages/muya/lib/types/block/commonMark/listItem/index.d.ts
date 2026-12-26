import type { Muya } from '../../../muya';
import type { IListItemState } from '../../../state/types';
import { LinkedList } from '../../base/linkedList/linkedList';
import Parent from '../../base/parent';
declare class ListItem extends Parent {
    children: LinkedList<Parent>;
    meta?: IListItemState['meta'];
    static blockName: string;
    static create(muya: Muya, state: IListItemState): ListItem;
    get path(): (string | number)[];
    constructor(muya: Muya);
    getState(): IListItemState;
}
export default ListItem;

import type { Muya } from '../../../muya';
import type { IOrderListState } from '../../../state/types';
import type Parent from '../../base/parent';
import { LinkedList } from '../../base/linkedList/linkedList';
import ListBlock from '../../base/list';
declare class OrderList extends ListBlock {
    children: LinkedList<Parent>;
    meta: IOrderListState['meta'];
    static blockName: string;
    static create(muya: Muya, state: IOrderListState): OrderList;
    get path(): (string | number)[];
    constructor(muya: Muya, { meta }: IOrderListState);
    getState(): IOrderListState;
}
export default OrderList;

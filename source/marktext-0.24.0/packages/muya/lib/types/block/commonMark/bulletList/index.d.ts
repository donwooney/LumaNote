import type { Muya } from '../../../muya';
import type { IBulletListState } from '../../../state/types';
import type Parent from '../../base/parent';
import { LinkedList } from '../../base/linkedList/linkedList';
import ListBlock from '../../base/list';
declare class BulletList extends ListBlock {
    children: LinkedList<Parent>;
    static blockName: string;
    static create(muya: Muya, state: IBulletListState): BulletList;
    get path(): (string | number)[];
    meta: IBulletListState['meta'];
    constructor(muya: Muya, { meta }: IBulletListState);
    getState(): IBulletListState;
}
export default BulletList;

import type { Muya } from '../../../muya';
import type { ITaskListItemMeta, ITaskListItemState } from '../../../state/types';
import type { TBlockPath } from '../../types';
import { LinkedList } from '../../base/linkedList/linkedList';
import Parent from '../../base/parent';
declare class TaskListItem extends Parent {
    children: LinkedList<Parent>;
    meta: ITaskListItemMeta;
    static blockName: string;
    static create(muya: Muya, state: ITaskListItemState): TaskListItem;
    get path(): TBlockPath;
    get checked(): boolean;
    set checked(checked: boolean);
    setChecked(checked: boolean): void;
    constructor(muya: Muya, { meta }: ITaskListItemState);
    getState(): ITaskListItemState;
}
export default TaskListItem;

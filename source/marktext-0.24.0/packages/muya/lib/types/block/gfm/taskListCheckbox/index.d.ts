import type { Muya } from '../../../muya';
import type { ITaskListItemMeta } from '../../../state/types';
import { ChangeSource } from '../../../types';
import TreeNode from '../../base/treeNode';
declare class TaskListCheckbox extends TreeNode {
    private _checked;
    private _eventIds;
    static blockName: string;
    static create(muya: Muya, meta: ITaskListItemMeta): TaskListCheckbox;
    get path(): (string | number)[];
    get isContainerBlock(): boolean;
    constructor(muya: Muya, { checked }: ITaskListItemMeta);
    listen(): void;
    update: (checked: boolean, source?: ChangeSource) => void;
    private _applyChecked;
    syncDom(checked: boolean): void;
    private _detachDOMEvents;
    remove(_source: ChangeSource): this;
    getState(): void;
}
export default TaskListCheckbox;

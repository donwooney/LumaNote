import type { Muya } from '../../index';
import type { IBaseOptions, IShortcutHintOptions } from '../types';
import BaseFloat from '../baseFloat';
import './index.css';
export declare class ParagraphFrontMenu extends BaseFloat {
    static pluginName: string;
    capturesContentKeydown: boolean;
    private _oldVNode;
    private _block;
    private _frontMenuContainer;
    protected options: IBaseOptions & IShortcutHintOptions;
    constructor(muya: Muya, options?: Partial<IBaseOptions> & IShortcutHintOptions);
    listen(): void;
    private _renderSubMenu;
    private _renderCopyAs;
    render(): void;
    selectItem(event: Event, { label }: {
        label: string;
    }): void;
    private _applyMetaAction;
    private _turnIntoBlock;
    private _turnIntoList;
}

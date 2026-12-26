import type { Muya } from '../../index';
import type { MenuItem } from './config';
import BaseFloat from '../baseFloat';
import './index.css';
export declare class TableRowColumMenu extends BaseFloat {
    static pluginName: string;
    capturesContentKeydown: boolean;
    private _oldVNode;
    private _tableInfo;
    private _block;
    private _tableBarContainer;
    constructor(muya: Muya, options?: {});
    listen(): void;
    render(): void;
    selectItem(event: Event, item: MenuItem): void;
}

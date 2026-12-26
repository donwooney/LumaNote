import type { Middleware } from '@floating-ui/dom';
import type { Muya } from '../../index';
import type { TableColumnToolIcon } from './config';
import BaseFloat from '../baseFloat';
import './index.css';
export declare class TableColumnToolbar extends BaseFloat {
    private _oldVNode;
    private _block;
    private _icons;
    private _toolsContainer;
    static pluginName: string;
    capturesContentKeydown: boolean;
    constructor(muya: Muya, options?: {});
    protected getPositionMiddleware(): Middleware[];
    private _isPointerInEditor;
    listen(): void;
    render(): void;
    selectItem(event: Event, item: TableColumnToolIcon): void;
}

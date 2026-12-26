import type { Muya } from '../../index';
import BaseFloat from '../baseFloat';
import './index.css';
export declare class ImageToolBar extends BaseFloat {
    static pluginName: string;
    private _oldVNode;
    private _imageInfo;
    private _icons;
    private _reference;
    private _block;
    private _toolbarContainer;
    constructor(muya: Muya, options?: {});
    listen(): void;
    private _render;
    private _selectItem;
}

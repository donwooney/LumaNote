import type { Muya } from '../../index';
import BaseScrollFloat from '../baseScrollFloat';
import './index.css';
export declare class CodeBlockLanguageSelector extends BaseScrollFloat {
    static pluginName: string;
    capturesContentKeydown: boolean;
    private _oldVNode;
    private _block;
    constructor(muya: Muya, options?: {});
    listen(): void;
    render(): void;
    getItemElement(item: {
        name: string;
    }): HTMLElement;
    selectItem(item: {
        name: string;
    }): void;
}

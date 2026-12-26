import type { Emoji as EmojiType } from '../../config/emojis';
import type { Muya } from '../../index';
import BaseScrollFloat from '../baseScrollFloat';
import './index.css';
export declare class EmojiSelector extends BaseScrollFloat {
    static pluginName: string;
    capturesContentKeydown: boolean;
    private _renderObj;
    private _oldVNode;
    private _emoji;
    renderArray: EmojiType[];
    activeItem: EmojiType | null;
    constructor(muya: Muya);
    get renderObj(): Record<string, EmojiType[]>;
    set renderObj(obj: Record<string, EmojiType[]>);
    listen(): void;
    render(): void;
    getItemElement(item: EmojiType): HTMLElement | null;
    destroy(): void;
}

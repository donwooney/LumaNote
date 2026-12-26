import type { Muya } from '../muya';
import type Selection from './index';
import type { IImageSelection } from './types';
declare class ImageSelection {
    private _muya;
    private _selection;
    private _wrapper;
    constructor(_muya: Muya, _selection: Selection);
    attach(): void;
    clear(): void;
    setSelection(selection: IImageSelection): void;
    private _handleDocClick;
    private _handleClick;
    private _handleKeydown;
    private _previewSelectedImage;
    private _handleClickInlineImage;
}
export default ImageSelection;

import type Content from '../block/base/content';
import type Format from '../block/base/format';
import type { Nullable } from '../types';
import type Clipboard from './index';
export declare function insertImageSrc(clipboard: Clipboard, anchorBlock: Content, src: string): Promise<void>;
export declare function resolveImageSrc(clipboard: Clipboard, imageFile: Nullable<File>): Promise<string | null>;
export declare function pasteImageSrc(clipboard: Clipboard, src: string): Promise<void>;
export declare function replaceImageAt(clipboard: Clipboard, block: Format, range: {
    start: number;
    end: number;
}, src: string): Promise<void>;

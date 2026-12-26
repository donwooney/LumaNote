import type Clipboard from './index';
export declare function pasteSelection(clipboard: Clipboard, event: ClipboardEvent, rawText?: string, rawHtml?: string): Promise<void>;
export declare function pasteReviewedClipboard(clipboard: Clipboard, text: string, html: string): Promise<void>;
export declare function pastePlainText(clipboard: Clipboard, text: string): Promise<void>;

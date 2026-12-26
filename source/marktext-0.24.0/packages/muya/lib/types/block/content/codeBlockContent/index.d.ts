import type { Muya } from '../../../muya';
import type { IRenderCursor } from '../../../selection/types';
import type { CodeContentState } from '../../../state/types';
import type Code from '../../commonMark/codeBlock/code';
import Content from '../../base/content';
declare class CodeBlockContent extends Content {
    private _initialLang;
    parent: Code | null;
    static blockName: string;
    static create(muya: Muya, state: CodeContentState): CodeBlockContent;
    private get _lang();
    private get _codeContainer();
    get outContainer(): void | import("../../base/parent").default | null;
    private _lastPreviewText;
    constructor(muya: Muya, state: CodeContentState);
    getReadingSpans(): {
        start: number;
        end: number;
        text: string;
    }[];
    getAnchor(): void | import("../../base/parent").default | null;
    private _updatePreviewIfHave;
    update(_cursor?: IRenderCursor, highlights?: never[]): void;
    private _lastLineCount;
    private _lineNumberResizeObserver;
    private _updateLineNumbers;
    private _observeLineNumberResize;
    inputHandler(event: Event): void;
    enterHandler(event: KeyboardEvent): void;
    tabHandler(event: KeyboardEvent): void;
    backspaceHandler(event: KeyboardEvent): void;
    keyupHandler(): void;
}
export default CodeBlockContent;

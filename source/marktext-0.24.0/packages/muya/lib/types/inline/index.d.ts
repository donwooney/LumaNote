import type Format from '../block/base/format';
import type { Muya } from '../muya';
import type { IRenderCursor } from '../selection/types';
import type { IParagraphState } from '../state/types';
import type { IHighlight, Labels } from './model/types';
import Renderer from './renderer';
declare class InlineEngine {
    muya: Muya;
    private _labels;
    get labels(): Labels;
    renderer: Renderer;
    private _references;
    constructor(muya: Muya);
    private _tokenizer;
    /** Invalidates pending and completed loads before repainting all image occurrences. */
    invalidateImageCache(): void;
    setImagePreview(src: string, preview: string): void;
    dispose(): void;
    /** Without `highlights`, the block keeps the search highlights it currently shows. */
    patch(block: Format, cursor?: IRenderCursor, highlights?: IHighlight[]): void;
    collectReferenceDefinitions(): Labels;
    getLabelInfo(blockOrState: Pick<IParagraphState, 'text'>): {
        label: null;
        info: null;
    } | {
        label: string;
        info: {
            href: string;
            title: string;
        };
    };
}
export default InlineEngine;

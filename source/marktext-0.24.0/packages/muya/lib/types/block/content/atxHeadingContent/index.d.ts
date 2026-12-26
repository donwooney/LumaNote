import type { IHighlight } from '../../../inline/model/types';
import type { Muya } from '../../../muya';
import type { IRenderCursor } from '../../../selection/types';
import type AtxHeading from '../../commonMark/atxHeading';
import Format from '../../base/format';
declare class AtxHeadingContent extends Format {
    parent: AtxHeading | null;
    static blockName: string;
    static create(muya: Muya, text: string): AtxHeadingContent;
    constructor(muya: Muya, text: string);
    getAnchor(): AtxHeading | null;
    beforeKeydown(event: KeyboardEvent): boolean;
    update(cursor?: IRenderCursor, highlights?: IHighlight[]): void;
    enterHandler(event: Event): void;
    deleteHandler(event: KeyboardEvent): void;
    backspaceHandler(event: Event): void;
}
export default AtxHeadingContent;

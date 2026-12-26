import type { IHighlight } from '../../../inline/model/types';
import type { Muya } from '../../../muya';
import type { IRenderCursor } from '../../../selection/types';
import Format from '../../base/format';
declare class SetextHeadingContent extends Format {
    static blockName: string;
    static create(muya: Muya, text: string): SetextHeadingContent;
    constructor(muya: Muya, text: string);
    getAnchor(): import("../../../types").Nullable<import("../../base/parent").default>;
    update(cursor?: IRenderCursor, highlights?: IHighlight[]): void;
    enterHandler(event: Event): void;
    backspaceHandler(event: Event): void;
}
export default SetextHeadingContent;

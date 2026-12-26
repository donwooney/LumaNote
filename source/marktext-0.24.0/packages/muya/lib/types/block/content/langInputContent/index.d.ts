import type { IHighlight } from '../../../inline/model/types';
import type { Muya } from '../../../muya';
import type { IRenderCursor } from '../../../selection/types';
import type { ICodeBlockState } from '../../../state/types';
import type CodeBlock from '../../commonMark/codeBlock';
import Content from '../../base/content';
declare class LangInputContent extends Content {
    parent: CodeBlock | null;
    static blockName: string;
    static create(muya: Muya, state: ICodeBlockState): LangInputContent;
    constructor(muya: Muya, { meta }: ICodeBlockState);
    getAnchor(): CodeBlock | null;
    update(_cursor?: IRenderCursor, highlights?: IHighlight[]): void;
    private _updateLanguage;
    updateLanguage(lang: string): void;
    inputHandler(): void;
    enterHandler(event: Event): void;
    blurHandler(): void;
    private _convertToDiagramIfNeeded;
    backspaceHandler(event: Event): void;
}
export default LangInputContent;

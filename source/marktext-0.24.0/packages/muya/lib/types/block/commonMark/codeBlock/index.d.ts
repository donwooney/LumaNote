import type { Muya } from '../../../muya';
import type { ICodeBlockState } from '../../../state/types';
import type { TBlockPath } from '../../types';
import Parent from '../../base/parent';
declare class CodeBlock extends Parent {
    meta: ICodeBlockState['meta'];
    static blockName: string;
    private _renderedGrammar;
    static create(muya: Muya, state: ICodeBlockState): CodeBlock;
    get lang(): string;
    set lang(value: string);
    private _renderLanguage;
    get path(): TBlockPath;
    constructor(muya: Muya, { meta }: ICodeBlockState);
    queryBlock(path: TBlockPath): import("../../base/content").default | this | null;
    getState(): ICodeBlockState;
}
export default CodeBlock;

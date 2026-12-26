import type { Muya } from '../../../muya';
import type { CodeContentState, TState } from '../../../state/types';
import type { Nullable } from '../../../types';
import type CodeBlock from './index';
import Parent from '../../base/parent';
declare class Code extends Parent {
    parent: Nullable<CodeBlock>;
    private readonly _withLineNumbers;
    lineNumbersWrapper: HTMLElement | null;
    copyButton: HTMLButtonElement | null;
    static blockName: string;
    static create(muya: Muya, state: CodeContentState): Code;
    get path(): (string | number)[];
    constructor(muya: Muya, withLineNumbers?: boolean);
    getState(): TState;
    private _createCopyNode;
    private _listen;
}
export default Code;

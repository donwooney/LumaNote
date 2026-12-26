import type { Muya } from '../../../muya';
import type { ISetextHeadingState } from '../../../state/types';
import Parent from '../../base/parent';
declare class SetextHeading extends Parent {
    meta: ISetextHeadingState['meta'];
    syntax: ISetextHeadingState['syntax'];
    static blockName: string;
    static create(muya: Muya, state: ISetextHeadingState): SetextHeading;
    get path(): (string | number)[];
    constructor(muya: Muya, { meta, syntax }: ISetextHeadingState);
    setSyntax(syntax: ISetextHeadingState['syntax']): void;
    getState(): ISetextHeadingState;
}
export default SetextHeading;

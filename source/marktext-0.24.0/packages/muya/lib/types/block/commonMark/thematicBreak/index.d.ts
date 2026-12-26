import type { Muya } from '../../../muya';
import type { IThematicBreakState } from '../../../state/types';
import Parent from '../../base/parent';
declare class ThematicBreak extends Parent {
    static blockName: string;
    static create(muya: Muya, state: IThematicBreakState): ThematicBreak;
    get path(): (string | number)[];
    constructor(muya: Muya);
    getState(): IThematicBreakState;
}
export default ThematicBreak;

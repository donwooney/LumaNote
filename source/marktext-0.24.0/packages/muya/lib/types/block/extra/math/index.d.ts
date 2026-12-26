import type { Muya } from '../../../muya';
import type { IMathBlockState, IMathMeta } from '../../../state/types';
import type { TBlockPath } from '../../types';
import Parent from '../../base/parent';
declare class MathBlock extends Parent {
    meta: IMathMeta;
    static blockName: string;
    static create(muya: Muya, state: IMathBlockState): MathBlock;
    get path(): (string | number)[];
    constructor(muya: Muya, { meta }: IMathBlockState);
    queryBlock(path: TBlockPath): import("../../base/content").default | this | null;
    getState(): IMathBlockState;
}
export default MathBlock;

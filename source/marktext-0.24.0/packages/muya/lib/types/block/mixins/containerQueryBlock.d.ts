import type Content from '../base/content';
import type Parent from '../base/parent';
import type { TBlockPath } from '../types';
interface IContainerQueryBlock {
    find: (p: number) => Parent | Content;
}
declare class IContainerQueryBlock {
    queryBlock(path: TBlockPath): Parent | Content | this | undefined;
}
export default IContainerQueryBlock;

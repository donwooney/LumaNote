import type { Muya } from '../../../muya';
import type { IDiagramState, TState } from '../../../state/types';
import Parent from '../../base/parent';
declare class DiagramPreview extends Parent {
    private _code;
    private _type;
    private _rendered;
    private _cancelFinalize;
    static blockName: string;
    static create(muya: Muya, state: IDiagramState): DiagramPreview;
    get path(): never[];
    constructor(muya: Muya, { text, meta }: IDiagramState);
    getState(): TState;
    private _attachDOMEvents;
    clickHandler(event: Event): void;
    update(code?: string): Promise<void>;
}
export default DiagramPreview;

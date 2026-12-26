import type { IParagraphState, TState } from '../state/types';
import type { Labels, ReferenceDefinitionToken } from './model/types';
export declare function parseReferenceDefinition(text: string): Omit<ReferenceDefinitionToken, 'type' | 'parent' | 'range'> | null;
export declare function getReferenceDefinition(blockOrState: Pick<IParagraphState, 'text'>): {
    label: null;
    info: null;
} | {
    label: string;
    info: {
        href: string;
        title: string;
    };
};
export declare class ReferenceDefinitionIndex {
    private _labelsState;
    private _labels;
    collect(state: readonly TState[], read?: typeof getReferenceDefinition): Labels;
}

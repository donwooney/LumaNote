import type { TState } from '../../state/types';
import Parent from './parent';
export default class QuoteContainer extends Parent {
    protected get isContainerBlock(): boolean;
    get path(): (string | number)[];
    protected loadChildren(states: TState[]): void;
    protected childStates(): TState[];
}

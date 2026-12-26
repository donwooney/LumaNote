import type { Muya } from '../muya';
import type { IResolvedTextSelection } from '../selection/types';
export declare function shouldHandleIndentation(event: Event, selection: IResolvedTextSelection, composing: boolean): event is KeyboardEvent;
export declare function handleTabSelection(muya: Muya, event: KeyboardEvent, selection: IResolvedTextSelection): void;
export declare function handleIndentShortcut(muya: Muya, event: KeyboardEvent, selection: IResolvedTextSelection): void;

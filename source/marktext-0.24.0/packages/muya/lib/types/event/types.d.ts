import type { ISelectionChangePayload } from '../selection/types';
export type Listener = (...args: any[]) => void;
export interface IEvent {
    eventId: string;
    target: HTMLElement | Document;
    event: string;
    listener: EventListenerOrEventListenerObject;
    capture?: boolean | AddEventListenerOptions;
}
export interface IListeners {
    [key: string]: {
        listener: Listener;
        once: boolean;
    }[];
}
export type TEventListener<K extends string> = K extends 'selection-change' ? (payload: ISelectionChangePayload) => void : K extends 'shortcut-hints-change' ? () => void : Listener;
export type TEventArgs<K extends string> = K extends 'selection-change' ? [payload: ISelectionChangePayload] : K extends 'shortcut-hints-change' ? [] : unknown[];

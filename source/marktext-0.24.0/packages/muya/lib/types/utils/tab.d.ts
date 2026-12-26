export declare function tabText(tabSize: number | 'tab'): string;
export declare function isTabKey(event: Event): event is KeyboardEvent;
export declare function isIndentShortcut(event: Event, osx?: boolean): event is KeyboardEvent;
export declare function editTab(text: string, anchor: number, focus: number, tabSize: number | 'tab', unindent?: boolean, forceLines?: boolean): {
    text: string;
    anchor: number;
    focus: number;
};

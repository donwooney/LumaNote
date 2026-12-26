import type Content from '../block/base/content';
import type { IHighlight } from '../inline/model/types';
import type { Muya } from '../muya';
import type { IMatch, IReplaceOption, ISearchOption } from './types';
export declare class Search {
    private _muya;
    private _query;
    private _options;
    private _startPosition;
    private _updating;
    private _visible;
    private _dirty;
    private _renderedMatches;
    matches: IMatch[];
    index: number;
    get value(): string;
    get isUpdatingSelection(): boolean;
    /** Highlights last drawn in `block`, for renders that do not come from search (e.g. the caret revealing syntax). */
    renderedHighlights(block: Content): IHighlight[];
    private get _scrollPage();
    constructor(_muya: Muya);
    private _comparePosition;
    private _isSelectedMatch;
    /** Returns a callback that hands focus and the caret back to an element outside the editor. */
    private _captureExternalFocus;
    private _selectMatch;
    private _findMatchIndex;
    /** Hiding highlights keeps the query available for keyboard navigation. */
    setVisible(visible: boolean): this;
    reset(): void;
    private _updateMatches;
    private _renderHighlights;
    private _innerReplace;
    replace(replaceValue: string, opt?: IReplaceOption): this;
    private _replaceFromSelection;
    find(action: 'previous' | 'next'): this;
    search(query: string, opts?: ISearchOption): this;
    private _runSearch;
    private _search;
    private _searchIndex;
    private _refreshMatches;
    refresh(): this;
}

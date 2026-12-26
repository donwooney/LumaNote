import type { TState } from './types';
export interface IExportMarkdownOptions {
    listIndentation?: number | string;
    fancyLists?: boolean;
}
export default class ExportMarkdown {
    private _blockBoundary;
    private _listType;
    private _isLooseParentList;
    private _listIndentation;
    private _listIndentationCount;
    private _fancyLists;
    constructor({ listIndentation, fancyLists, }?: IExportMarkdownOptions);
    generate(states: TState[]): string;
    private _convertStatesToMarkdown;
    private _prepareBlockBoundary;
    private _serializeSimpleBlock;
    private _serializeListBlock;
    private _shouldPreserveOrderMarkers;
    private _listNeedsParagraphSeparator;
    private _serializeListItemBlock;
    private _insertLineBreak;
    private _serializeFrontMatter;
    private _serializeTextParagraph;
    private _serializeAtxHeading;
    private _serializeSetextHeading;
    private _serializeCodeBlock;
    private _codeFenceLength;
    private _serializeHtmlBlock;
    private _serializeMathBlock;
    private _serializeDiagramBlock;
    private _serializeBlockquote;
    private _serializeFootnote;
    private _serializeTable;
    private _serializeList;
    private _serializeListItem;
    private _orderedItemMarker;
    private _listItemIndent;
}

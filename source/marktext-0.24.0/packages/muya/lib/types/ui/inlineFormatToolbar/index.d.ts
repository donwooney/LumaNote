import type { Muya } from '../../index';
import type { IBaseOptions, IKeyboardShortcutOptions } from '../types';
import BaseFloat from '../baseFloat';
import './index.css';
/**
 * Inline format toolbar for text formatting
 * Provides quick access to text formatting options like bold, italic, etc.
 * Appears when text is selected
 */
export declare class InlineFormatToolbar extends BaseFloat {
    static pluginName: string;
    capturesContentKeydown: boolean;
    /** Previous virtual node for patching */
    private _oldVNode;
    /** The block containing the selected text */
    private _block;
    /** Currently applied formats in the selection */
    private _formats;
    /** Toolbar configuration options */
    options: IBaseOptions & IKeyboardShortcutOptions;
    /** Format tool icons configuration */
    private _icons;
    /** Container element for the format toolbar */
    private _formatContainer;
    private _dragging;
    private _searchSelection;
    private _colorPanelCloseTimer;
    /**
     * Create inline format toolbar instance
     * @param muya - Muya editor instance
     * @param options - Toolbar options
     */
    constructor(muya: Muya, options?: Partial<IBaseOptions> & IKeyboardShortcutOptions);
    /**
     * Listen to format picker events and keyboard shortcuts
     */
    listen(): void;
    private _hasExternalFocus;
    private _syncSelection;
    hide(): void;
    /**
     * Handle keyboard events for format shortcuts and toolbar hiding
     * @param event - Keyboard event
     * @param editor - Editor instance
     */
    private _handleKeydown;
    /**
     * Hide toolbar when an editing key is pressed
     * @param key - Key name
     * @param metaKey - Meta key state
     * @param ctrlKey - Control key state
     */
    private _hideOnEditingKey;
    /**
     * Handle format keyboard shortcuts
     * @param event - Keyboard event
     * @param key - Key name
     * @param shiftKey - Shift key state
     * @param anchorBlock - Anchor block
     */
    private _handleFormatShortcut;
    /**
     * Render the format toolbar UI
     */
    private _render;
    /**
     * Create a format icon item
     * @param icon - Icon configuration
     * @param formats - Currently applied formats
     * @param i18n - Internationalization instance
     */
    private _createIconItem;
    /**
     * Handle format item selection
     * @param event - Click event
     * @param item - Selected format tool icon
     */
    private _selectItem;
    private _colorState;
    /**
     * `A` tile previews the selection colours, its caret opens the picker on
     * hover, and clicking the tile clears both colours (Reset).
     */
    private _createColorItem;
    private _openColorPanel;
    private _clearColorPanelTimer;
    private _closeColorPanelNow;
    /** Prefer above the toolbar; drop below when there is no room. */
    private _positionColorPanel;
    private _keepSelection;
    private _createColorSection;
    private _createSwatch;
    private _restoreSelection;
    private _selectSwatch;
    /** Re-render, keeping the picker open when the pointer is still on it. */
    private _refreshColorPanel;
    private _resetColors;
}

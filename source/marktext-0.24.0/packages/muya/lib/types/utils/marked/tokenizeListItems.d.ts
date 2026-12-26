import type { Lexer, Tokens } from 'marked';
/**
 * Populate custom lists with Marked-compatible paragraphs and checkboxes, before
 * the token stream branches into editor state, HTML export or clipboard HTML.
 */
export default function tokenizeListItems(lexer: Lexer, list: Tokens.List): void;

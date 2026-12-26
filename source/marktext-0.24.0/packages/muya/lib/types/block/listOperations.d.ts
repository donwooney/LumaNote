import type Content from './base/content';
import type Parent from './base/parent';
export declare function moveListItems(items: Parent[], direction: 'indent' | 'outdent'): Map<Content, Content> | null;
